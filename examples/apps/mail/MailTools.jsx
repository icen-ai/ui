import React, { useState } from 'react';
import { FileText, Mail, Search, UserRoundPlus, Paperclip } from 'lucide-react';
import { Button, Dialog, useText } from '@shared/ui.jsx';
import { accounts } from './messages';
import { update, validAddress } from './mailbox';

export function Settings({ state, account, close }) {
  const t = useText(),
    [id, choose] = useState(account === 'all' ? 'studio' : account);
  const rule = state.rules[id] || {};
  const patch = (values) =>
    update((s) => ({ ...s, rules: { ...s.rules, [id]: { ...s.rules[id], ...values } } }));
  return (
    <Dialog title={t('邮箱设置', 'Mail settings')} onClose={close}>
      <div className="settings-form">
        <label className="field">
          {t('邮箱账号', 'Email account')}
          <select value={id} onChange={(e) => choose(e.target.value)}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.email}
              </option>
            ))}
          </select>
        </label>
        <label className="setting-switch">
          <span>
            <b>{t('自动回复', 'Automatic replies')}</b>
            <small>
              {t(
                '收取新来信时发送回执，同一发件人每天最多一封。',
                'Acknowledge new arrivals, at most once per sender in 24 hours.',
              )}
            </small>
          </span>
          <input
            type="checkbox"
            checked={!!rule.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
          />
        </label>
        {rule.enabled && (
          <label className="field">
            {t('自定义回执（选填）', 'Custom reply (optional)')}
            <textarea
              rows="3"
              value={rule.body || ''}
              onChange={(e) => patch({ body: e.target.value })}
              placeholder={t(
                '留空时根据发件人和主题自动拟写',
                'Leave blank to personalize by sender and subject',
              )}
            />
          </label>
        )}
        <label className="field">
          {t('写信签名', 'Email signature')}
          <textarea
            rows="2"
            value={state.signatures[id] || ''}
            onChange={(e) => update((s) => ({ ...s, signatures: { ...s.signatures, [id]: e.target.value } }))}
          />
        </label>
        <p className="muted">
          {t(
            '更改自动保存在本机。用工具栏的「收取演示来信」体验自动回执。',
            'Changes are saved on this device. Use Receive demo mail to try automatic replies.',
          )}
        </p>
        <Button primary onClick={close}>
          {t('完成', 'Done')}
        </Button>
      </div>
    </Dialog>
  );
}
export function Directory({ state, close, compose, searchPerson }) {
  const t = useText(),
    [q, search] = useState(''),
    [add, setAdd] = useState(false),
    [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [error, setError] = useState('');
  const list = state.contacts.filter((c) => (c.name + ' ' + c.email).toLowerCase().includes(q.toLowerCase()));
  function save(e) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!validAddress(address) || !name.trim() || state.contacts.some((c) => c.email === address)) {
      setError(t('请填写姓名和未重复的邮箱地址。', 'Enter a name and a unique email address.'));
      return;
    }
    update((s) => ({
      ...s,
      contacts: [
        ...s.contacts,
        { name: name.trim(), email: address, initials: name.trim().slice(0, 1), tone: 'blue' },
      ],
    }));
    setAdd(false);
    setName('');
    setEmail('');
    search('');
    setError('');
  }
  return (
    <Dialog title={t('通讯录', 'Contacts')} onClose={close}>
      <div className="directory">
        <div className="directory-bar">
          <label className="mail-search">
            <Search size={15} />
            <input
              aria-label={t('搜索联系人', 'Search contacts')}
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder={t('姓名或邮箱', 'Name or address')}
            />
          </label>
          <Button icon={UserRoundPlus} onClick={() => setAdd(!add)}>
            {t('新建', 'Add')}
          </Button>
        </div>
        {add && (
          <form className="stack new-contact" onSubmit={save}>
            <label className="field">
              {t('姓名', 'Name')}
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              {t('邮箱地址', 'Email address')}
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {error && <p role="alert">{error}</p>}
            <Button primary type="submit">
              {t('保存联系人', 'Save contact')}
            </Button>
          </form>
        )}
        {list.map((c) => (
          <div className="contact-row" key={c.email}>
            <span className={'avatar ' + c.tone}>{c.initials}</span>
            <button onClick={() => searchPerson(c.email)}>
              <b>{c.name}</b>
              <small>{c.email}</small>
            </button>
            <Button
              icon={Mail}
              aria-label={t('写信给 ', 'Compose to ') + c.name}
              onClick={() => compose(c.email)}
            >
              {t('写信', 'Write')}
            </Button>
          </div>
        ))}
        {!list.length && <p className="empty">{t('没有匹配的联系人', 'No matching contacts')}</p>}
      </div>
    </Dialog>
  );
}
export function Files({ messages, preview, open, close }) {
  const t = useText(),
    [q, search] = useState('');
  const seen = new Set(),
    all = [];
  for (const m of [...messages].sort((a, b) => b.stamp - a.stamp)) {
    for (const f of m.files || []) {
      if (!seen.has(f.id) && f.name.toLowerCase().includes(q.toLowerCase())) {
        seen.add(f.id);
        all.push([f, m]);
      }
    }
  }
  return (
    <Dialog title={t('附件中心', 'Attachment centre')} onClose={close}>
      <div className="directory">
        <label className="mail-search">
          <Search size={15} />
          <input
            aria-label={t('搜索附件', 'Search files')}
            placeholder={t('按文件名搜索', 'Search by filename')}
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {all.map(([f, m]) => (
          <div className="contact-row" key={f.id}>
            <FileText size={20} />
            <button onClick={() => preview(f)}>
              <b>{f.name}</b>
              <small>{m.from}</small>
            </button>
            <Button icon={Paperclip} onClick={() => open(m)}>
              {t('原邮件', 'Source mail')}
            </Button>
          </div>
        ))}
        {!all.length && <p className="empty">{t('没有匹配的附件', 'No matching attachments')}</p>}
      </div>
    </Dialog>
  );
}
