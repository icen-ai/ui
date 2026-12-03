import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const css = readFileSync('dist/ui.css', 'utf8');
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.setContent(`<html><head></head><body><main id="scope" data-icen-flavor="paper" style="--icen-flavor-strength:.4">
    <article class="icen-card" id="card" style="padding:24px;width:300px">贝叶诗 <button>关注</button></article>
    <section data-icen-flavor="none"><div class="icen-card" id="disabled">无风味</div><div data-icen-flavor="leather"><div class="icen-card" id="resume">恢复</div></div></section>
    <div class="icen-card" id="part" data-icen-flavor-surface="off"><header id="cover" data-icen-flavor-surface="cover">封面</header><button id="clean">操作</button></div>
    <div id="third" data-icen-flavor-surface="trim" style="--icen-flavor-strength:.8">外部组件</div>
  </main></body></html>`);
  await page.addStyleTag({ content: css });
  await page.addStyleTag({ content: '* { transition: none !important; animation: none !important; }' });
  await page.evaluate(() => document.fonts.ready);
});
test('nearest scopes, per-part off and locally adjustable intensity compose correctly', async ({ page }) => {
  const pseudo = (id: string, property: string) => page.locator(id).evaluate((el, p) => getComputedStyle(el, '::before').getPropertyValue(p), property);
  expect(Number(await pseudo('#card', 'opacity'))).toBeCloseTo(.4 * .22, 4);
  expect(await pseudo('#disabled', 'content')).toBe('none');
  expect(Number(await pseudo('#resume', 'opacity'))).toBeCloseTo(.4 * .3, 4);
  expect(await pseudo('#part', 'content')).toBe('none');
  expect(Number(await pseudo('#cover', 'opacity'))).toBeCloseTo(.4 * .22, 4);
  expect(await pseudo('#clean', 'content')).toBe('none');
  expect(Number(await pseudo('#third', 'opacity'))).toBeCloseTo(.8 * .5 * .22, 4);
  await page.locator('#card button').click();
});
test('zero strength returns to original paint and glass respects reduced transparency', async ({ page }) => {
  await page.locator('#scope').evaluate(el => { el.setAttribute('data-icen-flavor', 'none'); (el as HTMLElement).style.setProperty('--icen-flavor-strength', '0'); });
  const original = await page.locator('#card').screenshot();
  await page.locator('#scope').evaluate(el => el.setAttribute('data-icen-flavor', 'paper'));
  expect(await page.locator('#card').screenshot()).toEqual(original);
  await page.locator('#scope').evaluate(el => { el.setAttribute('data-icen-flavor', 'liquid'); (el as HTMLElement).style.setProperty('--icen-flavor-strength', '1'); });
  const before = await page.locator('#card').evaluate(el => ({ blur: getComputedStyle(el).backdropFilter, color: getComputedStyle(el).backgroundColor, opacity: getComputedStyle(el, '::before').opacity }));
  expect(before.blur).toBe('blur(14px)');
  expect(before.color).toContain('0.72');
  expect(before.opacity).toBe('1');
  await page.locator('html').evaluate(el => el.setAttribute('data-icen-transparency', 'reduced'));
  expect(await page.locator('#card').evaluate(el => getComputedStyle(el).backdropFilter)).toBe('blur(0px)');
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await page.locator('#card').evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
});

test('each built-in has its own paint and solid scopes preserve the host backing', async ({ page }) => {
  const scope = page.locator('#scope');
  const paint = new Set<string>();
  for (const id of ['paper', 'leather', 'metal', 'wood', 'silicone', 'frosted', 'glass', 'liquid']) {
    await scope.evaluate((el, value) => el.setAttribute('data-icen-flavor', value), id);
    paint.add(await page.locator('#card').evaluate(el => getComputedStyle(el, '::before').backgroundImage));
  }
  expect(paint.size).toBe(8);
  for (const id of ['none', 'paper', 'wood', 'not-registered']) {
    await page.locator('#third').evaluate((el, value) => el.setAttribute('data-icen-flavor', value), id);
    await expect(page.locator('#third')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('#third')).toHaveCSS('backdrop-filter', 'none');
  }
});

test('auto finish responds to the primitive and part, and manual glass finishes preserve a solid body', async ({ page }) => {
  await page.locator('#scope').evaluate(el => {
    el.setAttribute('data-icen-flavor', 'wood');
    el.querySelector('button')!.className = 'icen-btn';
  });
  const paint = (selector: string) => page.locator(selector).evaluate(el => getComputedStyle(el, '::before').backgroundImage);
  const modern = await paint('#card');
  expect(await paint('#card button')).not.toBe(modern);
  await page.locator('html').evaluate(el => el.setAttribute('data-icen-style', 'chinese'));
  expect(await paint('#card')).not.toBe(modern);
  await page.locator('#scope').evaluate(el => el.setAttribute('data-icen-flavor-finish', 'liquid'));
  const layers = await paint('#card');
  expect(layers).toContain('124deg');
  expect(layers).toContain('data:image/svg+xml');
  await expect(page.locator('#card')).toHaveCSS('backdrop-filter', 'none');
  await page.locator('#scope').evaluate(el => (el as HTMLElement).style.setProperty('--icen-flavor-mix', '0'));
  expect(await paint('#card')).not.toBe(layers);
  await page.locator('#card button').focus();
  await expect(page.locator('#card button')).toBeFocused();
});
