import { describe, expect, it, vi } from 'vitest';
import { Starbase } from '../../../entities/starbase';
import { CargoSystem } from '../../../systems/cargo_systems';
import { Game } from '../../../core/game';
import { Player } from '../../../core/player';
import { PRNG } from '../../../utils/prng';
import { Planet } from '../../../entities/planet';
import { haulSystemFixture } from '../../fixtures/heavy_haul_journeys';
import type { InfrastructureRecord } from '../../../core/heavy_haul_types';
import { InfrastructureRegistry } from '../../../core/infrastructure_registry';

/** Creates ship menu harness. */
function createShipMenuHarness(state: string = 'hyperspace'): any {
  const player = new Player();
  const cargoSystem = new CargoSystem();
  const inputState = { pressed: '' };
  return Object.assign(Object.create(Game.prototype), {
    player,
    cargoSystem,
    stateManager: {
      state,
      currentPlanet: null,
      currentSystem: null,
      currentStarbase: null,
      statusMessage: '',
      /** Simulates leaving the test starbase and records the resulting status. */
      liftOff() {
        this.state = 'system';
        this.statusMessage = 'Lifted off from test starbase.';
        return true;
      },
    },
    inputManager: {
      wasActionJustPressed: (action: string) => action === inputState.pressed,
    },
    inputState,
    renderer: {
      getCanvas: () => ({ height: 600 }),
      getCharHeightPx: () => 12,
      getGridCols: () => 100,
      getGridRows: () => 50,
    },
    popupState: 'inactive',
    targetMenuOpen: false,
    shipMenuOpen: false,
    shipMenuSection: 'main',
    shipMenuSelection: 0,
    shipMenuOffset: 0,
    shipMenuSelectionBySection: {},
    shipMenuOffsetBySection: {},
    shipMenuJettisonItemKey: null,
    currentShipCompartmentId: 'bridge',
    quantitySelector: null,
    jettisonConfirmation: null,
    roverMenuSelection: 0,
    roverCargoOpen: false,
    roverCargoSelection: 0,
    roverCargoOffset: 0,
    surfaceMapExpanded: false,
    surfaceLegendOpen: false,
    surfaceLegendSelection: 0,
    surfaceLegendOffset: 0,
    surfaceNotifications: [],
    starbaseSectionId: 'overview',
    starbaseSelectionBySection: {},
    starbaseOffsetBySection: {},
    starbaseAlert: '',
    activeMissions: {},
    currentTargetIndex: 0,
    currentTargetSignature: '',
    approachTargetSignature: null,
    statusMessage: '',
    forceFullRender: false,
    gameSeedPRNG: new PRNG('ship-menu-test'),
    _publishStatusUpdate: () => undefined,
  });
}

