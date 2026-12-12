import { describe, expect, it } from 'vitest';
import { createContextHelp, createHelpReferenceLines } from '../../../core/help_reference';
import { firstVoyageCue } from '../../../core/flight_assistance';
import { TerminalDialog } from '../../../core/terminal_dialog';
import { commandButton } from '../../../core/command_bar';
import { createAvailableActions } from '../../../core/available_actions';
import { Player } from '../../../core/player';

describe('help reference', () => {
  it('shows disabled reasons before the reference and scrolls rather than closing on arrows', () => {
    const help = createContextHelp(
      {
        context: 'field',
        buttons: [
          commandButton('cargo', 'Collect', 'BIOLOGY_COLLECT', {
            enabled: false,
            blockedReason: 'Needs stasis',
          }),
        ],
      },
      'Approach the habitat'
    );
    const dialog = new TerminalDialog();
    dialog.open(help);
    const model = dialog.createModel(40, 23);
    expect(JSON.stringify(model.lines)).toContain('Needs stasis');
    expect(dialog.action('MOVE_DOWN', model)).toBeUndefined();
    expect(dialog.viewOffset).toBe(1);
    dialog.action('PAGE_DOWN', model);
    expect(dialog.viewOffset).toBeGreaterThan(1);
    expect(dialog.action('HELP', model)).toEqual({ kind: 'dismiss' });
    expect(dialog.isOpen).toBe(false);
  });

  it('directs the pilot to the real starting contact and never through unrelated systems', () => {
    expect(firstVoyageCue({ state: 'hyperspace', x: 0, y: 0 })?.text).toContain('Right');
    expect(firstVoyageCue({ state: 'hyperspace', x: 1, y: 0 })?.button).toBe('enter-system');
    expect(firstVoyageCue({ state: 'hyperspace', x: 25, y: 0 })).toBeUndefined();
    const local = { state: 'system' as const, x: 1, y: 0, station: 'Test Base' };
    expect(firstVoyageCue(local)?.text).toContain('Test Base');
    expect(firstVoyageCue({ ...local, dockable: true })?.button).toBe('land-dock');
    expect(firstVoyageCue({ ...local, x: 12 })).toBeUndefined();
  });
  it('includes contextual actions and major mode references', () => {
    const player = new Player();
    const actions = createAvailableActions({
      state: 'hyperspace',
      player,
      system: null,
      planet: null,
      starbase: null,
      isNearHyperspaceSystem: true,
      nearbySystemName: 'Test-1A',
    });

    const lines = createHelpReferenceLines('hyperspace', actions);

    expect(lines).toContain('COSMIC VOYAGE REFERENCE');
    expect(lines).toContain('CURRENT MODE: Hyperspace');
    expect(lines.some((line) => line.includes('Enter System: Test-1A'))).toBe(true);
    expect(lines).toContain('ORBIT / SURFACE / STARBASE');
  });
});
