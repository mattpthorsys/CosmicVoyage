import type { BiosphereDefinition } from '../entities/biology/biology_types';
import type { Planet } from '../entities/planet';
import type { SolarSystem } from '../entities/solar_system';
import type { MissionBodyLocation, MissionSystemAddress, StarbaseMission } from './mission_board';
import { isBiologicalMissionObjective } from './mission_board';
import { findSystemPlanetByPath, getSystemPlanetPaths } from './save_game';
import { createBiologicalReference } from './biological_mission_guidance';
import type { MissionJournalEntry } from './mission_journal';
import type { ObservatorySnapshot } from './observatory_types';
import type { NavigationMarker } from '../entities/navigation_marker';
import type { Starbase } from '../entities/starbase';
import type { StellarBody } from '../entities/stellar_body';
import { resolveHaulNavigation } from './haul_navigation';
import { systemAddress } from './system_orbit_state';

/** A journal mark belongs to one open job. Independent survey marks and homeward routes have no job ID. */
export function discardRetiredMissionMark(
  catalogue: ObservatorySnapshot | undefined,
  isActive: (id: string) => boolean
): void {
  const id = catalogue?.destination?.missionId;
  if (catalogue && id && !isActive(id)) catalogue.destination = null;
}

/** Compares the complete projected address, including crowded cells' resolved-system slots. */
export function isMissionSystem(address: MissionSystemAddress, system: SolarSystem): boolean {
  return (
    address.worldX === system.starX &&
    address.worldY === system.starY &&
    address.systemSlot === system.systemSlot
  );
}

/** A route is a durable reference to an objective, never a snapshot of a moving body's coordinates. */
export function missionRoute(entry: MissionJournalEntry, preferredId?: string) {
  const { mission, status, completedObjectiveIds, haulStage } = entry;
  const remaining = mission.objectives.filter((item) => !completedObjectiveIds?.includes(item.id));
  const objective = remaining.find((item) => item.id === preferredId) ?? remaining[0];
  if (objective?.kind === 'haul') {
    const solution = resolveHaulNavigation(mission.id, objective, haulStage ?? 'awaiting-pickup', null);
    return { address: solution.endpoint.systemAddress, name: solution.endpoint.systemName, objective };
  }
  const returning = status === 'READY' || objective?.kind === 'delivery';
  return {
    address: mission.systemAddress,
    name: returning ? mission.originStarbaseName : mission.systemName,
    objective,
  };
}

/** Resolve only actual objects in this exact projection slot. Never substitute a neighbour by proximity. */
export function localMissionTarget(
  entry: MissionJournalEntry,
  system: SolarSystem,
  preferredId?: string
): Planet | Starbase | StellarBody | NavigationMarker | undefined {
  const { address, objective } = missionRoute(entry, preferredId);
  if (!address || !isMissionSystem(address, system)) return;
  const { mission } = entry;
  if (entry.status === 'READY' || objective?.kind === 'delivery')
    return system.stations.find((port) =>
      mission.originStarbaseId
        ? port.id === mission.originStarbaseId
        : port.name === mission.originStarbaseName
    );
  if (objective?.kind === 'haul') {
    const solution = resolveHaulNavigation(
      mission.id,
      objective,
      entry.haulStage ?? 'awaiting-pickup',
      systemAddress(system)
    );
    return system.navigationMarkers.find((marker) => marker.id === solution.localSiteId);
  }
  if (objective?.location) {
    const body = findSystemPlanetByPath(system, objective.location.bodyPath);
    return body?.name === objective.location.bodyName ? body : undefined;
  }
  if (objective?.kind === 'scan' && objective.targetType === 'star')
    return system.stars.find((star) => star.name === objective.targetName);
  if (objective?.kind === 'scan' && objective.targetType === 'planet')
    return system.planets.find((planet) => planet?.name === objective.targetName) ?? undefined;
}

/** Resolves generated targets from real objects, never by parsing their human-readable descriptions. */
export function resolveMissionNavigation(
  mission: StarbaseMission,
  system: SolarSystem,
  biospheres: readonly BiosphereDefinition[] = []
): StarbaseMission {
  if (
    mission.type === 'heavy-haul' ||
    mission.sponsor === 'robotic-depot' ||
    mission.systemName !== system.name ||
    (mission.systemAddress && !isMissionSystem(mission.systemAddress, system))
  )
    return mission;
  const bodies = getSystemPlanetPaths(system);
  return {
    ...mission,
    systemAddress: mission.systemAddress ?? {
      worldX: system.starX,
      worldY: system.starY,
      systemSlot: system.systemSlot,
    },
    objectives: mission.objectives.map((objective) => {
      if (objective.kind === 'scan') {
        if (objective.location) return objective;
        if (objective.targetType !== 'planet') return objective;
        const body = bodies.find(({ planet }) => planet.name === objective.targetName);
        return body
          ? { ...objective, location: { bodyPath: body.path, bodyName: body.planet.name } }
          : objective;
      }
      if (!isBiologicalMissionObjective(objective)) return objective;
      const biosphere = biospheres.find((entry) => entry.sites.some((site) => site.id === objective.siteId));
      const site = biosphere?.sites.find((entry) => entry.id === objective.siteId);
      const body = biosphere && bodies.find(({ planet }) => planet.name === biosphere.bodyName);
      const species = biosphere?.species?.find((entry) => entry.id === objective.speciesId);
      const reference = objective.reference ?? (species && createBiologicalReference(species));
      if (objective.location) return reference ? { ...objective, reference } : objective;
      if (!site || !body) return objective;
      return {
        ...objective,
        reference,
        location: {
          bodyPath: body.path,
          bodyName: body.planet.name,
          surface: { x: site.x, y: site.y, siteId: site.id, label: site.label },
        },
      };
    }),
  };
}

/** Returns a specific habitat request; surveys permitting any landing do not invent coordinates. */
export function getMissionLandingLocation(
  mission: StarbaseMission,
  objectiveIndex?: number
): MissionBodyLocation | undefined {
  if (objectiveIndex !== undefined) return mission.objectives[objectiveIndex]?.location;
  return mission.objectives.find((objective) => objective.location?.surface)?.location;
}

/** Lists distinct advertised destinations, avoiding redundant stops for two specimens at the same habitat. */
export function getMissionLandingObjectiveIndices(mission: StarbaseMission): number[] {
  const seen = new Set<string>();
  return mission.objectives.flatMap((objective, index) => {
    const location = objective.location;
    if (!location?.surface) return [];
    const key = `${location.bodyPath}/${location.surface.siteId}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [index];
  });
}

/** Allows selecting only a destination in the current orbital family, without teleporting to another planet. */
export function getMissionLandingBody(
  mission: StarbaseMission,
  system: SolarSystem,
  parent: Planet,
  objectiveIndex?: number
): Planet | null {
  const location = getMissionLandingLocation(mission, objectiveIndex);
  if (!mission.systemAddress || !isMissionSystem(mission.systemAddress, system) || !location?.surface)
    return null;
  return getRecordedLandingBody(mission.systemAddress, location, system, parent);
}

/** Resolves a recorded habitat within the current orbital family for missions or scientific records. */
export function getRecordedLandingBody(
  address: MissionSystemAddress,
  location: MissionBodyLocation,
  system: SolarSystem,
  parent: Planet
): Planet | null {
  if (!isMissionSystem(address, system) || !location.surface) return null;
  const body = findSystemPlanetByPath(system, location.bodyPath);
  return body && [parent, ...parent.moons].includes(body) && body.name === location.bodyName ? body : null;
}
