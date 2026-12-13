const { test, expect } = require('@playwright/test');

test('lobby renders and game mode/map selections respond', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/GALAXY FIRE 1/);
  await expect(page.locator('#playBtn')).toBeVisible();
  await expect(page.locator('#loginBtn')).toBeVisible();
  await expect(page.locator('#createBtn')).toBeVisible();
  await expect(page.locator('.mode')).toHaveCount(2);
  await page.locator('[data-mode="clash_squad"]').click();
  await expect(page.locator('[data-mode="clash_squad"]')).toHaveClass(/active/);
  await page.locator('[data-map="sunfall"]').click();
  await expect(page.locator('[data-map="sunfall"]')).toHaveClass(/active/);
  const lobby = await page.locator('.side').boundingBox();
  expect(lobby).not.toBeNull();
  expect(lobby.x).toBeGreaterThanOrEqual(0);
  expect(lobby.x + lobby.width).toBeLessThanOrEqual(391);
});

test('login and create-account dialogs open from the lobby', async ({ page }) => {
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#loginBtn').click();
  await expect(page.locator('#modal')).toHaveClass(/show/);
  await expect(page.locator('#modalTitle')).toHaveText('PLAYER LOGIN');
  await expect(page.locator('#authForm')).toBeVisible();
  await page.locator('#closeModal').click();
  await page.locator('#createBtn').click();
  await expect(page.locator('#modalTitle')).toHaveText('CREATE OPERATIVE');
  await expect(page.locator('#nameLabel')).toBeVisible();
  await expect(page.locator('#authSubmit')).toHaveText('CREATE ACCOUNT');
});

test('Play as Guest opens the selected offline practice battlefield', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-mode="clash_squad"]').click();
  await page.locator('[data-map="shadowland"]').click();
  const runtimeErrors = [];
  const failedRequests = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  page.on('requestfailed', request => failedRequests.push(request.url() + ' :: ' + request.failure()?.errorText));
  await page.locator('#playBtn').click();
  await expect(page).toHaveURL(/practice\.html\?map=shadowland&mode=clash_squad/, { timeout: 12000 });
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#onlineStatus')).toContainText('GUEST PRACTICE');
  await page.waitForTimeout(1200);
  if (runtimeErrors.length || failedRequests.length) throw new Error('Practice runtime errors: ' + runtimeErrors.join(' | ') + ' ; failed requests: ' + failedRequests.join(' | '));
  await expect(page.locator('#mapLabel')).toHaveText('SHADOWLAND');
  await expect(page.locator('#modeLabel')).toHaveText('CLASH SQUAD');
  await expect.poll(async () => page.evaluate(() => window.gf1RenderProfile?.lowPowerDevice ?? null)).toBe(true);
  await expect(page.locator('#joy')).toBeVisible();
  await expect(page.locator('#fire')).toBeVisible();
  try {
    await expect.poll(async () => page.evaluate(() => window.gf1LandingComplete || false), { timeout: 24000 }).toBe(true);
  } catch (error) {
    const timing = await page.evaluate(() => ({ landed: window.gf1LandingComplete, elapsed: window.gf1LandingElapsed, descent: window.gf1DescentElapsed, started: window.gf1LandingStarted }));
    throw new Error('Landing sequence diagnostic: ' + JSON.stringify(timing) + ' ; ' + error.message);
  }
  await expect.poll(async () => page.evaluate(() => window.gf1GameOperativeStatus?.player?.loaded || false), { timeout: 15000 }).toBe(true);
  const operativeStatus = await page.evaluate(() => window.gf1GameOperativeStatus);
  expect(operativeStatus.player.skeletonBones).toBeGreaterThanOrEqual(18);
  expect(operativeStatus.player.faceVisible).toBe(true);
  expect(operativeStatus.player.headgearHidden).toBeGreaterThan(0);
  expect(operativeStatus.player.animations).toEqual(expect.arrayContaining(['GF1_Idle_Breathing', 'GF1_Run', 'GF1_Aim']));
  await expect.poll(async () => page.evaluate(() => Object.keys(window.gf1GameOperativeStatus || {}).filter(key => key.startsWith('practice_enemy_')).length), { timeout: 15000 }).toBe(4);
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'artifacts/galaxy-fire-1-guest-practice.png', fullPage: true });
  await expect.poll(async () => Number(await page.locator('#health').textContent()), { timeout: 35000, intervals: [500, 1000, 1500] }).toBeLessThan(100);
  await expect(page.locator('#message')).toContainText('UNDER FIRE');
  const ammoBefore = await page.locator('#ammo').textContent();
  await page.locator('#fire').click();
  const ammoAfter = await page.locator('#ammo').textContent();
  expect(ammoAfter).not.toBe(ammoBefore);
  const stickBefore = await page.locator('#stick').evaluate(el => el.style.transform);
  const joy = await page.locator('#joy').boundingBox();
  await page.mouse.move(joy.x + joy.width / 2 + 35, joy.y + joy.height / 2);
  await page.mouse.down();
  const stickAfter = await page.locator('#stick').evaluate(el => el.style.transform);
  expect(stickAfter).not.toBe(stickBefore);
  await page.mouse.up();
});


test('Lion Island, Sunfall and Shadowland load their CC0 3D map assets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const expected = {
    lion_island: ['modular_fort_01', 'modular_wooden_pier', 'shrub_02'],
    sunfall: ['namaqualand_boulder_02', 'quiver_tree_02', 'shrub_02'],
    shadowland: ['modular_fort_01', 'modular_urban_apartments_facade', 'shrub_02']
  };
  const expectedTextures = {
    lion_island: ['asphalt_03', 'coast_sand_01', 'forest_ground_05'],
    sunfall: ['asphalt_03', 'dry_ground_01'],
    shadowland: ['asphalt_03', 'concrete_floor_worn_02']
  };
  for (const map of Object.keys(expected)) {
    await page.goto(`http://127.0.0.1:4173/practice.html?map=${map}&mode=battle_royale`, { waitUntil: 'domcontentloaded' });
    await expect.poll(async () => page.evaluate(() => window.gf1MapAssetStatus?.ready || false), { timeout: 25000 }).toBe(true);
    await expect.poll(async () => page.evaluate(() => window.gf1LandingComplete || false), { timeout: 24000 }).toBe(true);
    const status = await page.evaluate(() => window.gf1MapAssetStatus);
    expect(status.map).toBe(map);
    expect(status.failed).toEqual([]);
    expect(status.loaded).toEqual(expected[map].slice().sort());
    expect(status.textureFailures).toEqual([]);
    expect(status.textures).toEqual(expectedTextures[map]);
    expect(status.instances).toBeGreaterThan(0);
    await page.screenshot({ path: `artifacts/galaxy-fire-1-${map}.png`, fullPage: true });
  }
});
