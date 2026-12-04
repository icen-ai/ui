import React, { useState, useEffect } from 'react';
import {
  Reply,
  ReplyAll,
  Forward,
  Star,
  Archive,
  Trash2,
  MailOpen,
  Mail,
  ArrowLeft,
  ChevronDown,
  Sparkles,
  FileText,
  Paperclip,
  Download,
  FolderInput,
  ArrowUpRight,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button, IconButton, Dialog, useText } from '@shared/ui.jsx';
import { localize, replyFields } from './mailbox';
import { accountById } from './messages';
import { fileBlob } from './attachments';
import { replyText, summaryOf } from './assistant';
import { Engine, useAssistant } from './Compose';
import { RichBody } from './Formatting';

export function stampLabel(stamp, t, full = false) {
  if (!stamp) return '';
  const day = new Date(stamp),
    today = new Date(),
    same = day.toDateString() === today.toDateString();
  return new Intl.DateTimeFormat(
    t('zh-CN', 'en-GB'),
    full
      ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : same
        ? { hour: '2-digit', minute: '2-digit' }
        : { month: 'numeric', day: 'numeric' },
  ).format(day);
}
export function Preview({ file, onClose }) {
  const t = useText(),
    [data, setData] = useState(null);
  useEffect(() => {
    let active = true,
      url;
    fileBlob(file)
      .then(async (blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        const text =
          file.type.startsWith('text/') || /\.(csv|txt|md)$/i.test(file.name)
            ? await blob.slice(0, 80000).text()
            : null;
        if (active) setData({ url, text });
      })
      .catch(() => {
        if (active) setData({ error: true });
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);
  return (
    <Dialog title={file.name} onClose={onClose}>
      <div className="file-preview">
        {!data ? (
          <p role="status">{t('正在读取附件…', 'Reading attachment…')}</p>
        ) : data.error ? (
          <p role="alert">{t('无法读取附件。', 'Unable to read this attachment.')}</p>
        ) : (
          <>
            {file.preview || /^image\/(png|jpeg|webp|gif)$/.test(file.type) ? (
              <img src={file.preview || data.url} alt={file.name} />
            ) : data.text !== null ? (
              <pre>{data.text}</pre>
            ) : (
              <p>{t('可下载并在设备上打开此文件。', 'Download and open this file on your device.')}</p>
            )}
            <a className="download-file" href={data.url} download={file.name}>
              <Download size={16} />
              {t('下载原文件', 'Download original')}
            </a>
          </>
        )}
      </div>
    </Dialog>
  );
}
function Attachment({ file, preview }) {
  const t = useText();
  if (file.id === 'proof')
    return (
      <details className="proof">
        <summary>
          <img src={file.preview} alt="" />
          <span>
            <b>{t('封面打样 · B 版', 'Cover proof · Option B')}</b>
            <small>{file.name}</small>
          </span>
          <ChevronDown size={15} />
        </summary>
        <div className="proof-art">
          <img
            src={file.preview}
            alt={t('蓝色封面的第四期 Field Notes 打样', 'Blue cover proof for Field Notes issue 04')}
          />
          <Button icon={ArrowUpRight} onClick={() => preview(file)}>
            {t('打开附件', 'Open attachment')}
          </Button>
        </div>
      </details>
    );
  return (
    <button className="attachment" onClick={() => preview(file)}>
      <FileText size={21} />
      <span>
        <b>{file.name}</b>
        <small>
          {file.size ? Math.max(1, Math.round(file.size / 1024)) + ' KB' : t('电子表格', 'Spreadsheet')}
        </small>
      </span>
      <ArrowUpRight size={15} />
    </button>
  );
}
export function Reader({ m, thread, folderName, act, compose, preview, back, step, atStart, atEnd }) {
  const t = useText(),
    ai = useAssistant(),
    [detail, details] = useState(false),
    [assisting, setAssisting] = useState(false);
  const val = (x) => localize(x, t);
  const source = thread.length ? thread : [m],
    base = source.filter((x) => !x.outgoing).at(-1) || m;
  const subject = val(m.subject),
    context = source
      .map((v) => v.from + ' <' + v.email + '>\n' + val(v.subject) + '\n' + val(v.body))
      .join('\n\n');
  function threadMessage(v) {
    return (
      <section className="thread-reply" key={v.id}>
        <div className="bar">
          <b>{v.outgoing ? t('我的回复', 'My reply') : v.from}</b>
          <time>{stampLabel(v.stamp, t, true)}</time>
        </div>
        <p>
          <RichBody text={val(v.body)} marks={v.marks} />
        </p>
        {v.files?.map((f) => (
          <Attachment key={f.id} file={f} preview={preview} />
        ))}
      </section>
    );
  }
  async function useSuggestion() {
    const response =
      ai.result.mode === 'summary'
        ? await ai.run('follow', context, replyText(base, 'follow', t))
        : ai.result.text;
    if (response) compose(base.account, { ...replyFields(base, 'reply', t), body: response });
  }
  function answer(mode, item = base) {
    compose(item.account, replyFields(item, mode, t));
  }
  function suggest(mode) {
    ai.run(mode, context, mode === 'summary' ? summaryOf(source, t) : replyText(base, mode, t));
  }
  return (
    <>
      <header className="reader-bar">
        <IconButton icon={ArrowLeft} label={t('返回邮件列表', 'Back to messages')} onClick={back} />
        <span>{folderName}</span>
        <div className="reader-pager">
          <IconButton
            icon={ChevronLeft}
            disabled={atStart}
            label={t('上一封', 'Previous message')}
            onClick={() => step(-1)}
          />
          <IconButton
            icon={ChevronRight}
            disabled={atEnd}
            label={t('下一封', 'Next message')}
            onClick={() => step(1)}
          />
        </div>
      </header>
      <article className="letter">
        <div className="reader-tools">
          <span className="topic">{val(m.topic) || t('邮件', 'Mail')}</span>
          <span className="spacer" />
          <IconButton
            icon={Star}
            aria-pressed={!!m.star}
            label={m.star ? t('取消星标', 'Remove star') : t('加星标', 'Star message')}
            onClick={() => act('star', [m])}
          />
          {m.folder !== 'outbox' && (
            <>
              <IconButton
                icon={m.read ? Mail : MailOpen}
                label={m.read ? t('标为未读', 'Mark unread') : t('标为已读', 'Mark read')}
                onClick={() => act('read', [m])}
              />
              <IconButton
                icon={Archive}
                label={
                  m.folder === 'archive' ? t('移回收件箱', 'Move to inbox') : t('归档邮件', 'Archive message')
                }
                onClick={() => act(m.folder === 'archive' ? 'inbox' : 'archive', [m])}
              />
              <IconButton
                icon={FolderInput}
                label={t('移动到文件夹', 'Move to folder')}
                onClick={() => act('choose', [m])}
              />
              <IconButton
                icon={Trash2}
                label={
                  m.folder === 'trash' ? t('彻底删除', 'Delete permanently') : t('删除邮件', 'Delete message')
                }
                onClick={() => act(m.folder === 'trash' ? 'purge' : 'trash', [m])}
              />
            </>
          )}
        </div>
        <h2>{subject}</h2>
        <div className="sender">
          <span className={'avatar ' + (m.tone || 'blue')}>{m.initials || 'BY'}</span>
          <div>
            <b>{m.outgoing ? t('我', 'Me') : m.from}</b>
            <button className="address-toggle" onClick={() => details(!detail)} aria-expanded={detail}>
              {t('收件人：', 'To ')}
              {m.outgoing ? m.to : t('我', 'me')}
              <ChevronDown size={13} />
            </button>
          </div>
          <time>{stampLabel(m.stamp, t, true)}</time>
        </div>
        {detail && (
          <dl className="headers">
            {[
              [t('发件人', 'From'), m.email],
              [t('收件人', 'To'), m.to],
              [t('抄送', 'Cc'), m.cc],
              [t('密送', 'Bcc'), m.outgoing ? m.bcc : ''],
              [t('邮箱', 'Account'), accountById[m.account].email],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <React.Fragment key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </React.Fragment>
              ))}
          </dl>
        )}
        {source.some((v) => v.id !== m.id && v.stamp <= m.stamp) && (
          <details className="mail-history">
            <summary>{t('查看之前的往来', 'Earlier messages')}</summary>
            {source.filter((v) => v.id !== m.id && v.stamp <= m.stamp).map(threadMessage)}
          </details>
        )}
        <div className="letter-body">
          <p>
            <RichBody text={val(m.body)} marks={m.marks} />
          </p>
        </div>
        {m.files?.length > 0 && (
          <section className="attachment-list">
            <h3>
              <Paperclip size={14} />
              {t('附件', 'Attachments')} <small>{m.files.length}</small>
            </h3>
            {m.files.map((f) => (
              <Attachment key={f.id} file={f} preview={preview} />
            ))}
          </section>
        )}
        {m.folder === 'outbox' ? (
          <div className="actions">
            <span>
              {t('计划发送', 'Scheduled for')} {stampLabel(m.scheduled, t, true)}
            </span>
            <Button icon={CalendarClock} onClick={() => act('reschedule', [m])}>
              {t('撤回到草稿', 'Return to drafts')}
            </Button>
          </div>
        ) : (
          <>
            {source.filter((v) => v.id !== m.id && v.stamp > m.stamp).map(threadMessage)}
            <section className="ai-card reader-ai">
              <button
                className="ai-launch"
                aria-expanded={assisting}
                onClick={() => {
                  setAssisting(!assisting);
                  if (!assisting) suggest('summary');
                  else ai.reset();
                }}
              >
                <span className="ai-sign">
                  <Sparkles size={17} />
                </span>
                <span>
                  <b>{t('AI 邮件助手', 'Mail assistant')}</b>
                  <small>{t('提取待办与回复建议', 'Extract action & suggest a reply')}</small>
                </span>
                <ChevronDown size={15} />
              </button>
              {assisting && (
                <div className="ai-content">
                  <div className="choices">
                    {[
                      ['summary', '会话摘要', 'Summary'],
                      ['follow', '拟回复', 'Draft reply'],
                      ['clarify', '追问细节', 'Clarify'],
                      ['decline', '婉拒', 'Decline'],
                    ].map(([key, z, en]) => (
                      <button key={key} aria-pressed={ai.result?.mode === key} onClick={() => suggest(key)}>
                        {t(z, en)}
                      </button>
                    ))}
                  </div>
                  {ai.result?.pending && <p role="status">{t('正在处理…', 'Preparing…')}</p>}
                  {ai.result?.text && (
                    <>
                      <p className="preserve">{ai.result.text}</p>
                      <div className="bar">
                        <Engine result={ai.result} />
                        <Button icon={Reply} onClick={useSuggestion}>
                          {t('用建议写草稿', 'Use suggestion in draft')}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
            <div className="reply-actions">
              <Button icon={Reply} onClick={() => answer('reply')}>
                {t('回复', 'Reply')}
              </Button>
              <Button icon={ReplyAll} onClick={() => answer('all')}>
                {t('回复全部', 'Reply all')}
              </Button>
              <Button icon={Forward} onClick={() => answer('forward', m)}>
                {t('转发', 'Forward')}
              </Button>
            </div>
          </>
        )}
      </article>
    </>
  );
}
