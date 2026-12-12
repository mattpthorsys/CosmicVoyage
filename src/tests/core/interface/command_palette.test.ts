import { describe, expect, it } from 'vitest';
import { CommandPalette, compactCommands } from '../../../core/command_palette';
import { commandButton, menuCommands, orderedCommands } from '../../../core/command_bar';

const field = {
  context: 'field',
  leftButtons: [commandButton('target', 'Target', 'CYCLE_TARGET', { key: 'Tab' })],
  buttons: Array.from({ length: 14 }, (_, i) =>
    commandButton('item-' + i, 'Action ' + i, 'ACTION_' + i, { key: String(i) })
  ),
  rightButtons: [
    commandButton('launch', 'Launch', 'LAUNCH', { enabled: false, blockedReason: 'Return to ship' }),
  ],
  selectedButtonId: 'item-11',
  recommendedButtonId: 'item-9',
};

describe('adaptive command strip', () => {
  it.each([22, 35, 64, 95, 135])('keeps focus, guidance and More at %i columns', (columns) => {
    const visible = orderedCommands(compactCommands(field, columns)).map((item) => item.id);
    expect(visible).toEqual(expect.arrayContaining(['item-11', 'item-9', 'more-commands']));
    expect(visible.length).toBeLessThanOrEqual(7);
    expect(orderedCommands(field)).toHaveLength(16);
  });
  it('keeps keyboard context and explains blocked actions without executing them', () => {
    const palette = new CommandPalette(field);
    expect(palette.input('ENTER_SYSTEM', 30)).toMatchObject({ action: 'ACTION_11' });
    palette.input('PAGE_DOWN', 30);
    const model = palette.model(22, 28);
    expect(model.rows[model.selectedIndex].detail).toBe('Return to ship');
    expect(model.viewOffset + model.visibleRowCount).toBeGreaterThan(model.selectedIndex);
    expect(palette.input('ENTER_SYSTEM', 22)).toBeUndefined();
    expect(palette.input('QUIT', 22)).toBe('close');
  });

  it('keeps the actual Enter action in the strip even if a service calls it Review', () => {
    const depot = menuCommands('services');
    depot.buttons.push(commandButton('review', 'Review selected', 'ENTER_SYSTEM', { key: 'Enter' }));
    for (const width of [20, 40, 86, 110]) {
      expect(orderedCommands(compactCommands(depot, width)).some((item) => item.id === 'review')).toBe(true);
    }
  });

  it('preserves both directions and Back when a scrollable screen has very little space', () => {
    const visible = compactCommands(menuCommands('reference'), 20);
    expect(orderedCommands(visible).map((button) => button.id)).toEqual([
      'up',
      'down',
      'return',
      'more-commands',
    ]);
    const station = menuCommands('starbase', 'Select', false);
    station.buttons.push(commandButton('depart', 'Depart', 'ACTIVATE_LAND_LIFTOFF', { key: 'L' }));
    expect(orderedCommands(compactCommands(station, 24)).map((button) => button.id)).toEqual([
      'use',
      'depart',
      'more-commands',
    ]);
  });
});
