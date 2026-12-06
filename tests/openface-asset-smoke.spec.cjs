const { test, expect } = require('@playwright/test');

test('optimized open-face operative loads with weapon socket and combat animations', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.goto('http://127.0.0.1:4173/tests/three-gltf-candidate.html');
  await page.waitForFunction(() => window.gf1Report || document.querySelector('#status')?.textContent.startsWith('GLTFLoader ERROR'), { timeout: 90000 });
  const report = await page.evaluate(() => window.gf1Report);
  if (!report) throw new Error(await page.locator('#status').textContent());
  expect(report.weaponSocketFound).toBe(true);
  expect(report.skinnedMeshCount).toBeGreaterThan(0);
  expect(report.textureCount).toBeGreaterThan(0);
  for (const name of ['Rifle idle (low ready)', 'Rifle aim idle', 'Rifle run', 'Rifle reload']) {
    expect(report.clipNames).toContain(name);
  }
  expect(report.leftHandIK?.enabled).toBe(true);
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'artifacts/gf1-open-face-operative-optimized.png' });
  expect(pageErrors).toEqual([]);
});
