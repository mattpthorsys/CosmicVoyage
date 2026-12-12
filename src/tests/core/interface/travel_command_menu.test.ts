import { describe, expect, it, vi } from 'vitest';
import { eventManager, GameEvents } from '../../../core/event_manager';
import { Game } from '../../../core/game';
import { Player } from '../../../core/player';
import { Planet } from '../../../entities/planet';
import { CONFIG } from '../../../config';
import type { CommandBarButton, CommandBarModel } from '../../../core/command_bar';

/** Creates travel harness. */
function createTravelHarness(state: 'hyperspace' | 'system', pressed: string): any {
  return Object.assign(Object.create(Game.prototype), {
    player: new Player(),
    stateManager: {
      state,
      currentSystem: null,
      currentPlanet: null,
      peekAtSystem: () => null,
    },
    inputManager: {
      isActionActive: (action: string) => action === 'MOVE_RIGHT',
      wasActionJustPressed: (action: string) => action === pressed,
    },
    systemDataGenerator: {
      getSystemMapProperties: () => ({ exists: false }),
      getDeepSpacePhenomenonProperties: () => null,
    },
    gameSeedPRNG: { seed: 1 },
    travelCommandMoving: true,
    travelCommandSelection: 0,
    terminalOverlay: { clear: vi.fn(), addMessageLines: vi.fn(), addMessage: vi.fn() },
    astrometricOverlay: { clear: vi.fn() },
    getCurrentHyperspaceSurvey: () => ({
      nearestSystemContact: null,
      medium: { label: 'quiet', sensorRangeMultiplier: 1 },
    }),
    toNavigationContact: () => null,
    getSelectedTarget: () => null,
    getCommandStripTargetName: () => undefined,
    statusMessage: '',
    forceFullRender: false,
  });
}

/** Builds a stopped rover using the real surface menu and input paths, with no generated biosphere required. */
function createSurfaceHarness(): ReturnType<typeof createTravelHarness> {
  const game = Object.assign(createTravelHarness('system', 'NONE'), {
    stateManager: { state: 'planet', currentPlanet: { name: 'Dust' } },
    cargoSystem: { getTotalUnits: () => 0 },
    isAtParkedShip: () => false,
    roverMenuSelection: 0,
  });
  game.player.terrainVehicle.deployed = true;
  game.player.terrainVehicle.moving = false;
  return game;
}

/** Reads enabled actions in the order the DOM command strip presents them. */
function enabledSurfaceButtons(model: CommandBarModel): CommandBarButton[] {
  return [...(model.leftButtons ?? []), ...model.buttons, ...(model.rightButtons ?? [])].filter(
    (button) => button.enabled !== false
  );
}

/** Creates planet target. */
function createPlanetTarget(name = 'Remote I'): Planet {
  const planet = Object.create(Planet.prototype) as Planet;
  Object.assign(planet, {
    name,
    type: 'Rock',
    systemX: 0,
    systemY: 0,
    moons: [],
    scanned: false,
    scan: vi.fn(function scan(this: Planet) {
      this.scanned = true;
    }),
    getScanInfo: vi.fn(() => ['<h>Remote I</h>', 'Rocky world scan.']),
  });
  return planet;
}

