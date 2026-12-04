import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Sparkles, Check, Trash2, X, Clock3, BookUser, RotateCcw, Type } from 'lucide-react';
import { Button, IconButton, Dialog, useText } from '@shared/ui.jsx';
import { accounts } from './messages';
import { update, sendDraft, validAddress, addresses } from './mailbox';
import { attach } from './attachments';
import { assist, editText } from './assistant';
import { Formatting, adjustedMarks } from './Formatting';

export function useAssistant() {
  const t = useText(),
    [result, setResult] = useState(null),
    job = useRef(null);
  useEffect(() => () => job.current?.abort(), []);
  function reset() {
    job.current?.abort();
    setResult(null);
  }
  async function run(mode, source, fallback) {
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    setResult({ pending: true, mode });
    try {
      const out = await assist({
        mode,
        source,
        fallback,
        language: ['formal', 'brief', 'correct'].includes(mode)
          ? /[\u3400-\u9fff]/.test(source)
            ? 'zh'
            : 'en'
          : t('zh', 'en'),
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setResult({ ...out, mode });
        return out.text;
      }
    } catch {
      if (!controller.signal.aborted) {
        setResult({ text: fallback, engine: 'offline', error: true, mode });
        return fallback;
      }
    }
  }
  return { result, run, reset };
}
export function Engine({ result }) {
  const t = useText();
  return (
    <small className="ai-engine">
      {result.error
        ? t('模型暂不可用 · 本地辅助', 'Model unavailable · offline assist')
        : result.engine === 'device'
          ? t('设备端模型', 'On-device model')
          : result.engine === 'model'
            ? t('已连接模型', 'Connected model')
            : t('本地示范', 'Offline demo')}
    </small>
  );
}
export function Compose({ draft: d, mail, onClose, onDone }) {
  const t = useText(),
    [extra, setExtra] = useState(!!(d.cc || d.bcc)),
    [pick, setPick] = useState(''),
    [tools, setTools] = useState(false),
    [formatting, setFormatting] = useState(false),
    [scheduled, schedule] = useState(false),
    [when, setWhen] = useState(''),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false),
    [previous, setPrevious] = useState(null),
    [discard, setDiscard] = useState(false);
  const ai = useAssistant(),
    chooser = useRef(null),
    bodyBox = useRef(null);
  function patch(values) {
    update((s) => ({
      ...s,
      drafts: s.drafts.map((a) => (a.id === d.id ? { ...a, ...values, stamp: Date.now() } : a)),
    }));
  }
  function close() {
    if (saving) return;
    if (![d.to, d.cc, d.bcc, d.subject, d.body].some((x) => x.trim()) && !d.files.length) drop();
    else onClose();
  }
  function drop() {
    update((s) => ({ ...s, drafts: s.drafts.filter((x) => x.id !== d.id) }));
    onClose();
  }
  function submit(e) {
    e.preventDefault();
    if (saving) return;
    setError('');
    if (!addresses(d.to).length || !addresses([d.to, d.cc, d.bcc].join(' ')).every(validAddress)) {
      setError(t('请检查收件人、抄送和密送邮箱地址。', 'Check the To, Cc and Bcc email addresses.'));
      return;
    }
    if (!d.subject.trim() || !d.body.trim()) {
      setError(t('请填写主题和正文。', 'Enter a subject and message.'));
      return;
    }
    const stamp = scheduled ? new Date(when).getTime() : 0;
    if (scheduled && (!stamp || stamp <= Date.now())) {
      setError(t('请选择未来的发送时间。', 'Choose a future send time.'));
      return;
    }
    update((s) => sendDraft(s, d.id, t, stamp));
    onDone(scheduled, d);
  }
  async function upload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setSaving(true);
    setError('');
    try {
      const entries = await attach(files);
      update((s) => ({
        ...s,
        drafts: s.drafts.map((x) => (x.id === d.id ? { ...x, files: [...x.files, ...entries] } : x)),
      }));
    } catch {
      setError(
        t(
          '附件未能保存，请检查浏览器存储后重试。',
          'Attachment could not be saved. Check browser storage and retry.',
        ),
      );
    } finally {
      setSaving(false);
    }
  }
  function editBody(body) {
    ai.reset();
    setPrevious(null);
    patch({ body, marks: adjustedMarks(d.body, body, d.marks) });
  }
  return (
    <Dialog title={t('撰写邮件', 'Compose message')} onClose={close}>
      <form
        className="composer"
        onSubmit={submit}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.requestSubmit();
          }
        }}
      >
        <label className="compose-line">
          <span>{t('发件人', 'From')}</span>
          <select
            aria-label={t('发件人', 'From')}
            value={d.account}
            onChange={(e) => patch({ account: e.target.value, replyTo: null })}
            disabled={!!d.replyTo}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.email}
              </option>
            ))}
          </select>
        </label>
        {['to', ...(extra ? ['cc', 'bcc'] : [])].map((k) => {
          const label = { to: t('收件人', 'To'), cc: t('抄送', 'Cc'), bcc: t('密送', 'Bcc') }[k];
          return (
            <div className="compose-line" key={k}>
              <label htmlFor={'recipient-' + k}>{label}</label>
              <input
                id={'recipient-' + k}
                list="postroom-recipients"
                autoComplete="off"
                inputMode="email"
                value={d[k]}
                placeholder={k === 'to' ? t('输入邮箱地址', 'Email addresses') : undefined}
                onChange={(e) => patch({ [k]: e.target.value })}
              />
              <IconButton
                icon={BookUser}
                label={t('为' + label + '选择联系人', 'Choose contacts for ' + label)}
                aria-expanded={pick === k}
                onClick={() => setPick(pick === k ? '' : k)}
              />
              {k === 'to' && (
                <button
                  type="button"
                  className="text-link"
                  aria-expanded={extra}
                  onClick={() => setExtra(!extra)}
                >
                  {t('抄送 / 密送', 'Cc / Bcc')}
                </button>
              )}
            </div>
          );
        })}
        {pick && (
          <div className="contact-pick">
            {mail.contacts.map((c) => (
              <button
                type="button"
                key={c.email}
                onClick={() => {
                  patch({ [pick]: [...new Set([...addresses(d[pick]), c.email])].join(', ') });
                  setPick('');
                }}
              >
                {c.name} <small>{c.email}</small>
              </button>
            ))}
          </div>
        )}
        <datalist id="postroom-recipients">
          {mail.contacts.map((c) => (
            <option key={c.email} value={c.email}>
              {c.name}
            </option>
          ))}
        </datalist>
        <label className="compose-line compose-subject">
          <span>{t('主题', 'Subject')}</span>
          <input
            value={d.subject}
            onChange={(e) => patch({ subject: e.target.value })}
            placeholder={t('邮件主题', 'Subject line')}
          />
        </label>
        <textarea
          className="compose-body"
          ref={bodyBox}
          aria-label={t('正文', 'Message')}
          rows="7"
          value={d.body}
          onChange={(e) => editBody(e.target.value)}
          placeholder={t('开始写信…', 'Write your message…')}
        />
        {formatting && <Formatting draft={d} editor={bodyBox} patch={patch} />}
        <div className="compose-tools">
          <IconButton
            icon={Type}
            label={t('排版格式', 'Text formatting')}
            aria-expanded={formatting}
            onClick={() => setFormatting(!formatting)}
          />
          <Button
            icon={Sparkles}
            className="assistant-toggle"
            aria-expanded={tools}
            onClick={() => {
              setTools(!tools);
              ai.reset();
            }}
          >
            {t('AI 优化邮件', 'AI writing')}
          </Button>
          <Button icon={Paperclip} disabled={saving} onClick={() => chooser.current.click()}>
            {t('添加附件', 'Attach files')}
          </Button>
          <input
            aria-label={t('选择附件', 'Choose attachments')}
            className="hidden-file"
            ref={chooser}
            type="file"
            multiple
            onChange={upload}
          />
        </div>
        {!!d.files.length && (
          <div className="file-chips">
            {d.files.map((f) => (
              <span key={f.id}>
                <Paperclip size={13} />
                {f.name}
                <IconButton
                  icon={X}
                  label={t('移除附件 ', 'Remove attachment ') + f.name}
                  onClick={() => patch({ files: d.files.filter((x) => x.id !== f.id) })}
                />
              </span>
            ))}
          </div>
        )}
        {tools && (
          <section className="ai-card">
            <div className="ai-heading">
              <Sparkles size={16} />
              <b>{t('写作助手', 'Writing assistant')}</b>
            </div>
            <div className="choices">
              {[
                ['formal', '正式商务', 'Professional'],
                ['brief', '精简表达', 'Shorten'],
                ['correct', '校对正文', 'Proofread'],
              ].map(([mode, z, e]) => (
                <button
                  type="button"
                  disabled={!d.body.trim()}
                  key={mode}
                  aria-pressed={ai.result?.mode === mode}
                  onClick={() => ai.run(mode, d.body, editText(d.body, mode, t))}
                >
                  {t(z, e)}
                </button>
              ))}
            </div>
            {ai.result?.pending && <p role="status">{t('正在准备建议…', 'Preparing suggestion…')}</p>}
            {ai.result?.text && (
              <>
                <p className="preserve">{ai.result.text}</p>
                <div className="bar">
                  <Engine result={ai.result} />
                  <Button
                    onClick={() => {
                      setPrevious({ body: d.body, marks: d.marks || [] });
                      patch({ body: ai.result.text, marks: adjustedMarks(d.body, ai.result.text, d.marks) });
                      ai.reset();
                    }}
                  >
                    {t('应用到正文', 'Apply to message')}
                  </Button>
                </div>
              </>
            )}
            {previous !== null && (
              <Button
                icon={RotateCcw}
                onClick={() => {
                  patch(previous);
                  setPrevious(null);
                  ai.reset();
                }}
              >
                {t('恢复润色前正文', 'Restore original')}
              </Button>
            )}
          </section>
        )}
        {scheduled && (
          <label className="field">
            {t('发送时间', 'Send time')}
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
          </label>
        )}
        {discard && (
          <div className="confirm-strip">
            {t('丢弃这封草稿？', 'Discard this draft?')}{' '}
            <Button onClick={drop}>{t('确认丢弃', 'Discard')}</Button>
            <Button onClick={() => setDiscard(false)}>{t('保留', 'Keep')}</Button>
          </div>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <footer className="compose-foot">
          <Button primary type="submit" icon={Send} disabled={saving}>
            {scheduled ? t('预约发送', 'Schedule send') : t('发送', 'Send')}
          </Button>
          <IconButton
            icon={Clock3}
            label={t('定时发送', 'Schedule delivery')}
            aria-pressed={scheduled}
            onClick={() => schedule(!scheduled)}
          />
          <Button icon={Check} disabled={saving} onClick={close}>
            {t('存为草稿', 'Save draft')}
          </Button>
          <IconButton
            icon={Trash2}
            disabled={saving}
            label={t('丢弃草稿', 'Discard draft')}
            onClick={() => setDiscard(true)}
          />
        </footer>
      </form>
    </Dialog>
  );
}
