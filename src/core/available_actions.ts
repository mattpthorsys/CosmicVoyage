import { CONFIG } from '../config';
import { MineralRichness } from '../constants/planetary';
import { Planet } from '../entities/planet';
import { SolarSystem } from '../entities/solar_system';
import { Starbase } from '../entities/starbase';
import { StellarBody } from '../entities/stellar_body';
import { hasDiscoveryLevel } from './discovery';
import { Player } from './player';
import { GameState } from './game_state_manager';
import { sameHaulAddress, type AttachedTowPolicy } from './heavy_haul_types';
import { systemAddress } from './system_orbit_state';
import { describeTowTravelRestriction } from './haul_navigation';

export type AvailableActionCategory =
  | 'movement'
  | 'navigation'
  | 'target'
  | 'surface'
  | 'commerce'
  | 'utility';

export interface AvailableAction {
  id: string;
  label: string;
  key: string;
  action: string;
  category: AvailableActionCategory;
  priority: number;
  enabled: boolean;
  targetName?: string;
  reason?: string;
}

export interface AvailableActionContext {
  state: GameState;
  player: Player;
  system: SolarSystem | null;
  planet: Planet | null;
  starbase: Starbase | null;
  isNearHyperspaceSystem?: boolean;
  nearbySystemName?: string;
  nearbyObject?: Planet | Starbase | null;
  nearbyStar?: StellarBody | null;
  selectedTargetName?: string | null;
  hasSelectedTarget?: boolean;
  isNearSystemEdge?: boolean;
  currentCargoTotal?: number;
  marketHasItems?: boolean;
  attachedTow?: AttachedTowPolicy | null;
}

