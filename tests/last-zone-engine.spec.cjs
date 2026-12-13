const { test, expect } = require('@playwright/test');

test('GALAXY FIRE 1 branded game engine boots', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto('http://127.0.0.1:4173/last-zone/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/GALAXY FIRE 1/);
  await expect(page.locator('#game-canvas')).toBeVisible();
  await expect(page.locator('link[rel="stylesheet"][href="./src/styles/main.css"]')).toHaveCount(1);

  // The loading screen is removed after the engine's first frame, so verify
  // its branding while the boot overlay is still present.
  await expect(page.locator('.boot__brand h1')).toContainText('GALAXY');
  await expect(page.locator('.boot__credit')).toHaveText('DEVELOPED BY SHAHZAIB MALIK');

  await page.waitForFunction(() => Boolean(window.LAST_ZONE?.game), null, { timeout: 45000 });
  await expect(page.getByRole('button', { name: 'Enter Island' })).toBeVisible();
  await page.getByRole('button', { name: 'Enter Island' }).click();
  await expect(page.locator('.overlay')).toHaveClass(/overlay--hidden/);
  await page.waitForTimeout(1200); // allow the first live world frames to render

  const state = await page.evaluate(() => {
    const game = window.LAST_ZONE.game;
    const world = game.services.get('world');
    const player = game.services.get('player');
    const renderer = game.services.get('renderer');
    return {
      world: world.stats,
      playerReady: Boolean(player?.position),
      rendererReady: Boolean(renderer?.renderer?.getContext()),
      canvasSize: [renderer?.canvas?.width, renderer?.canvas?.height],
    };
  });

  expect(state.world.pois).toBeGreaterThan(0);
  expect(state.world.buildings).toBeGreaterThan(0);
  expect(state.playerReady).toBe(true);
  expect(state.rendererReady).toBe(true);
  expect(state.canvasSize[0]).toBeGreaterThan(0);
  await page.screenshot({ path: 'artifacts/galaxy-fire-1-last-zone-engine.png', fullPage: true });
});
