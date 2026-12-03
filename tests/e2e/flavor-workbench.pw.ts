import { test, expect } from '@playwright/test';
import { FLAVOR_NOTES } from '../../site/src/lib/flavor-adapters';

test('workbench tunes materials, isolates parts and persists an explicit global preference', async ({ page }) => {
  await page.goto('/customize/');
  const stage = page.locator('[data-fw-stage]');
  await page.locator('[data-fw-recipe="leather"]').click();
  await page.locator('[data-fw-dose=".65"]').click();
  await expect(stage).toHaveAttribute('data-icen-flavor','leather');
  await expect(page.locator('[data-fw-strength-output]')).toHaveText('65%');
  await page.locator('[data-fw-part="cover"]').uncheck();
  await expect(page.locator('[data-fw-surface="cover"]')).toHaveAttribute('data-icen-flavor-surface','off');
  await expect(page.locator('[data-fw-code]')).toContainText('--icen-flavor-strength: 0.65');
  await page.locator('[data-fw-follow]').click();
  await expect(page.locator('[data-fw-follow]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-fw-apply]').click();
  await expect(page.locator('html')).toHaveAttribute('data-icen-flavor','leather');
  await page.goto('/components/table/');
  await expect(page.locator('html')).toHaveAttribute('data-icen-flavor','leather');
  await expect(page.locator('[data-flavor-select]')).toHaveValue('inherit');
  await page.goto('/customize/');
  await expect(page.locator('[data-fw-strength-output]')).toHaveText('65%');
  await page.locator('[data-fw-reset]').click();
  await expect(page.locator('html')).toHaveAttribute('data-icen-flavor','none');
  await page.goto('/components/table/');
  await expect(page.locator('[data-flavor-select]')).toHaveValue('inherit');
  await expect(page.locator('html')).toHaveAttribute('data-icen-flavor','none');
});

test('recipe export and import roundtrip preserves part choices and rejects invalid input', async ({ page }) => {
  await page.goto('/customize/');
  await page.locator('[data-fw-recipe="frosted"]').click();
  await page.locator('[data-fw-part="attachment"]').uncheck();
  const downloadPromise = page.waitForEvent('download');
  await page.locator('[data-fw-download]').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('icen-flavor-frosted.json');
  const file = await download.path();
  await page.locator('[data-fw-recipe="paper"]').click();
  await page.locator('[data-fw-import]').setInputFiles(file!);
  await expect(page.locator('[data-fw-stage]')).toHaveAttribute('data-icen-flavor','frosted');
  await expect(page.locator('[data-fw-part="attachment"]')).not.toBeChecked();
  await page.locator('[data-fw-import]').setInputFiles({ name:'invalid.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify({ version:1, flavor:'liquid', strength:2, surfaces:{cover:true,gift:true,attachment:true} })) });
  await expect(page.locator('[data-fw-status]')).toContainText('无法导入');
  await expect(page.locator('[data-fw-stage]')).toHaveAttribute('data-icen-flavor','frosted');
});

test('all data display previews expose curated flavor controls; phone layout stays within viewport', async ({ page }) => {
  for (const slug of Object.keys(FLAVOR_NOTES)) {
    await page.goto(`/components/${slug}/`);
    await expect(page.locator('[data-flavor-preview-controls]')).toBeVisible();
    await page.locator('[data-flavor-select]').selectOption('liquid');
    await expect(page.locator('.demo-stage')).toHaveAttribute('data-icen-flavor','liquid');
  }
  await page.setViewportSize({width:320,height:800});
  for (const route of ['/customize/','/components/card/']) {
    await page.goto(route);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
