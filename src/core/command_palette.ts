import {
  commandButton,
  menuCommands,
  orderedCommands,
  recommendedCommand,
  type CommandBarButton,
  type CommandBarModel,
} from './command_bar';
import { moveSelection, type TextModalTableModel } from './text_ui';

/** Limit the strip to the controls useful at a glance. The full keyboard order stays intact. */
export function compactCommands(model: CommandBarModel, columns: number): CommandBarModel {
  const all = orderedCommands(model);
  const limit = Math.max(18, columns - 2);
  const maxButtons = limit < 32 ? 3 : limit < 58 ? 4 : limit < 84 ? 6 : 7;
  /** Reserve cells for the key brackets and spacing as well as the label. */
  const width = (item: CommandBarButton) => item.label.length + (item.key ? item.key.length + 3 : 0) + 3;
  if (all.length <= maxButtons && (all.length <= 2 || all.reduce((n, item) => n + width(item), 0) <= limit))
    return model;
  const keep = new Set<string>();
  const more = commandButton('more-commands', 'More', 'MORE_COMMANDS', {
    key: '.',
    detail: 'All commands and requirements',
  });
  let remaining = limit * (limit < 84 ? 2 : 1) - width(more) - 2;
  const recommended = recommendedCommand(model)?.id;
  const priority = [
    model.selectedButtonId,
    recommended,
    model.primaryButtonId,
    'use',
    'navigate',
    'track',
    'return',
    'scan-local',
    'scan-object',
    'target-menu',
    'observe',
    'analyse',
    'cargo',
    'scan',
    'operations',
    'missions',
    ...all.map((item) => item.id),
  ];
  for (const id of priority) {
    if (!id || keep.has(id) || keep.size >= maxButtons - 1) continue;
    const button = all.find((item) => item.id === id);
    if (!button || (id !== recommended && keep.size && width(button) > remaining)) continue;
    keep.add(id);
    remaining -= width(button);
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
