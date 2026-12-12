import { describe, expect, it, vi } from 'vitest';
import { commandButton } from '../../core/command_bar';
import { eventManager, GameEvents } from '../../core/event_manager';
import { CommandStripUpdater } from '../../rendering/command_strip_updater';
import { TEXT_PALETTE } from '../../rendering/text_palette';

describe('CommandStripUpdater command bar', () => {
  it('renders themed command bar buttons and publishes selected actions', () => {
    const element = document.createElement('div');
    const updater = new CommandStripUpdater(element);
    const publish = vi.spyOn(eventManager, 'publish').mockImplementation(() => undefined);

    updater.update({
      context: 'interstellar',
      targetName: 'Rho N 2.0c',
      primaryButtonId: 'enter',
      selectedButtonId: 'scan',
      leftButtons: [commandButton('enter', 'Enter System', 'ENTER_SYSTEM', { tone: 'green', key: 'Enter' })],
      buttons: [commandButton('scan', 'Scan', 'SCAN_SYSTEM_OBJECT', { key: 's' })],
      rightButtons: [commandButton('alert', 'Alert', 'RED_RESERVED', { tone: 'red', enabled: false })],
    });

    const buttons = [...element.querySelectorAll('button')];
    expect(buttons.map((button) => button.textContent)).toEqual([
      '[ENTER] Enter System *',
      '[S] Scan',
      'Alert',
    ]);
    expect(buttons[0].style.backgroundColor).not.toBe('');
    expect(buttons[1].style.backgroundColor).toBe(TEXT_PALETTE.cyanActive);
    expect(buttons[1].style.color).toBe(TEXT_PALETTE.inverseText);
    expect(buttons[0].classList.contains('cosmic-command-button-green')).toBe(true);
    expect(document.getElementById('cosmic-command-bar-styles')?.textContent).toContain(
      'cosmic-command-green-flash'
    );

    buttons[0].click();
    buttons[2].click();

    expect(publish).toHaveBeenCalledWith(GameEvents.COMMAND_BAR_ACTION_SELECTED, {
      id: 'enter',
      action: 'ENTER_SYSTEM',
    });
    expect(publish).toHaveBeenCalledTimes(1);
    publish.mockRestore();
  });

  it('separates one recommendation from focus and gives a disabled control a reason', () => {
    const element = document.createElement('div');
    const updater = new CommandStripUpdater(element);
    const model = {
      context: 'field',
      selectedButtonId: 'scan',
      recommendedButtonId: 'cargo',
      buttons: [
        commandButton('scan', 'Scan', 'SCAN'),
        commandButton('cargo', 'Cargo', 'ROVER_CARGO'),
        commandButton('launch', 'Launch', 'ACTIVATE_LAND_LIFTOFF', {
          tone: 'green',
          enabled: false,
          blockedReason: 'Return to ship.',
        }),
      ],
    };
    updater.update(model);
    expect(element.querySelectorAll('.cosmic-command-button-green')).toHaveLength(1);
    expect(element.querySelector('.cosmic-command-button-green')?.textContent).toContain('Cargo');
    expect(element.querySelector('[data-focused=true]')?.textContent).toContain('Scan');
    expect(element.querySelector('button:disabled')?.getAttribute('title')).toBe('Return to ship.');
    updater.update({ ...model, recommendedButtonId: 'launch' });
    expect(element.querySelector('.cosmic-command-button-green')).toBeNull();
    expect(document.getElementById('cosmic-command-bar-styles')?.textContent).not.toContain('infinite');
  });

  it('retains command nodes and hides the reserved alert placeholder', () => {
    const element = document.createElement('div');
    const updater = new CommandStripUpdater(element);
    const model = {
      context: 'interstellar',
      buttons: [commandButton('move', 'Move', 'TRAVEL_MOVE', { key: 'Arrows' })],
      rightButtons: [commandButton('red-reserved', 'Alert', 'RED_RESERVED', { tone: 'red', enabled: false })],
    };
    updater.update(model);
    const move = element.querySelector('button');
    expect(element.textContent).not.toContain('Alert');

    updater.update({ ...model, selectedButtonId: 'move' });
    expect(element.querySelector('button')).toBe(move);
    expect(element.querySelector('button')?.style.color).toBe(TEXT_PALETTE.inverseText);
  });
});