describe('travel command menu', () => {
  it('reserves departure at the system edge for an explicit choice, never a stray Enter', () => {
    const game = createTravelHarness('system', 'ENTER_SYSTEM');
    game.getCurrentAvailableActions = () => [
      { id: 'leave-system', action: 'LEAVE_SYSTEM', label: 'Leave system', enabled: true, key: 'Backspace' },
    ];
    game.executeCommandBarAction = vi.fn();
    game._handleTravelCommandInput();
    expect(game.executeCommandBarAction).not.toHaveBeenCalled();
    expect(game.travelCommandMoving).toBe(false);
    expect(game.getSelectedTravelCommandId()).toBe('move');
  });
  it('suppresses unsolicited tips in Classic while keeping the same player commands', () => {
    const game = createTravelHarness('hyperspace', 'NONE');
    const telemetry: { notification?: string } = {};
    game.assistance = 'Guided';
    game.orbitModeState.dossier.close();
    const guided = game.commandModelWithGuidance([], telemetry);
    expect(telemetry.notification).toContain('GUIDE / Tap Right');
    game.assistance = 'Classic';
    const quiet = {};
    const classic = game.commandModelWithGuidance([], quiet);
    expect(quiet).toEqual({});
    expect(classic.recommendedButtonId).toBeNull();
    expect(classic.buttons).toEqual(guided.buttons);
  });
  it.each(['hyperspace', 'system'] as const)(
    'keeps Operations selectable and its hotkey usable while %s travel is paused',
    (state) => {
      const game = createTravelHarness(state, 'SHIP_MENU');
      game.travelCommandMoving = false;
      game.openShipMenu = vi.fn();
      const model =
        state === 'hyperspace' ? game.createHyperspaceCommandBar([]) : game.createSystemCommandBar([]);
      expect(model.buttons.find((button: { id: string }) => button.id === 'operations')).toMatchObject({
        action: 'OPEN_SHIP_MENU',
        key: CONFIG.KEY_BINDINGS.SHIP_MENU,
      });
      expect(game._handleTravelCommandInput()).toBe(true);
      expect(game.openShipMenu).toHaveBeenCalledOnce();
    }
  );
  it('includes Operations in the command strip away from the parked ship', () => {
    const game = Object.assign(createTravelHarness('system', 'SHIP_MENU'), {
      stateManager: { state: 'planet', currentPlanet: { name: 'Dust' } },
      cargoSystem: { getTotalUnits: () => 0 },
      isAtParkedShip: () => false,
      openShipMenu: vi.fn(),
    });
    game.player.terrainVehicle.deployed = true;
    expect(game.createSurfaceCommandBar().buttons).toContainEqual(
      expect.objectContaining({
        id: 'operations',
        action: 'OPEN_SHIP_MENU',
        key: CONFIG.KEY_BINDINGS.SHIP_MENU,
      })
    );
    expect(game._handleSurfaceVehicleInput()).toBe(true);
    expect(game.openShipMenu).toHaveBeenCalledOnce();
  });
  it('keeps rover Cargo on I, separate from the O Operations shortcut', () => {
    const game = Object.assign(createTravelHarness('system', 'ROVER_CARGO'), {
      stateManager: { state: 'planet', currentPlanet: { name: 'Dust' } },
      cargoSystem: { getTotalUnits: () => 0 },
      isAtParkedShip: () => false,
      openRoverCargo: vi.fn(),
      openShipMenu: vi.fn(),
    });
    game.player.terrainVehicle.deployed = true;
    expect(game.createSurfaceCommandBar().buttons).toContainEqual(
      expect.objectContaining({ id: 'cargo', action: 'ROVER_CARGO', key: 'i' })
    );
    expect(game._handleSurfaceVehicleInput()).toBe(true);
    expect(game.openRoverCargo).toHaveBeenCalledOnce();
    expect(game.openShipMenu).not.toHaveBeenCalled();
  });
  it('pauses hyperspace movement with Enter and lets arrows select commands', () => {
    const publish = vi.spyOn(eventManager, 'publish').mockImplementation(() => undefined);
    try {
      const moving = createTravelHarness('hyperspace', 'MOVE_RIGHT');
      expect(moving._handleTravelCommandInput()).toBe(false);
      moving._handleMovementInput();
      expect(publish).toHaveBeenCalledWith(
        GameEvents.MOVE_REQUESTED,
        expect.objectContaining({ context: 'hyperspace', dx: 1 })
      );

      const paused = createTravelHarness('hyperspace', 'ENTER_SYSTEM');
      expect(paused._handleTravelCommandInput()).toBe(true);
      expect(paused.travelCommandMoving).toBe(false);

      paused.inputManager.wasActionJustPressed = (action: string) => action === 'MOVE_RIGHT';
      expect(paused._handleTravelCommandInput()).toBe(true);
      expect(paused.travelCommandSelection).toBe(1);
    } finally {
      publish.mockRestore();
    }
  });

  it('uses Tab for focus without entering a system', () => {
    const game = createTravelHarness('hyperspace', 'CYCLE_TARGET');
    game.getCurrentAvailableActions = () => [
      { id: 'enter-system', label: 'Enter System', action: 'ENTER_SYSTEM', key: 'Enter', enabled: true },
    ];
    game.executeCommandBarAction = vi.fn();

    expect(game._handleTravelCommandInput()).toBe(true);

    expect(game.executeCommandBarAction).not.toHaveBeenCalled();
    expect(game.travelCommandMoving).toBe(false);
  });

  it('uses Enter once for an available contact, and Tab only cycles local targets', () => {
    const game = createTravelHarness('system', 'ENTER_SYSTEM');
    game.getCurrentAvailableActions = () => [
      { id: 'land-dock', action: 'ACTIVATE_LAND_LIFTOFF', enabled: true },
    ];
    game.executeCommandBarAction = vi.fn();
    game._cycleTarget = vi.fn();
    game._handleTravelCommandInput();
    expect(game.executeCommandBarAction).toHaveBeenCalledWith('ACTIVATE_LAND_LIFTOFF');
    game.inputManager.wasActionJustPressed = (action: string) => action === 'CYCLE_TARGET';
    game._handleTravelCommandInput();
    expect(game._cycleTarget).toHaveBeenCalledOnce();
    expect(game.executeCommandBarAction).toHaveBeenCalledOnce();
  });

  it.each(['SCAN_SYSTEM_OBJECT', 'TARGET_MENU', 'HELP', 'APPROACH_TARGET'])(
    'does not swallow %s while paused',
    (action) => {
      const game = createTravelHarness('system', action);
      game.travelCommandMoving = false;
      expect(game._handleTravelCommandInput()).toBe(false);
      expect(game.travelCommandMoving).toBe(false);
    }
  );

  it('selects the green travel command in displayed order', () => {
    const game = createTravelHarness('hyperspace', 'PRIMARY_ACTION');
    game.getCurrentAvailableActions = () => [
      { id: 'enter-system', label: 'Enter System', action: 'ENTER_SYSTEM', key: 'Enter', enabled: true },
    ];
    game.executeCommandBarAction = vi.fn();

    expect(game._handleTravelCommandInput()).toBe(true);
    expect(game.travelCommandMoving).toBe(false);
    expect(game.getSelectedTravelCommandId()).toBe('enter-system');

    game.inputManager.wasActionJustPressed = (action: string) => action === 'ENTER_SYSTEM';
    expect(game._handleTravelCommandInput()).toBe(true);
    expect(game.executeCommandBarAction).toHaveBeenCalledWith('ENTER_SYSTEM');
  });

  it('does not highlight a travel command while movement is engaged', () => {
    const game = createTravelHarness('hyperspace', 'NONE');
    game.getCurrentAvailableActions = () => [
      { id: 'enter-system', label: 'Enter System', action: 'ENTER_SYSTEM', key: 'Enter', enabled: true },
    ];

    const moving = game.createHyperspaceCommandBar(game.getCurrentAvailableActions());
    expect(moving.selectedButtonId).toBeUndefined();

    game.travelCommandMoving = false;
    game.travelCommandSelection = 0;
    const selecting = game.createHyperspaceCommandBar(game.getCurrentAvailableActions());
    expect(selecting.selectedButtonId).toBe('enter-system');
  });

  it('does not highlight a surface command while the rover is moving', () => {
    const game = Object.assign(createTravelHarness('system', 'NONE'), {
      stateManager: { state: 'planet', currentPlanet: { name: 'Dust' } },
      cargoSystem: { getTotalUnits: () => 0 },
      roverMenuSelection: 0,
      isAtParkedShip: () => false,
    });
    game.player.terrainVehicle.deployed = true;
    game.player.terrainVehicle.moving = true;

    const moving = game.createSurfaceCommandBar();
    expect(moving.selectedButtonId).toBeUndefined();

    game.player.terrainVehicle.moving = false;
    const selecting = game.createSurfaceCommandBar();
    expect(selecting.selectedButtonId).toBe('map');
  });

  it.each(['MOVE_LEFT', 'MOVE_RIGHT', 'MOVE_UP', 'MOVE_DOWN'])(
    'selects and activates every visible surface command, wrapping with %s',
    (direction) => {
      const game = createSurfaceHarness();
      const commands = enabledSurfaceButtons(game.createSurfaceCommandBar());
      expect(commands.map((button) => button.id)).toEqual([
        'map',
        'move',
        'cargo',
        'operations',
        'mine',
        'scan',
        'icon',
        'communications',
        'life',
        'missions',
        'science',
      ]);
      game.executeCommandBarAction = vi.fn();
      const step = direction === 'MOVE_LEFT' || direction === 'MOVE_UP' ? -1 : 1;
      for (let index = 0; index < commands.length; index++) {
        const expected = commands[(index * step + commands.length) % commands.length];
        expect(game.createSurfaceCommandBar().selectedButtonId).toBe(expected.id);
        game.inputManager.wasActionJustPressed = (action: string) => action === 'ENTER_SYSTEM';
        expect(game._handleSurfaceVehicleInput()).toBe(true);
        expect(game.executeCommandBarAction).toHaveBeenLastCalledWith(expected.action);
        game.inputManager.wasActionJustPressed = (action: string) => action === direction;
        expect(game._handleSurfaceVehicleInput()).toBe(true);
      }
      expect(game.createSurfaceCommandBar().selectedButtonId).toBe(commands[0].id);
    }
  );

  it('starts the surface scanner when Scan is selected with Right and activated with Enter', () => {
    const game = createSurfaceHarness();
    game.addSurfaceNotification = vi.fn();
    game.inputManager.wasActionJustPressed = (action: string) => action === 'MOVE_RIGHT';
    for (let index = 0; index < 5; index++) game._handleSurfaceVehicleInput();
    expect(game.createSurfaceCommandBar().selectedButtonId).toBe('scan');
    game.inputManager.wasActionJustPressed = (action: string) => action === 'ENTER_SYSTEM';
    game._handleSurfaceVehicleInput();
    expect(game.surfaceScanCursor).toEqual({ dx: 0, dy: 0 });
    expect(game.player.terrainVehicle.moving).toBe(false);
    expect(game.createSurfaceCommandBar().selectedButtonId).toBeUndefined();
  });

  it('keeps the initial surface notice in telemetry instead of floating over its log', () => {
    const game = createSurfaceHarness();
    game.tutorialHintsShown = new Set();
    game._emitContextualHint('planet');
    expect(game.surfaceNotifications).toContain('Surface operations online.');
    expect(game.terminalOverlay.addMessage).not.toHaveBeenCalled();
    expect(game.terminalOverlay.clear).toHaveBeenCalledOnce();
    expect(game.astrometricOverlay.clear).toHaveBeenCalledOnce();
    game._emitContextualHint('planet');
    expect(game.surfaceNotifications).toEqual(['Surface operations online.']);
  });

  it('skips an empty-fuel Move button but still reaches Scan and Comms', () => {
    const game = createSurfaceHarness();
    game.player.terrainVehicle.fuel = 0;
    expect(
      game.createSurfaceCommandBar().buttons.find((button: CommandBarButton) => button.id === 'move')?.enabled
    ).toBe(false);
    game.inputManager.wasActionJustPressed = (action: string) => action === 'MOVE_RIGHT';
    const visited: string[] = [];
    for (let index = 0; index < 10; index++) {
      visited.push(game.createSurfaceCommandBar().selectedButtonId);
      game._handleSurfaceVehicleInput();
    }
    expect(new Set(visited).size).toBe(10);
    expect(visited).not.toContain('move');
    expect(visited).toContain('scan');
    expect(visited).toContain('communications');
    expect(game.createSurfaceCommandBar().selectedButtonId).toBe('map');
  });

  it('includes situational Embark and Repair in selection, then clamps when leaving the ship', () => {
    const game = createSurfaceHarness();
    game.isAtParkedShip = () => true;
    game.player.terrainVehicle.integrity = 80;
    expect(game.createSurfaceCommandBar().selectedButtonId).toBe('embark');
    game.inputManager.wasActionJustPressed = (action: string) => action === 'MOVE_LEFT';
    game._handleSurfaceVehicleInput();
    expect(game.createSurfaceCommandBar().selectedButtonId).toBe('repair');
    game.repairRover = vi.fn();
    game.inputManager.wasActionJustPressed = (action: string) => action === 'ENTER_SYSTEM';
    game._handleSurfaceVehicleInput();
    expect(game.repairRover).toHaveBeenCalledOnce();
    game.isAtParkedShip = () => false;
    expect(game.createSurfaceCommandBar().selectedButtonId).toBe('science');
    expect(enabledSurfaceButtons(game.createSurfaceCommandBar()).map((button) => button.id)).not.toContain(
      'repair'
    );
  });

  it('opens the target menu from the planetary command bar action', () => {
    const game = createTravelHarness('system', 'NONE');
    game.openTargetMenu = vi.fn();

    game.executeCommandBarAction('TARGET_MENU');

    expect(game.openTargetMenu).toHaveBeenCalledOnce();
  });

  it('does not scan a stale selected planet outside close scan range', () => {
    const game = createTravelHarness('system', 'NONE');
    const planet = createPlanetTarget();
    game.getSelectedTarget = () => planet;
    game.getScannableNavigationTarget = () => planet;
    game.isTargetWithinScanRange = () => false;
    game.activeMissions = {};
    game.completedMissionIds = new Set();
    game.completeMissionsForScan = vi.fn();

    expect(game.scanLocalOrSelectedSystemTargetIfAvailable()).toBe(false);

    expect(planet.scan).not.toHaveBeenCalled();
    expect(game.terminalOverlay.addMessageLines).not.toHaveBeenCalled();
  });

  it('uses the observe reticle to scan the body under the cursor', () => {
    const game = createTravelHarness('system', 'NONE');
    const planet = createPlanetTarget('Center I');
    game.renderer = { getGridCols: () => 81, getGridRows: () => 41 };
    game.zoomLevels = [1];
    game.currentZoomLevelIndex = 0;
    game.player.position.systemX = 0;
    game.player.position.systemY = 0;
    planet.systemX = 0;
    planet.systemY = 0;
    game.getNavigationTargets = () => [planet];
    game.getScannableNavigationTarget = () => planet;
    game.selectNavigationTarget = vi.fn();
    game._dumpScanToTerminal = vi.fn();
    game.travelObserveCursor = { mode: 'system', dx: 0, dy: 0 };

    game.confirmTravelObserveCursor();

    expect(game.selectNavigationTarget).toHaveBeenCalledWith(planet, false);
    expect(game._dumpScanToTerminal).toHaveBeenCalledWith(planet);
    expect(game.travelObserveCursor).toBeNull();
  });

  it('rejects interstellar targets beyond their source-specific sensor horizon', () => {
    const brightTarget = {
      name: 'Brightfall',
      starType: 'G2V',
      starbase: null,
      stations: [],
      starX: 0,
      starY: 0,
      systemSlot: 0,
    };
    const faintTarget = {
      name: 'Dimfall',
      starType: 'T8V',
      starbase: null,
      stations: [],
      starX: 24,
      starY: 0,
      systemSlot: 0,
    };
    const game = createTravelHarness('hyperspace', 'NONE');
    game.completeMissionsForScan = vi.fn();

    game.stateManager.peekAtSystem = () => brightTarget;
    game.systemDataGenerator.getSystemMapProperties = () => ({
      exists: true,
      starType: 'G2V',
      objectKind: 'stellar',
    });
    game.scanHyperspaceObserveCursor({ mode: 'hyperspace', dx: 1, dy: 0 });
    const brightLines = game.terminalOverlay.addMessageLines.mock.calls.at(-1)?.[0].join('\n') ?? '';

    game.stateManager.peekAtSystem = () => faintTarget;
    game.systemDataGenerator.getSystemMapProperties = () => ({
      exists: true,
      starType: 'T8V',
      objectKind: 'brown-dwarf',
    });
    game.scanHyperspaceObserveCursor({
      mode: 'hyperspace',
      dx: Math.round(24 * CONFIG.HYPERSPACE_CELL_LINEAR_SCALE),
      dy: 0,
    });
    const faintLines = game.terminalOverlay.addMessageLines.mock.calls.at(-1)?.[0].join('\n') ?? '';

    expect(brightLines).toContain('Brightfall');
    expect(brightLines).toContain('CONFIDENCE: <hl>9');
    expect(faintLines).not.toContain('Dimfall');
    expect(faintLines).toMatch(/no stable stellar or planetary-mass body at this bearing/);
  });

  it('observes a rogue planet within its wider visual horizon', () => {
    const game = createTravelHarness('hyperspace', 'NONE');
    game.stateManager.peekAtSystem = () => ({
      name: 'Rogue Mira',
      starType: null,
      starbase: null,
      stations: [],
      starX: range,
      starY: 0,
      systemSlot: 0,
    });
    game.systemDataGenerator.getDeepSpacePhenomenonProperties = () => ({
      exists: true,
      type: 'rogue-planet',
      name: 'Rogue Mira',
      char: 'o',
      colour: '#395052',
    });
    const range = Math.round(CONFIG.ROGUE_PLANET_VISIBILITY_RADIUS_CELLS * 0.9);
    game.scanHyperspaceObserveCursor({ mode: 'hyperspace', dx: range, dy: 0 });
    const lines = game.terminalOverlay.addMessageLines.mock.calls.at(-1)?.[0].join('\n') ?? '';
    expect(lines).toContain(`GRID: <hl>${range},0</hl>`);
    expect(lines).toContain('faint point-source');

    game.scanHyperspaceObserveCursor({ mode: 'hyperspace', dx: 80, dy: 0 });
    const closerLines = game.terminalOverlay.addMessageLines.mock.calls.at(-1)?.[0].join('\n') ?? '';
    expect(closerLines).toContain('planetary-mass object');
  });
});
