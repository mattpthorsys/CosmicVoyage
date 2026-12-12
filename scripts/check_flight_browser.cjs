const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

/** Verify focus, menu ownership, guidance and save continuity using only real application controls. */
async function main() {
  const output = process.env.FLIGHT_CAPTURE_DIR || '/tmp/cosmic-flight-browser';
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico'))
      errors.push(message.text());
  });
  const commands = page.locator('#commandStrip');
  const telemetry = page.locator('#statusBar');
  /** Wait through both the input frame and any deferred terrain or viewport invalidation. */
  async function settle() {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        )
    );
  }
  /** Send a discrete key and allow the game loop to process it before the next action. */
  async function press(key) {
    await page.keyboard.press(key, { delay: 36 });
    await settle();
  }
  /** Test the canvas, strip and telemetry separately so an empty main scene cannot pass. */
  async function capture(name) {
    await settle();
    const bounds = await page.evaluate(() => {
      const canvas = document.querySelector('#gameCanvas');
      const strip = document.querySelector('#commandStrip').getBoundingClientRect();
      const bar = document.querySelector('#statusBar').getBoundingClientRect();
      const image = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let pixels = 0;
      for (let i = 0; i < image.length; i += 4) if (image[i] + image[i + 1] + image[i + 2] > 60) pixels++;
      const outside = [...document.querySelectorAll('#commandStrip button:not([hidden])')].some((button) => {
        const rect = button.getBoundingClientRect();
        return (
          rect.x < 0 ||
          rect.right > innerWidth + 1 ||
          rect.bottom > strip.bottom + 1 ||
          rect.top < strip.top - 1
        );
      });
      const rect = canvas.getBoundingClientRect();
      return {
        pixels,
        outside,
        canvasBottom: rect.bottom,
        cssSize: [rect.width, rect.height],
        grid: [canvas.width, canvas.height],
        stripTop: strip.top,
        stripBottom: strip.bottom,
        barTop: bar.top,
      };
    });
    await page.screenshot({ path: path.join(output, name + '.png') });
    assert.doesNotMatch(await telemetry.innerText(), /<\/?(?:hl|h|w|e)>|\[-W-\]/i, name);
    assert.deepEqual(bounds.cssSize, bounds.grid, 'The main canvas must not stretch past its overlay layers');
    assert(
      bounds.pixels > 150 &&
        !bounds.outside &&
        bounds.canvasBottom <= bounds.stripTop + 1 &&
        bounds.stripBottom <= bounds.barTop + 1,
      name + ' ' + JSON.stringify(bounds)
    );
  }
  /** Re-check the same open view after resizing, without reopening or rebuilding its parent. */
  async function responsive(name) {
    for (const width of [1400, 390, 320]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 320 ? 568 : 900 });
      await capture(name + '-' + width);
    }
    await page.setViewportSize({ width: 1400, height: 900 });
    await settle();
  }
  try {
    await page.goto(process.env.COSMIC_URL || 'http://127.0.0.1:5173/');
    await page.locator('#newGameButton').click();
    await page.waitForSelector('#splashScreen', { state: 'hidden' });
    await page.evaluate(() => document.fonts.ready);
    const hub = await page.evaluate(async () => {
      const { SESSION_SAVE_KEY } = await import('/src/core/save_game.ts');
      const { CONFIG } = await import('/src/config.ts');
      const { PRNG } = await import('/src/utils/prng.ts');
      const { SystemDataGenerator } = await import('/src/generation/system_data_generator.ts');
      const { SolarSystem } = await import('/src/entities/solar_system.ts');
      const save = JSON.parse(sessionStorage.getItem(SESSION_SAVE_KEY));
      const seed = new PRNG(save.seed);
      const x = CONFIG.PLAYER_START_X + CONFIG.STARTING_HUB_OFFSET_X;
      const y = CONFIG.PLAYER_START_Y + CONFIG.STARTING_HUB_OFFSET_Y;
      const system = new SolarSystem(new SystemDataGenerator(seed).getSystemProperties(x, y), x, y, seed);
      return {
        key: SESSION_SAVE_KEY,
        index:
          system.stars.length +
          system.planets.filter(Boolean).length +
          system.stations.indexOf(system.starbase),
        station: system.starbase.name,
      };
    });
    /** Read the last committed session, not the in-memory view. */
    const readSave = () => page.evaluate((key) => JSON.parse(sessionStorage.getItem(key)), hub.key);
    await responsive('first-flight');
    assert.match(await telemetry.innerText(), /GUIDE.*Right/i);
    await press('Shift+Slash');
    await responsive('reference');
    const before = await page.locator('#gameCanvas').evaluate((canvas) => canvas.toDataURL());
    await press('PageDown');
    assert.notEqual(await page.locator('#gameCanvas').evaluate((canvas) => canvas.toDataURL()), before);
    await press('Escape');
    await press('o');
    await responsive('operations');
    await press('.');
    await responsive('more');
    await press('Escape');
    await press('Escape');
    await press('F10');
    const preference = page.locator('#assistanceButton');
    assert.match(await preference.innerText(), /Guided/);
    await preference.click();
    await preference.click();
    assert.equal((await readSave()).assistance, 'Classic');
    await press('Escape');
    assert.doesNotMatch(await telemetry.innerText(), /GUIDE/);
    await press('F10');
    await preference.click();
    await page.setViewportSize({ width: 390, height: 640 });
    await page.screenshot({ path: path.join(output, 'pause.png') });
    await page.setViewportSize({ width: 1400, height: 900 });
    await press('F10');
    await press('ArrowRight');
    await page.waitForSelector('[data-command-id="enter-system"]:not([hidden])');
    await press('Enter');
    await page.waitForSelector('[data-telemetry-mode="system-travel"]');
    await responsive('local-flight');
    await press('n');
    await press('PageUp');
    await press('PageUp');
    for (let i = 0; i < hub.index; i++) await press('ArrowDown');
    await responsive('targets');
    await press('Enter');
    await page.waitForFunction(
      (station) => document.querySelector('#statusBar').innerText.includes(station),
      hub.station
    );
    await commands.getByRole('button', { name: /Dock/i }).waitFor({ timeout: 30000 });
    await press('Enter');
    await page.waitForSelector('[data-telemetry-mode="starbase"]');
    await responsive('starport');
    await press('Enter');
    await press('ArrowDown');
    await responsive('contracts');
    await press('Enter');
    await page.waitForSelector('[data-command-id="dialog-no"]:not([hidden])');
    await responsive('confirm');
    await press('y');
    await page.waitForSelector('[data-command-id="dialog-continue"]:not([hidden])');
    await press('Enter');
    await press('j');
    await page.waitForTimeout(1900);
    await responsive('journal');
    await press('Escape');
    await press('Escape');
    await press('l');
    await press('j');
    await page.waitForTimeout(1900);
    await press('n');
    await press('F10');
    const save = await readSave();
    assert.equal(save.location.kind, 'system');
    assert.equal(save.assistance, 'Guided');
    assert.equal(save.acceptedMissionIds.length, 1);
    assert.equal(save.trackedMissionId, save.acceptedMissionIds[0]);
    assert.equal(save.observatory.destination.missionId, save.trackedMissionId);
    assert.equal(save.flightLog.length, 1);
    assert.match(save.flightLog[0].message, /Accepted:/);
    await page.reload();
    await page.locator('#continueSessionButton').click();
    await page.waitForSelector('[data-telemetry-mode="system-travel"]');
    await press('F10');
    const restored = await readSave();
    assert.deepEqual(restored.flightLog, save.flightLog);
    assert.deepEqual(restored.observatory.destination, save.observatory.destination);
    assert.equal(restored.trackedMissionId, save.trackedMissionId);
    assert.equal(restored.assistance, save.assistance);
    // Restoring a mark must not start the engines. Request the approach again explicitly.
    await press('F10');
    await press('j');
    await page.waitForTimeout(1900);
    await press('n');
    await commands.getByRole('button', { name: /Orbit/i }).waitFor({ timeout: 30000 });
    await press('Enter');
    await page.waitForSelector('[data-telemetry-mode="orbit"]');
    await capture('survey-orbit');
    await press('Enter');
    await page.waitForFunction(
      () => document.querySelector('#statusBar').innerText.includes('LANDING'),
      undefined,
      { timeout: 30000 }
    );
    await press('Enter');
    await page.waitForSelector('[data-telemetry-mode="surface-travel"]');
    await press('Enter');
    await press('Enter');
    await press('v');
    await press('Enter');
    await press('j');
    await page.waitForTimeout(1900);
    await capture('claimable');
    await press('F10');
    const mapped = await readSave();
    assert(
      mapped.readyMissionIds.includes(save.trackedMissionId),
      'Surface mapping did not finish the survey.'
    );
    await press('F10');
    await press('Escape');
    await press('l');
    await page.waitForSelector('[data-telemetry-mode="orbit"]');
    await press('Escape');
    await page.waitForSelector('[data-telemetry-mode="system-travel"]');
    await press('j');
    await page.waitForTimeout(1900);
    await press('n');
    await commands.getByRole('button', { name: /Dock/i }).waitFor({ timeout: 30000 });
    await press('Enter');
    await page.waitForSelector('[data-telemetry-mode="starbase"]');
    await capture('return-to-port');
    await press('Enter');
    await capture('local-claim');
    await press('Enter');
    await capture('paid');
    await press('F10');
    const paid = await readSave();
    assert(paid.completedMissionIds.includes(save.trackedMissionId));
    assert.equal(paid.trackedMissionId, null);
    assert.equal(paid.observatory.destination, null, 'The completed job left a stale navigation marker.');
    assert.equal(
      paid.player.resources.credits,
      save.player.resources.credits + save.activeMissions[save.trackedMissionId].rewardCredits
    );
    assert.match(paid.flightLog[0].message, /Contract settled/);
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        output,
        station: hub.station,
        job: save.flightLog[0].message,
        receipt: paid.flightLog[0].message,
        errors,
      })
    );
  } catch (error) {
    console.error({ errors, status: await telemetry.innerText(), commands: await commands.innerText() });
    await page.screenshot({ path: path.join(output, 'failure.png') });
    throw error;
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
