import { CONFIG } from '../config';
import type { AvailableAction } from './available_actions';
import type { GameState } from './game_state_manager';
import { orderedCommands, recommendedCommand, type CommandBarModel } from './command_bar';
import type { TextDashboardLine } from './text_ui';
import type { TerminalDialogSpec } from './terminal_dialog';

/** Describe the full parent command list, not just the controls that happened to fit in its strip. */
export function createContextHelp(bar: CommandBarModel, cue?: string): TerminalDialogSpec<never> {
  const lines: TextDashboardLine[] = [];
  const recommended = recommendedCommand(bar);
  const buttons = orderedCommands(bar);
  const keyWidth = Math.max(0, ...buttons.map((button) => (button.key ?? 'MENU').length));
  if (cue) lines.push({ segments: [{ text: cue, tone: 'amber', font: 'thin' }] });
  lines.push({ segments: [{ text: 'AVAILABLE HERE', tone: 'cyan', font: 'thick' }] });
  for (const button of buttons) {
    const disabled = button.enabled === false;
    const detail = button.blockedReason ?? button.detail;
    lines.push({
      segments: [
        {
          text: (button.key?.toUpperCase() ?? 'MENU').padEnd(keyWidth) + ' ',
          font: 'thick',
          tone: disabled ? 'amber' : button === recommended ? 'green' : 'cyan',
        },
        { text: button.label, font: 'thin', tone: disabled ? 'muted' : 'bright' },
        ...(detail && detail !== button.label
          ? [
              {
                text: ' / ' + detail,
                font: 'thin' as const,
                tone: disabled ? ('amber' as const) : ('normal' as const),
              },
            ]
          : []),
      ],
    });
  }
  for (const text of reference()) {
    const heading = text === text.toUpperCase();
    lines.push({ segments: [{ text, font: heading ? 'thick' : 'thin', tone: heading ? 'cyan' : 'normal' }] });
  }
  return { title: 'REFERENCE / ' + bar.context.toUpperCase(), kind: 'reference', lines };
}

/** Creates help reference lines. */
export function createHelpReferenceLines(state: GameState, actions: AvailableAction[]): string[] {
  return [
    'COSMIC VOYAGE REFERENCE',
    '',
    `CURRENT MODE: ${formatModeName(state)}`,
    ...formatCurrentActions(actions),
    ...reference(),
  ];
}

