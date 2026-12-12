import { describe, expect, it, vi } from 'vitest';
import { Game } from '../../core/game';
import { Player } from '../../core/player';
import { MissionJournal } from '../../core/mission_journal';
import { ScienceLog } from '../../core/science_log';
import { XenobiologyService } from '../../core/xenobiology_service';
import { generateBiosphere } from '../../entities/biology/biosphere_generator';
import { biologyFixture } from '../fixtures/biology';
import { MissionProgressService } from '../../core/mission_progress';
import { discardRetiredMissionMark, localMissionTarget, missionRoute } from '../../core/mission_navigation';
import { createObservatorySnapshot } from '../../core/observatory_types';
import { InterfaceModeController } from '../../core/modes/game_mode_controllers';
import { OrbitModeController } from '../../core/modes/orbit_mode_controller';
import { ScanService } from '../../core/scan_service';
import type { StarbaseMission } from '../../core/mission_board';
import type { TextTableRow } from '../../core/text_ui';
import type { Starbase } from '../../entities/starbase';
import type { SolarSystem } from '../../entities/solar_system';
import { Planet } from '../../entities/planet';
import { PRNG } from '../../utils/prng';
import { AU_IN_METERS } from '../../constants/physics';
import type { CommandBarModel } from '../../core/command_bar';

interface JournalGameHarness {
  openScienceLog(): void;
  closeScienceLog(): void;
  handleScienceLogInput(): boolean;
  openMissionJournal(): void;
  closeMissionJournal(): void;
  handleMissionJournalInput(): boolean;
  navigateJournal(entry: import('../../core/mission_journal').MissionJournalEntry): void;
  activateShipMenuSelection(row: TextTableRow): void;
  activateMissionSelection(starbase: Starbase, row: TextTableRow): void;
  selectMissionLandingSite(mission: StarbaseMission): void;
  createCommandBarModel(actions: []): CommandBarModel;
  getMainRenderSignature(): string;
  _handleCommandBarAction(data: { action: string }): void;
  _processInput(): void;
  _update(delta: number): void;
  isGameClockPaused(): boolean;
  shouldSuppressHudForeground(): boolean;
  gameClockElapsedSeconds: number;
}

/** Connects production modal routing to a real orbital family without a canvas or surface worker. */
function harness() {
  const player = new Player();
  const parent = new Planet('Terra', 'Rock', AU_IN_METERS, 0, new PRNG('Terra'), 'G');
  const moon = new Planet('Luna', 'Rock', AU_IN_METERS / 100, 0, new PRNG('Luna'), 'G');
  parent.moons.push(moon);
  vi.spyOn(parent, 'isSurfaceReady').mockReturnValue(true);
  vi.spyOn(moon, 'isSurfaceReady').mockReturnValue(true);
  const system = {
    name: 'Sol',
    starX: 12,
    starY: -9,
    systemSlot: 0,
    planets: [parent],
    stars: [],
  } as unknown as SolarSystem;
  const state = {
    state: 'orbit',
    currentSystem: system,
    currentPlanet: parent,
    currentOrbitReferencePlanet: parent,
  };
  const owner = new InterfaceModeController<
    never,
    never,
    { itemKey: string; amount: number; selectedIndex: number }
  >();
  const journal = new MissionJournal();
  const orbit = new OrbitModeController();
  const progress = new MissionProgressService();
  const actions = new Set<string>();
  const input = {
    justPressedActions: actions,
    wasActionJustPressed: (action: string) => actions.has(action),
    wasAnyKeyJustPressed: () => actions.size > 0,
    isActionActive: (action: string) => actions.has(action),
    clearState: vi.fn(() => actions.clear()),
  };
  const effects = { land: vi.fn(), capture: vi.fn(), publish: vi.fn(), prefetch: vi.fn() };
  const game = Object.assign(Object.create(Game.prototype) as JournalGameHarness, {
    player,
    stateManager: { ...state, landFromOrbit: effects.land },
    inputManager: input,
    _interfaceMode: owner,
    _missionJournal: journal,
    _missionProgress: progress,
    _orbitModeState: orbit,
    _scanService: new ScanService(),
    renderer: { getGridCols: () => 100, getGridRows: () => 35 },
    popupState: 'inactive',
    gameClockElapsedSeconds: 123,
    forceFullRender: false,
    getBiosphere: () => null,
    captureCurrentPlanetMutations: effects.capture,
    _publishStatusUpdate: effects.publish,
    enqueueSurfacePrefetch: effects.prefetch,
    completeMissionsForDiscovery: vi.fn(),
  });
  const mission: StarbaseMission = {
    id: 'reference',
    title: 'Live reference',
    type: 'xenobiology',
    issuer: 'Survey Office',
    summary: 'Live grazer.',
    detail: 'Return the specimen in stasis.',
    rewardCredits: 900,
    risk: 'Low',
    originStarbaseId: 'port',
    originStarbaseName: 'Sol Port',
    systemName: 'Sol',
    systemAddress: { worldX: 12, worldY: -9, systemSlot: 0 },
    objectives: [
      {
        id: 'live',
        kind: 'specimen',
        targetName: 'Grazer',
        targetLabel: 'Live grazer from Luna',
        speciesId: 'grazer',
        siteId: 'habitat',
        requiredKind: 'live',
        minimumQuality: 0.75,
        location: {
          bodyName: 'Luna',
          bodyPath: 'planet:0/moon:0',
          surface: { x: 123, y: 456, siteId: 'habitat', label: 'Sheltered habitat' },
        },
      },
    ],
  };
  progress.accept(mission);
  return { game, owner, journal, orbit, actions, input, effects, mission, moon, parent, progress };
}

