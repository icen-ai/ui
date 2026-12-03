import { test, expect } from '@playwright/test';

test('content cards reveal details, personal notes and a copyable sample answer', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/components/card/');
  await page.locator('.cs-receipt-details summary').click();
  await expect(page.locator('.cs-receipt-details dd').first()).toBeVisible();
  await page.locator('[data-icen-card-flip]').click();
  await expect(page.locator('[data-icen-gift-back]')).toBeVisible();
  await expect(page.locator('[data-icen-gift-back]')).toContainText('贝叶诗');
  await expect(page.locator('[data-icen-gift-front]')).toBeHidden();
  await page.locator('[data-icen-card-flip]').press('Enter');
  await expect(page.locator('[data-icen-gift-front]')).toBeVisible();
  await page.locator('[data-icen-card-answer]').click();
  await expect(page.locator('#card-ai-answer')).toBeVisible();
  await page.locator('[data-icen-card-copy]').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('杭州，慢慢走');
  await page.locator('[data-icen-card-save]').click();
  await expect(page.locator('[data-icen-card-save]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-icen-card-save]').click();
  await expect(page.locator('[data-icen-card-save]')).toHaveAttribute('aria-pressed', 'false');
});

test('Bayes profile supports keyboard tabs, reversible follow and language changes', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/components/card/');
  await expect(page.locator('#card-user-name')).toHaveText('贝叶诗', { useInnerText: true });
  await expect(page.locator('[data-icen-card-avatar]')).toHaveAttribute('src', '/favicon.svg');
  await page.locator('[data-icen-user-tab="about"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#card-user-work')).toBeVisible();
  await expect(page.locator('[data-icen-user-tab="work"]')).toBeFocused();
  await expect(page.locator('#card-user-about')).toBeHidden();
  await page.locator('[data-icen-user-follow]').click();
  await expect(page.locator('[data-icen-user-followers]')).toHaveText('1,025');
  await page.locator('[data-site-language] button[aria-haspopup]').click();
  await page.locator('[data-icen-value="en-US"]').click();
  await expect(page.locator('#card-user-name')).toHaveText('Bayes', { useInnerText: true });
  await expect(page.locator('[data-icen-user-follow]')).toContainText('Following');
  await page.locator('[data-icen-user-follow]').click();
  await expect(page.locator('[data-icen-user-followers]')).toHaveText('1,024');
  await expect(page.locator('[data-icen-user-follow]')).toContainText('Follow Bayes');
  await page.locator('[data-icen-user-copy]').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Bayes / @bayes');
  await page.locator('.cs-user-project[href="/components/"]').click();
  await expect(page).toHaveURL(/\/components\/$/);
  await page.goBack();
  await expect(page.locator('[data-icen-demo-ready]')).toBeVisible();
  await page.locator('[data-icen-user-follow]').click();
  await expect(page.locator('[data-icen-user-followers]')).toHaveText('1,025');
});

test('cards fit a 320px phone in both modes and gallery avatars use the ICEN mark', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/components/card/');
  for (const dark of [false, true]) {
    await page.locator('html').evaluate((html, dark) => dark ? html.setAttribute('data-icen-theme', 'dark') : html.removeAttribute('data-icen-theme'), dark);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const selector of ['.cs-receipt', '.cs-gift', '.cs-ai', '.cs-ticket', '.cs-user']) {
      const box = (await page.locator(selector).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
  }
  await page.goto('/demo/?demo=writing');
  await expect(page.locator('.writing-profile h2')).toHaveText('贝叶诗', { useInnerText: true });
  await expect(page.locator('.writing-avatar .icen-brand-mark')).toBeVisible();
  await page.locator('[data-demo-tab="coffee"]').click();
  await expect(page.locator('.coffee-greeting')).toHaveText('早安，贝叶诗。', { useInnerText: true });
  await expect(page.locator('.coffee-barista-avatar .icen-brand-mark')).toHaveCount(1);
  expect(errors).toEqual([]);
});
