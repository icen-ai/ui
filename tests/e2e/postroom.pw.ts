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
  await draft.getByLabel('选择附件').setInputFiles({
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

test('undo send restores attachments and formatting and removes the unread local copy', async ({ page }) => {
  const d = page.getByRole('dialog');
  await button(page, '写邮件').click();
  await d.getByLabel('收件人', { exact: true }).fill('Bayes <bayes@postroom.example>');
  await d.getByLabel('主题').fill('格式验证');
  const body = d.getByLabel('正文');
  await body.fill('请核对 600 册。');
  await d.getByRole('button', { name: '排版格式' }).click();
  await body.evaluate((el: HTMLTextAreaElement) => {
    el.focus();
    el.setSelectionRange(4, 7);
  });
  await d.getByRole('button', { name: '加粗', exact: true }).click();
  await expect(d.locator('.format-preview strong')).toHaveText('600');
  await d
    .getByLabel('选择附件')
    .setInputFiles({ name: 'proof.txt', mimeType: 'text/plain', buffer: Buffer.from('proof') });
  await expect(d.locator('.file-chips')).toContainText('proof.txt');
  await d.getByRole('button', { name: '发送', exact: true }).click();
  await page.getByRole('button', { name: '撤销发送', exact: true }).click();
  await expect(d.getByLabel('主题')).toHaveValue('格式验证');
  await expect(d.locator('.file-chips')).toContainText('proof.txt');
  await d.getByRole('button', { name: '存为草稿' }).click();
  await page.getByLabel('切换邮箱账号').selectOption('personal');
  await expect(page.locator('.post-row').filter({ hasText: '格式验证' })).toHaveCount(0);
  await page.getByLabel('切换邮箱账号').selectOption('studio');
  await mailbox(page, /草稿箱/).click();
  await page.locator('.post-row').click();
  await d.getByRole('button', { name: '发送', exact: true }).click();
  await mailbox(page, /已发送/).click();
  await expect(page.locator('.letter-body strong')).toHaveText('600');
});

test('a browser model receives the selected email for suggestions and for automatic acknowledgements', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', {
      configurable: true,
      value: {
        availability: async () => 'available',
        create: async (options: { initialPrompts: { content: string }[] }) => ({
          prompt: async (input: string) =>
            (options.initialPrompts[0].content.includes('Acknowledge receipt')
              ? '回执模型：'
              : '建议模型：') + input,
          destroy() {},
        }),
      },
    });
  });
  await page.reload();
  await page.getByRole('button', { name: /提取待办与回复建议/ }).click();
  await expect(page.locator('.ai-engine')).toHaveText('设备端模型');
  await expect(page.locator('.reader-ai .preserve')).toContainText('600');
  await page.getByRole('button', { name: '拟回复', exact: true }).click();
  await button(page, '用建议写草稿').click();
  await expect(page.getByLabel('正文')).toHaveValue(/建议模型：.*Mira/s);
  await button(page, '存为草稿').click();
  await page.getByLabel('切换邮箱账号').selectOption('personal');
  await button(page, '邮箱设置').click();
  await page.getByRole('dialog').getByRole('checkbox').check();
  await button(page, '完成').click();
  await button(page, '收取演示来信').click();
  await mailbox(page, /已发送/).click();
  await expect(page.locator('.letter-body')).toContainText('回执模型：');
  await expect(page.locator('.letter-body')).toContainText('14:30');
});

test('older sent mail and drafts migrate and stay searchable', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('icen.examples.v2.mail.workspace')) return;
    localStorage.setItem(
      'icen.examples.v1.mail.drafts',
      JSON.stringify([
        {
          id: 'legacy-d',
          to: 'mira@northline.example',
          subject: '旧版草稿',
          body: '迁移前的正文',
          replyTo: 'm1',
        },
      ]),
    );
    localStorage.setItem(
      'icen.examples.v1.mail.messages',
      JSON.stringify([
        {
          id: 'old-sent',
          folder: 'sent',
          email: 'mira@northline.example',
          to: 'mira@northline.example',
          subject: '上月跟进',
          body: '旧版已发送',
          from: '我',
          star: false,
          read: true,
          time: '09:20',
        },
      ]),
    );
  });
  await page.reload();
  await page.getByLabel('搜索当前文件夹').fill('旧版草稿');
  await page.getByLabel('搜索所有文件夹').check();
  await page.locator('.post-row').click();
  await expect(page.getByLabel('正文')).toHaveValue('迁移前的正文');
  await button(page, '存为草稿').click();
  await mailbox(page, /已发送/).click();
  await expect(page.locator('.post-row')).toContainText('上月跟进');
});
