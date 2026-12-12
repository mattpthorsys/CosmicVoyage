import { CONFIG } from '../config';
import type { GameState } from './game_state_manager';
import type { FlightCue } from './mission_guidance';

export const ASSISTANCE_LEVELS = ['Guided', 'Standard', 'Classic'] as const;
export type FlightAssistance = (typeof ASSISTANCE_LEVELS)[number];
export const ASSISTANCE_DETAILS: Record<FlightAssistance, string> = {
  Guided: 'First voyage, tracked jobs and contextual prompts.',
  Standard: 'Tracked jobs and contextual prompts only.',
  Classic: 'Quiet HUD. Manual help and mission journal remain available.',
};

export interface FirstVoyageContext {
  state: GameState;
  x: number;
  y: number;
  station?: string;
  dockable?: boolean;
  approaching?: boolean;
  section?: string;
  selectedStation?: boolean;
  paused?: boolean;
}

/** Guide the first short flight only. Never steer, arm a transaction or point through another system. */
export function firstVoyageCue(c: FirstVoyageContext): FlightCue | undefined {
  const x = CONFIG.PLAYER_START_X + CONFIG.STARTING_HUB_OFFSET_X;
  const y = CONFIG.PLAYER_START_Y + CONFIG.STARTING_HUB_OFFSET_Y;
  if (c.state === 'hyperspace') {
    const dx = x - c.x,
      dy = y - c.y;
    if (c.paused) return { text: 'Space resumes flight / [.] commands / [?] reference' };
    if (dx === 0 && dy === 0) return { text: 'Hub contact / Enter system [Enter]', button: 'enter-system' };
    if (Math.abs(dx) + Math.abs(dy) > 5) return;
    const direction = dx ? (dx > 0 ? 'Right' : 'Left') : dy > 0 ? 'Down' : 'Up';
    return { text: `Tap ${direction} toward hub ${x},${y} / [?] help`, button: 'move' };
  }
  if (c.state === 'starbase') {
    if (c.section === 'overview') return { text: 'Open Missions for local work / [?] help' };
    if (c.section === 'missions') return { text: 'Review a local survey [Enter] / accepted jobs [J]' };
    return;
  }
  if (c.state !== 'system' || !c.station || c.x !== x || c.y !== y) return;
  if (c.dockable) return { text: `Dock at ${c.station} [L]`, button: 'land-dock' };
  if (c.approaching) return { text: `Approaching ${c.station} / arrows cancel` };
  if (c.selectedStation) return { text: `Approach ${c.station} [A]`, button: 'approach' };
  return { text: `Targets [N] / select ${c.station} / Enter`, button: 'target-menu' };
}
