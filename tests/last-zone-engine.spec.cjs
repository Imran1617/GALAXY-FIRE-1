const { test, expect } = require('@playwright/test');

test('GALAXY FIRE 1 branded game engine boots', async ({ page }) => {
  test.setTimeout(90000);
  const url = 'http://127.0.0.1:4173/last-zone/index.html';

  // Verify boot branding from the served HTML before JavaScript removes the
  // loading overlay; DOM assertions can race the first rendered frame.
  const response = await page.request.get(url);
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toContain('<h1 class="boot__title">GALAXY');
  expect(html).toContain('DEVELOPED BY SHAHZAIB MALIK');

  const browserErrors = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/GALAXY FIRE 1/);
  await expect(page.locator('#game-canvas')).toBeVisible();
  await expect(page.locator('link[rel="stylesheet"][href="./src/styles/main.css"]')).toHaveCount(1);

  await page.waitForFunction(
    () => Boolean(window.LAST_ZONE?.game) || Boolean(document.querySelector('.fatal')),
    null,
    { timeout: 45000 },
  );
  const fatalText = await page.locator('.fatal').textContent().catch(() => null);
  expect(fatalText, `Game boot failed. Browser errors: ${browserErrors.join(' | ')}`).toBeNull();
  await page.waitForFunction(
    () => window.LAST_ZONE?.game?.services.get('characterView')?.loadedModel === true,
    null,
    { timeout: 45000 },
  );
  await expect(page.getByRole('button', { name: 'Enter Island' })).toBeVisible();
  await page.getByRole('button', { name: 'Enter Island' }).click();
  await expect(page.locator('.overlay')).toHaveClass(/overlay--hidden/);
  await page.waitForTimeout(1200);

  const state = await page.evaluate(() => {
    const game = window.LAST_ZONE.game;
    const world = game.services.get('world');
    const player = game.services.get('player');
    const renderer = game.services.get('renderer');
    return {
      world: world.stats,
      playerReady: Boolean(player?.position),
      rendererReady: Boolean(renderer?.renderer?.getContext()),
      character: {
        loadedModel: game.services.get('characterView')?.loadedModel ?? false,
        boneCount: game.services.get('characterView')?.bones?.size ?? 0,
        animations: game.services.get('characterView')?.animationNames ?? [],
      },
      canvasSize: [renderer?.canvas?.width, renderer?.canvas?.height],
    };
  });

  expect(state.world.pois).toBeGreaterThan(0);
  expect(state.world.buildings).toBeGreaterThan(0);
  expect(state.playerReady).toBe(true);
  expect(state.rendererReady).toBe(true);
  expect(state.character.loadedModel).toBe(true);
  expect(state.character.boneCount).toBe(18);
  expect(state.character.animations).toEqual(
    expect.arrayContaining(['Idle', 'Run', 'Rifle aim idle']),
  );
  expect(state.canvasSize[0]).toBeGreaterThan(0);
  await page.screenshot({ path: 'artifacts/galaxy-fire-1-last-zone-engine.png', fullPage: true });
});
