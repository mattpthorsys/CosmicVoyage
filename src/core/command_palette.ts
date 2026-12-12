import {
  commandButton,
  menuCommands,
  orderedCommands,
  recommendedCommand,
  type CommandBarButton,
  type CommandBarModel,
} from './command_bar';
import { moveSelection, type TextModalTableModel } from './text_ui';

const directionPairs = [
  ['MOVE_UP', 'MOVE_DOWN'],
  ['MOVE_LEFT', 'MOVE_RIGHT'],
  ['PAGE_UP', 'PAGE_DOWN'],
];

/** Limit the strip to the controls useful at a glance. The full keyboard order stays intact. */
export function compactCommands(model: CommandBarModel, columns: number): CommandBarModel {
  const all = orderedCommands(model);
  const limit = Math.max(18, columns - 2);
  const maxButtons = limit < 32 ? 3 : limit < 58 ? 4 : limit < 84 ? 6 : 7;
  /** Reserve cells for the key brackets and spacing as well as the label. */
  const width = (item: CommandBarButton) => item.label.length + (item.key ? item.key.length + 3 : 0) + 3;
  if (all.length <= maxButtons && (all.length <= 2 || all.reduce((n, item) => n + width(item), 0) <= limit))
    return model;
  const more = commandButton('more-commands', 'More', 'MORE_COMMANDS', {
    key: '.',
    detail: 'All commands and requirements',
  });
  const keep = new Set<string>();
  const recommended = recommendedCommand(model)?.id;
  const byId = new Map(all.map((button) => [button.id, button]));
  const byAction = new Map(all.map((button) => [button.action, button]));
  let remaining = limit * (limit < 84 ? 2 : 1) - width(more) - 2;

  /** Fit paired controls together, but never drop a player's focus or their active cue. */
  const reserve = (buttons: (CommandBarButton | undefined)[], required = false): void => {
    const candidates = buttons.filter((item): item is CommandBarButton => !!item && !keep.has(item.id));
    const cost = candidates.reduce((total, item) => total + width(item), 0);
    if (!required && (cost > remaining || keep.size + candidates.length >= maxButtons)) return;
    candidates.forEach((item) => keep.add(item.id));
    remaining -= cost;
  };
  reserve([byId.get(model.selectedButtonId ?? '')], true);
  reserve([byId.get(recommended ?? '')], true);
  reserve([byId.get('dialog-yes'), byId.get('dialog-no')], true);
  reserve([byId.get(model.primaryButtonId ?? '')]);
  // Match the binding, not a particular panel's name for its primary operation.
  reserve([byAction.get('ENTER_SYSTEM')], !keep.size);
  const paired = new Set<string>();
  for (const [a, b] of directionPairs) {
    if (byAction.has(a) && byAction.has(b)) {
      paired.add(a);
      paired.add(b);
    }
  }
  const other = all.filter((item) => !paired.has(item.action) && item.action !== 'QUIT');
  if (!other.length && paired.has('MOVE_UP')) {
    // Read-only terminals need both scroll directions and a way back, even on a second line.
    reserve([byAction.get('MOVE_UP'), byAction.get('MOVE_DOWN'), byAction.get('QUIT')], true);
  }
  for (const id of [
    'navigate',
    'track',
    'depart',
    'scan-local',
    'scan-object',
    'target-menu',
    'observe',
    'analyse',
    'cargo',
    'scan',
    'operations',
    'observatory',
    'missions',
  ])
    reserve([byId.get(id)]);
  reserve([byAction.get('QUIT')]);
  for (const button of other) reserve([button]);
  for (const pair of directionPairs) {
    if (paired.has(pair[0])) reserve(pair.map((action) => byAction.get(action)));
  }

  if (keep.size === all.length) return model;
  return {
    ...model,
    leftButtons: [],
    rightButtons: [],
    buttons: [...all.filter((item) => keep.has(item.id)), more],
  };
}

/** A temporary view over the current commands. Its parent and that parent's cursor remain untouched. */
export class CommandPalette {
  readonly items: CommandBarButton[];
  selection: number;
  offset = 0;
  /** Start with the parent's keyboard selection before considering a suggestion. */
  constructor(readonly source: CommandBarModel) {
    this.items = orderedCommands(source);
    const selected = source.selectedButtonId ?? recommendedCommand(source)?.id;
    this.selection = Math.max(
      0,
      this.items.findIndex((item) => item.id === selected)
    );
  }

  /** Never delegate shortcuts or held keys to the parent while browsing. */
  input(action: string, rows: number): CommandBarButton | 'close' | undefined {
    if (['QUIT', 'LEAVE_SYSTEM', 'MORE_COMMANDS'].includes(action)) return 'close';
    if (action === 'ENTER_SYSTEM') {
      const choice = this.items[this.selection];
      if (choice && choice.enabled !== false) return choice;
    }
    const page = this.visibleRows(rows);
    const step =
      action === 'PAGE_UP'
        ? -page
        : action === 'PAGE_DOWN'
          ? page
          : action === 'MOVE_UP' || action === 'MOVE_LEFT'
            ? -1
            : ['MOVE_DOWN', 'MOVE_RIGHT', 'CYCLE_TARGET'].includes(action)
              ? 1
              : 0;
    const viewport = moveSelection(this.selection, step, this.items.length, page, this.offset);
    this.selection = viewport.selectedIndex;
    this.offset = viewport.viewOffset;
  }

  /** Reserve wrapped text for unavailable actions and contextual descriptions. */
  private visibleRows(rows: number): number {
    return Math.max(1, Math.min(this.items.length, rows - 16));
  }

  /** Keep the selected row visible after a resize. */
  model(rows: number, cols: number): TextModalTableModel {
    const visibleRowCount = this.visibleRows(rows);
    this.offset = moveSelection(
      this.selection,
      0,
      this.items.length,
      visibleRowCount,
      this.offset
    ).viewOffset;
    const cue = recommendedCommand(this.source);
    return {
      title: 'COMMANDS',
      subtitle: this.source.context.toUpperCase(),
      columns: ['KEY', 'ACTION'],
      widths: [7, Math.max(8, Math.min(46, cols - 19))],
      rows: this.items.map((item) => ({
        id: item.id,
        cells: [item.key?.toUpperCase() ?? '', item.label],
        detail: item.blockedReason ?? item.detail ?? item.label,
        tone:
          item.enabled === false ? 'amber' : item.tone === 'red' ? 'red' : item === cue ? 'match' : 'normal',
        detailTone: item.enabled === false ? 'amber' : 'cyan',
      })),
      selectedIndex: this.selection,
      viewOffset: this.offset,
      visibleRowCount,
      detailLineCount: 3,
      footer: ['Enter select  Esc back'],
    };
  }

  /** The list must never contain a nested More command. */
  bar(): CommandBarModel {
    const current = this.items[this.selection];
    return menuCommands('commands', current?.enabled !== false ? 'Select' : undefined, false);
  }
}
