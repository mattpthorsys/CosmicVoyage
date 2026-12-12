import type { EncounterField, EncounterIndividual } from '../entities/biology/biology_types';
import { canShareRoverCell } from '../entities/biology/biology_rules';
import { createCollectionContainer, individualProfile } from '../systems/surface_encounter_system';
import { SpecimenCargoSystem } from '../systems/specimen_cargo_system';
import { assessBiologicalRequests } from './biological_mission_guidance';
import type { CargoComponent } from './components';
import type { GameState } from './game_state_manager';
import type { ActiveTowRecord } from './heavy_haul_types';
import type { BiologicalMissionObjective, StarbaseMission } from './mission_board';
import { isBiologicalMissionObjective } from './mission_board';

export interface FlightCue {
  text: string;
  button?: string;
  warning?: boolean;
}

export interface GuidanceContext {
  state: GameState;
  inSystem: boolean;
  atIssuer: boolean;
  atShip: boolean;
  deployed: boolean;
  near?: string;
  body?: string;
  family?: string[];
  landing?: { x: number; y: number };
  surface?: { x: number; y: number };
  cargo: CargoComponent;
  towStage?: ActiveTowRecord['stage'];
  staged?: boolean;
  field?: {
    field: EncounterField;
    target?: EncounterIndividual;
    level: number;
    stasisClass: number;
    hold: CargoComponent;
  };
}

/** Only acquired evidence may distinguish a reference species from a lookalike. */
function fieldCue(
  mission: StarbaseMission,
  objective: BiologicalMissionObjective,
  observed: NonNullable<GuidanceContext['field']>,
  completed: string[]
): FlightCue {
  const { field, target, level, stasisClass, hold } = observed;
  if (field.site.id !== objective.siteId)
    return { text: 'Withdraw and visit the requested habitat [Esc]', button: 'leave' };
  if (!target) return { text: 'Explore the habitat for a contact' };
  const range = 5 * Math.hypot(field.roverX - target.x, field.roverY - target.y);
  /** Report the same physical range the chosen field action requires. */
  const approach = (limit: number): FlightCue => ({
    text: `Approach within ${limit} m / now ${range.toFixed(1)} m`,
  });
  if (level < 2)
    return range > 40 ? approach(40) : { text: 'Observe to identify this contact [V]', button: 'observe' };
  if (target.speciesId !== objective.speciesId)
    return { text: 'Other species / cycle contacts [Tab]', button: 'target' };
  const profile = individualProfile(field, target);
  const request = assessBiologicalRequests(
    profile,
    level,
    [
      {
        mission: { ...mission, objectives: [objective] },
        status: 'ACTIVE',
        completedObjectiveIds: completed,
      },
    ],
    { field, target, stasisClass }
  );
  if (
    objective.kind === 'biology-data' ||
    (objective.kind === 'specimen' && objective.requiredKind === 'propagule' && level < 3)
  )
    return range > 25 ? approach(25) : { text: 'Analyse reference [A]', button: 'analyse' };
  if (!request.eligible)
    return {
      text: request.lines[0]?.segments[0]?.text ?? 'Check specimen requirements [D]',
      button: 'dossier',
      warning: true,
    };
  if (objective.kind === 'biology-behaviour')
    return { text: 'Watch for a natural behaviour episode [W]', button: 'wait' };
  if (range > 7.5) return approach(7.5);
  const kind = objective.requiredKind;
  const refusal = new SpecimenCargoSystem().canAdd(
    hold,
    createCollectionContainer(field, target, kind),
    stasisClass
  );
  if (refusal) return { text: refusal, button: 'cargo', warning: true };
  if (kind === 'propagule') return { text: 'Cargo [I] > Harvest viable propagules > Enter', button: 'cargo' };
  if (kind === 'tissue') return { text: 'Take a tissue sample [S]', button: 'sample' };
  if (target.state === 'active' && profile.behaviour !== 'sessile' && !canShareRoverCell(profile))
    return { text: 'Active contact / immobilisation required before collection', button: 'dossier' };
  return { text: 'Collect living reference [C]', button: 'collect' };
}

