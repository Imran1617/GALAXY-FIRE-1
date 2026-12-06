const { test, expect } = require('@playwright/test');

test('opening lobby loads the real 3D island and operative, then saves its screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    window.__gf1OperativeLoaded = null;
    window.addEventListener('gf1-operative-glb-loaded', event => {
      window.__gf1OperativeLoaded = event.detail;
    });
  });
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/GALAXY FIRE 1/);
  await expect(page.locator('#playBtn')).toBeVisible();
  await page.waitForFunction(() => document.querySelector('.hero')?.classList.contains('world-ready'), null, { timeout: 20000 });
  await page.waitForFunction(() => window.__gf1OperativeLoaded !== null, null, { timeout: 20000 });
  const operative = await page.evaluate(() => window.__gf1OperativeLoaded);
  expect(operative.model).toBe('GF1_Open_Face_Soldier');
  expect(operative.skeleton).toBeGreaterThan(0);
  expect(operative.weaponSocketFound).toBe(true);
  expect(operative.weaponLoaded).toBe(true);
  expect(operative.animations).toContain('Rifle idle (low ready)');
  await expect(page.locator('.world-canvas')).toBeVisible();
  await page.screenshot({ path: 'artifacts/galaxy-fire-1-opening-lobby.png', fullPage: true });
});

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
  await page.locator('#playBtn').click();
  await expect(page).toHaveURL(/practice\.html\?map=shadowland&mode=clash_squad/, { timeout: 12000 });
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#onlineStatus')).toContainText('GUEST PRACTICE');
  await expect(page.locator('#mapLabel')).toHaveText('SHADOWLAND');
  await expect(page.locator('#modeLabel')).toHaveText('CLASH SQUAD');
  await expect(page.locator('#joy')).toBeVisible();
  await expect(page.locator('#fire')).toBeVisible();
  await expect(page.locator('#message')).toContainText('LANDING COMPLETE', { timeout: 18000 });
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
