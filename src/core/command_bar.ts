export type CommandBarButtonTone = 'normal' | 'green' | 'red' | 'muted';

export interface CommandBarButton {
  id: string;
  label: string;
  action: string;
  key?: string;
  tone?: CommandBarButtonTone;
  enabled?: boolean;
  detail?: string;
}

export interface CommandBarModel {
  context: string;
  targetName?: string;
  primaryButtonId?: string;
  selectedButtonId?: string;
  leftButtons?: CommandBarButton[];
  buttons: CommandBarButton[];
  rightButtons?: CommandBarButton[];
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
