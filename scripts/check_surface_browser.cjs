const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

/** Exercises surface commands, city scans and the icon atlas through the live application's public inputs. */
async function main() {
  const output = process.env.SURFACE_CAPTURE_DIR || '/tmp/cosmic-surface-browser';
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  try {
    const viewports = [
      { width: 1400, height: 900 },
      { width: 480, height: 800 },
    ];
    const page = await browser.newPage({ viewport: viewports[0] });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico'))
        errors.push(message.text());
    });
    const url = process.env.COSMIC_URL || 'http://127.0.0.1:5173/';
    await page.goto(url);
    await page.locator('#newGameButton').click();
    await page.waitForFunction(() => document.querySelector('#splashScreen').hidden);
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      const { CONFIG } = await import('/src/config.ts');
      const thick = await document.fonts.load(`16px ${CONFIG.FONT_FAMILY}`);
      const thin = await document.fonts.load(`16px ${CONFIG.THIN_FONT_FAMILY}`);
      return {
        thick: thick.length > 0 && thick.every((font) => font.status === 'loaded'),
        thin: thin.length > 0 && thin.every((font) => font.status === 'loaded'),
      };
    });
    assert(fonts.thick && fonts.thin, 'Both terminal font families must load');
    const fixture = await page.evaluate(async () => {
      const { SESSION_SAVE_KEY, getSystemPlanetPaths } = await import('/src/core/save_game.ts');
      const { CONFIG } = await import('/src/config.ts');
      const { PRNG } = await import('/src/utils/prng.ts');
      const { SystemDataGenerator } = await import('/src/generation/system_data_generator.ts');
      const { SolarSystem } = await import('/src/entities/solar_system.ts');
      const { getSettlementCatalog } = await import('/src/entities/planet/settlement_identity.ts');
      const { readReadySurfaceData } = await import('/src/entities/planet/surface_data.ts');
      const { createSurfaceLegendEntries } = await import('/src/core/surface_legend.ts');
      const save = JSON.parse(sessionStorage.getItem(SESSION_SAVE_KEY));
      const prng = new PRNG(save.seed);
      const worldX = CONFIG.PLAYER_START_X + CONFIG.STARTING_HUB_OFFSET_X;
      const worldY = CONFIG.PLAYER_START_Y + CONFIG.STARTING_HUB_OFFSET_Y;
      const system = new SolarSystem(
        new SystemDataGenerator(prng).getSystemProperties(worldX, worldY),
        worldX,
        worldY,
        prng
      );
      const body = system.colonyWorld;
      if (!body) throw new Error('Starting colony not generated');
      const bodyPath = getSystemPlanetPaths(system).find((entry) => entry.planet === body)?.path;
      if (!bodyPath) throw new Error('Starting colony has no save address');
      await body.prepareSurfaceReady();
      const city = getSettlementCatalog(readReadySurfaceData(body).settlements)[0];
      if (!city) throw new Error('Starting colony has no mapped settlement');
      Object.assign(save.player.position, { worldX, worldY, surfaceX: 10, surfaceY: 10 });
      Object.assign(save.player.terrainVehicle, {
        deployed: true,
        moving: false,
        onFoot: false,
        fuel: 100,
        integrity: 80,
        shipSurfaceX: 10,
        shipSurfaceY: 10,
      });
      save.location = {
        kind: 'planet',
        worldX,
        worldY,
        systemSlot: 0,
        bodyPath,
        orbitReferencePath: bodyPath,
      };
      save.xenobiology.activeSiteId = null;
      return {
        save,
        sessionKey: SESSION_SAVE_KEY,
        city: { x: city.x, y: city.y, name: city.name, classification: city.classification },
        legendIds: createSurfaceLegendEntries(save.player.render.char).map((entry) => entry.id),
      };
    });

    /** Sends a released key through the normal input map, allowing the frame loop to consume it. */
    async function press(key) {
      await page.keyboard.press(key, { delay: 65 });
      await page.waitForTimeout(100);
    }

    /** Imports a save and waits for a new checkpoint, surface commands and a populated terrain canvas. */
    async function load(save) {
      const previousEpoch = await page.evaluate((key) => {
        return JSON.parse(sessionStorage.getItem(key) || 'null')?.savedAt ?? null;
      }, fixture.sessionKey);
      await page.locator('#saveImportInput').setInputFiles({
        name: 'surface-fixture.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(save)),
      });
      // Comparing with the fixture's old timestamp would let the second import
      // pass before it finishes. Require the live checkpoint to change instead.
      await page.waitForFunction(
        ({ key, seed, previousEpoch }) => {
          const current = JSON.parse(sessionStorage.getItem(key) || 'null');
          const message = document.querySelector('#splashMessage').textContent;
          return (
            message.startsWith('Import failed:') ||
            message.startsWith('Unable to start:') ||
            (current?.seed === seed &&
              current.location.kind === 'planet' &&
              current.savedAt !== previousEpoch)
          );
        },
        { key: fixture.sessionKey, seed: save.seed, previousEpoch }
      );
      assert(!/^(Import failed:|Unable to start:)/.test(await page.locator('#splashMessage').textContent()));
      // Import resumes in Ship Operations; close it through the real keyboard path.
      await press('Escape');
      await page.waitForSelector('#commandStrip [data-focused="true"]:not([hidden])');
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#gameCanvas');
        const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        let pixels = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 60) pixels++;
        return pixels > canvas.width * canvas.height * 0.1;
      });
      await page.evaluate(() => document.activeElement?.blur());
    }

    /** Reads enabled commands and the visible keyboard highlight in display order, including wrapped rows. */
    async function selection() {
      return page.evaluate(() => {
        const buttons = [...document.querySelectorAll('#commandStrip button')].filter(
          (button) => !button.hidden && !button.disabled
        );
        const selected = buttons.filter((button) => button.dataset.focused === 'true');
        return {
          ids: buttons.map((button) => button.dataset.commandId),
          selected: selected.map((button) => button.dataset.commandId),
        };
      });
    }

    /** Checks canvas content and command bounds, then records a screenshot and its layout measurements. */
    async function capture(name) {
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      );
      const metrics = await page.evaluate(() => {
        const strip = document.querySelector('#commandStrip').getBoundingClientRect();
        const controls = [...document.querySelectorAll('#commandStrip button')]
          .filter((button) => !button.hidden)
          .map((button) => {
            const rect = button.getBoundingClientRect();
            return {
              id: button.dataset.commandId,
              x: rect.x,
              y: rect.y,
              right: rect.right,
              bottom: rect.bottom,
            };
          });
        const canvas = document.querySelector('#gameCanvas');
        const mode = document.querySelector('.cosmic-telemetry-navigation [data-field="mode"]');
        const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        let pixels = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] > 60) pixels++;
        return {
          width: innerWidth,
          height: innerHeight,
          strip: { y: strip.y, bottom: strip.bottom },
          controls,
          modeHeight: mode ? mode.offsetHeight : 0,
          pixels,
        };
      });
      assert(metrics.pixels > 500, JSON.stringify(metrics));
      assert(metrics.modeHeight <= 24, 'Mode must never wrap one letter per line');
      if (name.startsWith('all-commands'))
        assert(
          metrics.pixels < metrics.width * metrics.height * 0.25,
          'Expected a menu, not the terrain behind it'
        );
      for (const button of metrics.controls) {
        assert(button.x >= 0 && button.right <= metrics.width + 1, JSON.stringify(button));
        assert(
          button.y >= metrics.strip.y - 1 && button.bottom <= metrics.strip.bottom + 1,
          JSON.stringify(button)
        );
      }
      await page.screenshot({ path: path.join(output, `${name}.png`) });
      return { name, ...metrics };
    }

    /** Rejects any HUD pixels that could paint over a modal's symbol samples or descriptions. */
    async function assertLegendOverlayClear() {
      const pixels = await page.evaluate(() => {
        const canvas = document.querySelector('#gameCanvasOverlay');
        const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        let visible = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) visible++;
        return visible;
      });
      assert.equal(pixels, 0, 'HUD must not cover the surface icon legend');
    }

    const results = [];
    // The strip is a changing subset. Check every underlying command, including ones initially in More.
    const expected = [
      'embark',
      'map',
      'move',
      'cargo',
      'operations',
      'mine',
      'scan',
      'icon',
      'communications',
      'life',
      'missions',
      'science',
      'repair',
    ];
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await load(fixture.save);
      const initial = await selection();
      assert.equal(initial.selected.length, 1);
      assert(initial.ids.includes('more-commands'));
      assert(initial.ids.length < expected.length);
      await page.locator('#commandStrip [data-command-id="more-commands"]').click();
      await page.waitForSelector('#commandStrip [data-command-id="return"]:not([hidden])');
      results.push(await capture(`all-commands-${viewport.width}`));
      await press('Escape');
      assert.deepEqual((await selection()).selected, initial.selected);
      for (const direction of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) {
        const start = (await selection()).selected[0];
        const visited = new Set();
        for (let index = 0; index < expected.length; index++) {
          const current = await selection();
          assert.equal(current.selected.length, 1, JSON.stringify(current));
          visited.add(current.selected[0]);
          await press(direction);
        }
        assert.deepEqual([...visited].sort(), [...expected].sort());
        assert.equal((await selection()).selected[0], start);
      }
      results.push(await capture(`surface-${viewport.width}`));
      for (let index = 0; index < expected.length && (await selection()).selected[0] !== 'scan'; index++)
        await press('ArrowRight');
      assert.equal((await selection()).selected[0], 'scan');
      await press('Enter');
      assert.deepEqual((await selection()).selected, []);
      results.push(await capture(`scanner-${viewport.width}`));
      await press('ArrowRight');
      await press('Escape');
      assert.deepEqual((await selection()).selected, ['scan']);
      fixture.save.player.terrainVehicle.fuel = 0;
      await load(fixture.save);
      const disabled = await selection();
      assert(!disabled.ids.includes('move'));
      const visited = new Set();
      const enabled = expected.filter((id) => id !== 'move');
      for (let index = 0; index < enabled.length; index++) {
        const current = await selection();
        assert.equal(current.selected.length, 1);
        visited.add(current.selected[0]);
        await press('ArrowRight');
      }
      assert.deepEqual([...visited].sort(), [...enabled].sort());
      fixture.save.player.terrainVehicle.fuel = 100;
    }

    const { city } = fixture;
    fixture.save.player.position.surfaceX = fixture.save.player.terrainVehicle.shipSurfaceX = city.x;
    fixture.save.player.position.surfaceY = fixture.save.player.terrainVehicle.shipSurfaceY = city.y;
    const urbanIndex = fixture.legendIds.indexOf('city-urban');
    assert(urbanIndex >= 0);
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await load(fixture.save);
      await press('v');
      await press('Enter');
      const status = await page.locator('#statusBar').textContent();
      assert(
        status.includes(city.classification) && status.includes(city.name),
        JSON.stringify({ city, status })
      );
      results.push(await capture(`city-scan-${viewport.width}`));
      for (let index = 0; index < expected.length && !(await selection()).ids.includes('icon'); index++)
        await press('ArrowRight');
      await page.locator('#commandStrip [data-command-id="icon"]').click();
      await page.waitForTimeout(150);
      for (let index = 0; index < urbanIndex; index++) await press('ArrowDown');
      for (const archetype of ['urban', 'sealed', 'industrial']) {
        await assertLegendOverlayClear();
        results.push(await capture(`city-legend-${archetype}-${viewport.width}`));
        if (archetype !== 'industrial') await press('ArrowDown');
      }
      const originalPage = await page.locator('#gameCanvas').evaluate((canvas) => canvas.toDataURL());
      await press('PageDown');
      assert.notEqual(
        await page.locator('#gameCanvas').evaluate((canvas) => canvas.toDataURL()),
        originalPage
      );
      await press('PageUp');
      assert.equal(await page.locator('#gameCanvas').evaluate((canvas) => canvas.toDataURL()), originalPage);
      await press('Escape');
      assert.equal((await selection()).selected.length, 1);
      results.push(await capture(`legend-closed-${viewport.width}`));
    }
    assert.deepEqual(errors, []);
    const reportPath = path.join(output, 'report.json');
    const report = {
      checkedAt: new Date().toISOString(),
      nodeVersion: process.version,
      browserVersion: browser.version(),
      url,
      seed: fixture.save.seed,
      city,
      fonts,
      results,
      errors,
      output,
    };
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(
      JSON.stringify(
        {
          checkedAt: report.checkedAt,
          nodeVersion: report.nodeVersion,
          browserVersion: report.browserVersion,
          city,
          fonts,
          captures: results.map(({ name, width, height, pixels }) => ({ name, width, height, pixels })),
          errors,
          reportPath,
        },
        null,
        2
      )
    );
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
