import axe from 'axe-core';
import { expect, test, type Page } from '@playwright/test';

async function client(page: Page, id: string) {
  await page.goto('/demo/?demo=' + id);
  await expect(page.locator('[data-client="' + id + '"]')).toHaveAttribute('aria-current', 'page');
  const frame = page.frameLocator('iframe[data-client-frame]');
  await expect(frame.locator('#root > div')).toBeVisible();
  return frame;
}

test('Moonhacker opens first as a phone and keeps a custom café bag while visiting other screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demo/');
  await expect(page.locator('[data-client]').first()).toHaveAttribute('data-client', 'coffee');
  await expect(page.locator('[data-client-recipe]')).toHaveAttribute('href', /flavor=paper&finish=leather/);
  const app = page.frameLocator('iframe[data-client-frame]'),
    nav = app.getByRole('navigation'),
    dialog = app.getByRole('dialog');
  await expect(app.getByRole('heading', { name: /月黑客/ })).toBeVisible();
  await expect(app.locator('.service-tray button')).toHaveCount(3);
  await app.getByRole('button', { name: /到店自提/ }).click();
  await app.getByRole('button', { name: /冰摇红莓黑加仑茶/ }).click();
  await expect(dialog.getByRole('heading')).toHaveText('冰摇红莓黑加仑茶');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await app.getByRole('button', { name: /切换门店/ }).click();
  await dialog.getByRole('button', { name: /愚园路店/ }).click();
  await app.getByLabel('搜索商品').fill('拿铁');
  await app
    .locator('.product-row')
    .filter({ has: app.getByText('拿铁', { exact: true }) })
    .click();
  await dialog.getByRole('button', { name: '收藏商品' }).click();
  await dialog.getByRole('button', { name: '冰饮', exact: true }).click();
  await dialog.getByRole('button', { name: '加一份浓缩 +¥4' }).click();
  await dialog.getByRole('button', { name: /加入购物车.*37/ }).click();
  const dock = app.getByRole('button', { name: /商品小计.*查看购物车/ });
  await expect(dock).toContainText('¥37');
  await dock.click();
  await expect(app.locator('.bag-line')).toContainText('拿铁');
  await app.getByRole('button', { name: '返回', exact: true }).click();
  await expect(app.getByLabel('搜索商品')).toHaveValue('拿铁');
  await nav.getByRole('button', { name: '我的' }).click();
  await app.getByRole('button', { name: /我的收藏/ }).click();
  await expect(dialog.locator('.product-row')).toContainText('拿铁');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await nav.getByRole('button', { name: '商城' }).click();
  await app.getByRole('button', { name: /^购物车 · 1$/ }).click();
  await app.locator('.bag-edit').click();
  await dialog.getByRole('button', { name: '增加数量' }).click();
  await dialog.getByRole('button', { name: /保存规格.*74/ }).click();
  await app.getByRole('button', { name: /去结算/ }).click();
  await dialog.getByRole('button', { name: '外送到家' }).click();
  await dialog.getByLabel('送达地址').fill('愚园路 88 号');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await page.reload();
  await app.getByRole('button', { name: /^购物车 · 2$/ }).click();
  await app.getByRole('button', { name: /去结算/ }).click();
  await expect(dialog.getByLabel('送达地址')).toHaveValue('愚园路 88 号');
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: /确认下单.*75/ }).click();
  await expect(dialog).toContainText('加一份浓缩');
  await dialog.getByRole('button', { name: '模拟商家更新进度' }).click();
  await dialog.getByRole('button', { name: '模拟商家更新进度' }).click();
  await dialog.getByRole('button', { name: '确认收货' }).click();
  await dialog.getByRole('button', { name: '申请电子票据' }).click();
  await dialog.getByLabel('票据抬头').fill('月度咖啡');
  await dialog.getByRole('button', { name: '生成演示票据' }).click();
  await expect(dialog).toContainText('月度咖啡');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await app.getByRole('button', { name: '再来一单' }).click();
  await expect(app.locator('.bag-line')).toContainText('¥74');
});