/** Derive one suggestion from live progress. This never accepts a contract or changes course. */
export function missionCue(
  mission: StarbaseMission,
  completed: string[],
  ready: boolean,
  c: GuidanceContext
): FlightCue {
  const objective = mission.objectives.find((item) => !completed.includes(item.id));
  if (ready && c.atIssuer)
    return { text: `Claim here / Missions / ${mission.rewardCredits.toLocaleString()} Cr` };
  if (objective?.kind === 'delivery' && !ready)
    return {
      text: `Ship hold ${c.cargo.items[objective.itemKey] ?? 0}/${objective.quantity} m^3 ${objective.targetName} / deliver to ${mission.originStarbaseName}`,
    };
  if (c.state === 'starbase')
    return { text: `Depart [L] / ${ready ? 'return to ' + mission.originStarbaseName : mission.title}` };
  if (objective?.kind === 'haul') {
    const verb =
      c.towStage === 'arrived'
        ? c.staged
          ? 'Deploy'
          : 'Approach deployment'
        : c.towStage === 'attached'
          ? c.staged
            ? 'Begin voyage'
            : objective.route.kind === 'interstellar'
              ? 'Approach departure boundary'
              : 'Return to pickup'
          : c.staged
            ? 'Couple'
            : 'Approach pickup';
    return { text: `${verb} / [J] Haul manifest`, button: 'missions' };
  }
  const address = mission.systemAddress;
  const destination = ready ? mission.originStarbaseName : mission.systemName;
  const site = objective?.location?.surface;
  const body = objective?.location?.bodyName ?? objective?.targetName;
  const returnToShip = c.atShip ? { text: 'Launch to orbit [L]' } : { text: 'Return to the parked ship' };
  if (c.state === 'planet' && (ready || !c.inSystem || body !== c.body))
    return c.field && !c.atShip
      ? { text: 'Withdraw from field [Esc] / return to ship', button: 'leave' }
      : returnToShip;
  if (c.state === 'orbit' && (ready || !c.inSystem || !body || !c.family?.includes(body)))
    return {
      text: c.landing
        ? 'Cancel landing selection [Esc]'
        : `Leave orbit [Esc] / ${ready ? destination : (body ?? mission.systemName)}`,
    };
  if (c.state === 'hyperspace' || !c.inSystem)
    return {
      text: `${ready ? 'Return' : 'Navigate'} to ${destination}${address ? ' / X ' + address.worldX + ' Y ' + address.worldY : ''} [J]`,
      button: 'missions',
    };
  if (ready)
    return c.near === destination
      ? { text: `Dock at ${destination} [L] to claim`, button: 'land-dock' }
      : {
          text: `Return to ${destination} [N] / claim ${mission.rewardCredits.toLocaleString()} Cr`,
          button: 'target-menu',
        };
  if (!objective || !body) return { text: 'Review contract [J]', button: 'missions' };
  if (c.state === 'system') {
    if (objective.kind === 'scan' && objective.requiredDiscoveryLevel === 'observed')
      return c.near === body
        ? { text: `Scan ${body} [S]`, button: 'scan-object' }
        : { text: `Approach ${body} [N] / scan [S]`, button: 'target-menu' };
    return c.near === body
      ? { text: `Orbit ${body} [L]`, button: 'land-dock' }
      : { text: `Approach ${body} [N]`, button: 'target-menu' };
  }
  if (c.state === 'orbit') {
    if (site && (c.body !== body || c.landing?.x !== site.x || c.landing?.y !== site.y))
      return { text: `Select ${body} habitat X ${site.x} Y ${site.y} [J]`, button: 'missions' };
    if (body !== c.body) return { text: `Select ${body} [Left/Right]` };
    return c.landing
      ? { text: `Confirm landing on ${body} [Enter]` }
      : { text: `Choose landing site on ${body} [Enter]`, button: 'landing-site' };
  }
  if (isBiologicalMissionObjective(objective)) {
    if (c.field) return fieldCue(mission, objective, c.field, completed);
    if (!c.deployed) return { text: 'Operations [O] / Terrain Vehicle / Disembark', button: 'operations' };
    if (!site) return { text: 'Recheck habitat coordinates [J]', button: 'missions' };
    if (site.x !== c.surface?.x || site.y !== c.surface?.y)
      return { text: `Drive to ${site.label} / X ${site.x} Y ${site.y}`, button: 'move' };
    return { text: `Investigate ${site.label} [B]`, button: 'life' };
  }
  return { text: `Map ${body} / scan surface [V]`, button: c.deployed ? 'scan' : 'scan-surface' };
}
