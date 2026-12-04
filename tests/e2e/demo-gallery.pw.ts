import { test, expect } from '@playwright/test';

test('gallery navigation supports a direct link, keyboard and English', async ({ page }) => {
  await page.goto('/demo/?demo=coffee');
  await expect(page.locator('[data-demo-panel="coffee"]')).toBeVisible();
  const tab = page.locator('[data-demo-tab="coffee"]');
  await tab.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('[data-demo-panel="pulse"]')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/demo=tempo/);
  await expect(page.locator('[data-demo-tab="tempo"]')).toBeFocused();
  await page.locator('[data-site-language] button[aria-haspopup]').click();
  await page.locator('[data-icen-value="en-US"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  await expect(page.locator('.nav-links a[href="/demo/"]')).toHaveText('Demo');
  await expect(page.locator('[data-demo-tab="tempo"]')).toHaveText('Daily tempo', { useInnerText: true });
});

test('pulse updates chart ranges, day details, night mood and focus timer', async ({ page }) => {
  await page.clock.install();
  await page.goto('/demo/');
  await page.locator('[data-pulse-range="7"]').click();
  await expect(page.locator('[data-pulse-data] tr')).toHaveCount(7);
  await expect(page.locator('[data-pulse-data] tr').first()).toContainText('10/24');
  await page.locator('[data-pulse-mood]').click();
  await expect(page.locator('[data-pulse]')).toHaveAttribute('data-mood', 'night');
  await page.locator('[data-focus-toggle]').click();
  await page.clock.fastForward(3000);
  await expect(page.locator('[data-focus-time]')).toHaveText('24:57');
  await page.locator('[data-focus-toggle]').click();
  await page.clock.fastForward(5000);
  await expect(page.locator('[data-focus-time]')).toHaveText('24:57');
  await page.locator('[data-focus-reset]').click();
  await expect(page.locator('[data-focus-time]')).toHaveText('25:00');
  const day = page.locator('[data-heat-day]').last();
  const date = await day.getAttribute('data-date');
  await day.click();
  await expect(page.locator('[data-pulse-section="daily"]')).toBeVisible();
  await expect(page.locator('[data-daily-date]')).toHaveText(date!);
});

test('tasks can be added, completed and restored with undo', async ({ page }) => {
  await page.goto('/demo/?demo=tempo');
  await page.locator('[data-task-add]').click();
  await page.locator('#demo-task-input').fill('给小样拍一张照片');
  await page.locator('[data-task-form] button[type="submit"]').click();
  await expect(page.locator('[data-task-stat="today"]')).toHaveText('3');
  const task = page.locator('.tempo-task').filter({ hasText: '给小样拍一张照片' });
  await task.getByRole('checkbox').check();
  await expect(page.locator('[data-task-stat="today"]')).toHaveText('2');
  await expect(page.locator('[data-task-stat="done"]')).toHaveText('2');
  await page.locator('[data-task-undo]').click();
  await expect(task.getByRole('checkbox')).not.toBeChecked();
  await expect(page.locator('[data-task-stat="today"]')).toHaveText('3');
  await page.locator('[data-task-filter="inbox"]').click();
  await expect(page.locator('[data-task-list]')).toContainText('一个关于咖啡的小点子');
});

test('writing calendar keeps separate notes and restores saved text', async ({ page }) => {
  await page.goto('/demo/?demo=writing');
  await page.locator('#demo-journal').fill('今天的风，刚刚好。');
  await page.locator('[data-writing-save]').click();
  await expect(page.locator('[data-writing-status]')).toContainText('已收好');
  await page.locator('[data-calendar-date="2026-11-11"]').click();
  await expect(page.locator('#demo-journal')).toHaveValue('');
  await page.locator('#demo-journal').fill('明天的新想法');
  await page.locator('[data-calendar-date="2026-11-10"]').click();
  await expect(page.locator('#demo-journal')).toHaveValue('今天的风，刚刚好。');
  await page.locator('[data-calendar-next]').click();
  await expect(page.locator('[data-calendar-title]')).toContainText('12');
  await page.reload();
  await expect(page.locator('#demo-journal')).toHaveValue('今天的风，刚刚好。');
});

test('coffee options flow into an order and collection is counted once', async ({ page }) => {
  await page.goto('/demo/?demo=coffee');
  await page.locator('[data-coffee-bean="dusk"]').click();
  await page.locator('[data-coffee-size="12"]').click();
  await page.locator('[data-coffee-qty="1"]').click();
  await page.locator('[data-coffee-temp="iced"]').click();
  await expect(page.locator('[data-coffee-price]')).toHaveText('¥120');
  await page.locator('[data-coffee-order]').click();
  await expect(page.locator('[data-coffee-ticket-note]')).toContainText('赤霞 · 12 oz · 冰饮 × 2');
  await expect(page.locator('[data-coffee-collect]')).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.locator('[data-coffee-next]').click();
  await page.locator('[data-coffee-collect]').click();
  await expect(page.locator('[data-coffee-cups]')).toHaveText('14');
  await expect(page.locator('[data-coffee-spend]')).toHaveText('¥548');
  await expect(page.locator('[data-coffee-stamp="1"]')).toHaveClass(/just-collected/);
  await expect(page.locator('[data-coffee-collect]')).toBeDisabled();
  await expect(page.locator('[data-coffee-stamps]')).toHaveText('4 / 6');
});