test('Moonhacker merchandise, digital gifts and café payment use separate fulfilment and one wallet', async ({
  page,
}) => {
  const app = await client(page, 'coffee'),
    nav = app.getByRole('navigation'),
    dialog = app.getByRole('dialog');
  const bounds = await app.locator('.moon-phone').boundingBox();
  expect(bounds!.width).toBeLessThanOrEqual(414);
  await nav.getByRole('button', { name: '商城' }).click();
  await app.locator('.shop-feature').click();
  await dialog.getByRole('button', { name: /加入购物车.*128/ }).click();
  await app.getByRole('button', { name: '礼卡券包' }).click();
  await app.locator('.product-row').filter({ hasText: '月光电子礼卡' }).click();
  await dialog.getByRole('button', { name: '¥100', exact: true }).click();
  await dialog.getByRole('button', { name: /加入购物车.*100/ }).click();
  await app.getByRole('button', { name: /^购物车 · 2$/ }).click();
  await app.getByRole('button', { name: /电子礼品/ }).click();
  await app.getByRole('button', { name: /去结算/ }).click();
  await dialog.getByRole('button', { name: /确认下单.*100/ }).click();
  await expect(dialog).toContainText('已发放');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await nav.getByRole('button', { name: '我的' }).click();
  await expect(app.locator('.asset-grid')).toContainText('¥100');
  await app.getByRole('button', { name: /^购物车 · 1$/ }).click();
  await app.getByRole('button', { name: /去结算/ }).click();
  await dialog.getByLabel('送达地址').fill('武康路 11 号');
  await dialog.getByRole('button', { name: /确认下单.*128/ }).click();
  await expect(dialog).toContainText('运输中');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await nav.getByRole('button', { name: '首页' }).click();
  await app.locator('.moon-hero').click();
  await dialog.getByRole('button', { name: /加入购物车.*38/ }).click();
  await app.getByRole('button', { name: /^购物车 · 1$/ }).click();
  await app.getByRole('button', { name: /去结算/ }).click();
  await dialog.getByLabel('支付方式').selectOption('wallet');
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: /确认下单.*33/ }).click();
  await expect(dialog.locator('.pickup-number')).toContainText('M');
  await dialog.getByRole('button', { name: '取消订单', exact: true }).click();
  await dialog.getByRole('button', { name: '确认取消订单' }).click();
  await expect(dialog).toContainText('已取消');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await nav.getByRole('button', { name: '我的' }).click();
  await expect(app.locator('.asset-grid')).toContainText('¥100');
  await expect(app.locator('.asset-grid button').last()).toContainText('1');
});

test('Moonhacker resumes category and search, and a gift can be claimed exactly once', async ({ page }) => {
  const app = await client(page, 'coffee'),
    nav = app.getByRole('navigation'),
    dialog = app.getByRole('dialog');
  await nav.getByRole('button', { name: '点单' }).click();
  await app.getByRole('button', { name: '星冰乐', exact: true }).click();
  await app.getByLabel('搜索商品').fill('桃桃');
  await nav.getByRole('button', { name: '商城' }).click();
  await app.getByRole('button', { name: '礼卡券包', exact: true }).click();
  await nav.getByRole('button', { name: '点单' }).click();
  await expect(app.getByLabel('搜索商品')).toHaveValue('桃桃');
  await app.getByRole('button', { name: '清空搜索' }).click();
  await expect(app.getByRole('button', { name: '星冰乐', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await nav.getByRole('button', { name: '商城' }).click();
  await app.locator('.product-row').filter({ hasText: '咖啡礼券包' }).click();
  await dialog.getByRole('button', { name: /加入购物车/ }).click();
  await app.getByRole('button', { name: /^购物车 · 1$/ }).click();
  await app.getByRole('button', { name: /去结算/ }).click();
  await dialog.getByRole('button', { name: '赠送礼物' }).click();
  await dialog.getByLabel('收礼人昵称').fill('小林');
  await dialog.getByLabel('祝福语').fill('下次一起喝咖啡');
  await dialog.getByRole('button', { name: /确认下单.*10/ }).click();
  await expect(dialog).toContainText('待领取');
  await dialog.getByRole('button', { name: '模拟收礼人领取至本机卡包' }).click();
  await expect(dialog).toContainText('已领取');
  await expect(dialog.getByRole('button', { name: /模拟收礼人/ })).toHaveCount(0);
  await page.reload();
  await nav.getByRole('button', { name: '我的' }).click();
  await expect(app.locator('.asset-grid button').last()).toContainText('4');
});
test('Moonhacker preserves earlier pour-over receipts, cart variants and member stamps', async ({ page }) => {
  await page.addInitScript(() => {
    const line = { id: 'dusk', qty: 2, temp: 'iced', size: 12, key: 'dusk/12/iced' };
    localStorage.setItem(
      'icen.examples.v1.coffee.account',
      JSON.stringify({
        cart: [line],
        orders: [
          {
            id: 'previous',
            ticket: '024',
            date: '2026-11-01T08:00:00Z',
            phase: 3,
            total: 120,
            delivery: 'pickup',
            address: '',
            lines: [{ ...line, price: 60 }],
          },
        ],
        favourites: ['dusk'],
        address: '',
        delivery: 'pickup',
      }),
    );
  });
  const app = await client(page, 'coffee'),
    nav = app.getByRole('navigation'),
    dialog = app.getByRole('dialog');
  await app.getByRole('button', { name: /^购物车 · 2$/ }).click();
  await expect(app.locator('.bag-line')).toContainText('12 oz · 冰饮');
  await nav.getByRole('button', { name: '我的' }).click();
  await app.getByRole('button', { name: '咖啡护照' }).click();
  await expect(dialog).toContainText('1/3');
  await dialog.getByRole('button', { name: '关闭' }).click();
  await nav.getByRole('button', { name: '订单' }).click();
  await app.getByRole('button', { name: '再来一单' }).click();
  await expect(app.locator('.bag-line')).toHaveCount(1);
  await expect(app.locator('.bag-line')).toContainText('¥240');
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
