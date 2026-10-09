/** Reads import completion from the exact session key and a completed frame from the new runtime. */
function readBrowserImportResult({
  sessionKey,
  previousCheckpoint,
  uploadedAt,
  seed,
  location,
  previousRendererId,
  needsEncounter,
}) {
  for (const [panelId, messageId] of [
    ['splashScreen', 'splashMessage'],
    ['gameMenu', 'gameMenuMessage'],
  ]) {
    const panel = document.getElementById(panelId);
    const message = document.getElementById(messageId)?.textContent ?? '';
    if (panel && !panel.hidden && /^(Import failed:|Unable to start:)/.test(message))
      return { ok: false, message };
  }
  if (!document.getElementById('splashScreen')?.hidden) return null;
  const checkpoint = sessionStorage.getItem(sessionKey);
  if (!checkpoint || checkpoint === previousCheckpoint) return null;
  let imported;
  try {
    imported = JSON.parse(checkpoint);
  } catch {
    return null;
  }
  if (
    !imported ||
    typeof imported.savedAt !== 'string' ||
    imported.seed !== seed ||
    imported.savedAt === uploadedAt ||
    Object.entries(location).some(([key, value]) => imported.location?.[key] !== value)
  )
    return null;
  const frame = window.__cosmicBrowserImportFrames?.lastFrame;
  const sceneKind = location.kind === 'planet' ? 'surface' : location.kind;
  if (
    !frame ||
    frame.rendererId === previousRendererId ||
    frame.kind !== sceneKind ||
    (needsEncounter && !frame.hasEncounter)
  )
    return null;
  return { ok: true };
}

/** Installs a passive renderer observer before the first game, then returns a public save-picker importer. */
async function createBrowserSaveImporter(page) {
  const sessionKey = await page.evaluate(async () => {
    const { SESSION_SAVE_KEY } = await import('/src/core/save_game.ts');
    if (window.__cosmicBrowserImportFrames) return SESSION_SAVE_KEY;
    const { RendererFacade } = await import('/src/rendering/renderer_facade.ts');
    const state = { nextRendererId: 0, lastFrame: null };
    window.__cosmicBrowserImportFrames = state;
    const rendererIds = new WeakMap();
    const pendingFrames = new WeakMap();
    const prototype = RendererFacade.prototype;
    const drawScene = prototype.drawScene;
    const drawSurfaceLoading = prototype.drawSurfaceLoading;

    /** Records the prepared scene while forwarding all arguments and return values unchanged. */
    prototype.drawScene = function (scene) {
      const result = drawScene.call(this, scene);
      pendingFrames.set(this, { kind: scene.kind, hasEncounter: Boolean(scene.encounter) });
      return result;
    };
    /** Distinguishes a loading placeholder from the ready surface scene without inspecting its colour. */
    prototype.drawSurfaceLoading = function (...args) {
      const result = drawSurfaceLoading.apply(this, args);
      pendingFrames.set(this, { kind: 'surface-loading', hasEncounter: false });
      return result;
    };
    for (const method of ['renderBufferFull', 'renderDiff']) {
      const render = prototype[method];
      /** Acknowledges the frame only after the production renderer has committed its buffered drawing. */
      prototype[method] = function (...args) {
        const result = render.apply(this, args);
        const frame = pendingFrames.get(this);
        if (frame) {
          if (!rendererIds.has(this)) rendererIds.set(this, ++state.nextRendererId);
          state.lastFrame = { ...frame, rendererId: rendererIds.get(this) };
          pendingFrames.delete(this);
        }
        return result;
      };
    }
    return SESSION_SAVE_KEY;
  });

  /** Waits for this import, rather than the previous fixture's checkpoint, autosave or canvas pixels. */
  return async function load(save) {
    const baseline = await page.evaluate((key) => {
      return {
        previousCheckpoint: sessionStorage.getItem(key),
        previousRendererId: window.__cosmicBrowserImportFrames.lastFrame?.rendererId ?? null,
      };
    }, sessionKey);
    await page.locator('#saveImportInput').setInputFiles({
      name: 'browser-fixture.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(save)),
    });
    const resultHandle = await page.waitForFunction(
      readBrowserImportResult,
      {
        ...baseline,
        sessionKey,
        uploadedAt: save.savedAt,
        seed: save.seed,
        location: save.location,
        needsEncounter: Boolean(
          save.location.kind === 'planet' &&
          save.player.terrainVehicle.deployed &&
          save.xenobiology?.activeSiteId
        ),
      },
      { timeout: 30000 }
    );
    try {
      const result = await resultHandle.jsonValue();
      if (!result.ok) throw new Error(result.message);
    } finally {
      await resultHandle.dispose();
    }
    await page.waitForTimeout(500);
  };
}

module.exports = { createBrowserSaveImporter, readBrowserImportResult };
