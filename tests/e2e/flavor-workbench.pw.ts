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
  test.slow(); // Each documented adapter is exercised on its own route.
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

test('manual blends round-trip and the comparison separates finish from body', async ({ page }) => {
  await page.goto('/customize/');
  await page.locator('[data-fw-recipe="wood"]').click();
  await page.locator('[data-fw-finish]').selectOption('liquid');
  const mix = page.locator('[data-fw-mix]');
  await mix.focus();
  await mix.press('End');
  await expect(page.locator('[data-fw-mix-output]')).toHaveText('100%');
  await expect(page.locator('[data-fw-code]')).toContainText('data-icen-flavor-finish="liquid"');
  const paint = await page.locator('.fw-sample').evaluateAll(nodes => nodes.map(el => getComputedStyle(el, '::before').backgroundImage));
  expect(paint[0]).not.toBe(paint[1]);
  const downloadEvent = page.waitForEvent('download');
  await page.locator('[data-fw-download]').click();
  const file = await (await downloadEvent).path();
  await page.locator('[data-fw-finish]').selectOption('auto');
  await page.locator('[data-fw-import]').setInputFiles(file!);
  await expect(page.locator('[data-fw-finish]')).toHaveValue('liquid');
  await expect(mix).toHaveValue('1');
  await page.locator('[data-fw-apply]').click();
  await page.reload();
  await expect(page.locator('[data-fw-stage]')).toHaveAttribute('data-icen-flavor-finish', 'liquid');
  await expect(mix).toHaveValue('1');
  await page.locator('[data-fw-recipient-input]').fill('Mira');
  await expect(page.locator('[data-fw-recipient]')).toHaveText('Mira');
});

test('the component preview carries its local blend through the popover portal', async ({ page }) => {
  await page.goto('/components/popover/');
  await page.locator('[data-flavor-select]').selectOption('wood');
  await page.locator('[data-flavor-finish]').selectOption('liquid');
  await page.locator('[data-icen-popover-target="popover-demo-panel"]').click();
  const panel = page.locator('body > #popover-demo-panel');
  await expect(panel).toHaveAttribute('data-icen-flavor-finish', 'liquid');
  expect(await panel.locator('.icen-popover-header').evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('124deg');
  await page.keyboard.press('Escape');
  await expect(page.locator('.demo-stage #popover-demo-panel')).toBeHidden();
  await expect(page.locator('.demo-stage #popover-demo-panel')).not.toHaveAttribute('data-icen-flavor-finish', 'liquid');
});

test('working surfaces carry the finish alongside clear state and content', async ({ page }) => {
  const cases = [
    ['upload', '.icen-upload-icon', '.icen-upload-title'],
    ['pagination', '.icen-page-btn.is-active', '.icen-page-btn:not(.is-active)'],
    ['steps', '.icen-step--process .icen-step-dot', '.icen-step--wait .icen-step-dot'],
    ['ai-tool-call', '.icen-ai-tool-head > .icen-ai-item-icon', '.icen-ai-tool-io-content'],
    ['kb-sources', '.icen-kb-source:not(.is-restricted)', '.icen-kb-source.is-restricted'],
  ];
  for (const [slug, coated, clear] of cases) {
    await page.goto(`/components/${slug}/`);
    await page.locator('[data-flavor-select]').selectOption('metal');
    const stage = page.locator('.demo-stage');
    await expect(stage.locator(coated).first()).toHaveCSS('content', '""', { pseudo: 'before' });
    await expect(stage.locator(clear).first()).toHaveCSS('content', 'none', { pseudo: 'before' });
  }
});

test('reopening a command palette reads the current local recipe', async ({ page }) => {
  await page.goto('/components/command-palette/');
  const backdrop = page.locator('body > [data-icen-command-palette="demo-cp"]');
  for (const recipe of ['wood', 'liquid']) {
    await page.locator('[data-flavor-select]').selectOption(recipe);
    await page.locator('[data-flavor-finish]').selectOption('metal');
    await page.locator('[data-icen-command-palette-open="demo-cp"]').click();
    await expect(backdrop).toHaveAttribute('data-icen-flavor', recipe);
    await expect(backdrop).toHaveAttribute('data-icen-flavor-finish', 'metal');
    await expect(backdrop.locator('.icen-command-palette-foot')).toHaveCSS('content', '""', { pseudo: 'before' });
    await page.keyboard.press('Escape');
    await expect(backdrop).toBeHidden();
    await expect(backdrop).not.toHaveAttribute('data-icen-flavor', recipe);
  }
});

test('the material atlas opens a local sample and links to the adapted components', async ({ page }) => {
  await page.goto('/');
  const atlas = page.locator('#materials');
  await expect(atlas.locator('.material-entry')).toHaveCount(8);
  for (const face of await atlas.locator('.flavor-face').all()) {
    await expect(face).toHaveCSS('content', '""', { pseudo: 'before' });
  }
  await atlas.getByRole('link', { name: /木头/ }).click();
  await expect(page.locator('[data-fw-stage]')).toHaveAttribute('data-icen-flavor', 'wood');
  expect(await page.evaluate(() => localStorage.getItem('icen.flavor.v1'))).toBeNull();
  await page.goto('/components/flavor/#flavor-adapters');
  const directory = page.locator('#flavor-adapters');
  const links = directory.getByRole('link');
  await expect(links).toHaveCount(Number(await directory.locator('small').textContent()));
  await directory.locator('a[href="/components/upload/"]').click();
  await page.locator('[data-flavor-select]').selectOption('leather');
  await page.locator('[data-flavor-finish]').selectOption('metal');
  await page.locator('[data-flavor-strength]').press('End');
  await page.locator('[data-flavor-studio]').click();
  const stage = page.locator('[data-fw-stage]');
  await expect(stage).toHaveAttribute('data-icen-flavor', 'leather');
  await expect(stage).toHaveAttribute('data-icen-flavor-finish', 'metal');
  await expect(page.locator('[data-fw-strength]')).toHaveValue('1');
  expect(await page.evaluate(() => localStorage.getItem('icen.flavor.v1'))).toBeNull();
  await page.goto('/customize/?flavor=paper&finish=unknown&strength=10#flavor-workbench');
  await expect(page.locator('[data-fw-stage]')).toHaveAttribute('data-icen-flavor', 'paper');
  await expect(page.locator('[data-fw-finish]')).toHaveValue('auto');
  await expect(page.locator('[data-fw-strength]')).toHaveValue('0.35');
});

test('component controls accept edits only after the preview has initialized', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/components/upload/');
    const controls = page.locator('[data-flavor-preview-controls]');
    for (const editor of await controls.locator('select, input').all()) await expect(editor).toBeDisabled();
    await expect(controls.getByRole('link')).toHaveAttribute('href', '/customize/#flavor-workbench');
  } finally {
    await context.close();
  }
});
