import { CONFIG } from '../config';
import { wrapDashboardLines, type TextDashboardLine } from './text_ui';

export interface SurfaceCrewReading {
  name: string;
  hitPoints: number;
  maxHitPoints: number;
}

export interface SurfaceVehicleOverlayModel {
  dateTime: string;
  notifications: string[];
  deployed: boolean;
  moving: boolean;
  available: boolean;
  onFoot: boolean;
  fuel: number;
  maxFuel: number;
  cargo: number;
  cargoCapacity: number;
  mapExpanded?: boolean;
  surfaceCellScale?: number;
  scanCursor?: { dx: number; dy: number };
  ship?: { x: number; y: number };
  shipDistance?: { distanceKm: number; direction: string };
  atShip?: boolean;
  altitudeBand?: { low: string; high: string; current: string };
  settlement?: string;
  crew: SurfaceCrewReading[];
}

export interface SurfaceRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SurfaceScreenLayout {
  viewport: SurfaceRect;
  sidebar: SurfaceRect | null;
  resourcesY: number;
  resourceRows: number;
  settlementY: number;
  settlementRows: number;
  dateY: number | null;
  shipY: number | null;
  crewY: number | null;
  crewRows: number;
  notificationsY: number;
}

/** Wraps compact crew identities and exact health values without clipping damaged members out of view. */
export function createSurfaceCrewLines(
  crew: readonly SurfaceCrewReading[],
  width: number
): TextDashboardLine[] {
  return crew.flatMap((member) => {
    const parts = member.name.trim().split(/\s+/);
    const name = parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(' ')}` : member.name;
    const health = member.hitPoints <= 0 ? 'DEAD' : `${member.hitPoints}/${member.maxHitPoints}`;
    const tone =
      member.hitPoints <= 0 ? 'red' : member.hitPoints < member.maxHitPoints * 0.4 ? 'amber' : 'green';
    return wrapDashboardLines(
      [
        {
          segments: [
            { text: `${name}  `, tone: 'muted' },
            { text: health, tone },
          ],
        },
      ],
      width
    );
  });
}

/** Reserves all footer rows before allocating terrain; rendering and scan limits share this geometry. */
export function createSurfaceScreenLayout(
  cols: number,
  rows: number,
  crew: readonly SurfaceCrewReading[] = []
): SurfaceScreenLayout {
  const sidebarWidth = cols >= 96 ? 24 : 0;
  const width = Math.max(1, Math.min(CONFIG.PLANET_SURFACE_VIEW_WIDTH, cols - sidebarWidth - 5));
  const x = Math.max(1, Math.floor((cols - sidebarWidth - width) / 2));
  const resourceRows = width >= 68 ? 1 : width >= 32 ? 2 : 3;
  const settlementRows = width < 32 ? 2 : 1;
  const crewRows = sidebarWidth ? 0 : Math.max(2, Math.min(6, createSurfaceCrewLines(crew, width).length));
  // The DOM command strip is already excluded from canvas dimensions by the
  // facade. Reserve only telemetry and the two notice rows here, not a second menu.
  const footerRows = resourceRows + settlementRows + (sidebarWidth ? 0 : 2 + crewRows) + 2;
  const headerRows = width < 32 ? 5 : 4;
  const viewport = {
    x,
    y: headerRows,
    width,
    height: Math.max(1, Math.min(CONFIG.PLANET_SURFACE_VIEW_HEIGHT, rows - headerRows - 1 - footerRows)),
  };
  const resourcesY = viewport.y + viewport.height + 1;
  const settlementY = resourcesY + resourceRows;
  const dateY = sidebarWidth ? null : settlementY + settlementRows;
  const shipY = dateY === null ? null : dateY + 1;
  const crewY = shipY === null ? null : shipY + 1;
  const notificationsY = settlementY + settlementRows + (sidebarWidth ? 0 : 2 + crewRows);
  return {
    viewport,
    sidebar: sidebarWidth
      ? { x: x + width + 3, y: viewport.y, width: cols - x - width - 5, height: rows - viewport.y - 1 }
      : null,
    resourcesY,
    resourceRows,
    settlementY,
    settlementRows,
    dateY,
    shipY,
    crewY,
    crewRows,
    notificationsY,
  };
}
