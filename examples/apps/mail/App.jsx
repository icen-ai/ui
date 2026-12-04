import React, { useState } from 'react';
import {
  Mail,
  Inbox,
  Star,
  Send,
  Archive,
  FilePenLine,
  PenLine,
  Search,
  ArrowLeft,
  Reply,
  Sparkles,
  Check,
  RotateCcw,
  X,
  Paperclip,
} from 'lucide-react';
import { mount, useStored, useText, Button, IconButton, Brand, Dialog, Notice } from '@shared/ui.jsx';
import { initialMessages } from './messages';
import './style.css';

const folders = [
  ['inbox', Inbox, '收件箱', 'Inbox'],
  ['starred', Star, '星标', 'Starred'],
  ['drafts', FilePenLine, '草稿', 'Drafts'],
  ['sent', Send, '已发送', 'Sent'],
  ['archive', Archive, '归档', 'Archive'],
];
const blank = { to: '', subject: '', body: '', replyTo: null };
function App() {
  const t = useText();
  const [messages, setMessages] = useStored('mail.messages', initialMessages);
  const [drafts, setDrafts] = useStored('mail.drafts', []);
  const [folder, setFolder] = useState('inbox'),
    [selected, setSelected] = useState('m1'),
    [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null),
    [summary, setSummary] = useState(false),
    [mobileDetail, setMobileDetail] = useState(false);
  const [undo, setUndo] = useState(null),
    [notice, setNotice] = useState('');
  const val = (v) => (Array.isArray(v) ? t(...v) : v);
  const currentDraft = drafts.find((d) => d.id === editing);
  const counts = (id) =>
    id === 'drafts'
      ? drafts.length
      : messages.filter((m) => (id === 'starred' ? m.star : m.folder === id && (id !== 'inbox' || !m.read)))
          .length;
  const visible = (
    folder === 'drafts'
      ? drafts
      : messages.filter((m) => (folder === 'starred' ? m.star : m.folder === folder))
  ).filter((m) =>
    [m.from, m.to, val(m.subject), val(m.body)].some((s) => s?.toLowerCase().includes(query.toLowerCase())),
  );
  const active = visible.find((m) => m.id === selected) ?? visible[0];
  const change = (id, patch) => setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  function go(id) {
    setFolder(id);
    setQuery('');
    setSelected(null);
    setSummary(false);
    setMobileDetail(false);
  }
  function open(m) {
    setSelected(m.id);
    setSummary(false);
    if (folder === 'drafts') {
      setEditing(m.id);
      return;
    }
    change(m.id, { read: true });
    setMobileDetail(true);
  }
  function compose(fields = {}) {
    const id = crypto.randomUUID();
    setDrafts((all) => [{ ...blank, ...fields, id }, ...all]);
    setEditing(id);
    setNotice('');
  }
  function closeDraft() {
    if (currentDraft && ![currentDraft.to, currentDraft.subject, currentDraft.body].some((v) => v.trim()))
      setDrafts((all) => all.filter((d) => d.id !== editing));
    setEditing(null);
  }
  function send(event) {
    event.preventDefault();
    const d = currentDraft;
    if (!d?.subject.trim() || !d.body.trim()) return;
    const msg = {
      id: crypto.randomUUID(),
      from: t('我', 'Me'),
      initials: 'BY',
      email: d.to,
      to: d.to,
      subject: d.subject.trim(),
      body: d.body.trim(),
      replyTo: d.replyTo,
      folder: 'sent',
      read: true,
      star: false,
      tone: 'clay',
      topic: ['外发', 'Outgoing'],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((all) => [msg, ...all]);
    setDrafts((all) => all.filter((x) => x.id !== d.id));
    setEditing(null);
    setNotice(t('已存入已发送。', 'Saved in Sent.'));
  }
  function move(m) {
    const next = m.folder === 'archive' ? 'inbox' : 'archive';
    change(m.id, { folder: next });
    setSummary(false);
    setUndo({ id: m.id, folder: m.folder });
    setMobileDetail(false);
    setNotice(next === 'archive' ? t('邮件已归档', 'Message archived') : t('已移回收件箱', 'Moved to inbox'));
  }
  const title = folders.find((f) => f[0] === folder);
  return (
    <div className={'postroom ' + (mobileDetail ? 'detail-open' : '')}>
      <aside className="post-rail">
        <Brand icon={Mail}>Postroom</Brand>
        <div className="post-space">NORTHLINE STUDIO</div>
        <Button primary icon={PenLine} onClick={() => compose()}>
          {t('写邮件', 'Compose')}
        </Button>
        <nav aria-label={t('邮箱', 'Mailbox')}>
          {folders.map(([id, Icon, zh, en]) => (
            <button key={id} className="nav-item" aria-current={folder === id} onClick={() => go(id)}>
              <Icon size={17} />
              <span>{t(zh, en)}</span>
              {counts(id) > 0 && <small>{counts(id)}</small>}
            </button>
          ))}
        </nav>
        <div className="post-user">
          <span className="avatar sand">BY</span>
          <span>
            贝叶诗<small>Northline Studio</small>
          </span>
        </div>
      </aside>
      <section className="post-list">
        <div className="post-listhead" data-icen-flavor-surface="trim">
          <div className="eyeline">WORKSPACE MAIL</div>
          <h1>{t(title[2], title[3])}</h1>
          <label className="searchbox">
            <Search size={15} />
            <input
              aria-label={t('搜索当前文件夹', 'Search this folder')}
              placeholder={t('搜索当前文件夹', 'Search this folder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="post-rows">
          {visible.map((m) => (
            <button
              className={'post-row ' + (active?.id === m.id ? 'current' : '')}
              key={m.id}
              onClick={() => open(m)}
            >
              <span className={'avatar ' + (m.tone || 'lilac')}>{m.initials || 'BY'}</span>
              <span className="post-row-text">
                <b>{m.to || m.from || t('新草稿', 'New draft')}</b>
                <strong>{val(m.subject) || t('无主题', 'No subject')}</strong>
                <small>{val(m.body)}</small>
              </span>
              <span className="post-time">
                {m.time?.replace('周一', t('周一', 'Mon'))}
                {m.read === false && <i />}
              </span>
            </button>
          ))}
          {!visible.length && (
            <p className="empty">
              {t('这个文件夹里没有匹配的邮件。', 'No matching messages in this folder.')}
            </p>
          )}
        </div>
      </section>
      <main className="post-reader">
        <div className="reader-bar">
          <IconButton
            icon={ArrowLeft}
            label={t('返回邮件列表', 'Back to messages')}
            onClick={() => {
              setMobileDetail(false);
              setSelected(null);
            }}
          />
          <span>
            Northline <span aria-hidden="true">/</span> {t(title[2], title[3])}
          </span>
        </div>
        {active && folder !== 'drafts' ? (
          <article key={active.id} className="letter">
            <div className="bar">
              <span className="post-label">{val(active.topic)}</span>
              <div className="inline">
                <IconButton
                  icon={Star}
                  label={active.star ? t('取消星标', 'Remove star') : t('加星标', 'Star message')}
                  aria-pressed={active.star}
                  onClick={() => change(active.id, { star: !active.star })}
                />
                {active.folder !== 'sent' && (
                  <IconButton
                    icon={Archive}
                    label={
                      active.folder === 'archive'
                        ? t('移回收件箱', 'Move to inbox')
                        : t('归档邮件', 'Archive message')
                    }
                    onClick={() => move(active)}
                  />
                )}
              </div>
            </div>
            <h2>{val(active.subject)}</h2>
            <div className="sender">
              <span className={'avatar ' + active.tone}>{active.initials}</span>
              <div>
                <strong>{active.folder === 'sent' ? t('我', 'Me') : active.from}</strong>
                <small>
                  {active.folder === 'sent' ? t('收件人 ', 'To ') : ''}
                  {active.email}
                </small>
              </div>
              <time>{active.time?.replace('周一', t('周一', 'Mon'))}</time>
            </div>
            <div className="letter-body">
              {val(active.body)
                .split('\n\n')
                .map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
            </div>
            {active.id === 'm1' && (
              <details className="proof">
                <summary>
                  <Paperclip size={15} />
                  {t('封面打样 · B 版', 'Cover proof · Option B')}
                </summary>
                <div className="proof-art">
                  <span>NORTHLINE</span>
                  <i>
                    Field
                    <br />
                    Notes.
                  </i>
                  <small>ISSUE 04 · AUTUMN</small>
                </div>
              </details>
            )}
            {active.ask && (
              <section className="mail-assist">
                <button onClick={() => setSummary(!summary)} aria-expanded={summary}>
                  <Sparkles size={16} />
                  {t('提取待办与回复建议', 'Extract action & suggest a reply')}
                </button>
                {summary && (
                  <div>
                    <p>{val(active.ask)}</p>
                    <Button
                      onClick={() =>
                        compose({
                          to: active.email,
                          subject: 'Re: ' + val(active.subject),
                          replyTo: active.replyTo || active.id,
                          body:
                            t('收到，我会跟进这项安排：', 'Thanks. I’ll follow up on this request: ') +
                            val(active.ask),
                        })
                      }
                    >
                      {t('用建议写草稿', 'Create suggested draft')}
                    </Button>
                  </div>
                )}
              </section>
            )}
            {messages
              .filter((m) => m.replyTo === active.id)
              .slice()
              .reverse()
              .map((reply) => (
                <section className="thread-reply" key={reply.id}>
                  <div className="bar">
                    <b>{t('我的回复', 'My reply')}</b>
                    <time>{reply.time}</time>
                  </div>
                  <p>{reply.body}</p>
                </section>
              ))}
            <Button
              icon={Reply}
              onClick={() =>
                compose({
                  to: active.email,
                  subject: 'Re: ' + val(active.subject),
                  replyTo: active.replyTo || active.id,
                })
              }
            >
              {t('回复', 'Reply')}
            </Button>
          </article>
        ) : (
          <div className="empty">
            {folder === 'drafts' && active ? (
              <Button icon={PenLine} onClick={() => setEditing(active.id)}>
                {t('继续编辑草稿', 'Continue editing draft')}
              </Button>
            ) : (
              t('选择一封邮件', 'Select a message')
            )}
          </div>
        )}
      </main>
      {(notice || undo) && (
        <div className="mail-feedback">
          <Notice>{notice}</Notice>
          {undo && (
            <Button
              icon={RotateCcw}
              onClick={() => {
                change(undo.id, { folder: undo.folder });
                setUndo(null);
                setNotice(t('已撤销', 'Undone'));
              }}
            >
              {t('撤销', 'Undo')}
            </Button>
          )}
        </div>
      )}
      {currentDraft && (
        <Dialog title={t('撰写邮件', 'Compose message')} onClose={closeDraft}>
          <form className="stack" onSubmit={send}>
            {[
              ['to', t('收件人', 'To')],
              ['subject', t('主题', 'Subject')],
              ['body', t('正文', 'Message')],
            ].map(([key, label]) => {
              const props = {
                required: true,
                value: currentDraft[key],
                onChange: (e) =>
                  setDrafts((all) =>
                    all.map((d) => (d.id === editing ? { ...d, [key]: e.target.value } : d)),
                  ),
              };
              return (
                <label key={key} className="field">
                  {label}
                  {key === 'body' ? (
                    <textarea rows="6" {...props} />
                  ) : (
                    <input type={key === 'to' ? 'email' : 'text'} {...props} />
                  )}
                </label>
              );
            })}
            <div className="actions">
              <Button primary type="submit" icon={Send}>
                {t('发送', 'Send')}
              </Button>
              <Button icon={Check} onClick={closeDraft}>
                {t('存为草稿', 'Save draft')}
              </Button>
              <IconButton
                icon={X}
                label={t('丢弃草稿', 'Discard draft')}
                onClick={() => {
                  setDrafts((all) => all.filter((d) => d.id !== editing));
                  setEditing(null);
                }}
              />
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
mount(App);