/** Creates available actions. */
export function createAvailableActions(context: AvailableActionContext): AvailableAction[] {
  const actions: AvailableAction[] = [
    action(
      'primary',
      context.state === 'system' || context.state === 'hyperspace' ? 'Toggle commands' : 'Select',
      CONFIG.KEY_BINDINGS.PRIMARY_ACTION,
      'PRIMARY_ACTION',
      'utility',
      0,
      true
    ),
    moveAction(context.state),
  ];
  if (context.state !== 'starbase' && context.state !== 'orbit') {
    actions.push(
      action('ship-menu', 'Ship Menu', CONFIG.KEY_BINDINGS.SHIP_MENU, 'SHIP_MENU', 'utility', 8, true)
    );
  }

  switch (context.state) {
    case 'hyperspace':
      if (context.isNearHyperspaceSystem) {
        actions.push(
          action(
            'enter-system',
            'Enter System',
            CONFIG.KEY_BINDINGS.ENTER_SYSTEM,
            'ENTER_SYSTEM',
            'navigation',
            10,
            true,
            context.nearbySystemName
          )
        );
        actions.push(
          action(
            'scan-system',
            'Scan System',
            CONFIG.KEY_BINDINGS.SCAN_SYSTEM_OBJECT,
            'SCAN_SYSTEM_OBJECT',
            'target',
            20,
            true,
            context.nearbySystemName
          )
        );
      } else {
        actions.push(
          action(
            'scan-local',
            'Scan Local Space',
            CONFIG.KEY_BINDINGS.SCAN_SYSTEM_OBJECT,
            'SCAN_SYSTEM_OBJECT',
            'target',
            20,
            true
          )
        );
      }
      actions.push(
        action(
          'observatory',
          'Observatory',
          CONFIG.KEY_BINDINGS.OBSERVATORY,
          'OBSERVATORY',
          'utility',
          88,
          true
        )
      );
      actions.push(action('boost', 'Boost Drift', CONFIG.KEY_BINDINGS.BOOST, 'BOOST', 'movement', 82, true));
      actions.push(
        action(
          'fine-control',
          'Fine Drift',
          CONFIG.KEY_BINDINGS.FINE_CONTROL,
          'FINE_CONTROL',
          'movement',
          83,
          true
        )
      );
      actions.push(
        action('diagonal-drift', 'Diagonal Drift', 'Numpad 1/3/7/9', 'MOVE_DIAGONAL', 'movement', 84, true)
      );
      break;
    case 'system':
      actions.push(
        action(
          'cycle-target',
          'Cycle Target',
          CONFIG.KEY_BINDINGS.CYCLE_TARGET,
          'CYCLE_TARGET',
          'target',
          6,
          true,
          context.selectedTargetName ?? undefined
        )
      );
      actions.push(
        action(
          'target-menu',
          'Target Menu',
          CONFIG.KEY_BINDINGS.TARGET_MENU,
          'TARGET_MENU',
          'target',
          7,
          true,
          context.selectedTargetName ?? undefined
        )
      );
      if (context.hasSelectedTarget) {
        actions.push(
          action(
            'approach-target',
            'Approach Target',
            CONFIG.KEY_BINDINGS.APPROACH_TARGET,
            'APPROACH_TARGET',
            'navigation',
            35,
            true,
            context.selectedTargetName ?? undefined
          )
        );
      }
      if (context.nearbyObject) {
        const label = context.nearbyObject instanceof Starbase ? 'Dock' : 'Orbit';
        actions.push(
          action(
            'land-dock',
            label,
            CONFIG.KEY_BINDINGS.ACTIVATE_LAND_LIFTOFF,
            'ACTIVATE_LAND_LIFTOFF',
            'navigation',
            10,
            true,
            context.nearbyObject.name
          )
        );
        actions.push(
          action(
            'scan-object',
            'Scan',
            CONFIG.KEY_BINDINGS.SCAN_SYSTEM_OBJECT,
            'SCAN_SYSTEM_OBJECT',
            'target',
            20,
            true,
            context.nearbyObject.name
          )
        );
      } else if (context.nearbyStar) {
        actions.push(
          action(
            'scan-star',
            'Scan Star',
            CONFIG.KEY_BINDINGS.SCAN_SYSTEM_OBJECT,
            'SCAN_SYSTEM_OBJECT',
            'target',
            20,
            true,
            context.nearbyStar.name
          )
        );
      }
      if (context.isNearSystemEdge) {
        actions.push(
          action(
            'leave-system',
            'Leave System',
            CONFIG.KEY_BINDINGS.LEAVE_SYSTEM,
            'LEAVE_SYSTEM',
            'navigation',
            15,
            true
          )
        );
      }
      actions.push(action('zoom-in', 'Zoom In', CONFIG.KEY_BINDINGS.ZOOM_IN, 'ZOOM_IN', 'utility', 80, true));
      actions.push(
        action('zoom-out', 'Zoom Out', CONFIG.KEY_BINDINGS.ZOOM_OUT, 'ZOOM_OUT', 'utility', 81, true)
      );
      break;
    case 'orbit':
      actions.push(
        action('select-body', 'Select Body', 'Left/Right', 'MOVE', 'target', 6, true, context.planet?.name)
      );
      actions.push(
        action(
          'orbit-dossier',
          'Dossier',
          CONFIG.KEY_BINDINGS.ORBIT_DOSSIER,
          'ORBIT_DOSSIER',
          'utility',
          8,
          true
        )
      );
      actions.push(
        action(
          'orbit-settlements',
          'Settlements',
          CONFIG.KEY_BINDINGS.ORBIT_SETTLEMENTS,
          'ORBIT_SETTLEMENTS',
          'utility',
          9,
          true
        )
      );
      actions.push(
        action(
          'landing-site',
          'Landing Site',
          CONFIG.KEY_BINDINGS.ENTER_SYSTEM,
          'ENTER_SYSTEM',
          'navigation',
          10,
          true,
          context.planet?.name
        )
      );
      actions.push(
        action(
          'land-from-orbit',
          'Land',
          CONFIG.KEY_BINDINGS.PRIMARY_ACTION,
          'PRIMARY_ACTION',
          'navigation',
          11,
          true,
          context.planet?.name
        )
      );
      actions.push(
        action(
          'break-orbit',
          'Break Orbit',
          CONFIG.KEY_BINDINGS.QUIT,
          'QUIT',
          'navigation',
          20,
          true,
          context.planet?.name
        )
      );
      break;
    case 'planet':
      if (context.planet && context.planet.type !== 'GasGiant' && context.planet.type !== 'IceGiant') {
        if (!hasDiscoveryLevel(context.planet.discovery.level, 'mapped')) {
          actions.push(
            action(
              'scan-surface',
              'Scan Surface',
              CONFIG.KEY_BINDINGS.SCAN,
              'SCAN',
              'surface',
              20,
              true,
              context.planet.name
            )
          );
        } else if (
          context.planet.mineralRichness !== MineralRichness.NONE &&
          !context.planet.isMined(context.player.position.surfaceX, context.player.position.surfaceY)
        ) {
          actions.push(
            action('mine', 'Mine', CONFIG.KEY_BINDINGS.MINE, 'MINE', 'surface', 20, true, context.planet.name)
          );
        }
      }
      break;
    case 'starbase':
      actions.push(
        action(
          'section-left',
          'Prev Section',
          CONFIG.KEY_BINDINGS.MOVE_LEFT,
          'MOVE_LEFT',
          'navigation',
          6,
          true
        )
      );
      actions.push(
        action(
          'section-right',
          'Next Section',
          CONFIG.KEY_BINDINGS.MOVE_RIGHT,
          'MOVE_RIGHT',
          'navigation',
          7,
          true
        )
      );
      actions.push(
        action(
          'use-starbase-row',
          'Use Selected',
          CONFIG.KEY_BINDINGS.ENTER_SYSTEM,
          'ENTER_SYSTEM',
          'commerce',
          10,
          true,
          context.starbase?.name
        )
      );
      actions.push(
        action(
          'cancel-starbase-panel',
          'Cancel',
          CONFIG.KEY_BINDINGS.QUIT,
          'QUIT',
          'navigation',
          11,
          true,
          context.starbase?.name
        )
      );
      actions.push(
        action(
          'refuel',
          'Refuel',
          CONFIG.KEY_BINDINGS.REFUEL,
          'REFUEL',
          'commerce',
          20,
          true,
          context.starbase?.name
        )
      );
      actions.push(
        action(
          'depart',
          'Depart',
          CONFIG.KEY_BINDINGS.ACTIVATE_LAND_LIFTOFF,
          'ACTIVATE_LAND_LIFTOFF',
          'navigation',
          30,
          true,
          context.starbase?.name
        )
      );
      break;
  }
  actions.push(
    action('science-log', 'Science log', CONFIG.KEY_BINDINGS.SCIENCE_LOG, 'SCIENCE_LOG', 'utility', 92, true),
    action(
      'missions',
      'Missions',
      CONFIG.KEY_BINDINGS.MISSION_JOURNAL,
      'MISSION_JOURNAL',
      'utility',
      93,
      true
    ),
    action('galaxy-map', 'Galaxy Map', CONFIG.KEY_BINDINGS.GALAXY_MAP, 'GALAXY_MAP', 'utility', 94, true)
  );
  actions.push(action('help', 'Help', CONFIG.KEY_BINDINGS.HELP, 'HELP', 'utility', 95, true));
  actions.push(
    action(
      'profiler',
      'Profiler',
      CONFIG.KEY_BINDINGS.TOGGLE_PROFILER,
      'TOGGLE_PROFILER',
      'utility',
      96,
      true
    )
  );

  const tow = context.attachedTow;
  if (tow)
    for (const available of actions) {
      const blocked =
        (context.state === 'hyperspace' &&
          (available.category === 'movement' || available.id === 'enter-system')) ||
        available.id === 'leave-system' ||
        (available.id === 'land-dock' &&
          (!(context.nearbyObject instanceof Starbase) ||
            context.nearbyObject.id !== tow.sourceStationId ||
            !context.system ||
            !sameHaulAddress(systemAddress(context.system), tow.sourceAddress))) ||
        (context.state === 'orbit' && available.action === 'ACTIVATE_LAND_LIFTOFF');
      if (blocked) {
        available.enabled = false;
        available.reason = describeTowTravelRestriction(tow);
      }
    }
  return actions.sort((a, b) => a.priority - b.priority);
}

/** Formats available actions. */
export function formatAvailableActions(actions: AvailableAction[], maxActions: number = 4): string {
  return actions
    .filter((availableAction) => availableAction.enabled)
    .slice(0, maxActions)
    .map((availableAction) => `[${formatKey(availableAction.key)}] ${availableAction.label}`)
    .join(' / ');
}

/** Moves action. */
function moveAction(state: GameState): AvailableAction {
  return action(
    'move',
    state === 'starbase' ? 'Select' : state === 'orbit' ? 'Select Site' : 'Move',
    state === 'starbase' ? 'Up/Down' : 'Arrows',
    'MOVE',
    'movement',
    state === 'starbase' ? 5 : 90,
    true
  );
}

/** Creates one contextual action descriptor. */
function action(
  id: string,
  label: string,
  key: string,
  actionName: string,
  category: AvailableActionCategory,
  priority: number,
  enabled: boolean,
  targetName?: string,
  reason?: string
): AvailableAction {
  return { id, label, key, action: actionName, category, priority, enabled, targetName, reason };
}

/** Formats key. */
function formatKey(key: string): string {
  if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight')
    return 'ARROWS';
  if (key === 'Up/Down') return 'UP/DOWN';
  return key.toUpperCase();
}
