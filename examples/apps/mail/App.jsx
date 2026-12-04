import React, { useEffect, useState, useRef } from 'react';
import {
  Mail,
  Inbox,
  Star,
  Send,
  Archive,
  FilePenLine,
  PenLine,
  Search,
  Check,
  RotateCcw,
  X,
  Paperclip,
  Folder,
  FolderPlus,
  Trash2,
  ShieldAlert,
  Clock3,
  Settings2,
  UsersRound,
  Files as FilesIcon,
  RefreshCw,
  ListChecks,
  CheckCheck,
  ChevronDown,
  MailOpen,
  FolderInput,
} from 'lucide-react';
import { mount, useText, Button, IconButton, Dialog } from '@shared/ui.jsx';
import { accounts, accountById } from './messages';
import {
  useMailbox,
  update,
  localize,
  threadOf,
  threadId,
  isPrivateFolder,
  sortThreads,
  newDraft,
  dispatchDue,
  fetchSample,
  restoreScheduled,
  undoSend,
  finishAuto,
} from './mailbox';
import { Compose } from './Compose';
import { assist } from './assistant';
import { Reader, Preview, stampLabel } from './Reader';
import { Settings, Directory, Files } from './MailTools';
import './style.css';
const standardFolders = [
  ['inbox', Inbox, '收件箱', 'Inbox'],
  ['starred', Star, '星标邮件', 'Starred'],
  ['drafts', FilePenLine, '草稿箱', 'Drafts'],
  ['sent', Send, '已发送', 'Sent'],
  ['outbox', Clock3, '待发送', 'Outbox'],
  ['archive', Archive, '归档', 'Archive'],
  ['spam', ShieldAlert, '垃圾邮件', 'Spam'],
  ['trash', Trash2, '已删除', 'Trash'],
];
function App() {
  const t = useText(),
    state = useMailbox(),
    [account, setAccount] = useState('all'),
    [folder, setFolder] = useState('inbox'),
    [selected, select] = useState('m1'),
    [mobile, detail] = useState(false),
    [editing, edit] = useState(null),
    [panel, show] = useState(''),
    [file, preview] = useState(null),
    [query, search] = useState(''),
    [every, searchEvery] = useState(false),
    [filter, setFilter] = useState('all'),
    [selecting, multi] = useState(false),
    [checked, check] = useState([]),
    [target, setTarget] = useState([]),
    [folderName, setName] = useState(''),
    [issue, setIssue] = useState(''),
    [feedback, notify] = useState(null);
  const searchInput = useRef(null);
  const folders = [...standardFolders, ...state.folders.map((f) => [f.id, Folder, f.name, f.name])];
  const title = t(...folders.find(([id]) => id === folder).slice(2));
  const val = (v) => localize(v, t),
    inAccount = (m) => account === 'all' || m.account === account;
  const pool = state.messages.filter(inAccount),
    drafts = state.drafts.filter(inAccount);
  const q = query.trim().toLowerCase();
  function matches(m) {
    return (
      !q ||
      [
        m.from,
        m.email,
        m.to,
        m.cc,
        m.outgoing ? m.bcc : '',
        val(m.subject),
        val(m.body),
        ...(m.files || []).map((f) => f.name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }
  function inFolder(m, id) {
    return id === 'starred' ? m.star && !isPrivateFolder(m.folder) : m.folder === id;
  }
  const globalSearch = !!(q && every);
  const source =
    folder === 'drafts' && !globalSearch
      ? drafts
      : globalSearch
        ? [...pool.filter((m) => !isPrivateFolder(m.folder)), ...drafts]
        : pool.filter((m) => inFolder(m, folder));
  const filtered = source.filter(
    (m) =>
      matches(m) &&
      (filter === 'all' ||
        (filter === 'unread' ? (!m.read || (selected === m.id && mobile)) && m.folder : !!m.files?.length)),
  );
  const visible =
    (folder === 'drafts' || folder === 'outbox') && !globalSearch
      ? [...filtered].sort((a, b) => b.stamp - a.stamp)
      : sortThreads(filtered);
  const active = visible.find((m) => m.id === selected) || visible[0],
    currentDraft = state.drafts.find((d) => d.id === editing);
  const isDraft = (m) => state.drafts.some((d) => d.id === m.id);
  const accountId = account === 'all' ? 'studio' : account;
  const chosen = visible.filter((m) => checked.includes(m.id));
  function message(text, undo = null, label = t('撤销', 'Undo')) {
    notify({ text, undo, label });
  }
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => notify(null), 8500);
    return () => clearTimeout(timer);
  }, [feedback]);
  useEffect(() => {
    const fn = () =>
      message(
        t('本机存储空间不足，当前修改仅在此标签页保留。', 'Storage is full. Changes remain in this tab.'),
      );
    window.addEventListener('postroom-storage-full', fn);
    return () => window.removeEventListener('postroom-storage-full', fn);
  }, [t]);
  const auto = state.pendingAuto?.[0];
  useEffect(() => {
    if (!auto) return;
    const control = new AbortController(),
      msg = state.messages.find((m) => m.id === auto.sourceId);
    const tr = (zh, en) => (auto.language === 'en' ? en : zh);
    async function generate() {
      let body = auto.draft.body;
      if (msg)
        try {
          const result = await assist({
            mode: 'receipt',
            source:
              msg.from + ' <' + msg.email + '>\n' + localize(msg.subject, tr) + '\n' + localize(msg.body, tr),
            fallback: body,
            language: auto.language,
            signal: control.signal,
          });
          body = result.text;
        } catch {
          /* The acknowledged subject and request remain available offline. */
        }
      if (!control.signal.aborted) update((s) => finishAuto(s, auto.id, body, tr));
    }
    generate();
    return () => control.abort();
  }, [auto?.id]);
  const nextDue = state.messages
    .filter((m) => m.folder === 'outbox')
    .reduce((n, m) => Math.min(n, m.scheduled), Infinity);
  useEffect(() => {
    if (!Number.isFinite(nextDue)) return;
    const run = () => update((s) => dispatchDue(s, t));
    const timer = setTimeout(run, Math.min(2147483647, Math.max(0, nextDue - Date.now())));
    window.addEventListener('focus', run);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', run);
    };
  }, [nextDue, t]);
  function clearList() {
    check([]);
    multi(false);
    select(null);
    detail(false);
    setFilter('all');
    search('');
    searchEvery(false);
  }
  function go(id) {
    setFolder(id);
    clearList();
    show('');
  }
  function open(m) {
    select(m.id);
    if (isDraft(m)) {
      edit(m.id);
      return;
    }
    if (!m.read)
      update((s) => ({ ...s, messages: s.messages.map((v) => (v.id === m.id ? { ...v, read: true } : v)) }));
    detail(true);
  }
  function compose(id = accountId, fields = {}) {
    show('');
    const sig = state.signatures[id];
    const d = newDraft(id, { ...fields, body: (fields.body || '') + (sig ? '\n\n' + sig : '') });
    update((s) => ({ ...s, drafts: [d, ...s.drafts] }));
    edit(d.id);
  }
  function receive() {
    let count = 0;
    update((s) => {
      const next = fetchSample(s, account, t);
      count = next.received.length - s.received.length;
      return next;
    });
    message(
      count
        ? t('已收取 1 封新邮件', 'Received one new message')
        : t('已同步，暂无新的演示来信', 'Up to date. No more demo arrivals.'),
    );
  }
  function act(action, items) {
    if (!items.length) return;
    const ids = new Set(items.map((m) => m.id));
    if (action === 'choose' || action === 'purge') {
      setTarget([...ids]);
      show(action);
      return;
    }
    if (action === 'reschedule') {
      update((s) => restoreScheduled(s, items[0].id));
      edit(items[0].id);
      return;
    }
    if (action === 'star' || action === 'read') {
      const key = action === 'star' ? 'star' : 'read',
        value = items.some((m) => !m[key]);
      update((s) => ({
        ...s,
        messages: s.messages.map((m) => (ids.has(m.id) ? { ...m, [key]: value } : m)),
      }));
      check([]);
      return;
    }
    const before = new Map(items.map((m) => [m.id, { folder: m.folder, previous: m.previous }]));
    update((s) => ({
      ...s,
      messages: s.messages.map((m) =>
        ids.has(m.id)
          ? {
              ...m,
              previous: m.folder,
              folder:
                action === 'restore'
                  ? m.previous && !isPrivateFolder(m.previous)
                    ? m.previous
                    : m.outgoing
                      ? 'sent'
                      : 'inbox'
                  : action,
            }
          : m,
      ),
    }));
    setTarget([]);
    show('');
    check([]);
    multi(false);
    detail(false);
    message(
      action === 'archive' ? t('邮件已归档', 'Message archived') : t('邮件已移动', 'Messages moved'),
      () => {
        update((s) => ({
          ...s,
          messages: s.messages.map((m) => (before.has(m.id) ? { ...m, ...before.get(m.id) } : m)),
        }));
      },
    );
  }
  function bulkAction(action) {
    const all = filtered.filter((m) =>
      chosen.some((c) => c.account === m.account && threadId(c) === threadId(m)),
    );
    act(action, all);
  }
  function count(id) {
    if (id === 'drafts') return drafts.length;
    if (id === 'inbox') return pool.filter((m) => m.folder === 'inbox' && !m.read).length;
    if (id === 'outbox') return pool.filter((m) => m.folder === 'outbox').length;
    return 0;
  }
  function newFolder(e) {
    e.preventDefault();
    const name = folderName.trim();
    if (!name || folders.some((f) => f.slice(2).some((n) => n.toLowerCase() === name.toLowerCase()))) {
      setIssue(t('请输入不重复的文件夹名。', 'Enter a unique folder name.'));
      return;
    }
    const id = 'folder-' + crypto.randomUUID();
    update((s) => ({ ...s, folders: [...s.folders, { id, name }] }));
    go(id);
  }
  useEffect(() => {
    function key(e) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open]') ||
        e.target.closest('input,textarea,select,[contenteditable]')
      )
        return;
      if (e.key === '/') {
        e.preventDefault();
        searchInput.current?.focus();
      }
      if (e.key === 'c' && !e.repeat) {
        e.preventDefault();
        compose();
      }
    }
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  });
  const flags = [
    ['all', '全部', 'All'],
    ['unread', '未读', 'Unread'],
    ['files', '有附件', 'Files'],
  ];
  return (
    <div className={'postroom ' + (mobile ? 'detail-open' : '')}>
      <header className="post-top">
        <div className="wordmark">
          <span className="post-mark">
            <Mail size={22} />
          </span>
          Postroom<span className="wordmark-sub">{t('邮箱', 'Mail')}</span>
        </div>
        <label className="mail-search main-search">
          <Search size={16} />
          <input
            ref={searchInput}
            aria-label={t('搜索当前文件夹', 'Search this folder')}
            placeholder={t('搜索邮件、联系人或附件', 'Search mail, people or files')}
            value={query}
            onChange={(e) => {
              search(e.target.value);
              detail(false);
              check([]);
            }}
          />
          {q ? (
            <IconButton icon={X} label={t('清除搜索', 'Clear search')} onClick={() => search('')} />
          ) : (
            <kbd>/</kbd>
          )}
        </label>
        <div className="top-actions">
          <IconButton icon={RefreshCw} label={t('收取演示来信', 'Receive demo mail')} onClick={receive} />
          <IconButton
            icon={Settings2}
            label={t('邮箱设置', 'Mail settings')}
            onClick={() => show('settings')}
          />
          <span className="self-avatar" aria-label={t('贝叶诗', 'Bayes')}>
            BY
          </span>
        </div>
      </header>
      <aside className="post-rail">
        <div className="account-control">
          <span className="account-dot" />
          <select
            aria-label={t('切换邮箱账号', 'Switch account')}
            value={account}
            onChange={(e) => {
              setAccount(e.target.value);
              go('inbox');
            }}
          >
            <option value="all">{t('全部邮箱', 'All accounts')}</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {t(...a.name)}
              </option>
            ))}
          </select>
          <ChevronDown size={13} />
        </div>
        <Button primary className="compose-launch" icon={PenLine} onClick={() => compose()}>
          {t('写邮件', 'Compose')}
        </Button>
        <nav aria-label={t('邮箱文件夹', 'Mail folders')}>
          {folders.map(([id, Icon, z, en]) => (
            <button key={id} aria-current={folder === id ? 'page' : undefined} onClick={() => go(id)}>
              <Icon size={17} />
              <span>{t(z, en)}</span>
              {count(id) > 0 && <small>{count(id)}</small>}
            </button>
          ))}
        </nav>
        <div className="rail-tools">
          <button
            onClick={() => {
              setName('');
              setIssue('');
              show('folder');
            }}
          >
            <FolderPlus size={16} />
            {t('新建文件夹', 'New folder')}
          </button>
          <button onClick={() => show('contacts')}>
            <UsersRound size={16} />
            {t('通讯录', 'Contacts')}
          </button>
          <button onClick={() => show('files')}>
            <FilesIcon size={16} />
            {t('附件中心', 'Attachments')}
          </button>
        </div>
        <div className="rail-account">
          <span className="avatar blue">BY</span>
          <span>
            <b>{t('贝叶诗', 'Bayes')}</b>
            <small>{accountById[accountId].email}</small>
          </span>
        </div>
      </aside>
      <section className="post-list" aria-label={t('邮件列表', 'Message list')}>
        <div className="post-listhead" data-icen-flavor-surface="trim">
          <div className="bar">
            <h1>{q ? t('搜索结果', 'Search results') : title}</h1>
            <IconButton
              icon={ListChecks}
              label={t('批量选择', 'Select messages')}
              aria-pressed={selecting}
              disabled={globalSearch || folder === 'drafts' || folder === 'outbox'}
              onClick={() => {
                multi(!selecting);
                check([]);
              }}
            />
          </div>
          <div className="list-sub">
            {visible.length} {t('个会话', 'conversations')}
            {folder === 'inbox' && (
              <>
                {' '}
                · {count('inbox')} {t('封未读', 'unread')}
              </>
            )}
          </div>
          {q && (
            <label className="global-search">
              <input
                type="checkbox"
                checked={every}
                onChange={(e) => {
                  searchEvery(e.target.checked);
                  multi(false);
                  check([]);
                }}
              />
              {t('搜索所有文件夹', 'Search all folders')}
            </label>
          )}
          {selecting ? (
            <div className="bulk">
              <input
                aria-label={t('选择全部', 'Select all')}
                type="checkbox"
                checked={!!visible.length && chosen.length === visible.length}
                onChange={(e) => check(e.target.checked ? visible.map((m) => m.id) : [])}
              />
              <b>{chosen.length}</b>
              {[
                [MailOpen, 'read', '切换已读', 'Toggle read'],
                [Archive, 'archive', '批量归档', 'Archive selected'],
                [FolderInput, 'choose', '批量移动', 'Move selected'],
                [Trash2, 'trash', '批量删除', 'Delete selected'],
              ].map(([Icon, id, z, en]) => (
                <IconButton
                  key={id}
                  icon={Icon}
                  disabled={!chosen.length}
                  label={t(z, en)}
                  onClick={() => bulkAction(id)}
                />
              ))}
            </div>
          ) : (
            <div className="mail-filters">
              {flags
                .filter(([id]) => id !== 'unread' || !['drafts', 'sent', 'outbox'].includes(folder))
                .map(([id, z, en]) => (
                  <button
                    key={id}
                    aria-pressed={filter === id}
                    onClick={() => {
                      setFilter(id);
                      select(null);
                    }}
                  >
                    {t(z, en)}
                  </button>
                ))}
            </div>
          )}
        </div>
        <div className="post-rows">
          {visible.map((m, i) => (
            <div
              key={m.id}
              className={
                'mail-list-item ' +
                (active?.id === m.id ? 'current ' : '') +
                (m.read === false ? 'unread' : '')
              }
            >
              {selecting && (
                <input
                  type="checkbox"
                  aria-label={t('选择 ', 'Select ') + val(m.subject)}
                  checked={checked.includes(m.id)}
                  onChange={(e) =>
                    check(e.target.checked ? [...checked, m.id] : checked.filter((id) => id !== m.id))
                  }
                />
              )}
              <button className="post-row" onClick={() => open(m)}>
                <span className={'avatar ' + (m.tone || 'blue')}>{m.initials || 'BY'}</span>
                <span className="post-row-text">
                  <span className="row-meta">
                    <b>{m.outgoing || isDraft(m) ? m.to || t('新草稿', 'New draft') : m.from}</b>
                    <time>{stampLabel(m.stamp, t)}</time>
                  </span>
                  <strong>{val(m.subject) || t('无主题', 'No subject')}</strong>
                  <small>{val(m.body)}</small>
                  <span className="row-indicators">
                    {m.star && <Star size={12} className="marked" />}
                    {m.files?.length > 0 && <Paperclip size={12} />}{' '}
                    {account === 'all' && m.account === 'personal' && t('个人邮箱', 'Personal')}
                  </span>
                </span>
              </button>
            </div>
          ))}
          {!visible.length && (
            <div className="mail-empty">
              <Inbox />
              <b>
                {q ? t('没有匹配的邮件', 'No matching messages') : t('这里还没有邮件', 'No messages here')}
              </b>
              {q && (
                <Button
                  onClick={() => {
                    search('');
                    setFilter('all');
                  }}
                >
                  {t('清除筛选', 'Clear search')}
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
      <main className="post-reader">
        {active && !isDraft(active) ? (
          <Reader
            key={active.id}
            m={active}
            thread={threadOf(state.messages, active)}
            folderName={title}
            act={act}
            compose={compose}
            preview={preview}
            back={() => detail(false)}
            step={(n) => open(visible[visible.indexOf(active) + n])}
            atStart={active === visible[0]}
            atEnd={active === visible.at(-1)}
          />
        ) : (
          <div className="mail-empty">
            <Mail size={32} />
            {active ? (
              <Button onClick={() => edit(active.id)}>{t('继续编辑草稿', 'Continue editing draft')}</Button>
            ) : (
              t('选择一封邮件来阅读', 'Select a message to read')
            )}
          </div>
        )}
      </main>
      {feedback && (
        <div className="mail-feedback" role="status">
          <Check size={16} />
          {feedback.text}
          {feedback.undo && (
            <Button
              icon={RotateCcw}
              onClick={() => {
                const changed = feedback.undo();
                message(
                  changed === false
                    ? t('收件方已打开或撤销时间已过', 'Already opened or undo window expired')
                    : t('已撤销', 'Undone'),
                );
              }}
            >
              {feedback.label}
            </Button>
          )}
          <IconButton icon={X} label={t('关闭提示', 'Dismiss notification')} onClick={() => notify(null)} />
        </div>
      )}
      {currentDraft && (
        <Compose
          key={editing}
          draft={currentDraft}
          mail={state}
          onClose={() => {
            edit(null);
          }}
          onDone={(later, draft) => {
            edit(null);
            if (later) {
              message(t('已加入待发送', 'Scheduled in Outbox'));
              return;
            }
            message(
              t('已存入已发送', 'Saved in Sent'),
              () => {
                let restored = false;
                update((s) => {
                  const next = undoSend(s, draft);
                  restored = next !== s;
                  return next;
                });
                if (restored) edit(draft.id);
                return restored;
              },
              t('撤销发送', 'Undo send'),
            );
          }}
        />
      )}
      {panel === 'settings' && <Settings state={state} account={account} close={() => show('')} />}
      {panel === 'contacts' && (
        <Directory
          state={state}
          close={() => show('')}
          compose={(to) => compose(accountId, { to })}
          searchPerson={(email) => {
            go('inbox');
            search(email);
            searchEvery(true);
          }}
        />
      )}
      {panel === 'files' && (
        <Files
          messages={pool.filter((m) => !isPrivateFolder(m.folder))}
          close={() => show('')}
          preview={(f) => {
            show('');
            preview(f);
          }}
          open={(m) => {
            go(m.folder);
            open(m);
          }}
        />
      )}
      {file && <Preview file={file} onClose={() => preview(null)} />}
      {panel === 'folder' && (
        <Dialog title={t('新建文件夹', 'New folder')} onClose={() => show('')}>
          <form className="stack" onSubmit={newFolder}>
            <label className="field">
              {t('文件夹名称', 'Folder name')}
              <input maxLength="40" required value={folderName} onChange={(e) => setName(e.target.value)} />
            </label>
            {issue && <p role="alert">{issue}</p>}
            <Button primary type="submit">
              {t('创建', 'Create')}
            </Button>
          </form>
        </Dialog>
      )}
      {panel === 'choose' && (
        <Dialog title={t('移动到文件夹', 'Move to folder')} onClose={() => show('')}>
          <div className="move-list">
            {[
              ...(target.some((id) => isPrivateFolder(state.messages.find((m) => m.id === id)?.folder))
                ? [['restore', RotateCcw, '恢复到原文件夹', 'Restore to previous folder']]
                : []),
              ...folders.filter(([id]) => !['starred', 'drafts', 'sent', 'outbox'].includes(id)),
            ].map(([id, Icon, z, en]) => (
              <Button
                key={id}
                icon={Icon}
                onClick={() =>
                  act(
                    id,
                    state.messages.filter((m) => target.includes(m.id)),
                  )
                }
              >
                {t(z, en)}
              </Button>
            ))}
          </div>
        </Dialog>
      )}
      {panel === 'purge' && (
        <Dialog title={t('彻底删除邮件？', 'Permanently delete message?')} onClose={() => show('')}>
          <div className="stack">
            <p>{t('删除后将无法恢复这封邮件。', 'This message will no longer be recoverable.')}</p>
            <Button
              onClick={() => {
                update((s) => ({ ...s, messages: s.messages.filter((m) => !target.includes(m.id)) }));
                show('');
                detail(false);
                notify(null);
              }}
            >
              {t('确认删除', 'Delete permanently')}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
mount(App);
