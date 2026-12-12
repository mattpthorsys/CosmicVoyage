export type CommandBarButtonTone = 'normal' | 'green' | 'red' | 'muted';

export interface CommandBarButton {
  id: string;
  label: string;
  action: string;
  key?: string;
  tone?: CommandBarButtonTone;
  enabled?: boolean;
  detail?: string;
  blockedReason?: string;
}

export interface CommandBarModel {
  context: string;
  targetName?: string;
  primaryButtonId?: string;
  /** An advisory cue never owns keyboard focus or changes what Enter will do. */
  recommendedButtonId?: string | null;
  selectedButtonId?: string;
  leftButtons?: CommandBarButton[];
  buttons: CommandBarButton[];
  rightButtons?: CommandBarButton[];
}

/** Keep keyboard order and rendered order identical across all command zones. */
export function orderedCommands(model: CommandBarModel): CommandBarButton[] {
  return [...(model.leftButtons ?? []), ...model.buttons, ...(model.rightButtons ?? [])].filter(
    (button) => button.id !== 'red-reserved'
  );
}

/** Safety-critical controls require an explicit choice, never a flashing prompt. */
export function recommendedCommand(model: CommandBarModel): CommandBarButton | undefined {
  const id = model.recommendedButtonId === undefined ? model.primaryButtonId : model.recommendedButtonId;
  if (!id || ['leave-system', 'depart', 'launch', 'confirm', 'fire', 'yes'].includes(id)) return;
  return orderedCommands(model).find(
    (button) => button.id === id && button.enabled !== false && button.tone !== 'red'
  );
}

/** Creates a command-bar button model for one gameplay action. */
export function commandButton(
  id: string,
  label: string,
  action: string,
  options: Partial<Omit<CommandBarButton, 'id' | 'label' | 'action'>> = {}
): CommandBarButton {
  return {
    id,
    label,
    action,
    enabled: true,
    tone: 'normal',
    ...options,
  };
}

/** A menu owns its own strip, even when displayed over an interactive flight screen. */
export function menuCommands(context: string, verb?: string, paged = true): CommandBarModel {
  return {
    context,
    buttons: [
      commandButton('up', 'Previous', 'MOVE_UP', { key: 'Up' }),
      commandButton('down', 'Next', 'MOVE_DOWN', { key: 'Down' }),
      ...(paged
        ? [
            commandButton('page-up', 'Page up', 'PAGE_UP', { key: 'PgUp' }),
            commandButton('page-down', 'Page down', 'PAGE_DOWN', { key: 'PgDn' }),
          ]
        : []),
      ...(verb ? [commandButton('use', verb, 'ENTER_SYSTEM', { key: 'Enter' })] : []),
      commandButton('return', 'Back', 'QUIT', { key: 'Esc' }),
    ],
  };
}

/** Directional controls for reticles, landing coordinates and map panning. */
export function cursorCommands(context: string, verb?: string): CommandBarModel {
  const bar = menuCommands(context, verb, false);
  bar.buttons.splice(
    0,
    2,
    ...['Left', 'Right', 'Up', 'Down'].map((key) =>
      commandButton(key.toLowerCase(), key, 'MOVE_' + key.toUpperCase(), { key })
    )
  );
  return bar;
}