test('all demos fit a narrow phone and coffee screens switch on touch', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/demo/');
  await expect(page.locator('.nav-demo-mobile')).toBeVisible();
  for (const demo of ['pulse', 'tempo', 'writing', 'metronome', 'bindery', 'light-table', 'tides', 'coffee']) {
    await page.locator(`[data-demo-tab="${demo}"]`).click();
    await expect(page.locator(`[data-demo-panel="${demo}"]`)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.locator('.coffee-step-nav [data-coffee-step="3"]').click();
  await expect(page.locator('[data-coffee-phone="3"]')).toBeVisible();
  await expect(page.locator('[data-coffee-phone="0"]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('all eight gallery recipes paint a working surface and link to the matching studio recipe', async ({ page }) => {
  await page.goto('/demo/?demo=tides');
  const tabs = page.locator('[data-demo-tab]');
  await expect(tabs).toHaveCount(8);
  await tabs.last().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(tabs.last()).toBeFocused();
  const recipes = new Set<string>();
  for (const tab of await tabs.all()) {
    await tab.click();
    const panel = page.getByRole('tabpanel');
    const flavor = await panel.getAttribute('data-icen-flavor');
    const finish = await panel.getAttribute('data-icen-flavor-finish');
    const href = new URL(await panel.locator('.demo-caption a').getAttribute('href')!, 'https://ui.icen.ai');
    expect(href.searchParams.get('flavor')).toBe(flavor);
    expect(href.searchParams.get('finish')).toBe(finish);
    recipes.add(flavor!);
    expect(await panel.locator('.demo-canvas [data-icen-flavor-surface]').evaluateAll(parts =>
      parts.some(part => part.getBoundingClientRect().width > 0 && getComputedStyle(part, '::before').content === '""')
    )).toBe(true);
  }
  expect(recipes.size).toBe(8);
  await page.locator('[data-demo-panel="tides"] .demo-caption a').click();
  await expect(page.locator('[data-fw-stage]')).toHaveAttribute('data-icen-flavor-finish', 'glass');
});

test('the metronome changes tempo and meter and stops when leaving the instrument', async ({ page }) => {
  await page.goto('/demo/?demo=metronome');
  await page.locator('#demo-bpm').press('ArrowRight');
  await expect(page.locator('[data-bpm]')).toHaveText('97');
  await page.locator('.metro-settings label').first().click();
  await expect(page.locator('.metro-lamps i:visible')).toHaveCount(3);
  const play = page.locator('[data-play]');
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.metro-lamps .lit')).toHaveCount(1);
  await page.locator('[data-demo-tab="tides"]').click();
  await page.locator('[data-demo-tab="metronome"]').click();
  await expect(play).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('.metro-lamps .lit')).toHaveCount(0);
});

test('binding settings change the title, leather and dimensions of the actual book', async ({ page }) => {
  await page.goto('/demo/?demo=bindery');
  await page.locator('#book-title').fill('晚潮');
  await page.locator('#book-author').fill('L. W.');
  await page.locator('.leather-chip').nth(1).click();
  await page.locator('[name="book-format"][value="square"]').check();
  const book = page.locator('[data-book]');
  await expect(book).toHaveCSS('background-color','rgb(83, 90, 55)');
  await expect(book).toHaveCSS('aspect-ratio','1 / 1');
  await expect(book.locator('[data-cover-title]')).toHaveText('晚潮');
  await expect(book.locator('[data-cover-author]')).toHaveText('L. W.');
});

test('the light table loads credited negatives and magnifies the chosen frame', async ({ page }) => {
  await page.goto('/demo/?demo=light-table');
  for (const label of await page.locator('.light-contacts label').all()) {
    await label.click();
    const frame = page.locator('[data-frame]:visible');
    const id = await frame.getAttribute('data-frame');
    await expect(frame.locator('a')).toHaveAttribute('href', 'https://images.nasa.gov/details/'+id);
    await expect.poll(() => frame.locator('img').evaluate((img:HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(700);
  }
  await page.locator('#plate-zoom').press('End');
  await expect(page.locator('.light-zoom output')).toHaveText('2×');
  await expect(page.locator('[data-frame]:visible img')).toHaveCSS('transform','matrix(2, 0, 0, 2, 0, 0)');
});

test('station and hour update the plotted tide, reading and daily extremes together', async ({ page }) => {
  await page.goto('/demo/?demo=tides');
  await expect(page.locator('[data-height]')).toHaveText('3.2');
  const path = await page.locator('[data-tide-line]').getAttribute('d');
  await page.locator('.tide-app header label').last().click();
  await expect(page.locator('[data-tide-line]')).not.toHaveAttribute('d',path!);
  await expect(page.locator('[data-height]')).toHaveText('0.7');
  await expect(page.locator('[data-high]')).toHaveText('3.1 m · 16:00');
  await page.locator('#demo-tide-hour').press('End');
  await expect(page.locator('[data-hour]')).toHaveText('23:00');
  await expect(page.locator('[data-height]')).toHaveText('1.1');
  await expect(page.locator('[data-tide-dot]')).toHaveAttribute('cx','480');
});
