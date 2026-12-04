import axe from 'axe-core';
import { expect, test, type Page } from '@playwright/test';

async function client(page: Page, id: string) {
  await page.goto('/demo/?demo=' + id);
  await expect(page.locator('[data-client="' + id + '"]')).toHaveAttribute('aria-current', 'page');
  const frame = page.frameLocator('iframe[data-client-frame]');
  await expect(frame.locator('#root > div')).toBeVisible();
  return frame;
}

test('coffee supports browsing, saved items, bag edits, delivery, tracking and ordering again', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const app = await client(page, 'coffee');
  const shop = app.getByRole('navigation');
  const dialog = app.getByRole('dialog');
  await app.locator('.bean-open').filter({ hasText: '赤霞' }).click();
  await dialog.getByRole('button', { name: '收藏此咖啡' }).click();
  await dialog.getByRole('button', { name: '加入购物车', exact: false }).click();
  await shop.getByRole('button', { name: '我的' }).click();
  await expect(app.locator('.bean-card')).toHaveCount(1);
  await expect(app.locator('.bean-card')).toContainText('赤霞');
  await shop.getByRole('button', { name: '订单' }).click();
  await expect(app.locator('.coffee-empty')).toBeVisible();
  await shop.getByRole('button', { name: '购物车' }).click();
  await app.locator('.bag-product').click();
  await dialog.getByRole('button', { name: '12 oz' }).click();
  await dialog.getByRole('button', { name: '冰饮' }).click();
  await dialog.getByRole('button', { name: '增加数量' }).click();
  await dialog.getByRole('button', { name: /保存修改/ }).click();
  await app.getByRole('button', { name: '继续逛' }).click();
  await app.locator('.bean-open').filter({ hasText: '林野' }).click();
  await dialog.getByRole('button', { name: /加入购物车/ }).click();
  await shop.getByRole('button', { name: '购物车' }).click();
  await expect(app.locator('.bag-line')).toHaveCount(2);
  await expect(app.locator('.coffee-total')).toContainText('¥168');
  await app.getByRole('button', { name: '去结算' }).click();
  await dialog.getByRole('button', { name: '外送' }).click();
  await dialog.getByLabel('送达地址').fill('武康路 56 号');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await page.locator('[data-client="mail"]').click();
  await page.locator('[data-client="coffee"]').click();
  await shop.getByRole('button', { name: '购物车' }).click();
  await app.getByRole('button', { name: '去结算' }).click();
  await expect(dialog.getByLabel('送达地址')).toHaveValue('武康路 56 号');
  await dialog.getByRole('button', { name: /确认下单.*174/ }).click();
  await expect(dialog).toContainText('12 oz / 冰饮 ×2');
  await dialog.getByRole('button', { name: '模拟店员更新进度' }).click();
  await dialog.getByRole('button', { name: '模拟店员更新进度' }).click();
  await dialog.getByRole('button', { name: '确认收货' }).click();
  await dialog.getByRole('button', { name: '查看我的护照' }).click();
  await expect(app.locator('.passport')).toContainText('3 杯已取 · 2 / 3');
  await page.reload();
  await shop.getByRole('button', { name: '订单' }).click();
  await app.getByRole('button', { name: '再来一单' }).click();
  await expect(app.locator('.coffee-total')).toContainText('¥168');
});

