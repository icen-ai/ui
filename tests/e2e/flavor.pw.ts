import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const css = readFileSync('dist/ui.css', 'utf8');
/** Some engines composite the optical backing on its own box behind the texture. */
function readBacking(el: Element) {
  const underlay = getComputedStyle(el, '::after');
  const paint = underlay.content === '""' && Number(underlay.opacity) > 0 ? underlay : getComputedStyle(el);
  return { color: paint.backgroundColor, blur: paint.backdropFilter };
}
test.beforeEach(async ({ page }) => {
  await page.goto('about:blank');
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
  const card = page.locator('#card');
  const before = await card.evaluate(readBacking);
  expect(before.blur).toBe('blur(8px)');
  expect(before.color).toContain('0.46');
  expect(await card.evaluate(el => getComputedStyle(el, '::before').opacity)).toBe('1');
  await page.locator('html').evaluate(el => el.setAttribute('data-icen-transparency', 'reduced'));
  expect((await card.evaluate(readBacking)).blur).toBe('blur(0px)');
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

test('a scope on the surface itself uses the same paint as a wrapping scope', async ({ page }) => {
  await page.locator('#scope').evaluate(el => el.setAttribute('data-icen-flavor', 'glass'));
  const card = page.locator('#card');
  const paint = () => card.evaluate(el => {
    const face = getComputedStyle(el), coat = getComputedStyle(el, '::before');
    return [face.backgroundColor, face.backdropFilter, coat.content, coat.opacity, coat.backgroundImage, coat.boxShadow];
  });
  const before = await paint();
  const originalBacking = await card.evaluate(readBacking);
  await card.evaluate(el => el.setAttribute('data-icen-flavor', 'glass'));
  expect(await card.evaluate(el => getComputedStyle(el, '::before').content)).toBe('""');
  expect(await paint()).toEqual(before);
  expect(await card.evaluate(readBacking)).toEqual(originalBacking);
});

test('custom glass on a surface and zero strength respect the original component paint', async ({ page }) => {
  const card = page.locator('#card');
  await card.evaluate(el => el.classList.add('icen-card--glass'));
  const optics = () => card.evaluate(readBacking);
  const original = await optics();
  await page.addStyleTag({ content: "[data-icen-flavor='test-glass'] { --icen-token-flavor-content:''; --icen-token-flavor-glass:.4; --icen-token-flavor-blur:10px; }" });
  await card.evaluate(el => { el.setAttribute('data-icen-flavor', 'test-glass'); el.style.setProperty('--icen-flavor-strength', '1'); });
  expect((await optics()).blur).toBe('blur(10px)');
  // Changing only the blur should soften the backing seen through the face.
  await page.addStyleTag({ content: '#scope { background: repeating-linear-gradient(90deg, black 0 2px, white 2px 4px); }' });
  const blurred = await card.screenshot();
  await card.evaluate(el => el.style.setProperty('--icen-token-flavor-blur', '0px'));
  const respondsToBlur = !blurred.equals(await card.screenshot());
  // Some headless compositors omit even native backdrop blur from screenshots.
  await page.locator('#scope').evaluate(el => {
    const reference = document.createElement('div');
    reference.id = 'native-backing';
    reference.style.cssText = 'width:300px;height:64px;background:rgb(255 255 255 / .6);backdrop-filter:blur(10px)';
    el.append(reference);
  });
  const reference = page.locator('#native-backing');
  const nativeBlurred = await reference.screenshot();
  await reference.evaluate(el => el.style.backdropFilter = 'none');
  expect(respondsToBlur).toBe(!nativeBlurred.equals(await reference.screenshot()));
  await card.evaluate(el => el.style.removeProperty('--icen-token-flavor-blur'));
  await card.evaluate(el => el.style.setProperty('--icen-flavor-strength', '0'));
  expect(await optics()).toEqual(original);
});

test('turning a glass recipe down to zero restores a transparent third-party surface', async ({ page }) => {
  await page.setContent('<main style="background:repeating-linear-gradient(90deg, black 0 2px, white 2px 4px);padding:16px"><section data-icen-flavor-surface="cover" style="height:80px">Glass</section></main>');
  await page.addStyleTag({ content: css });
  const pane = page.locator('section');
  const baseline = await pane.screenshot();
  await pane.evaluate(el => el.setAttribute('data-icen-flavor', 'liquid'));
  await page.addStyleTag({ content: 'section { --icen-flavor-strength: 1; animation: none !important; }' });
  expect((await pane.evaluate(readBacking)).blur).toBe('blur(8px)');
  expect(await pane.screenshot()).not.toEqual(baseline);
  await page.addStyleTag({ content: 'section { --icen-flavor-strength: 0; }' });
  expect(await pane.evaluate(readBacking)).toEqual({ color: 'rgba(0, 0, 0, 0)', blur: 'none' });
  expect(await pane.screenshot()).toEqual(baseline);
});

test('kit CSS and the full bundle render all material pairs across light, dark and all primitives', async ({ page }) => {
  const kits = ['tokens.css', 'components/card.css', 'components/btn.css', 'components/switch.css'];
  for (const bundle of [css, kits.map(path => readFileSync('dist/' + path, 'utf8')).join('\n')]) {
    await page.setContent('<article class="icen-card"><button class="icen-btn icen-btn-primary">Go</button><span class="icen-input-wrap"><input class="icen-input"></span><button class="icen-switch"><span class="icen-switch-thumb"></span></button></article>');
    await page.addStyleTag({ content: bundle });
    const errors = await page.evaluate(() => {
      const materials = ['paper','leather','metal','wood','frosted','glass','liquid','silicone'];
      const html = document.documentElement;
      const card = document.querySelector<HTMLElement>('.icen-card')!;
      const failures: string[] = [];
      for (const primitive of ['modern','chinese','soviet','pixel']) {
        html.dataset.icenStyle = primitive;
        for (const dark of [false, true]) {
          if (dark) html.dataset.icenTheme = 'dark'; else delete html.dataset.icenTheme;
          for (const material of materials) {
            card.dataset.icenFlavor = material;
            const paints = new Set<string>();
            for (const finish of materials) {
              card.dataset.icenFlavorFinish = finish;
              paints.add(getComputedStyle(card, '::before').backgroundImage);
            }
            if (paints.has('none') || paints.size !== materials.length) failures.push([primitive, dark, material].join('/'));
          }
        }
      }
      return failures;
    });
    expect(errors).toEqual([]);
    await expect(page.locator('.icen-switch-thumb')).toHaveCSS('position', 'absolute');
    expect(await page.locator('.icen-input-wrap').evaluate(el => getComputedStyle(el, '::before').maskComposite.split(', ')[0])).toBe('exclude');
    await page.locator('.icen-input').fill('Material');
    await expect(page.locator('.icen-input')).toHaveValue('Material');
    await page.emulateMedia({ media: 'print' });
    expect(await page.locator('.icen-card').evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
    await page.emulateMedia({ media: 'screen' });
  }
});
