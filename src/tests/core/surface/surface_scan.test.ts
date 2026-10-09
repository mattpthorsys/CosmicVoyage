import { describe, expect, it } from 'vitest';
import { CargoSystem } from '../../../systems/cargo_systems';
import { Game } from '../../../core/game';
import { Player } from '../../../core/player';
import { settlementLayerFixture } from '../../fixtures/settlements';
import { getSettlementCatalog } from '../../../entities/planet/settlement_identity';

/** Creates surface scan harness. */
function createSurfaceScanHarness(): any {
  const player = new Player();
  player.terrainVehicle.deployed = true;
  player.position.surfaceX = 10;
  player.position.surfaceY = 10;
  const planet = {
    name: 'Testfall',
    type: 'Rock',
    gravity: 0.91,
    atmosphere: { density: 'Thin', pressure: 0.4, composition: { Nitrogen: 80 } },
    /** Mirrors the natural-environment fallback used by Planet. */
    get effectiveAtmosphere() {
      return this.atmosphere;
    },
    discovery: {
      level: 'surveyed',
      confidence: 100,
      observations: 1,
      lastMethod: 'orbital-survey',
    },
    advanceDiscovery: function (level: 'mapped', confidence: number, lastMethod: 'surface-map') {
      this.discovery = {
        level,
        confidence,
        observations: this.discovery.observations + 1,
        lastMethod,
      };
    },
    heightmap: Array.from({ length: 32 }, () => Array.from({ length: 32 }, () => 128)),
    surfaceElementMap: Array.from({ length: 32 }, () => Array.from({ length: 32 }, () => 'IRON')),
    ensureSurfaceReady: () => undefined,
    isMined: () => false,
    getCurrentTemperature: () => 281,
  };
  return Object.assign(Object.create(Game.prototype), {
    player,
    cargoSystem: new CargoSystem(),
    stateManager: { state: 'planet', currentPlanet: planet },
    surfaceScanCursor: null,
    surfaceNotifications: [],
    statusMessage: '',
    forceFullRender: false,
  });
}

describe('surface scan cursor', () => {
  it('uses managed air rather than the original atmosphere in surface readouts', () => {
    const game = createSurfaceScanHarness();
    const planet = game.stateManager.currentPlanet;
    planet.atmosphere = { density: 'None', pressure: 0, composition: { None: 100 } };
    Object.defineProperty(planet, 'effectiveAtmosphere', {
      value: { density: 'Earth-like', pressure: 1, composition: { Oxygen: 21, Nitrogen: 79 } },
    });
    game.surfaceScanCursor = { dx: 0, dy: 0 };
    game.confirmSurfaceCursorScan();
    expect(game.surfaceNotifications.join('\n')).toContain('Earth-like atmosphere');
    expect(game.surfaceNotifications.join('\n')).not.toContain('None atmosphere');
    const description = game.describePlanetSurfaceForDisembark(planet).join('\n');
    expect(description).toContain('nitrogen-dominated earth-like atmosphere');
    expect(description).not.toContain('sky is black');
  });

  it('starts a cursor scan instead of scanning the whole planet', () => {
    const game = createSurfaceScanHarness();

    game.startSurfaceCursorScan();

    expect(game.surfaceScanCursor).toEqual({ dx: 0, dy: 0 });
    expect(game.surfaceNotifications[0]).toContain('Surface scanner active');
  });

  it('confirms a local terrain scan into surface notifications', () => {
    const game = createSurfaceScanHarness();
    game.surfaceScanCursor = { dx: 2, dy: -1 };

    game.confirmSurfaceCursorScan();

    expect(game.surfaceScanCursor).toBeNull();
    expect(game.surfaceNotifications.join('\n')).toContain('Iron');
    expect(game.surfaceNotifications.join('\n')).toContain('281 K');
  });

  it('only offers embark in the terrain menu when parked at the ship', () => {
    const game = createSurfaceScanHarness();
    game.player.terrainVehicle.shipSurfaceX = 10;
    game.player.terrainVehicle.shipSurfaceY = 10;

    expect(game.createSurfaceCommandBar().leftButtons[0].id).toBe('embark');

    game.player.position.surfaceX = 11;

    expect(game.createSurfaceCommandBar().leftButtons).toEqual([]);
  });

  it.each(['urban', 'sealed', 'industrial'] as const)(
    'reports %s structures in the scanned cell, even when the rover is outside the footprint',
    (archetype) => {
      const game = createSurfaceScanHarness();
      const layer = settlementLayerFixture(
        [{ x: 12, y: 9, coverage: 0.8, emission: 0.4, siteIndex: 0 }],
        32,
        archetype
      );
      game.stateManager.currentPlanet.settlements = layer;
      game.surfaceScanCursor = { dx: 2, dy: -1 };
      game.confirmSurfaceCursorScan();
      const identity = getSettlementCatalog(layer)[0];
      expect(game.surfaceNotifications[0]).toContain(identity.classification);
      expect(game.surfaceNotifications[0]).toContain(identity.name);
      expect(game.surfaceNotifications[0]).toContain(identity.description);
      expect(game.statusMessage).toContain(identity.classification);
      expect(game.surfaceNotifications.join('\n')).toContain('Iron');
      expect(game.surfaceNotifications.join('\n')).toContain('281 K');
      expect(game.surfaceScanCursor).toBeNull();
    }
  );

  it('does not describe a nearby city as structures at an empty scanned location', () => {
    const game = createSurfaceScanHarness();
    game.stateManager.currentPlanet.settlements = settlementLayerFixture(
      [{ x: 10, y: 10, coverage: 0.8, emission: 0.4, siteIndex: 0 }],
      32
    );
    game.surfaceScanCursor = { dx: 2, dy: -1 };
    game.confirmSurfaceCursorScan();
    expect(game.statusMessage).toBe('Surface scan complete.');
    expect(game.surfaceNotifications.join('\n')).not.toMatch(/settlement|structures|Pressure-isolated/);
  });

  it('recognises a settlement at the duplicate longitude endpoint', () => {
    const game = createSurfaceScanHarness();
    const layer = settlementLayerFixture(
      [{ x: 0, y: 10, coverage: 0.8, emission: 0.4, siteIndex: 0 }],
      32,
      'sealed'
    );
    game.stateManager.currentPlanet.settlements = layer;
    game.player.position.surfaceX = 30;
    game.surfaceScanCursor = { dx: 1, dy: 0 };
    game.confirmSurfaceCursorScan();
    expect(game.surfaceNotifications[0]).toContain('Sealed habitat complex');
  });

  it('keeps settlement detection visible when the same scan also returns a biological habitat', () => {
    const game = createSurfaceScanHarness();
    game.stateManager.currentPlanet.settlements = settlementLayerFixture(
      [{ x: 10, y: 10, coverage: 0.8, emission: 0.4, siteIndex: 0 }],
      32
    );
    game.getBiosphere = () => ({ sites: [{ label: 'Wetland', x: 10, y: 10 }] });
    game.surfaceScanCursor = { dx: 0, dy: 0 };
    game.confirmSurfaceCursorScan();
    expect(game.surfaceNotifications[0]).toContain('Open-air urban settlement');
    expect(game.surfaceNotifications[1]).toContain('Biological signature');
  });
});
