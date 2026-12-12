import { RenderStats, ScreenBuffer } from './screen_buffer';
import { DrawingContext } from './drawing_context';
import { NebulaRenderer } from './nebula_renderer';
import { getNebulaColourProvider } from './nebula_colour_provider';
import { HyperspaceRenderStats, SceneRenderer, SurfaceVehicleOverlayModel } from './scene_renderer';
import { StatusBarUpdater as ImportedStatusBarUpdater } from './status_bar_updater'; // Keep alias
import { CommandStripUpdater } from './command_strip_updater';
import { Player } from '../core/player';
import { SolarSystem } from '../entities/solar_system';
import { Planet } from '../entities/planet';
import { Starbase } from '../entities/starbase';
import { logger } from '../utils/logger';
import { CONFIG } from '../config';
import {
  CommandStripUpdateEvent,
  eventManager,
  GameEvents,
  StatusUpdateEvent,
  Unsubscribe,
} from '../core/event_manager';
import { SystemDataGenerator } from '../generation/system_data_generator';
import { StarbaseScreenModel } from '../core/starbase_ui';
import { OrbitScreenModel } from '../core/orbit_ui';
import { HyperspaceSurveyService } from '../core/hyperspace_survey';
import { TextModalTableModel } from '../core/text_ui';
import { drawSurfaceEncounter } from './surface_encounter_renderer';
import { TEXT_PALETTE } from './text_palette';
import { getShortcutFontMask } from './shortcut_text';
import { createPlayerViewSnapshot, SceneViewModel } from './scene_view_model';
import { GalaxyMapRenderer } from './galaxy_map_renderer';
import type { GalaxyMapModel } from '../core/galaxy_map';
import type { ObservatoryScreenModel } from '../core/observatory';
import { drawObservatory } from './observatory_renderer';
import type { TerminalDialogModel } from '../core/terminal_dialog';
import { drawTerminalDialog } from './terminal_dialog_renderer';

/**
 * Facade class for the rendering system.
 * Initializes and coordinates the different rendering components.
 * Provides the main interface for the Game class to interact with rendering.
 */
export class RendererFacade {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private overlayCanvas: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;
  private orbitCanvas: HTMLCanvasElement;
  private orbitCtx: CanvasRenderingContext2D;
  private screenBuffer: ScreenBuffer; // Main buffer
  private drawingContext: DrawingContext;
  private nebulaRenderer: NebulaRenderer;
  private sceneRenderer: SceneRenderer;
  private galaxyMapRenderer: GalaxyMapRenderer;
  private statusBarUpdater: ImportedStatusBarUpdater; // Use imported alias
  private commandStripUpdater: CommandStripUpdater | null = null;
  private readonly eventUnsubscribers: Unsubscribe[];
  private readonly orbitAssetQueue = new Set<Planet>();
  private orbitAssetPreparationHandle: { kind: 'idle' | 'timeout'; id: number } | null = null;
  private destroyed = false;
  private hudResizePending = false;
  private hudObserver?: ResizeObserver;
  private layoutInvalidated = false;

