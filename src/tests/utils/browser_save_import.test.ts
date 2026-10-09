import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readBrowserImportResult } from '../../../scripts/browser_save_import.cjs';
import { SESSION_SAVE_KEY } from '../../core/save_game';

const location = { kind: 'planet', worldX: 1, worldY: 0, systemSlot: 0, bodyPath: 'planet:0' };
const uploadedAt = '2026-10-09T00:00:00.000Z';
const previousCheckpoint = JSON.stringify({
  seed: 'browser-import',
  savedAt: '2026-10-09T00:00:01.000Z',
  location,
});
const probe = {
  sessionKey: SESSION_SAVE_KEY,
  previousCheckpoint,
  uploadedAt,
  seed: 'browser-import',
  location,
  previousRendererId: 1,
  needsEncounter: true,
};

/** Writes a runtime checkpoint with the same seed and location as the previously imported fixture. */
function writeCheckpoint(savedAt = '2026-10-09T00:00:02.000Z', address = location): void {
  sessionStorage.setItem(SESSION_SAVE_KEY, JSON.stringify({ seed: probe.seed, savedAt, location: address }));
}

/** Supplies observed frame metadata without fabricating canvas brightness or changing a Game instance. */
function renderedFrame(rendererId = 2, kind = 'surface', hasEncounter = true): void {
  Reflect.set(window, '__cosmicBrowserImportFrames', {
    lastFrame: { rendererId, kind, hasEncounter },
  });
}

beforeEach(() => {
  document.body.innerHTML = `
    <div id="splashScreen" hidden><span id="splashMessage"></span></div>
    <div id="gameMenu" hidden><span id="gameMenuMessage"></span></div>`;
  sessionStorage.clear();
  writeCheckpoint();
  renderedFrame();
});

afterEach(() => {
  sessionStorage.clear();
  document.body.innerHTML = '';
  Reflect.deleteProperty(window, '__cosmicBrowserImportFrames');
});

describe('browser save-import acknowledgement', () => {
  it('waits for the new renderer when a previous autosave differs from the fixture timestamp', () => {
    renderedFrame(1);
    expect(readBrowserImportResult(probe)).toBeNull();
    renderedFrame(2);
    expect(readBrowserImportResult(probe)).toEqual({ ok: true });
  });

  it('does not accept a previous checkpoint just because the displayed frame changed', () => {
    sessionStorage.setItem(SESSION_SAVE_KEY, previousCheckpoint);
    expect(readBrowserImportResult(probe)).toBeNull();
  });

  it('waits past the uploaded snapshot until the restored runtime writes its own checkpoint', () => {
    writeCheckpoint(uploadedAt);
    expect(readBrowserImportResult(probe)).toBeNull();
    writeCheckpoint();
    expect(readBrowserImportResult(probe)).toEqual({ ok: true });
  });

  it.each(['surface-loading', 'orbit'])('refuses a fresh %s frame while waiting for a surface', (kind) => {
    renderedFrame(2, kind);
    expect(readBrowserImportResult(probe)).toBeNull();
  });

  it('waits until an imported encounter has actually been drawn', () => {
    renderedFrame(2, 'surface', false);
    expect(readBrowserImportResult(probe)).toBeNull();
    expect(readBrowserImportResult({ ...probe, needsEncounter: false })).toEqual({ ok: true });
  });

  it('reads the current session key even when matching legacy storage was inserted first', () => {
    const checkpoint = sessionStorage.getItem(SESSION_SAVE_KEY)!;
    sessionStorage.clear();
    sessionStorage.setItem('cosmic-voyage.session.v1', checkpoint);
    expect(readBrowserImportResult(probe)).toBeNull();
    sessionStorage.setItem(SESSION_SAVE_KEY, checkpoint);
    expect(readBrowserImportResult(probe)).toEqual({ ok: true });
  });

  it('refuses a checkpoint belonging to another destination', () => {
    writeCheckpoint(undefined, { ...location, worldX: 2 });
    expect(readBrowserImportResult(probe)).toBeNull();
  });

  it.each([
    ['splashScreen', 'splashMessage', 'Unable to start: invalid destination'],
    ['gameMenu', 'gameMenuMessage', 'Import failed: invalid save'],
  ])('reports an import failure displayed in %s immediately', (panelId, messageId, message) => {
    document.getElementById(panelId)!.hidden = false;
    document.getElementById(messageId)!.textContent = message;
    expect(readBrowserImportResult(probe)).toEqual({ ok: false, message });
  });

  it('ignores old failure messages in a hidden splash screen after a successful import', () => {
    document.getElementById('splashMessage')!.textContent = 'Import failed: previous attempt';
    expect(readBrowserImportResult(probe)).toEqual({ ok: true });
  });

  it.each(['{', 'null', '{}'])('waits when the pending checkpoint contains %s', (checkpoint) => {
    sessionStorage.setItem(SESSION_SAVE_KEY, checkpoint);
    expect(readBrowserImportResult(probe)).toBeNull();
  });
});
