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
  await page.locator('#playBtn').click();
  await expect(page).toHaveURL(/practice\.html\?map=shadowland&mode=clash_squad/, { timeout: 12000 });
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#onlineStatus')).toContainText('GUEST PRACTICE');
  await expect(page.locator('#mapLabel')).toHaveText('SHADOWLAND');
  await expect(page.locator('#modeLabel')).toHaveText('CLASH SQUAD');
  await expect(page.locator('#joy')).toBeVisible();
  await expect(page.locator('#fire')).toBeVisible();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'artifacts/galaxy-fire-1-guest-practice.png', fullPage: true });
  const ammoBefore = await page.locator('#ammo').textContent();
  await page.locator('#fire').dispatchEvent('pointerdown', { pointerId: 17, pointerType: 'touch', isPrimary: true, button: 0 });
  const ammoAfter = await page.locator('#ammo').textContent();
  expect(ammoAfter).not.toBe(ammoBefore);
  await page.locator('#fire').dispatchEvent('pointerup', { pointerId: 17, pointerType: 'touch', isPrimary: true, button: 0 });
  const stickBefore = await page.locator('#stick').evaluate(el => el.style.transform);
  const joy = await page.locator('#joy').boundingBox();
  await page.locator('#joy').dispatchEvent('pointerdown', { pointerId: 18, pointerType: 'touch', isPrimary: true, clientX: joy.x + joy.width / 2 + 35, clientY: joy.y + joy.height / 2 });
  const stickAfter = await page.locator('#stick').evaluate(el => el.style.transform);
  expect(stickAfter).not.toBe(stickBefore);
  await page.locator('#joy').dispatchEvent('pointerup', { pointerId: 18, pointerType: 'touch', isPrimary: true });
});
