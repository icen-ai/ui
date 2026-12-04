import { useSyncExternalStore } from 'react';
import {
  initialMessages,
  moreMessages,
  accounts,
  accountById,
  defaultContacts,
  deliveries,
} from './messages';
import { proof, statement, removeFiles } from './attachments';
import { replyText } from './assistant';
const storageKey = 'icen.examples.v2.mail.workspace';
const blankDraft = { marks: [], to: '', cc: '', bcc: '', subject: '', body: '', files: [], replyTo: null };
const uid = () => crypto.randomUUID();
export const localize = (x, t) => (Array.isArray(x) ? t(...x) : x || '');
export const addresses = (v = '') => [
  ...new Set(
    v
      .replace(/(?:^|[,;，；])\s*[^,;，；<>]*<([^<>]+)>/g, ',$1')
      .split(/[;,，；\s]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ),
];
export const validAddress = (v) => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v);
export const threadId = (m) => m.thread || m.replyTo || m.id;
export const isPrivateFolder = (f) => ['trash', 'spam'].includes(f);
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function seeded(m, index) {
  const account = m.account || 'studio',
    self = accountById[account].email,
    outgoing = m.folder === 'sent';
  const stamp = new Date();
  stamp.setDate(stamp.getDate() - (m.day ?? (m.time === '周一' ? 3 : 0)));
  const [hour, min] = (m.time?.includes(':') ? m.time : '10:00').split(':').map(Number);
  stamp.setHours(Number.isFinite(hour) ? hour : 10, min || 0, 0, 0);
  return {
    ...m,
    account,
    thread: m.replyTo || m.id,
    stamp: stamp.getTime() + index,
    outgoing,
    from: outgoing ? '贝叶诗' : m.from,
    email: outgoing ? self : m.email,
    to: outgoing ? m.to : self,
    cc: m.id === 'm1' ? 'ari@studio.example' : '',
    bcc: '',
    files: m.id === 'm1' ? [proof] : m.id === 'm8' ? [statement] : [],
  };
}
function initial() {
  const saved = read(storageKey, null);
  if (saved?.version === 2) {
    const refresh = (m) => ({
      ...m,
      files: (m.files || []).map((f) => (f.id === 'proof' ? proof : f.id === 'statement' ? statement : f)),
    });
    return { ...saved, messages: saved.messages.map(refresh), drafts: saved.drafts.map(refresh) };
  }
  const old = read('icen.examples.v1.mail.messages', initialMessages);
  const drafts = read('icen.examples.v1.mail.drafts', []);
  return {
    version: 2,
    messages: [...(Array.isArray(old) ? old : initialMessages), ...moreMessages].map(seeded),
    drafts: (Array.isArray(drafts) ? drafts : []).map((d) => ({
      ...blankDraft,
      account: 'studio',
      stamp: Date.now(),
      ...d,
    })),
    contacts: defaultContacts,
    folders: [],
    received: [],
    rules: {},
    autoLog: {},
    signatures: {},
  };
}
let state = initial();
const listeners = new Set();
function notify() {
  listeners.forEach((fn) => fn());
}
let storedSnapshot;
try {
  storedSnapshot = localStorage.getItem(storageKey);
} catch {
  /* Session-only storage. */
}
function readLatest() {
  try {
    const value = localStorage.getItem(storageKey);
    if (!value || value === storedSnapshot) return false;
    const next = JSON.parse(value);
    if (next.version !== 2) return false;
    state = next;
    storedSnapshot = value;
    return true;
  } catch {
    return false;
  }
}
window.addEventListener('storage', (event) => {
  if (event.key === storageKey && readLatest()) notify();
});
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export const useMailbox = () => useSyncExternalStore(subscribe, () => state);
export function update(fn) {
  const refreshed = readLatest();
  const next = fn(state);
  if (next === state) {
    if (refreshed) notify();
    return;
  }
  const old = state;
  state = next;
  try {
    const serialized = JSON.stringify(next);
    localStorage.setItem(storageKey, serialized);
    storedSnapshot = serialized;
    const attachments = (s) =>
      new Set(
        [...s.messages, ...s.drafts].flatMap((m) => (m.files || []).filter((f) => !f.url).map((f) => f.id)),
      );
    if (old.messages !== next.messages || old.drafts !== next.drafts) {
      const used = attachments(next);
      const unused = [...attachments(old)].filter((id) => !used.has(id));
      if (unused.length) removeFiles(unused).catch(() => {});
    }
  } catch {
    window.dispatchEvent(new Event('postroom-storage-full'));
  }
  notify();
}
export function newDraft(account, fields = {}) {
  return { ...blankDraft, files: [], account, id: uid(), stamp: Date.now(), ...fields };
}
export function replyFields(m, mode, t) {
  const own = accountById[m.account].email,
    subject = localize(m.subject, t).replace(/^(?:(?:re|fw|fwd):\s*)+/i, '');
  if (mode === 'forward')
    return {
      subject: 'Fwd: ' + subject,
      files: m.files,
      body:
        '\n\n—— ' +
        t('转发邮件', 'Forwarded message') +
        ' ——\n' +
        m.from +
        ' <' +
        m.email +
        '>\n' +
        localize(m.subject, t) +
        '\n\n' +
        localize(m.body, t),
    };
  const to = m.outgoing ? m.to : m.email;
  const cc =
    mode === 'all'
      ? addresses(m.cc + ' ' + m.to)
          .filter((v) => v !== own && !addresses(to).includes(v))
          .join(', ')
      : '';
  return { to, cc, subject: 'Re: ' + subject, replyTo: threadId(m) };
}
function deliver(state, draft, t, now, automatic = false) {
  const owner = accountById[draft.account],
    id = draft.id;
  if (state.messages.some((m) => m.id === id && m.folder !== 'outbox')) return state;
  const to = addresses(draft.to).join(', '),
    cc = addresses(draft.cc)
      .filter((s) => !addresses(to).includes(s))
      .join(', ');
  const bcc = addresses(draft.bcc)
    .filter((s) => !addresses(to + ' ' + cc).includes(s))
    .join(', ');
  const msg = {
    ...draft,
    id,
    thread: draft.replyTo || id,
    from: '贝叶诗',
    email: owner.email,
    to,
    cc,
    bcc,
    initials: 'BY',
    tone: 'blue',
    outgoing: true,
    automated: automatic,
    read: true,
    star: false,
    folder: 'sent',
    stamp: now,
    topic: ['外发', 'Outgoing'],
  };
  let next = {
    ...state,
    drafts: state.drafts.filter((d) => d.id !== id),
    messages: [msg, ...state.messages.filter((m) => m.id !== id)],
  };
  for (const a of accounts.filter((a) => addresses(to + ' ' + cc + ' ' + bcc).includes(a.email))) {
    const copy = {
      ...msg,
      id: id + '@' + a.id,
      account: a.id,
      folder: 'inbox',
      outgoing: false,
      read: false,
      bcc: '',
      cause: draft.cause || id,
    };
    next = receive(next, copy, t, now);
  }
  return next;
}
function receive(state, m, t, now) {
  if (state.messages.some((v) => v.id === m.id)) return state;
  const next = { ...state, messages: [m, ...state.messages] };
  const rule = state.rules[m.account];
  const key = m.account + '|' + m.email.toLowerCase();
  if (
    !rule?.enabled ||
    m.automated ||
    m.folder !== 'inbox' ||
    /^(no-?reply|mailer-daemon|postmaster)@/i.test(m.email) ||
    m.email === accountById[m.account].email ||
    now - (state.autoLog[key] || 0) < 86400000
  )
    return next;
  const reply = newDraft(m.account, {
    ...replyFields(m, 'reply', t),
    body: rule.body?.trim() || replyText(m, 'receipt', t),
    cause: m.cause || m.id,
  });
  const logged = { ...next, autoLog: { ...state.autoLog, [key]: now } };
  if (rule.body?.trim()) return deliver(logged, reply, t, now + 1, true);
  return {
    ...logged,
    pendingAuto: [
      ...(state.pendingAuto || []),
      { id: reply.id, sourceId: m.id, draft: reply, language: t('zh', 'en') },
    ],
  };
}
export function finishAuto(state, id, body, t, now = Date.now()) {
  const pending = (state.pendingAuto || []).find((job) => job.id === id);
  if (!pending) return state;
  const next = { ...state, pendingAuto: state.pendingAuto.filter((job) => job.id !== id) };
  const source = state.messages.find((m) => m.id === pending.sourceId);
  if (!state.rules[pending.draft.account]?.enabled || !source || isPrivateFolder(source.folder)) return next;
  return deliver(next, { ...pending.draft, body }, t, now, true);
}
export function fetchSample(state, account, t, now = Date.now()) {
  const sample = deliveries.find(
    (m) => (account === 'all' || m.account === account) && !state.received.includes(m.id),
  );
  if (!sample) return state;
  const m = { ...seeded(sample, 0), stamp: now };
  return receive({ ...state, received: [...state.received, m.id] }, m, t, now);
}
export function sendDraft(state, id, t, when = 0, now = Date.now()) {
  const draft = state.drafts.find((d) => d.id === id);
  if (
    !draft ||
    !addresses(draft.to).length ||
    !addresses([draft.to, draft.cc, draft.bcc].join(' ')).every(validAddress) ||
    !draft.subject.trim() ||
    !draft.body.trim()
  )
    return state;
  if (when > now)
    return {
      ...state,
      drafts: state.drafts.filter((d) => d.id !== id),
      messages: [
        {
          ...draft,
          id,
          thread: draft.replyTo || id,
          email: accountById[draft.account].email,
          from: '贝叶诗',
          outgoing: true,
          read: true,
          star: false,
          folder: 'outbox',
          scheduled: when,
          stamp: now,
        },
        ...state.messages,
      ],
    };
  return deliver(state, draft, t, now);
}
export function dispatchDue(state, t, now = Date.now()) {
  return state.messages
    .filter((m) => m.folder === 'outbox' && m.scheduled <= now)
    .reduce((s, m) => deliver(s, m, t, now), state);
}
export function restoreScheduled(state, id) {
  const item = state.messages.find((m) => m.id === id && m.folder === 'outbox');
  if (!item) return state;
  const draft = newDraft(item.account, Object.fromEntries(Object.keys(blankDraft).map((k) => [k, item[k]])));
  return {
    ...state,
    messages: state.messages.filter((m) => m.id !== id),
    drafts: [{ ...draft, id, stamp: Date.now() }, ...state.drafts],
  };
}
export function threadOf(messages, m) {
  if (!m) return [];
  return messages
    .filter(
      (v) =>
        v.account === m.account &&
        threadId(v) === threadId(m) &&
        v.folder !== 'outbox' &&
        (isPrivateFolder(m.folder) ? v.folder === m.folder : !isPrivateFolder(v.folder)),
    )
    .sort((a, b) => a.stamp - b.stamp);
}
export function sortThreads(items) {
  const keys = new Set();
  return [...items]
    .sort((a, b) => b.stamp - a.stamp)
    .filter((m) => {
      const k = m.account + '|' + threadId(m);
      if (keys.has(k)) return false;
      keys.add(k);
      return true;
    });
}

export function undoSend(state, draft, now = Date.now()) {
  const sent = state.messages.find((m) => m.id === draft.id && m.outgoing && m.folder === 'sent');
  if (!sent || now - sent.stamp > 8500) return state;
  const associated = state.messages.filter((m) => m.cause === draft.id);
  if (associated.some((m) => !m.outgoing && m.read)) return state;
  const log = { ...state.autoLog };
  for (const m of associated.filter((m) => !m.outgoing)) {
    const key = m.account + '|' + m.email.toLowerCase();
    if (log[key] === sent.stamp) delete log[key];
  }
  return {
    ...state,
    autoLog: log,
    messages: state.messages.filter((m) => m.id !== draft.id && m.cause !== draft.id),
    drafts: [{ ...draft, stamp: now }, ...state.drafts.filter((d) => d.id !== draft.id)],
    pendingAuto: (state.pendingAuto || []).filter((job) => job.draft.cause !== draft.id),
  };
}