  /** Initializes RendererFacade. */
  constructor(
    canvasId: string,
    statusBarId: string,
    systemDataGenerator: SystemDataGenerator,
    hyperspaceSurveyService: HyperspaceSurveyService | null = null
  ) {
    logger.info('[RendererFacade] Constructing instance...');
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
    const orbitCanvas = document.getElementById(`${canvasId}Orbit`) as HTMLCanvasElement | null;
    const overlayCanvas = document.getElementById(`${canvasId}Overlay`) as HTMLCanvasElement | null;
    const statusBarElement = document.getElementById(statusBarId) as HTMLElement | null;
    const commandStripElement = document.getElementById('commandStrip') as HTMLElement | null;

    // Validate canvas and context (same as before)
    if (!canvas || typeof canvas.getContext !== 'function') {
      const msg = `Canvas element "#${canvasId}" not found or not supported.`;
      logger.error(`[RendererFacade] ${msg}`);
      throw new Error(msg);
    }
    if (!overlayCanvas || typeof overlayCanvas.getContext !== 'function') {
      const msg = `Overlay canvas element "#${canvasId}Overlay" not found or not supported.`;
      logger.error(`[RendererFacade] ${msg}`);
      throw new Error(msg);
    }
    if (!orbitCanvas || typeof orbitCanvas.getContext !== 'function') {
      const msg = `Orbit canvas element "#${canvasId}Orbit" not found or not supported.`;
      logger.error(`[RendererFacade] ${msg}`);
      throw new Error(msg);
    }
    if (!statusBarElement) {
      const msg = `Status bar element "#${statusBarId}" not found.`;
      logger.error(`[RendererFacade] ${msg}`);
      throw new Error(msg);
    }
    const ctx = canvas.getContext('2d', { alpha: true }); // Ensure alpha for transparency between layers
    const orbitCtx = orbitCanvas.getContext('2d', { alpha: true });
    const overlayCtx = overlayCanvas.getContext('2d', { alpha: true });
    if (!ctx) {
      const msg = 'Failed to get 2D rendering context from canvas.';
      logger.error(`[RendererFacade] ${msg}`);
      throw new Error(msg);
    }
    if (!overlayCtx) {
      const msg = 'Failed to get 2D rendering context from the overlay canvas.';
      logger.error(`[RendererFacade] ${msg}`);
      throw new Error(msg);
    }
    if (!orbitCtx) {
      const msg = 'Failed to get the orbital raster context.';
      logger.error(`[RendererFacade] ${msg}`);
      throw new Error(msg);
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.orbitCanvas = orbitCanvas;
    this.orbitCtx = orbitCtx;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCtx;

    // Initialize components (same as before)
    this.screenBuffer = new ScreenBuffer(this.canvas, this.ctx, false, this.orbitCanvas, this.orbitCtx);
    this.drawingContext = new DrawingContext(this.screenBuffer);
    this.nebulaRenderer = new NebulaRenderer(getNebulaColourProvider());
    this.statusBarUpdater = new ImportedStatusBarUpdater(statusBarElement); // Use alias
    this.commandStripUpdater = commandStripElement ? new CommandStripUpdater(commandStripElement) : null;
    // Fonts and responsive wrapping can settle after the last data event. Only queue layout work;
    // a ResizeObserver must never resize and blank a finished canvas in the middle of a paint.
    if (typeof ResizeObserver !== 'undefined') {
      this.hudObserver = new ResizeObserver(() => {
        this.hudResizePending = true;
      });
      this.hudObserver.observe(statusBarElement);
      if (commandStripElement) this.hudObserver.observe(commandStripElement);
    }
    this.sceneRenderer = new SceneRenderer(
      this.screenBuffer,
      this.drawingContext,
      this.nebulaRenderer,
      systemDataGenerator,
      hyperspaceSurveyService
    );
    this.galaxyMapRenderer = new GalaxyMapRenderer(this.screenBuffer, systemDataGenerator.getGalaxyModel());

    this.eventUnsubscribers = [
      eventManager.subscribe(GameEvents.STATUS_UPDATE_NEEDED, (data) => {
        this._handleStatusUpdate(data);
      }),
      eventManager.subscribe(GameEvents.COMMAND_STRIP_UPDATE_NEEDED, (data) => {
        this._handleCommandStripUpdate(data);
      }),
    ];

    logger.info('[RendererFacade] All components instantiated.');
    this.fitToScreen(); // Initial size calculation
    logger.info('[RendererFacade] Construction complete.');
  }

  /** Returns canvas. */
  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /** Returns context. */
  public getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  /** Returns the transparent context used for animated HUD and terminal overlays. */
  public getOverlayContext(): CanvasRenderingContext2D {
    return this.overlayCtx;
  }

  /** Returns the transparent canvas layered above the main scene. */
  public getOverlayCanvas(): HTMLCanvasElement {
    return this.overlayCanvas;
  }

  /** Returns char width px. */
  public getCharWidthPx(): number {
    return this.screenBuffer.getCharWidthPx();
  }

  /** Returns char height px. */
  public getCharHeightPx(): number {
    return this.screenBuffer.getCharHeightPx();
  }

  /** Returns grid cols. */
  public getGridCols(): number {
    return this.screenBuffer.getCols();
  }

  /** Returns grid rows. */
  public getGridRows(): number {
    return this.screenBuffer.getRows();
  }

  /** Returns and clears the pending main-scene redraw request from a canvas resize. */
  public consumeLayoutInvalidation(): boolean {
    // Canvas resizing erases its pixels. Resize only at the beginning of the frame that repaints it,
    // not in an independent animation callback that can run after the game has drawn.
    if (this.hudResizePending) this.fitToScreen();
    const invalidated = this.layoutInvalidated;
    this.layoutInvalidated = false;
    return invalidated;
  }

  /** Discards projected/orbital caches after a discontinuous journey without altering natural galaxy data. */
  invalidateWorldScene(): void {
    this.cancelOrbitAssetPreparation();
    this.sceneRenderer.clearCaches();
    this.layoutInvalidated = true;
  }

  /** Handler for the statusUpdateNeeded event. */
  private _handleStatusUpdate(data: StatusUpdateEvent): void {
    logger.debug(
      `[RendererFacade:_handleStatusUpdate] Received STATUS_UPDATE_NEEDED with message: "${data.message}"`
    );
    const previousHeight = this.statusBarUpdater.getStatusBarElement().offsetHeight;
    if (data.telemetry) this.statusBarUpdater.updateTelemetry(data.telemetry);
    else this.statusBarUpdater.updateStatus(data.message, data.hasStarbase);
    if (this.statusBarUpdater.getStatusBarElement().offsetHeight !== previousHeight)
      this.hudResizePending = true;
  }

  /** Handles command strip update. */
  private _handleCommandStripUpdate(data: CommandStripUpdateEvent): void {
    if (!this.commandStripUpdater) return;
    const previousHeight = this.commandStripUpdater.getElement().offsetHeight;
    if (data.commandBar) {
      this.commandStripUpdater.update(data.commandBar);
    } else {
      this.commandStripUpdater.update(data.actions, data.primaryActionId, data.targetName);
    }
    if (this.commandStripUpdater.getElement().offsetHeight !== previousHeight) this.hudResizePending = true;
  }

  /** Adjusts canvas size and rendering parameters to fit the window or container. */
  fitToScreen(): void {
    this.hudResizePending = false;
    logger.debug('[RendererFacade.fitToScreen] Adjusting...');
    const baseCharHeight = CONFIG.FONT_SIZE_PX * CONFIG.CHAR_SCALE;
    const baseCharWidth = baseCharHeight * CONFIG.CHAR_ASPECT_RATIO;

    this.statusBarUpdater.updateMaxChars(baseCharWidth, baseCharHeight);
    this.commandStripUpdater?.updateMaxChars(baseCharWidth, baseCharHeight);
    const roughStatusBarHeightPx =
      this.statusBarUpdater.getStatusBarElement().offsetHeight || baseCharHeight * 4 + 12;
    const roughCommandStripHeightPx =
      this.commandStripUpdater?.getElement().offsetHeight || baseCharHeight * 2;

    const availableHeight = Math.max(
      100,
      window.innerHeight - roughStatusBarHeightPx - roughCommandStripHeightPx
    ); // Subtract UI chrome
    const availableWidth = Math.max(100, window.innerWidth);

    const cols = Math.max(1, Math.floor(availableWidth / baseCharWidth));
    const rows = Math.max(1, Math.floor(availableHeight / baseCharHeight));

    const charWidthPx = baseCharWidth; // Use calculated char width
    const charHeightPx = baseCharHeight; // Use calculated char height

    const canvasWidth = cols * charWidthPx;
    const canvasHeight = rows * charHeightPx;
    const canvasResized = this.canvas.width !== canvasWidth || this.canvas.height !== canvasHeight;
    const bufferResized = this.screenBuffer.getCols() !== cols || this.screenBuffer.getRows() !== rows;
    if (canvasResized) {
      // Assigning canvas dimensions clears its pixels. Only do that for a real grid change and
      // tell Game to repaint before it next considers the cached render signature.
      this.canvas.width = canvasWidth;
      this.canvas.height = canvasHeight;
      this.orbitCanvas.width = canvasWidth;
      this.orbitCanvas.height = canvasHeight;
      this.overlayCanvas.width = canvasWidth;
      this.overlayCanvas.height = canvasHeight;
    }
    // A restored session owns a fresh buffer even when the DOM canvas already has the right size.
    if (canvasResized || bufferResized) {
      this.screenBuffer.updateDimensions(cols, rows, charWidthPx, charHeightPx);
      this.nebulaRenderer.clearCache();
      this.sceneRenderer.clearCaches();
      this.galaxyMapRenderer.clearCache();
      this.layoutInvalidated = true;
    }

    // Measured DOM heights determine the reserved canvas space after responsive layout applies.
    const finalStatusBarHeightPx =
      this.statusBarUpdater.getStatusBarElement().offsetHeight || roughStatusBarHeightPx;
    const finalCommandStripHeightPx =
      this.commandStripUpdater?.getElement().offsetHeight || roughCommandStripHeightPx;
    this.commandStripUpdater?.setBottomOffset(finalStatusBarHeightPx);

    // Center the canvas dynamically using margins
    const canvasMarginLeft = Math.max(0, (window.innerWidth - this.canvas.width) / 2);
    const canvasMarginTop = Math.max(
      0,
      // Calculate top margin based on available space minus canvas and FINAL status bar height
      (window.innerHeight - finalStatusBarHeightPx - finalCommandStripHeightPx - this.canvas.height) / 2
    );
    this.canvas.style.marginLeft = `${canvasMarginLeft}px`;
    this.canvas.style.marginTop = `${canvasMarginTop}px`;
    this.orbitCanvas.style.left = `${canvasMarginLeft}px`;
    this.orbitCanvas.style.top = `${canvasMarginTop}px`;
    this.orbitCanvas.style.width = `${this.canvas.width}px`;
    this.orbitCanvas.style.height = `${this.canvas.height}px`;
    this.overlayCanvas.style.left = `${canvasMarginLeft}px`;
    this.overlayCanvas.style.top = `${canvasMarginTop}px`;
    this.overlayCanvas.style.width = `${this.canvas.width}px`;
    this.overlayCanvas.style.height = `${this.canvas.height}px`;
    if (canvasResized || bufferResized) this.clearOverlay();

    logger.info(
      `[RendererFacade.fitToScreen] Resized complete. Grid: ${cols}x${rows}, Canvas: ${this.canvas.width}x${this.canvas.height}px, Avail: ${availableWidth}x${availableHeight}px`
    );
  }

  /** Resets internal buffers and optionally clears the physical canvas. */
  clear(physicalClear: boolean = true): void {
    this.screenBuffer.clear(physicalClear);
  }

  /** Clears animated content without touching the cached main scene. */
  clearOverlay(): void {
    this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
  }

  /** Renders the entire main scene buffer. */
  renderBufferFull(): void {
    this.screenBuffer.renderFull();
  }

  /** Returns last render stats. */
  getLastRenderStats(): RenderStats {
    return this.screenBuffer.getLastRenderStats();
  }

  /** Returns last hyperspace render stats. */
  getLastHyperspaceRenderStats(): HyperspaceRenderStats {
    return this.sceneRenderer.getLastHyperspaceRenderStats();
  }

  /** Schedules body-fixed orbital textures during browser idle time. */
  prepareOrbitAssets(planets: readonly Planet[]): void {
    if (this.destroyed) return;
    for (const planet of planets) this.orbitAssetQueue.add(planet);
    this.scheduleOrbitAssetPreparation();
  }

  /** Processes one queued orbital texture per idle callback to avoid a visible frame spike. */
  private scheduleOrbitAssetPreparation(): void {
    if (this.destroyed || this.orbitAssetPreparationHandle || this.orbitAssetQueue.size === 0) return;
    /** Prepares one body and yields before processing another. */
    const prepareNext = (): void => {
      this.orbitAssetPreparationHandle = null;
      if (this.destroyed) return;
      const planet = this.orbitAssetQueue.values().next().value as Planet | undefined;
      if (!planet) return;
      this.orbitAssetQueue.delete(planet);
      this.sceneRenderer.prepareOrbitAssets([planet]);
      this.scheduleOrbitAssetPreparation();
    };
    if (typeof window.requestIdleCallback === 'function') {
      this.orbitAssetPreparationHandle = {
        kind: 'idle',
        id: window.requestIdleCallback(prepareNext, { timeout: 750 }),
      };
    } else {
      this.orbitAssetPreparationHandle = { kind: 'timeout', id: window.setTimeout(prepareNext, 0) };
    }
  }

  /** Cancels deferred warming and releases queued bodies when their scene or renderer is discarded. */
  private cancelOrbitAssetPreparation(): void {
    const pending = this.orbitAssetPreparationHandle;
    if (pending?.kind === 'idle') window.cancelIdleCallback(pending.id);
    else if (pending?.kind === 'timeout') window.clearTimeout(pending.id);
    this.orbitAssetPreparationHandle = null;
    this.orbitAssetQueue.clear();
  }

  /** Updates the text content of the status bar element. (This method is now primarily called internally via event) */
  // updateStatus(message: string, hasStarbase: boolean): void {
  //   this.statusBarUpdater.updateStatus(message, hasStarbase);
  // }
  // Keep the method if direct calls might still be needed, but Game should use events now.

  /** Draws a string horizontally starting at (x, y) using ScreenBuffer's drawString. */
  drawString(text: string, x: number, y: number, fgColor?: string | null, bgColor?: string | null): void {
    // Delegate directly to screenBuffer for basic string drawing
    this.screenBuffer.drawString(
      text,
      x,
      y,
      fgColor ?? null,
      bgColor ?? this.screenBuffer.getDefaultBgColor()
    );
  }

  /** Draws char. */
  drawChar(
    char: string | null,
    x: number,
    y: number,
    fgColor?: string | null,
    bgColor?: string | null
  ): void {
    this.screenBuffer.drawChar(char, x, y, fgColor ?? null, bgColor ?? this.screenBuffer.getDefaultBgColor());
  }

  /** Draws scene. */
  drawScene(scene: SceneViewModel): void {
    switch (scene.kind) {
      case 'hyperspace':
        this.sceneRenderer.drawHyperspace(scene.player);
        return;
      case 'system':
        this.sceneRenderer.drawSolarSystem(scene.player, scene.system, scene.viewScale);
        return;
      case 'orbit':
        this.sceneRenderer.drawOrbitInterface(scene.model);
        return;
      case 'surface':
        if (scene.encounter) drawSurfaceEncounter(this.screenBuffer, scene.encounter);
        else this.sceneRenderer.drawPlanetSurface(scene.player, scene.body, scene.overlay);
        return;
      case 'starbase':
        this.sceneRenderer.drawStarbaseInterface(scene.player, scene.starbase, scene.model);
        return;
    }
  }

  /** Draws the worker-backed surface preparation screen. */
  drawSurfaceLoading(planetName: string): void {
    this.sceneRenderer.drawSurfaceLoading(planetName);
  }

  // --- Scene Drawing Method Delegation (Remains the same) ---
  /** Draws hyperspace. */
  drawHyperspace(player: Player): void {
    this.sceneRenderer.drawHyperspace(createPlayerViewSnapshot(player));
  }
  /** Draws solar system. */
  drawSolarSystem(player: Player, system: SolarSystem, currentViewScale: number): void {
    //const currentViewScale = CONFIG.DEFAULT_VIEW_SCALE; // Use the newly added property
    this.sceneRenderer.drawSolarSystem(createPlayerViewSnapshot(player), system, currentViewScale);
  }
  /** Draws planet surface. */
  drawPlanetSurface(
    player: Player,
    landedObject: Planet | Starbase,
    surfaceOverlay?: SurfaceVehicleOverlayModel
  ): void {
    this.sceneRenderer.drawPlanetSurface(createPlayerViewSnapshot(player), landedObject, surfaceOverlay);
  }
  /** Draws starbase interface. */
  drawStarbaseInterface(player: Player, starbase: Starbase, model: StarbaseScreenModel): void {
    this.sceneRenderer.drawStarbaseInterface(createPlayerViewSnapshot(player), starbase, model);
  }
  /** Draws orbit interface. */
  drawOrbitInterface(model: OrbitScreenModel): void {
    this.sceneRenderer.drawOrbitInterface(model);
  }
  /** Draws text modal table. */
  drawTextModalTable(model: TextModalTableModel): void {
    this.sceneRenderer.drawTextModalTable(model);
  }

  /** Places an explicit choice or persistent notice above the current scene and parent menu. */
  drawTerminalDialog(model: TerminalDialogModel): void {
    drawTerminalDialog(this.screenBuffer, model);
  }

  /** Fades all game canvas layers through the foreground overlay using visual opacity only. */
  drawScreenFade(alpha: number): void {
    const opacity = Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 0;
    if (!opacity) return;
    this.overlayCtx.save();
    this.overlayCtx.globalAlpha = opacity;
    this.overlayCtx.fillStyle = CONFIG.DEFAULT_BG_COLOUR;
    this.overlayCtx.fillRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    this.overlayCtx.restore();
  }

  /** Draws the modal top-down Milky Way instrument through the shared detailed raster layer. */
  drawGalaxyMap(model: GalaxyMapModel): void {
    this.galaxyMapRenderer.draw(model);
  }
  /** Draws the local observatory as an exclusive full-screen terminal rather than an underlying scene. */
  drawObservatory(model: ObservatoryScreenModel): void {
    drawObservatory(this.screenBuffer, model);
  }
  // --- Popup Drawing Method ---
  /** Draws an animated terminal popup above scene raster pixels within its current visible bounds. */
  drawPopup(
    lines: string[] | null,
    state: 'inactive' | 'opening' | 'active' | 'closing',
    openCloseProgress: number,
    textProgress: number
  ): void {
    // Animate the popup dimensions before revealing its typed text.
    if (state === 'inactive' || !lines || lines.length === 0) {
      return;
    }

    const cols = this.screenBuffer.getCols();
    const rows = this.screenBuffer.getRows();

    // Calculate Target Dimensions (based on full content)
    const closeText = CONFIG.POPUP_CLOSE_TEXT;
    const contentHeight = lines.length;
    const contentWidth = lines.reduce((max, line) => Math.max(max, line.length), 0);
    const finalPopupWidth = Math.max(contentWidth, closeText.length) + CONFIG.POPUP_PADDING_X * 2;
    const finalPopupHeight = contentHeight + CONFIG.POPUP_PADDING_Y * 2;
    const clampedWidth = Math.min(cols - 2, finalPopupWidth); // Ensure fits on screen slightly
    const clampedHeight = Math.min(rows - 2, finalPopupHeight);

    // Calculate Current Dimensions based on Animation Progress
    let currentWidth: number;
    let currentHeight: number;

    if (state === 'opening' || state === 'closing') {
      // Use a smooth easing function (e.g., ease-out cubic) for progress
      const easedProgress = 1 - Math.pow(1 - openCloseProgress, 3);
      currentWidth = Math.max(1, Math.floor(clampedWidth * easedProgress));
      currentHeight = Math.max(1, Math.floor(clampedHeight * easedProgress));
    } else {
      // 'active' state
      currentWidth = clampedWidth;
      currentHeight = clampedHeight;
    }

    // Ensure odd dimensions for centering (optional)
    // currentWidth = currentWidth % 2 === 0 ? currentWidth + 1 : currentWidth;
    // currentHeight = currentHeight % 2 === 0 ? currentHeight + 1 : currentHeight;
    currentWidth = Math.min(cols, currentWidth); // Clamp again
    currentHeight = Math.min(rows, currentHeight);

    // Calculate Centered Top-Left Corner
    const startX = Math.floor((cols - currentWidth) / 2);
    const startY = Math.floor((rows - currentHeight) / 2);

    // Draw the Box
    if (currentWidth > 0 && currentHeight > 0) {
      this.screenBuffer.occludeScaledGlyphs(startX, startY, currentWidth, currentHeight);
      this.drawingContext.drawBox(
        startX,
        startY,
        currentWidth,
        currentHeight,
        TEXT_PALETTE.cyanBorder, // Border colour
        TEXT_PALETTE.panelBackground, // Background for the border chars themselves
        ' ', // Fill character
        TEXT_PALETTE.text, // FG for fill char (doesn't matter)
        TEXT_PALETTE.panelBackground // Background colour for the inside area
      );
    }

    // Draw Text (Only when 'active' and fully open)
    if (state === 'active' && currentWidth === clampedWidth && currentHeight === clampedHeight) {
      const textStartXBase = startX + CONFIG.POPUP_PADDING_X;
      const textStartY = startY + CONFIG.POPUP_PADDING_Y;
      let charactersDrawn = 0;

      for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex];
        const isCloseLine = line === '← Close →'; // Check if it's the special close line
        const isHeading = /^[A-Z][A-Z /]+$/.test(line);
        const fontMask = getShortcutFontMask(line, true);
        if (line.startsWith('CURRENT MODE:')) {
          for (let index = 0; index < 'CURRENT MODE:'.length; index++) fontMask[index] = true;
        }

        // Calculate starting X for centering the close line
        const textStartX = isCloseLine
          ? startX + Math.floor((currentWidth - line.length) / 2)
          : textStartXBase;

        for (let charIndex = 0; charIndex < line.length; charIndex++) {
          if (charactersDrawn >= textProgress) break; // Stop drawing characters for this frame

          const char = line[charIndex];
          const drawX = textStartX + charIndex;
          const drawY = textStartY + lineIndex;

          // Check if within the *current* box bounds before drawing character
          if (
            drawX >= startX + 1 &&
            drawX < startX + currentWidth - 1 &&
            drawY >= startY + 1 &&
            drawY < startY + currentHeight - 1
          ) {
            this.screenBuffer.drawChar(
              char,
              drawX,
              drawY,
              isCloseLine ? TEXT_PALETTE.amber : TEXT_PALETTE.text, // Text colour
              TEXT_PALETTE.panelBackground, // Background *behind* the text
              isCloseLine || isHeading || fontMask[charIndex] ? 'thick' : 'thin'
            );
          }
          charactersDrawn++;
        }
        if (charactersDrawn >= textProgress) break; // Stop drawing lines for this frame
        // Add a newline character count between lines for textProgress calculation
        if (lineIndex < lines.length - 1) {
          charactersDrawn++;
        }
      }
    }
  }

  /** Renders only the changed cells of the main screen buffer to the canvas. */
  renderDiff(): void {
    // Delegate the call to the main screen buffer's renderDiff method
    this.screenBuffer.renderDiff();
  }

  // Optional: Method to clean up listeners if the facade is ever destroyed
  /** Releases event listeners and pending layout/texture work when this renderer is replaced. */
  destroy(): void {
    logger.info('[RendererFacade] Destroying instance and cleaning up listeners...');
    this.destroyed = true;
    this.hudObserver?.disconnect();
    this.cancelOrbitAssetPreparation();
    this.eventUnsubscribers.splice(0).forEach((unsubscribe) => unsubscribe());
  }
} // End RendererFacade class