test('MES inspection, bounded production reporting and shift history share the same work order', async ({
  page,
}) => {
  const app = await client(page, 'mes');
  const dialog = app.getByRole('dialog');
  await app
    .getByRole('button', { name: /WO-2482/ })
    .last()
    .click();
  await dialog.getByRole('button', { name: '查看辅助研判' }).click();
  await expect(dialog).toContainText('G-04 校准记录');
  await dialog.getByRole('button', { name: '复检放行' }).click();
  await dialog.getByLabel('复检依据').fill('QA-118 三件复测合格');
  await dialog.getByRole('button', { name: '确认记录' }).click();
  await expect(dialog.locator('.event-list')).toContainText('QA-118');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await app
    .getByRole('button', { name: /WO-2483/ })
    .last()
    .click();
  await dialog.getByRole('button', { name: '开工' }).click();
  await dialog.getByRole('button', { name: '生产报工' }).click();
  await dialog.getByLabel('合格数量').fill('120');
  await dialog.getByLabel('不良数量').fill('1');
  await dialog.getByRole('button', { name: '确认记录' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByLabel('合格数量').fill('119');
  await dialog.getByRole('button', { name: '确认记录' }).click();
  await expect(dialog).toContainText('已完工');
  await expect(dialog.getByRole('button', { name: '生产报工' })).toHaveCount(0);
  await page.reload();
  await expect(app.getByRole('row').filter({ hasText: 'WO-2483' })).toContainText('已完工');
});

test('PLM updates the selected part through engineering review and preserves both BOM baselines', async ({
  page,
}) => {
  const app = await client(page, 'plm');
  const dialog = app.getByRole('dialog');
  await app.locator('.bom-row').filter({ hasText: 'A-140' }).click();
  await expect(app.locator('.part-note')).toContainText('A-140');
  await app.getByRole('button', { name: '修改所选零件' }).click();
  await dialog.getByLabel('变更标题').fill('可回收灯罩');
  await dialog.getByLabel('新材料').fill('Recycled aluminium');
  await dialog.getByLabel('变更理由').fill('通过样件检验');
  await dialog.getByRole('button', { name: '保存草稿' }).click();
  await dialog.getByRole('button', { name: '分析变更影响' }).click();
  await expect(dialog.locator('.impact')).toContainText('复核供应商');
  await dialog.getByRole('button', { name: '提交评审' }).click();
  await dialog.getByRole('button', { name: '退回草稿' }).click();
  await dialog.getByRole('button', { name: '提交评审' }).click();
  await dialog.getByRole('button', { name: '批准并发布' }).click();
  await expect(dialog).toContainText('新版物料清单已发布');
  await page.reload();
  await expect(app.locator('.bom-row').filter({ hasText: 'A-140' })).toContainText('Recycled aluminium');
  await app.getByRole('button', { name: '版本', exact: true }).click();
  await expect(app.locator('.records details')).toHaveCount(2);
  await expect(app.locator('.records details').first()).toContainText('REV 04');
  await expect(app.locator('.records details').last()).not.toContainText('Recycled aluminium');
});

test('gallery navigation keeps the source, deep link, recipe and language in sync with browser history', async ({
  page,
}) => {
  const app = await client(page, 'mail');
  const music = page.locator('[data-client="music"]');
  await page.locator('[data-client="mail"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(music).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(app.locator('.side-a')).toBeVisible();
  await expect(page.locator('[data-client-zip]')).toHaveAttribute('href', '/clients/source/music.zip');
  await expect(page.locator('[data-client-recipe]')).toHaveAttribute('href', /flavor=liquid&finish=metal/);
  await page.locator('[data-client="assistant"]').click();
  await expect(app.locator('.folio')).toBeVisible();
  await page.goBack();
  await expect(app.locator('.side-a')).toBeVisible();
  await expect(page).toHaveURL(/demo=music$/);
  await page.goForward();
  await expect(app.locator('.folio')).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-client-pop]')).toHaveAttribute('href', '/clients/apps/assistant/');
  await expect(page.locator('[data-client-source]')).toHaveAttribute(
    'href',
    /main\/examples\/apps\/assistant$/,
  );
  await page.locator('[data-site-language] button[aria-haspopup]').click();
  await page.locator('[data-icen-value="en-US"]').click();
  await expect(app.getByRole('button', { name: 'Find delivery risks' })).toBeVisible();
  await page.goto('/demo/?demo=writing');
  await expect(page.locator('[data-client="mail"]')).toHaveAttribute('aria-current', 'page');
});

test('mail resumes a suggested draft, delivers it into its thread and can undo an archive on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const app = await client(page, 'mail');
  const box = app.getByRole('dialog');
  const folders = app.getByRole('navigation');
  await app.locator('.post-row').first().click();
  await app.locator('.proof summary').click();
  await expect(app.locator('.proof-art')).toBeVisible();
  await app.getByRole('button', { name: '提取待办与回复建议' }).click();
  await app.getByRole('button', { name: '用建议写草稿' }).click();
  await expect(box.getByLabel('正文')).toHaveValue(/600/);
  await box.getByLabel('正文').fill('确认封面和首印，周四交付。');
  await box.getByRole('button', { name: '存为草稿' }).click();
  await folders.getByRole('button', { name: /草稿/ }).click();
  await app.locator('.post-row').click();
  await expect(box.getByLabel('正文')).toHaveValue('确认封面和首印，周四交付。');
  await box.getByRole('button', { name: '发送', exact: true }).click();
  await page.reload();
  await app.locator('.post-row').first().click();
  await expect(app.locator('.thread-reply')).toContainText('确认封面和首印');
  await app.getByRole('button', { name: '归档邮件' }).click();
  await app.getByRole('button', { name: '撤销' }).click();
  await app.getByLabel('搜索当前文件夹').fill('封面');
  await expect(app.locator('.post-row')).toHaveCount(1);
  await folders.getByRole('button', { name: /已发送/ }).click();
  await expect(app.locator('.post-row')).toContainText('确认封面和首印');
});

test('music plays an original audio file, seeks, curates a queue and retains liked tracks', async ({
  page,
}) => {
  const app = await client(page, 'music');
  const audio = app.locator('audio');
  await app.getByRole('button', { name: '播放唱片' }).click();
  await expect.poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime)).toBeGreaterThan(0.2);
  await app.getByRole('button', { name: '暂停' }).click();
  await app.getByRole('slider', { name: '播放进度' }).fill('7');
  await expect.poll(() => audio.evaluate((el) => (el as HTMLAudioElement).currentTime)).toBeGreaterThan(6);
  const item = app.locator('.music-track').first();
  await item.getByRole('button', { name: /^收藏 / }).click();
  await app.getByRole('navigation').getByRole('button', { name: '收藏' }).click();
  await expect(
    app
      .locator('.music-track')
      .filter({ hasText: 'Undertow' })
      .getByRole('button', { name: /^收藏 / }),
  ).toHaveAttribute('aria-pressed', 'true');
  await app.getByRole('button', { name: '播放队列' }).click();
  const queue = app.getByRole('dialog').locator('.queue-row');
  const second = (await queue.nth(1).locator('button').first().innerText()).replace(/^2\. /, '1. ');
  await queue.nth(1).getByRole('button', { name: /上移/ }).click();
  await expect(queue.first().locator('button').first()).toHaveText(second);
  await app.getByRole('button', { name: '关闭' }).click();
  await app.getByRole('navigation').getByRole('button', { name: '电台' }).click();
  await app.getByRole('button', { name: '播放电台' }).click();
  await expect(app.locator('.music-track')).toHaveCount(3);
  await page.reload();
  await app.getByRole('navigation').getByRole('button', { name: '收藏' }).click();
  await expect(
    app
      .locator('.music-track')
      .filter({ hasText: 'Undertow' })
      .getByRole('button', { name: /^收藏 / }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('research uses selected documents, opens a citation and exports an editable notebook', async ({
  page,
}) => {
  const app = await client(page, 'assistant');
  const dialog = app.getByRole('dialog');
  await app.getByRole('button', { name: '找出交付风险' }).click();
  await expect(app.locator('.turn.assistant')).toContainText('更换压杆');
  await app.locator('.source-links button').first().click();
  await expect(dialog.locator('.source-body')).toContainText('Mira');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await app.getByRole('button', { name: '新对话' }).click();
  await app.locator('input[type=file]').setInputFiles({
    name: 'inspection.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('蓝灯检测周五下午交付，由 Mira 签收。'),
  });
  await expect(dialog).toContainText('inspection.md');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await app.getByLabel('输入问题').fill('蓝灯检测');
  await app.getByRole('button', { name: '发送', exact: true }).click();
  await expect(app.locator('.turn.assistant')).toContainText('周五下午交付');
  await app.getByRole('button', { name: '存入笔记' }).click();
  await dialog.getByLabel('笔记内容').fill('蓝灯检验交付清单');
  const downloaded = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '导出 Markdown' }).click();
  expect((await downloaded).suggestedFilename()).toBe('folio-note.md');
  await page.reload();
  await app.getByRole('button', { name: '打开笔记' }).click();
  await expect(dialog.getByLabel('笔记内容')).toHaveValue('蓝灯检验交付清单');
});

test('all six clients fit a 320px phone and provide a matching standalone source download', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const id of ['mail', 'music', 'assistant', 'mes', 'plm', 'coffee']) {
    const app = await client(page, id);
    await expect(app.locator('html')).toHaveAttribute('data-icen-flavor-finish', /.+/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(
      await app.locator('html').evaluate((el) => el.scrollWidth <= el.ownerDocument.defaultView!.innerWidth),
    ).toBe(true);
    const href = await page.locator('[data-client-zip]').getAttribute('href');
    expect(href).toBe('/clients/source/' + id + '.zip');
    const zip = await request.get(href!);
    expect(zip.ok()).toBe(true);
    expect((await zip.body()).subarray(0, 4).toString('hex')).toBe('504b0304');
  }
  expect(errors).toEqual([]);
});

test('standalone applications retain accessible names and contrast in light and dark modes', async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const id of ['mail', 'music', 'assistant', 'mes', 'plm', 'coffee']) {
    await page.goto('/clients/apps/' + id + '/');
    await expect(page.locator('#root > div')).toBeVisible();
    await page.addScriptTag({ content: axe.source });
    for (const dark of [false, true]) {
      const violations = await page.evaluate(async (dark) => {
        if (dark) document.documentElement.setAttribute('data-icen-theme', 'dark');
        const result = await (window as any).axe.run(document, {
          runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'],
        });
        return result.violations.map((v: { id: string; nodes: { target: string[] }[] }) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]);
      }, dark);
      expect(violations, id + (dark ? ' dark' : ' light')).toEqual([]);
    }
  }
});
