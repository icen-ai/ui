import { expect, test, type Page } from '@playwright/test';

const mailbox = (page: Page, name: RegExp) => page.getByRole('navigation').getByRole('button', { name });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.goto('/clients/apps/mail/');
});

test('writes to another local account with private Bcc, real files, reversible editing and reply-all', async ({
  page,
}) => {
  await button(page, '写邮件').click();
  const draft = page.getByRole('dialog');
  await draft.getByLabel('收件人', { exact: true }).fill('bayes@postroom.example');
  await draft.getByRole('button', { name: '抄送 / 密送' }).click();
  await draft.getByLabel('抄送', { exact: true }).fill('ari@studio.example');
  await draft.getByLabel('密送', { exact: true }).fill('hidden@example.com');
  await draft.getByLabel('主题').fill('本周印刷确认');
  const body = draft.getByLabel('正文', { exact: true });
  await body.fill('麻烦你周四 16:00 看下 600 册的样品');
  await draft
    .getByLabel('选择附件')
    .setInputFiles({
      name: '印刷说明.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('600 copies / Thursday'),
    });
  await expect(draft.locator('.file-chips')).toContainText('印刷说明.txt');
  await draft.getByRole('button', { name: 'AI 优化邮件' }).click();
  await draft.getByRole('button', { name: '正式商务' }).click();
  await draft.getByRole('button', { name: '应用到正文' }).click();
  await expect(body).toHaveValue(/烦请您周四 16:00 审阅 600/);
  await draft.getByRole('button', { name: '恢复润色前正文' }).click();
  await expect(body).toHaveValue('麻烦你周四 16:00 看下 600 册的样品');
  await draft.getByRole('button', { name: '发送', exact: true }).click();
  await page.reload();
  await page.getByLabel('切换邮箱账号').selectOption('personal');
  await page.locator('.post-row').filter({ hasText: '本周印刷确认' }).click();
  await page.locator('.address-toggle').click();
  await expect(page.locator('.headers')).toContainText('ari@studio.example');
  await expect(page.locator('.headers')).not.toContainText('hidden@example.com');
  await page.getByRole('button', { name: /印刷说明.txt/ }).click();
  await expect(draft.locator('pre')).toHaveText('600 copies / Thursday');
  const downloaded = page.waitForEvent('download');
  await draft.getByRole('link', { name: '下载原文件' }).click();
  expect((await downloaded).suggestedFilename()).toBe('印刷说明.txt');
  await draft.getByRole('button', { name: '关闭' }).click();
  await button(page, '回复全部').click();
  await expect(draft.getByLabel('收件人', { exact: true })).toHaveValue('bayes@northline.example');
  await expect(draft.getByLabel('抄送', { exact: true })).toHaveValue('ari@studio.example');
  await expect(draft.getByLabel('密送', { exact: true })).toHaveValue('');
});

test('automatic replies run once, respect account settings, and skip automated senders', async ({ page }) => {
  await page.getByLabel('切换邮箱账号').selectOption('personal');
  await button(page, '邮箱设置').click();
  await page.getByRole('dialog').getByRole('checkbox').check();
  await button(page, '完成').click();
  await button(page, '收取演示来信').click();
  await mailbox(page, /已发送/).click();
  await expect(page.locator('.post-row')).toHaveCount(1);
  await expect(page.locator('.letter-body')).toContainText('导览图');
  await page.reload();
  await page.getByLabel('切换邮箱账号').selectOption('personal');
  await button(page, '收取演示来信').click();
  await button(page, '收取演示来信').click();
  await mailbox(page, /已发送/).click();
  await expect(page.locator('.post-row')).toHaveCount(1);
});

test('scheduled draft can be recalled, then dispatches once after reopening past its due time', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-05T08:00:00') });
  await button(page, '写邮件').click();
  const d = page.getByRole('dialog');
  await d.getByLabel('收件人', { exact: true }).fill('lin@form.example');
  await d.getByLabel('主题').fill('下周邀请');
  await d.getByLabel('正文').fill('周一见。');
  async function schedule() {
    await d.getByRole('button', { name: '定时发送' }).click();
    await d.getByLabel('发送时间').fill('2026-12-05T09:30');
    await d.getByRole('button', { name: '预约发送' }).click();
  }
  await schedule();
  await mailbox(page, /待发送/).click();
  await button(page, '撤回到草稿').click();
  await expect(d.getByLabel('正文')).toHaveValue('周一见。');
  await schedule();
  await page.clock.setSystemTime(new Date('2026-12-05T10:00:00'));
  await page.reload();
  await mailbox(page, /已发送/).click();
  await expect(page.locator('.post-row')).toHaveCount(1);
  await expect(page.locator('.letter-body')).toContainText('周一见');
  await mailbox(page, /待发送/).click();
  await expect(page.locator('.post-row')).toHaveCount(0);
});

test('custom folders, bulk move, restore, contact search and permanent deletion', async ({ page }) => {
  await button(page, '新建文件夹').click();
  await page.getByLabel('文件夹名称').fill('待核对');
  await button(page, '创建').click();
  await mailbox(page, /收件箱/).click();
  await button(page, '批量选择').click();
  await page.getByRole('checkbox', { name: '选择 秋季样刊 · 封面定稿' }).check();
  await button(page, '批量移动').click();
  await page.getByRole('dialog').getByRole('button', { name: '待核对' }).click();
  await mailbox(page, /待核对/).click();
  await expect(page.locator('.post-row')).toHaveCount(1);
  await button(page, '删除邮件').click();
  await mailbox(page, /已删除/).click();
  await button(page, '移动到文件夹').click();
  await button(page, '恢复到原文件夹').click();
  await mailbox(page, /待核对/).click();
  await expect(page.locator('.post-row')).toContainText('封面');
  await button(page, '通讯录').click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Mira Chen mira/ })
    .click();
  await expect(page.getByLabel('搜索所有文件夹')).toBeChecked();
  await expect(page.locator('.post-row')).toHaveCount(1);
  await button(page, '删除邮件').click();
  await mailbox(page, /已删除/).click();
  await button(page, '彻底删除').click();
  await button(page, '确认删除').click();
  await expect(page.locator('.post-row')).toHaveCount(0);
});