describe('ship menu', () => {
  it('only advertises collection at the issuing station and skips Ops headings', () => {
    const game = createShipMenuHarness('starbase');
    const station = { id: 'pier:a', name: 'A Port' };
    game.stateManager.currentStarbase = station;
    const job = {
      id: 'survey',
      type: 'survey',
      originStarbaseId: 'pier:b',
      originStarbaseName: 'B Port',
      rewardCredits: 400,
      objectives: [],
    };
    game.missionProgress.restoreSnapshot({
      activeMissions: { survey: job },
      acceptedMissionIds: ['survey'],
      readyMissionIds: ['survey'],
      completedMissionIds: [],
      missionObjectiveProgress: {},
    });
    expect(game.getSectionStatus('missions')).toContain('elsewhere');
    game.stateManager.currentStarbase = { id: 'pier:b', name: 'B Port' };
    expect(game.getSectionStatus('missions')).toBe('1 CLAIMABLE HERE');
    game.stateManager.state = 'system';
    const model = game.createShipMenuModel();
    expect(model.rows[model.selectedIndex].id).toBe('missions');
    expect(model.rows[0].skipSelection).toBe(true);
  });
  it('retains issuer navigation after automatic return without charging fuel or advancing time again', () => {
    const game = createShipMenuHarness();
    const address = { worldX: 0, worldY: 0, systemSlot: 0 };
    const port = haulSystemFixture(address).starbase!;
    const route = { systemAddress: address, stationId: port.id, stationName: port.name };
    const asset: InfrastructureRecord = {
      assetId: 'haul-installation:finished',
      sourceMissionId: 'finished',
      kind: 'automated-depot',
      systemAddress: { worldX: 50, worldY: 10, systemSlot: 0 },
      systemName: 'Frontier',
      orbit: { host: { kind: 'barycentric' }, radiusM: 2e11, angleRad: 0 },
      commissionedAtSeconds: 100,
      lastAppliedBulkSeconds: 0,
      commissioningFuelRemainingUnits: 500,
      homeboundRoute: route,
      homeboundReceipt: {
        operationId: 'haul-installation:finished:return',
        departureSeconds: 100,
        arrivalSeconds: 160,
        durationSeconds: 60,
        fuelConsumedUnits: 10,
      },
    };
    game._infrastructureRegistry = new InfrastructureRegistry();
    game._infrastructureRegistry.restore([asset]);
    game.shipMenuOpen = true;
    game.inputManager.clearState = vi.fn();
    game.terminalOverlay = { clear: vi.fn() };
    game.astrometricOverlay = { clear: vi.fn() };
    game.gameClockElapsedSeconds = 100;
    const fuel = game.player.resources.fuel;
    const position = structuredClone(game.player.position);
    const row = game.createShipMenuModel().rows.find((entry: any) => entry.id === 'homebound');
    expect(row.disabled).toBe(false);
    expect(row.cells[1]).toBe(port.name);
    game.activateShipMenuSelection(row);
    let model = game.terminalDialog.createModel(100, 50);
    expect(model.kind).toBe('confirmation');
    game.finishTerminalDialog(game.terminalDialog.action('DIALOG_NO', model));
    expect(game.shipMenuOpen).toBe(true);
    expect(game._observatoryService?.snapshot.destination).toBeUndefined();
    game.activateShipMenuSelection(row);
    model = game.terminalDialog.createModel(100, 50);
    game.finishTerminalDialog(game.terminalDialog.action('DIALOG_YES', model));
    expect(game.observatoryService.snapshot.destination).toEqual({
      ...address,
      name: port.name,
      kind: 'system',
    });
    expect(game.shipMenuOpen).toBe(false);
    expect(game.player.resources.fuel).toBe(fuel);
    expect(game.player.position).toEqual(position);
    expect(game.gameClockElapsedSeconds).toBe(100);

    game.stateManager.state = 'system';
    game.stateManager.currentSystem = haulSystemFixture(address);
    game.shipMenuOpen = true;
    game.navigateHomeboundRoute(route);
    expect(game.currentTargetSignature).toBe(`starbase:${port.id}`);
    expect(game.approachTargetSignature).toBe(`starbase:${port.id}`);
    expect(game.shipMenuOpen).toBe(false);
  });

  it('explains delivered depot commissioning in the port overview and keeps services accessible', () => {
    const game = createShipMenuHarness('starbase');
    const station = new Starbase(
      'delivered',
      new PRNG('ship-menu-test'),
      'Frontier',
      'automated-depot',
      null,
      undefined,
      {
        id: 'haul-installation:delivered',
        name: 'Frontier Logistics Depot',
        orbit: { host: { kind: 'barycentric' }, radiusM: 2e11, angleRad: 0 },
      }
    );
    game.stateManager.currentStarbase = station;
    const rows = game.getStarbaseRows(station, 'overview');
    expect(rows[0].detail).toContain('supplies are finite');
    expect(rows[0].cellTones).toContain('amber');
    expect(rows.map((row: any) => row.id)).toEqual(expect.arrayContaining(['buy', 'sell', 'services']));
    expect(rows.map((row: any) => row.id)).not.toContain('crew');
  });

  it('shows the operations menu without the explanatory subtitle', () => {
    const model = createShipMenuHarness().createShipMenuModel();
    expect(model.title).toBe('Ship Operations');
    expect(model.subtitle).toBeUndefined();
    expect(model.rows.map((row: any) => row.id)).toEqual(
      expect.arrayContaining(['cargo', 'crew', 'status', 'missions'])
    );
    expect(model.footer).toEqual(['Up/Down select  Enter/Right open  Esc/Left close']);
  });

  it('is available in travel and surface states but not over active menus', () => {
    const game = createShipMenuHarness('hyperspace');

    expect(game.canOpenShipMenu()).toBe(true);
    game.stateManager.state = 'system';
    expect(game.canOpenShipMenu()).toBe(true);
    game.stateManager.state = 'planet';
    expect(game.canOpenShipMenu()).toBe(true);
    game.stateManager.state = 'orbit';
    expect(game.canOpenShipMenu()).toBe(false);
    game.stateManager.state = 'starbase';
    expect(game.canOpenShipMenu()).toBe(false);
    game.stateManager.state = 'hyperspace';
    game.targetMenuOpen = true;
    expect(game.canOpenShipMenu()).toBe(false);
  });

  it('jettisons confirmed cargo amounts through the confirmation menu', () => {
    const game = createShipMenuHarness();
    game.cargoSystem.addItem(game.player.cargoHold, 'IRON', 7);
    game.shipMenuJettisonItemKey = 'IRON';

    game.activateJettisonSelection({ id: 'all', cells: [] });

    expect(game.player.cargoHold.items.IRON).toBeUndefined();
    expect(game.shipMenuSection).toBe('cargo');
    expect(game.statusMessage).toContain('Jettisoned 7');
  });

  it('requires a yes/no confirmation after selecting a jettison quantity', () => {
    const game = createShipMenuHarness();
    game.cargoSystem.addItem(game.player.cargoHold, 'IRON', 7);

    game.openJettisonQuantitySelector('IRON');
    expect(game.quantitySelector.unitLabel).toBe('m^3');
    game.quantitySelector.value = 3;
    game.confirmQuantitySelector();

    expect(game.player.cargoHold.items.IRON).toBe(7);
    expect(game.jettisonConfirmation).toMatchObject({ itemKey: 'IRON', amount: 3, selectedIndex: 1 });
    const model = game.createJettisonConfirmationModel();
    expect(model.subtitle).toContain('3 m^3');
    expect(model.rows.map((row: any) => row.id)).toEqual(['yes', 'no']);
  });

  it('formats cargo, crew, and ship status as readable instrument panels', () => {
    const game = createShipMenuHarness();
    game.cargoSystem.addItem(game.player.cargoHold, 'IRON', 25);
    game.cargoSystem.addItem(game.player.cargoHold, 'DEUTERIUM', 0.3);

    game.shipMenuSection = 'cargo';
    const cargo = game.createShipMenuModel();
    expect(cargo.columns).toEqual(['BAY / CARGO', 'QTY', 'VALUE', 'LOAD / ACTION']);
    expect(cargo.rows[0].cells[3]).toContain('[');
    expect(cargo.rows[0].detail).toContain('m^3 free');
    expect(cargo.rows[0].cellTones).toEqual(expect.arrayContaining(['cyan', 'bright']));
    expect(cargo.rows.some((row: any) => row.cells[3].includes('Enter to arm ejector'))).toBe(true);
    expect(cargo.rows.some((row: any) => row.cellTones?.includes('amber'))).toBe(true);
    const deuterium = cargo.rows.find((row: any) => row.id === 'cargo:DEUTERIUM');
    expect(deuterium.cells[1]).toBe('0.3');
    expect(deuterium.cells[2]).toMatch(/^\d+\.\d$/);
    expect(deuterium.detail).toMatch(/Estimated lot value \d+\.\d Cr/);

    game.shipMenuSection = 'crew';
    const crew = game.createShipMenuModel();
    expect(crew.rows[0].cells[2]).toMatch(/green|wounded|Uncrewed/);
    expect(crew.rows[0].cellTones).toEqual(expect.arrayContaining(['cyan', 'green']));
    expect(crew.rows[1].cells[3]).toContain('XP');
    expect(crew.rows[1].cellTones).toEqual(expect.arrayContaining(['bright', 'cyan']));

    game.shipMenuSection = 'status';
    const status = game.createShipMenuModel();
    expect(status.columns).toEqual(['VESSEL DIAGRAM', 'READOUT']);
    expect(status.rows).toEqual([]);
    expect(status.dashboard).toBeDefined();
    const dashboardText = status
      .dashboard!.map((line: any) => line.segments.map((segment: any) => segment.text).join(''))
      .join('\n');
    const dashboardTones = status.dashboard!.flatMap((line: any) =>
      line.segments.map((segment: any) => segment.tone)
    );
    expect(status.footer).toEqual(['Esc/Left back']);
    expect(dashboardText).toContain('┌');
    expect(dashboardText).toContain('BRIDGE');
    expect(dashboardText).toContain('COMMAND');
    expect(dashboardText).toContain('NAV');
    expect(dashboardText).toContain('COMMS');
    expect(dashboardText).toContain('DRIVE TRUNK');
    expect(dashboardText).toContain('D/He3');
    expect(dashboardText).toContain('PAYLOAD SPINE');
    expect(dashboardText).toContain('CARGO');
    expect(dashboardText).toContain('MISSILE BAY');
    expect(dashboardText).toContain('LANDING');
    expect(dashboardText).toContain('Nav/Astro');
    expect(dashboardText).not.toContain('╭');
    expect(dashboardTones).toEqual(expect.arrayContaining(['cyan', 'green', 'amber', 'bright']));
  });

  it('skips cargo manifest heading rows during ship menu navigation', () => {
    const game = createShipMenuHarness();
    game.cargoSystem.addItem(game.player.cargoHold, 'IRON', 25);
    game.shipMenuSection = 'cargo';

    let model = game.createShipMenuModel();
    expect(model.rows[1]).toMatchObject({ id: 'ship-heading', skipSelection: true });
    expect(model.rows[3]).toMatchObject({ id: 'rover-heading', skipSelection: true });
    expect(model.rows[1].cellTones).toEqual(expect.arrayContaining(['muted', 'cyan']));
    expect(model.rows[3].cellTones).toEqual(expect.arrayContaining(['muted', 'cyan']));

    game.shipMenuSelection = 0;
    game.moveShipMenuSelection(1, model.rows, model.visibleRowCount);
    expect(model.rows[game.shipMenuSelection].id).toBe('cargo:IRON');

    game.moveShipMenuSelection(1, model.rows, model.visibleRowCount);
    expect(model.rows[game.shipMenuSelection].id).toBe('rover:rover:empty');

    model = game.createShipMenuModel();
    game.moveShipMenuSelection(-1, model.rows, model.visibleRowCount);
    expect(model.rows[game.shipMenuSelection].id).toBe('cargo:IRON');
  });

  it('formats the starbase shipyard as a refit screen with superstructure slots and orders', () => {
    const game = createShipMenuHarness('starbase');
    const starbase = new Starbase('Quiet Dock', new PRNG('shipyard-screen'), 'Regression');
    game.stateManager.currentStarbase = starbase;
    game.starbaseSectionId = 'shipyard';

    const model = game.createCurrentStarbaseScreen();
    expect(model.subtitle).toContain('Superstructure slots');
    expect(model.columns).toEqual(['BAY', 'QUOTE', 'ETA', 'WORK ORDER']);
    expect(model.rows.find((row: any) => row.id === 'refit:yard')?.cells[3]).toContain('repairs');
    expect(model.rows.find((row: any) => row.id === 'refit:frame')?.cells[3]).toContain('fitted load');
    expect(model.rows.find((row: any) => row.id === 'refit:damage')?.cells[3]).toContain('hull');
    expect(model.rows.find((row: any) => row.id === 'refit:cargo')?.cells[3]).toContain('100 m^3 capacity');
    expect(model.rows.find((row: any) => row.id === 'refit:special')?.detail).toContain(
      'Future mission labs'
    );
    expect(model.rows.some((row: any) => row.id === 'shipyard:repair')).toBe(true);
    expect(model.rows.some((row: any) => row.id === 'shipyard:cargo-pod')).toBe(true);
    expect(model.rows.some((row: any) => row.id === 'shipyard:shield:1')).toBe(true);
  });

  it('keeps root ship and starbase summaries beneath two-column selectors', () => {
    const game = createShipMenuHarness();

    const ship = game.createShipMenuModel();
    expect(ship.columns).toEqual(['SECTION', 'STATUS']);
    expect(ship.detailLineCount).toBe(2);
    expect(ship.rows.every((row: any) => row.cells.length === 2)).toBe(true);
    expect(ship.rows.find((row: any) => row.id === 'cargo')?.detail).toContain('Ship hold');

    game.stateManager.state = 'starbase';
    game.stateManager.currentStarbase = { name: 'Quiet Dock' };
    const starbase = game.createCurrentStarbaseScreen();
    expect(starbase.columns).toEqual(['PORT SECTION', 'STATUS']);
    expect(starbase.detailLineCount).toBe(2);
    expect(starbase.rows.every((row: any) => row.cells.length === 2)).toBe(true);
    expect(starbase.rows.find((row: any) => row.id === 'buy')?.detail).toContain('Enter opens Buy');
  });

  it('returns from ship operation child menus to the parent row that opened them', () => {
    const game = createShipMenuHarness();
    game.shipMenuOpen = true;
    const main = game.createShipMenuModel();
    const cargoIndex = main.rows.findIndex((row: any) => row.id === 'cargo');
    game.shipMenuSelection = cargoIndex;

    game.activateShipMenuSelection(main.rows[cargoIndex]);
    expect(game.shipMenuSection).toBe('cargo');

    game.inputState.pressed = 'QUIT';
    game._handleShipMenuInput();
    const restored = game.createShipMenuModel();

    expect(game.shipMenuSection).toBe('main');
    expect(restored.rows[game.shipMenuSelection].id).toBe('cargo');
  });

  it('backs out to Overview on Escape and requires deliberate departure with L', () => {
    const game = createShipMenuHarness('starbase');
    game.stateManager.currentStarbase = { name: 'Quiet Dock' };
    game.starbaseSectionId = 'buy';
    game.inputState.pressed = 'QUIT';

    const handled = game._handleStarbaseTradeInput();
    expect(handled).toBe(true);
    expect(game.starbaseSectionId).toBe('overview');
    game._handleStarbaseTradeInput();
    expect(game.stateManager.state).toBe('starbase');
    game.inputState.pressed = 'ACTIVATE_LAND_LIFTOFF';
    expect(game._handleStarbaseTradeInput()).toBe(true);
    expect(game.stateManager.state).toBe('system');
    expect(game.statusMessage).toContain('Lifted off');
  });

  it('shows rover cargo under its own manifest heading and transfers what fits when docking', () => {
    const game = createShipMenuHarness('planet');
    game.player.cargoHold.capacity = 5;
    game.player.terrainVehicle.shipSurfaceX = 0;
    game.player.terrainVehicle.shipSurfaceY = 0;
    game.cargoSystem.addItem(game.player.cargoHold, 'COPPER', 4);
    game.cargoSystem.addItem(game.player.terrainVehicle.cargoHold, 'IRON', 4);
    game.player.terrainVehicle.deployed = true;

    game.shipMenuSection = 'cargo';
    const cargo = game.createShipMenuModel();
    expect(cargo.rows.some((row: any) => row.id === 'rover-heading')).toBe(true);
    expect(cargo.rows.some((row: any) => String(row.cells[0]).includes('Rover Iron'))).toBe(true);

    game.dockTerrainVehicle();

    expect(game.player.cargoHold.items.IRON).toBe(1);
    expect(game.player.terrainVehicle.cargoHold.items.IRON).toBe(3);
    expect(game.player.terrainVehicle.deployed).toBe(false);
    expect(game.statusMessage).toContain('remains aboard rover');
  });

  it('offers terrain vehicle deployment from ship operations only while planetside', () => {
    const game = createShipMenuHarness('planet');

    const main = game.createShipMenuModel();
    expect(main.rows.some((row: any) => row.id === 'rover')).toBe(true);

    game.shipMenuSection = 'rover';
    const rover = game.createShipMenuModel();
    expect(rover.title).toBe('Terrain Vehicle');
    expect(rover.rows[0].id).toBe('rover:deploy');

    game.activateShipMenuSelection(rover.rows[0]);
    expect(game.player.terrainVehicle.deployed).toBe(true);
    expect(game.player.terrainVehicle.fuel).toBe(game.player.terrainVehicle.maxFuel);
    expect(game.shipMenuOpen).toBe(false);
    expect(game.createSurfaceCommandBar().selectedButtonId).toBe('map');
  });

  it('requires returning to the parked ship before embarking', () => {
    const game = createShipMenuHarness('planet');
    game.player.terrainVehicle.deployed = true;
    game.player.terrainVehicle.shipSurfaceX = 4;
    game.player.terrainVehicle.shipSurfaceY = 4;
    game.player.position.surfaceX = 8;
    game.player.position.surfaceY = 4;

    game.dockTerrainVehicle();
    expect(game.player.terrainVehicle.deployed).toBe(true);
    expect(game.statusMessage).toContain('parked ship');

    game.player.position.surfaceX = 4;
    game.dockTerrainVehicle();
    expect(game.player.terrainVehicle.deployed).toBe(false);
    expect(game.shipMenuOpen).toBe(true);
    expect(game.shipMenuSection).toBe('main');
    expect(game.createShipMenuModel().rows[game.shipMenuSelection].id).toBe('rover');
    expect(game.statusMessage).toContain('Embarked');
  });

  it('opens planet landing operations at Terrain Vehicle and exposes root launch', () => {
    const game = createShipMenuHarness('planet');
    game.player.terrainVehicle.shipSurfaceX = 0;
    game.player.terrainVehicle.shipSurfaceY = 0;
    game.player.position.surfaceX = 0;
    game.player.position.surfaceY = 0;

    game.openSurfaceLandingOperationsMenu();
    const main = game.createShipMenuModel();

    expect(game.shipMenuOpen).toBe(true);
    expect(main.rows[game.shipMenuSelection].id).toBe('rover');
    expect(main.rows.find((row: any) => row.id === 'launch')).toMatchObject({ disabled: false });
  });

  it.each(['main', 'rover', 'hotkey'])(
    'auto-embarks at the ship before launching through %s, keeping overflow aboard',
    (route) => {
      const game = createShipMenuHarness('planet');
      const rover = game.player.terrainVehicle;
      rover.shipSurfaceX = game.player.position.surfaceX = 4;
      rover.shipSurfaceY = game.player.position.surfaceY = 7;
      rover.deployed = true;
      rover.moving = true;
      game.player.cargoHold.capacity = 5;
      game.cargoSystem.addItem(game.player.cargoHold, 'COPPER', 4);
      game.cargoSystem.addItem(rover.cargoHold, 'IRON', 4);
      const launch = vi.fn(() => {
        expect(rover.deployed).toBe(false);
        expect(rover.moving).toBe(false);
        expect(rover.onFoot).toBe(false);
        expect(game.player.cargoHold.items.IRON).toBe(1);
        expect(rover.cargoHold.items.IRON).toBe(3);
        game.stateManager.state = 'orbit';
        game.stateManager.statusMessage = 'Launched to orbit of Test Planet.';
        return true;
      });
      game.stateManager.launchFromSurfaceToOrbit = launch;
      game.shipMenuOpen = true;
      game.shipMenuSection = route === 'rover' ? 'rover' : 'main';
      const row = game
        .createShipMenuModel()
        .rows.find((item: any) => item.id === (route === 'rover' ? 'rover:launch' : 'launch'));
      expect(row.disabled).toBe(false);
      expect(row.cells[1]).toBe('auto-embark');
      if (route === 'hotkey') {
        game.inputState.pressed = 'ACTIVATE_LAND_LIFTOFF';
        expect(game._handleShipMenuInput()).toBe(true);
      } else game.activateShipMenuSelection(row);
      expect(launch).toHaveBeenCalledOnce();
      expect(game.stateManager.state).toBe('orbit');
      expect(game.shipMenuOpen).toBe(false);
      expect(game.shipMenuSection).toBe('main');
      expect(game.statusMessage).toContain('Terrain vehicle auto-embarked.');
      expect(game.statusMessage).toContain('Launched to orbit');
      expect(game.player.cargoHold.items.COPPER).toBe(4);
      expect(
        game.cargoSystem.getTotalUnits(game.player.cargoHold) +
          game.cargoSystem.getTotalUnits(rover.cargoHold)
      ).toBe(8);
    }
  );

  it('refuses launch away from the ship without embarking or transferring cargo', () => {
    const game = createShipMenuHarness('planet');
    const rover = game.player.terrainVehicle;
    rover.shipSurfaceX = 4;
    rover.shipSurfaceY = game.player.position.surfaceY = 7;
    game.player.position.surfaceX = 5;
    rover.deployed = true;
    game.cargoSystem.addItem(rover.cargoHold, 'IRON', 4);
    const before = structuredClone(rover);
    game.stateManager.launchFromSurfaceToOrbit = vi.fn();
    const rootLaunch = game.createShipMenuModel().rows.find((row: any) => row.id === 'launch');
    expect(rootLaunch.disabled).toBe(true);
    game.shipMenuSection = 'rover';
    const vehicleLaunch = game.createShipMenuModel().rows.find((row: any) => row.id === 'rover:launch');
    expect(vehicleLaunch.disabled).toBe(true);
    game.launchFromParkedShip();
    expect(game.stateManager.launchFromSurfaceToOrbit).not.toHaveBeenCalled();
    expect(game.stateManager.state).toBe('planet');
    expect(rover).toEqual(before);
    expect(game.player.cargoHold.items).toEqual({});
    expect(game.statusMessage).toContain('parked ship');
  });

  it('keeps landed ship operations open while embarked planetside', () => {
    const game = createShipMenuHarness('planet');
    game.shipMenuOpen = true;
    game.shipMenuSection = 'main';
    game.player.terrainVehicle.deployed = false;

    game.inputState.pressed = 'QUIT';
    game._handleShipMenuInput();

    expect(game.shipMenuOpen).toBe(true);
    expect(game.statusMessage).toContain('disembark');

    game.player.terrainVehicle.deployed = true;
    game.inputState.pressed = 'QUIT';
    game._handleShipMenuInput();

    expect(game.shipMenuOpen).toBe(false);
  });

  it('uses a local extraction selector before mining when multiple deposits are reachable', () => {
    const game = createShipMenuHarness('planet');
    game.stateManager.currentPlanet = {
      surfaceElementMap: [
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
      ],
    };
    game.player.position.surfaceX = 1;
    game.player.position.surfaceY = 1;
    game.player.terrainVehicle.deployed = true;

    game.openSurfaceExtractionSelector('mine', [
      { canMine: true, elementKey: 'IRON', elementName: 'Iron', maxAmount: 1.2, x: 1, y: 1 },
      { canMine: true, elementKey: 'DEUTERIUM', elementName: 'Deuterium', maxAmount: 0.7, x: 2, y: 1 },
    ]);

    game.inputState.pressed = 'MOVE_DOWN';
    game._handleSurfaceExtractionSelectorInput();
    game.inputState.pressed = 'ENTER_SYSTEM';
    game._handleSurfaceExtractionSelectorInput();

    expect(game.surfaceExtractionSelector).toBeNull();
    expect(game.quantitySelector.context).toMatchObject({ type: 'mine', x: 2, y: 1 });
    expect(game.quantitySelector.subject).toContain('East');
  });

  it('creates a scrollable surface icon legend model', () => {
    const game = createShipMenuHarness('planet');

    const model = game.createSurfaceLegendModel();

    expect(model.title).toBe('Surface Icon Legend');
    expect(model.rows.map((row: any) => row.id)).toEqual(
      expect.arrayContaining(['ship', 'resource', 'scanner'])
    );
    expect(model.footer[0]).toContain('PageUp/PageDown');
  });

  it('opens rover-only cargo and drops selected cargo on the surface', () => {
    const game = createShipMenuHarness('planet');
    game.cargoSystem.addItem(game.player.cargoHold, 'COPPER', 4);
    game.cargoSystem.addItem(game.player.terrainVehicle.cargoHold, 'IRON', 3);

    game.openRoverCargo();
    const model = game.createRoverCargoModel();
    expect(model.rows.map((row: any) => row.id)).toEqual(['IRON']);

    game.dropSelectedRoverCargo(model.rows[0]);
    expect(game.player.terrainVehicle.cargoHold.items.IRON).toBeUndefined();
    expect(game.player.cargoHold.items.COPPER).toBe(4);
    expect(game.statusMessage).toContain('Dropped 3');
  });

  it('buys D/He3 fuel mix as separate cargo canisters', () => {
    const game = createShipMenuHarness('starbase');
    game.stateManager.currentStarbase = { name: 'Fuel Dock' };
    game.player.resources.credits = 1000;

    const message = game.buyDepotItem('FUSION_FUEL_MIX', 10);

    expect(message).toContain('Helium-3');
    expect(game.player.cargoHold.items.HELIUM_3).toBe(5);
    expect(game.player.cargoHold.items.DEUTERIUM_PELLETS).toBe(5);
    expect(game.player.cargoHold.items.FUSION_FUEL_MIX).toBeUndefined();
  });

  it('lists mined elements for sale even when the station did not originally stock them', () => {
    const game = createShipMenuHarness('starbase');
    const starbase = { name: 'Fuel Dock' };
    game.stateManager.currentStarbase = starbase;
    game.cargoSystem.addItem(game.player.cargoHold, 'IRON', 3);

    const rows = game.getStarbaseRows(starbase, 'sell');
    const iron = rows.find((row: any) => row.id === 'IRON');

    expect(iron).toBeDefined();
    expect(iron.cells[0]).toBe('Iron');
    expect(Number(iron.cells[2])).toBeGreaterThan(0);
    expect(iron.disabled).not.toBe(true);
  });

  it('loads carried helium-3 and deuterium into the reactor when refuelling', () => {
    const game = createShipMenuHarness('starbase');
    game.stateManager.currentStarbase = { name: 'Fuel Dock' };
    game.player.resources.fuel = game.player.resources.maxFuel - 80;
    game.player.resources.credits = 0;
    game.cargoSystem.addItem(game.player.cargoHold, 'HELIUM_3', 2);
    game.cargoSystem.addItem(game.player.cargoHold, 'DEUTERIUM', 1);
    game.cargoSystem.addItem(game.player.cargoHold, 'DEUTERIUM_PELLETS', 1);

    game._handleRefuelRequest();

    expect(game.player.resources.fuel).toBe(game.player.resources.maxFuel);
    expect(game.player.cargoHold.items.HELIUM_3).toBeUndefined();
    expect(game.player.cargoHold.items.DEUTERIUM).toBeUndefined();
    expect(game.player.cargoHold.items.DEUTERIUM_PELLETS).toBeUndefined();
    expect(game.statusMessage).toContain('Tank full');
  });

  it('treats the ship as compartments and crewed stations', () => {
    const game = createShipMenuHarness();

    const main = game.createShipMenuModel();
    expect(main.rows.map((row: any) => row.id)).toEqual(
      expect.arrayContaining(['deck', 'stations', 'cargo', 'crew', 'status', 'log', 'missions'])
    );

    game.shipMenuSection = 'deck';
    const deck = game.createShipMenuModel();
    expect(deck.columns).toEqual(['DECK', 'COMPARTMENT', 'WATCH', 'STATE', 'READOUT']);
    expect(deck.rows.some((row: any) => row.id === 'deck:engineering')).toBe(true);

    game.activateShipMenuSelection(deck.rows.find((row: any) => row.id === 'deck:engineering'));
    expect(game.currentShipCompartmentId).toBe('engineering');
    expect(game.statusMessage).toContain('Engineering Trunk');

    game.shipMenuSection = 'stations';
    const stations = game.createShipMenuModel();
    expect(stations.columns).toEqual(['STATION', 'SKILL', 'BEST', 'STATE', 'READOUT']);
    expect(stations.rows.some((row: any) => row.id === 'station:navigation')).toBe(true);
  });

  it('presents the ship log as a polished watch record', () => {
    const game = createShipMenuHarness('hyperspace');
    game.statusMessage = 'Approach complete.';
    game.shipMenuSection = 'log';

    const log = game.createShipMenuModel();

    expect(log.title).toBe('Ship Log');
    expect(log.columns).toEqual(['LOG', 'CHANNEL', 'STATE', 'ENTRY']);
    expect(log.rows.map((row: any) => row.cells[1])).toEqual(
      expect.arrayContaining(['NAV', 'SHIP', 'CREW', 'SURVEY', 'ALERT'])
    );
    expect(log.rows[0].cells[3]).toContain('Interstellar grid');
    expect(log.footer[0]).toContain('PageUp/PageDown');
  });

  it('offers recent receipts before live readings, with a working journal shortcut', () => {
    const game = createShipMenuHarness();
    game.shipMenuOpen = true;
    game.shipMenuSection = 'log';
    game.recordReceipt('TRADE', 'Sold 4 units.');
    game.recordReceipt('MISSION', 'Claimed 320 Cr.');
    game.statusMessage = 'Ship operations menu opened.';
    const rows = game.createShipMenuModel().rows;
    expect(rows[0].cells[3]).toBe('Claimed 320 Cr.');
    expect(rows[1].cells[3]).toBe('Sold 4 units.');
    game.showTerminalDialog = vi.fn();
    game.activateShipMenuSelection(rows[0]);
    expect(JSON.stringify(game.showTerminalDialog.mock.calls)).toContain('Claimed 320 Cr.');
    game.activateShipMenuSelection(rows.find((row: { id: string }) => row.id === 'log:007'));
    expect(game.interfaceMode.kind).toBe('mission-journal');
  });

  it('records the managed temperature range rather than the pre-terraforming climate', () => {
    const game = createShipMenuHarness('planet');
    game.shipMenuSection = 'log';
    game.stateManager.currentPlanet = {
      name: 'Managed world',
      surfaceTempMin: 180,
      surfaceTempMax: 225,
      effectiveSurfaceTempMin: 255,
      effectiveSurfaceTempMax: 318,
      discovery: { level: 'surveyed' },
      getRotationPeriodLabel: () => '24 hours',
    };
    const log = game.createShipMenuModel();
    const entry = log.rows.find((row: any) => row.cells[1] === 'PLANET').cells[3];
    expect(entry).toContain('255-318 K surface range');
    expect(entry).not.toContain('180-225');
  });

  it('keeps ship menu out of the primary dock and orbit action path', () => {
    const game = createShipMenuHarness();

    const selected = game.choosePrimaryAction([
      { id: 'primary', enabled: true },
      { id: 'ship-menu', enabled: true },
      { id: 'land-dock', enabled: true, action: 'ACTIVATE_LAND_LIFTOFF' },
    ]);

    expect(selected?.id).toBe('land-dock');
  });

  it('includes starbases in the system target menu without adding moons', () => {
    const game = createShipMenuHarness('system');
    const planet = {
      name: 'Aster',
      systemX: 100,
      systemY: 0,
      moons: [{ name: 'Aster I', systemX: 120, systemY: 0 }],
    };
    const starbase = Object.create(Starbase.prototype) as Starbase;
    Object.defineProperties(starbase, {
      name: { value: 'Aster Relay' },
      systemX: { value: 200 },
      systemY: { value: 0 },
    });
    game.stateManager.currentSystem = {
      stars: [{ name: 'Aster Primary', systemX: 0, systemY: 0 }],
      planets: [planet],
      starbase,
      stations: [starbase],
      navigationMarkers: [],
    };

    const targets = game.getTargetMenuTargets();

    expect(targets.map((target: any) => target.name)).toEqual(['Aster Primary', 'Aster', 'Aster Relay']);
  });

  it('marks complete and partial terraformed worlds in automatic navigation rows', () => {
    const game = createShipMenuHarness('system');
    const colony = Object.create(Planet.prototype) as Planet;
    Object.assign(colony, {
      name: 'Arcadia',
      systemX: 100,
      systemY: 0,
      moons: [],
      terraforming: { stage: 'complete' },
    });
    const project = Object.create(Planet.prototype) as Planet;
    Object.assign(project, {
      name: 'Farpoint',
      systemX: 200,
      systemY: 0,
      moons: [],
      terraforming: { stage: 'partial' },
    });

    const colonyRow = game.createTargetMenuRow(colony, { name: 'Test' });
    const projectRow = game.createTargetMenuRow(project, { name: 'Test' });

    expect(colonyRow.cells[2]).toBe('COLONY');
    expect(colonyRow.detail).toContain('complete terraformed colony');
    expect(projectRow.cells[2]).toBe('T-FORM');
    expect(projectRow.detail).toContain('partial terraforming project');
  });
});