describe('mission journal Game integration', () => {
  it('retires only objective marks whose jobs ended, not independent or homeward routes', () => {
    const catalogue = createObservatorySnapshot();
    const port = { worldX: 12, worldY: -9, systemSlot: 0, kind: 'system' as const, name: 'Sol Port' };
    catalogue.destination = port;
    discardRetiredMissionMark(catalogue, () => false);
    expect(catalogue.destination).toBe(port);
    catalogue.destination = { ...port, missionId: 'paid' };
    discardRetiredMissionMark(catalogue, (id) => id === 'paid');
    expect(catalogue.destination?.missionId).toBe('paid');
    discardRetiredMissionMark(catalogue, () => false);
    expect(catalogue.destination).toBeNull();
  });
  it.each(['resolve', 'cancel', 'change body'])(
    'respects the latest pilot choice while a requested habitat is loading: %s',
    async (choice) => {
      const { game, actions, parent, effects, orbit } = harness();
      parent.discovery.level = 'surveyed';
      vi.mocked(parent.isSurfaceReady).mockReturnValue(false);
      let finish!: () => void;
      const pending = new Promise<void>((resolve) => {
        finish = resolve;
      });
      vi.spyOn(parent, 'prepareSurfaceReady').mockReturnValue(pending);
      Object.assign(game, {
        getBiosphere: () => ({
          sites: parent.isSurfaceReady() ? [{ id: 'site', x: 19, y: 27, label: 'Marsh' }] : [],
        }),
      });
      actions.add('BIOLOGY_SITE');
      game._processInput();
      expect(parent.prepareSurfaceReady).toHaveBeenCalledOnce();
      actions.clear();
      actions.add('ENTER_SYSTEM');
      game._processInput();
      expect(orbit.mode).toBe('overview');
      if (choice !== 'resolve') {
        actions.clear();
        actions.add(choice === 'cancel' ? 'QUIT' : 'MOVE_RIGHT');
        game._processInput();
      }
      vi.mocked(parent.isSurfaceReady).mockReturnValue(true);
      finish();
      await pending;
      expect(effects.land).not.toHaveBeenCalled();
      if (choice === 'resolve') {
        expect(orbit).toMatchObject({ mode: 'landing', landingX: 19, landingY: 27 });
      } else {
        expect(orbit.mode).toBe('overview');
        expect(orbit.selectedBodyIndex).toBe(choice === 'cancel' ? 0 : 1);
      }
    }
  );

  it('pauses a journal in place for contextual help, without passing the closing key to its parent', () => {
    const { game, journal, actions, owner, input } = harness();
    Object.assign(game, {
      getCurrentAvailableActions: () => [],
      terminalOverlay: { clear: vi.fn() },
      astrometricOverlay: { clear: vi.fn() },
    });
    Object.assign(input, { wasKeyJustPressed: () => false });
    game.openMissionJournal();
    journal.reveal.complete();
    actions.add('HELP');
    game._processInput();
    expect(game.createCommandBarModel([]).context).toBe('reference');
    game._update(1);
    expect(game.gameClockElapsedSeconds).toBe(123);
    actions.add('QUIT');
    game._processInput();
    expect(owner.kind).toBe('mission-journal');
    expect(game.createCommandBarModel([]).context).toBe('mission journal');
    expect(actions.size).toBe(0);
  });
  it('resolves a recorded moon, refuses adjacent slots and redirects ready contracts to the issuer', () => {
    const { mission, moon, game } = harness();
    const system = game.stateManager.currentSystem;
    const entry = { mission, completed: 0, total: 1, status: 'ACTIVE' as const };
    expect(localMissionTarget(entry, system)).toBe(moon);
    expect(localMissionTarget(entry, { ...system, systemSlot: 1 } as SolarSystem)).toBeUndefined();
    const ready = { ...entry, status: 'READY' as const, completed: 1, completedObjectiveIds: ['live'] };
    const station = { name: 'Sol Port', id: 'port' } as Starbase;
    expect(missionRoute(ready).name).toBe('Sol Port');
    expect(localMissionTarget(ready, { ...system, stations: [station] } as unknown as SolarSystem)).toBe(
      station
    );
  });

  it('allows the N shortcut to choose a verified landing site without committing the landing', () => {
    const { game, journal, actions, orbit, effects } = harness();
    game.openMissionJournal();
    journal.reveal.complete();
    actions.add('TARGET_MENU');
    game.handleMissionJournalInput();
    expect(orbit.mode).toBe('landing');
    expect(orbit.selectedBodyIndex).toBe(1);
    expect(orbit.landingX).toBe(123);
    expect(effects.land).not.toHaveBeenCalled();
  });
  it('does not send Navigate back to a completed site when the journal cursor still points at it', () => {
    const { game, journal, orbit, mission } = harness();
    const second = structuredClone(mission.objectives[0]);
    if (second.kind !== 'specimen') throw new Error('Expected specimen.');
    second.id = 'second';
    second.siteId = 'other';
    second.location!.surface = { x: 300, y: 400, siteId: 'other', label: 'Open ground' };
    mission.objectives.push(second);
    game.openMissionJournal();
    journal.destinationIndex = 0;
    game.navigateJournal({
      mission,
      status: 'ACTIVE',
      completed: 1,
      total: 2,
      completedObjectiveIds: ['live'],
    });
    expect([orbit.landingX, orbit.landingY]).toEqual([300, 400]);
  });
  it('tracks one explicitly chosen job across snapshots and permits clearing it without changing orbit', () => {
    const { game, progress, mission, journal, actions, orbit } = harness();
    progress.accept({ ...mission, id: 'another' });
    expect(progress.trackedMission?.id).toBe(mission.id);
    game.openMissionJournal();
    journal.reveal.complete();
    journal.selection = 1;
    actions.add('TRADE');
    game.handleMissionJournalInput();
    expect(progress.trackedMission?.id).toBe('another');
    const restored = new MissionProgressService();
    restored.restoreSnapshot(JSON.parse(JSON.stringify(progress.createSnapshot())));
    expect(restored.trackedMission?.id).toBe('another');
    game.handleMissionJournalInput();
    expect(progress.trackedMission).toBeUndefined();
    restored.restoreSnapshot({ ...progress.createSnapshot(), trackedMissionId: 'missing' });
    expect(restored.trackedMission).toBeUndefined();
    expect(orbit.mode).toBe('overview');
  });
  it('routes B and Enter to the second actual habitat and exposes Destination only for distinct sites', () => {
    const { game, owner, journal, orbit, actions, effects, mission, moon, parent, progress } = harness();
    const accepted = progress.getMission(mission.id)!;
    const objective = structuredClone(accepted.objectives[0]);
    if (objective.kind !== 'specimen') throw new Error('Expected specimen.');
    objective.id = 'second';
    objective.siteId = 'second-habitat';
    objective.location!.surface = { x: 300, y: 400, siteId: objective.siteId, label: 'Open ground' };
    accepted.objectives.push(objective);
    game.openMissionJournal();
    journal.reveal.complete();
    expect(game.createCommandBarModel([]).buttons.some((button) => button.action === 'BIOLOGY_SITE')).toBe(
      true
    );
    const signature = game.getMainRenderSignature();
    actions.add('BIOLOGY_SITE');
    game.handleMissionJournalInput();
    expect(journal.landingObjectiveIndex(accepted)).toBe(1);
    expect(game.getMainRenderSignature()).not.toBe(signature);
    actions.clear();
    actions.add('ENTER_SYSTEM');
    game._processInput();
    expect(owner.kind).toBe('none');
    expect(orbit.getSelectedBody(parent)).toBe(moon);
    expect([orbit.landingX, orbit.landingY]).toEqual([300, 400]);
    expect(effects.land).not.toHaveBeenCalled();
    accepted.objectives[1].location = structuredClone(accepted.objectives[0].location);
    game.openMissionJournal();
    expect(game.createCommandBarModel([]).buttons.some((button) => button.action === 'BIOLOGY_SITE')).toBe(
      false
    );
  });

  it('routes the science log through a paused menu and selects a recorded moon without landing', () => {
    const { game, owner, orbit, actions, effects, moon, parent } = harness();
    const service = new XenobiologyService();
    service.observe(generateBiosphere(biologyFixture())!.species[0], 3, {
      systemName: 'Sol',
      worldX: 12,
      worldY: -9,
      systemSlot: 0,
      bodyPath: 'planet:0/moon:0',
      bodyName: 'Luna',
      surface: { x: 123, y: 456, siteId: 'science-site', label: 'Recorded habitat' },
    });
    const log = new ScienceLog();
    Object.assign(game, { _xenobiology: service, _scienceLog: log });
    owner.open('ship-menu');
    game.activateShipMenuSelection({ id: 'science', cells: [] });
    expect(owner.kind).toBe('science-log');
    expect(game.isGameClockPaused()).toBe(true);
    expect(game.shouldSuppressHudForeground()).toBe(true);
    game._update(0.1);
    expect(game.gameClockElapsedSeconds).toBe(123);
    log.reveal.complete();
    actions.add('QUIT');
    game.handleScienceLogInput();
    expect(owner.kind).toBe('ship-menu');
    owner.close();
    game.openScienceLog();
    log.reveal.complete();
    actions.add('ENTER_SYSTEM');
    game._processInput();
    expect(owner.kind).toBe('none');
    expect(orbit.getSelectedBody(parent)).toBe(moon);
    expect(orbit.landingX).toBe(123);
    expect(orbit.landingY).toBe(456);
    expect(effects.land).not.toHaveBeenCalled();
    owner.open('galaxy-map');
    game.openScienceLog();
    expect(owner.kind).toBe('galaxy-map');
  });
  it('opens and returns through ship and station menu entries, preserving the parent interface', () => {
    const { game, owner, journal, actions } = harness();
    owner.open('ship-menu');
    game.activateShipMenuSelection({ id: 'missions', cells: [] });
    expect(owner.kind).toBe('mission-journal');
    expect(journal.returnTo).toBe('ship-menu');
    journal.reveal.complete();
    actions.add('QUIT');
    game.handleMissionJournalInput();
    expect(owner.kind).toBe('ship-menu');
    owner.close();
    game.activateMissionSelection({ id: 'port', name: 'Sol Port' } as Starbase, {
      id: 'mission-journal',
      cells: [],
    });
    expect(owner.kind).toBe('mission-journal');
    expect(journal.returnTo).toBe('none');
    game.closeMissionJournal();
    expect(owner.kind).toBe('none');
  });

  it('pauses simulation and suppresses foreground HUDs while the terminal reveal keeps advancing', () => {
    const { game, journal, effects } = harness();
    game.openMissionJournal();
    expect(game.isGameClockPaused()).toBe(true);
    expect(game.shouldSuppressHudForeground()).toBe(true);
    game._update(0.1);
    expect(journal.reveal.progress).toBeGreaterThan(0);
    expect(game.gameClockElapsedSeconds).toBe(123);
    expect(effects.land).not.toHaveBeenCalled();
    expect(effects.prefetch).not.toHaveBeenCalled();
  });

  it('owns Enter exclusively, selects the exact moon habitat and requires a later landing confirmation', () => {
    const { game, owner, journal, orbit, actions, input, effects, moon, parent } = harness();
    game.openMissionJournal();
    journal.reveal.complete();
    actions.add('ENTER_SYSTEM');
    game._processInput();
    expect(owner.kind).toBe('none');
    expect(orbit.getSelectedBody(parent)).toBe(moon);
    expect(orbit.selectedBodyIndex).toBe(1);
    expect(orbit.landingX).toBe(123);
    expect(orbit.landingY).toBe(456);
    expect(orbit.mode).toBe('landing');
    expect(effects.land).not.toHaveBeenCalled();
    expect(input.clearState).toHaveBeenCalledOnce();
  });

  it('keeps the journal open for invalid destinations and offers contextual mouse controls', () => {
    const { game, owner, journal, mission } = harness();
    game.openMissionJournal();
    journal.reveal.complete();
    const controls = game.createCommandBarModel([]);
    expect(controls.buttons.some((button) => button.action === 'ENTER_SYSTEM')).toBe(true);
    game.selectMissionLandingSite({
      ...mission,
      systemAddress: { ...mission.systemAddress!, systemSlot: 1 },
    });
    expect(owner.kind).toBe('mission-journal');
    expect(journal.notice).toContain('Enter orbit at the destination');
    game._handleCommandBarAction({ action: 'QUIT' });
    expect(owner.kind).toBe('none');
  });

  it('does not replace a destructive confirmation or another instrument with the journal', () => {
    const { game, owner } = harness();
    owner.open('galaxy-map');
    game.openMissionJournal();
    expect(owner.kind).toBe('galaxy-map');
    owner.openJettisonConfirmation({ itemKey: 'IRON', amount: 1, selectedIndex: 0 });
    game.openMissionJournal();
    expect(owner.kind).toBe('jettison-confirmation');
  });
});