/** Common field guide for keyboard users, shown after local actions and their requirements. */
function reference(): string[] {
  return [
    '',
    'FLIGHT COMPUTER',
    '.  All commands for the current screen, including unavailable actions and their requirements',
    'F10  Pause, save, or switch between Guided, Standard and Classic assistance',
    'Cyan selection is yours. A pulsing marker suggests a step without moving your selection.',
    'Esc  Back one level. Enter selects. During a terminal reveal the first key completes the text.',
    '',
    'CONTRACTS',
    'J  Mission journal. Enter opens details. T tracks or untracks one job.',
    'N  Navigate from the journal. Mark a system, approach a local target or prepare the landing cursor.',
    'B  Cycle contract sites. JOB is the tracked objective; DEST is a navigation mark.',
    'Claimable means ready to deliver. Return to the issuer and select Missions to collect payment.',
    'O  Ship Operations / Ship Log keeps recent receipts. Selling a specimen does not claim a contract.',
    '',
    'TRAVEL',
    'Arrows  Move ship, cursor, or current menu selection',
    `${formatKey(CONFIG.KEY_BINDINGS.FINE_CONTROL)}  Fine control for careful movement`,
    `${formatKey(CONFIG.KEY_BINDINGS.BOOST)}  Boost drift in hyperspace`,
    `${formatKey(CONFIG.KEY_BINDINGS.PRIMARY_ACTION)}  Toggle flight or rover command selection`,
    `${formatKey(CONFIG.KEY_BINDINGS.SCIENCE_LOG)}  Science log, acquired dossiers and recorded habitats`,
    `${formatKey(CONFIG.KEY_BINDINGS.OBSERVATORY)}  Observatory: nearby contacts, spectra and destinations`,
    `${formatKey(CONFIG.KEY_BINDINGS.COMMUNICATIONS)}  Communications: depot broadcasts, service reports and destinations`,
    '',
    'HYPERSPACE',
    `${formatKey(CONFIG.KEY_BINDINGS.ENTER_SYSTEM)}  Enter a star system when on a contact`,
    `${formatKey(CONFIG.KEY_BINDINGS.SCAN_SYSTEM_OBJECT)}  Scan local space or current contact`,
    `Numpad 1/3/7/9  Diagonal drift, works with NumLock off`,
    `${formatKey(CONFIG.KEY_BINDINGS.TOGGLE_PROFILER)}  Toggle performance profiler`,
    `${formatKey(CONFIG.KEY_BINDINGS.GALAXY_MAP)}  Open top-down Milky Way navigation map`,
    '',
    'SYSTEM',
    `${formatKey(CONFIG.KEY_BINDINGS.CYCLE_TARGET)}  Cycle navigation target`,
    `${formatKey(CONFIG.KEY_BINDINGS.TARGET_MENU)}  Open navigation target menu`,
    `${formatKey(CONFIG.KEY_BINDINGS.SHIP_MENU)}  Open ship operations menu`,
    `${formatKey(CONFIG.KEY_BINDINGS.APPROACH_TARGET)}  Approach selected target automatically`,
    `${formatKey(CONFIG.KEY_BINDINGS.ACTIVATE_LAND_LIFTOFF)}  Orbit planet or dock at starbase when close`,
    'Backspace  Leave at the system boundary',
    `${formatKey(CONFIG.KEY_BINDINGS.ZOOM_IN)}/${formatKey(CONFIG.KEY_BINDINGS.ZOOM_OUT)}  Zoom system view`,
    '',
    'ORBIT / SURFACE / STARBASE',
    `Orbit: Left/Right choose body, Enter or Space selects landing, Esc breaks orbit`,
    'In orbit: D dossier, U settlements, B habitat. J then N selects a contract site; Enter confirms landing.',
    `Surface: ${formatKey(CONFIG.KEY_BINDINGS.SCAN)} scan, ${formatKey(CONFIG.KEY_BINDINGS.MINE)} mine, ${formatKey(CONFIG.KEY_BINDINGS.ACTIVATE_LAND_LIFTOFF)} liftoff`,
    `Starbase: arrows select, PgUp/PgDn page, Enter use, Esc overview, L depart`,
    `Galaxy: arrows pan, +/- zoom, Home recentres, G or Esc closes`,
    'Fieldwork: V observe, A analyse, D dossier. I opens specimen cargo. L launches when parked at the ship.',
  ];
}

/** Formats current actions. */
function formatCurrentActions(actions: AvailableAction[]): string[] {
  const visibleActions = actions
    .filter((action) => action.enabled)
    .filter((action) => action.id !== 'help')
    .slice(0, 8);

  if (visibleActions.length === 0) return ['No immediate contextual actions.'];

  return [
    'AVAILABLE NOW',
    ...visibleActions.map(
      (action) =>
        `${formatKey(action.key).padEnd(10)} ${action.label}${action.targetName ? `: ${action.targetName}` : ''}`
    ),
  ];
}

/** Formats mode name. */
function formatModeName(state: GameState): string {
  switch (state) {
    case 'hyperspace':
      return 'Hyperspace';
    case 'system':
      return 'Planetary Travel';
    case 'orbit':
      return 'Orbit';
    case 'planet':
      return 'Surface';
    case 'starbase':
      return 'Starbase';
  }
}

/** Formats key. */
function formatKey(key: string): string {
  if (key === ' ') return 'Space';
  if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight')
    return 'Arrows';
  if (key === 'Control') return 'Ctrl';
  return key;
}
