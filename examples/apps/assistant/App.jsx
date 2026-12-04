import React, { useEffect, useRef, useState } from 'react';
import {
  Origami,
  Plus,
  FileText,
  BookOpen,
  Send,
  Paperclip,
  Square,
  PanelRight,
  NotebookPen,
  Download,
  MessageSquare,
  Check,
  SearchCheck,
  Layers,
  ClipboardList,
} from 'lucide-react';
import { mount, useText, useStored, Button, Brand, Dialog, IconButton, Notice } from '@shared/ui.jsx';
import { starterFiles, localResearch } from './research';
import './style.css';

const live = import.meta.env.VITE_ICEN_CHAT === 'on';
const newThread = (id) => ({
  id,
  title: '',
  turns: [],
  draft: '',
  note: '',
  files: starterFiles.map((f) => f.id),
});
function App() {
  const t = useText(),
    en = t(false, true);
  const [threads, setThreads] = useStored('folio.chats', [newThread('studio')]),
    [files, setFiles] = useStored('folio.sources', starterFiles),
    [active, setActive] = useStored('folio.active', 'studio');
  const thread = threads.find((x) => x.id === active) || threads[0];
  const [panel, setPanel] = useState(null),
    [source, setSource] = useState(null),
    [pending, setPending] = useState(null),
    [note, setNote] = useState('');
  const request = useRef(null),
    fileInput = useRef(null),
    end = useRef(null),
    composer = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (thread.turns.length) end.current?.scrollIntoView({ block: 'nearest' });
  }, [thread.id, thread.turns.length]);
  function update(id, fn) {
    setThreads((all) => all.map((x) => (x.id === id ? fn(x) : x)));
  }
  function create() {
    const id = crypto.randomUUID();
    setThreads((all) => [newThread(id), ...all]);
    setActive(id);
    setPanel(null);
    setNote('');
  }
  function stop() {
    request.current?.abort();
    setPending(null);
  }
  async function ask(q, mode = 'ask') {
    if (!q.trim() || pending) return;
    const id = thread.id,
      selected = files.filter((f) => thread.files.includes(f.id));
    const controller = new AbortController();
    request.current = controller;
    setPending(id);
    setNote('');
    update(id, (c) => ({
      ...c,
      title: c.title || q.slice(0, 35),
      draft: '',
      turns: [...c.turns, { role: 'user', text: q }],
    }));
    try {
      let reply;
      if (live) {
        const context = selected.map((f, i) => '[' + (i + 1) + '] ' + f.name + '\n' + f.body).join('\n\n');
        const messages = [
          ...thread.turns.slice(-12).map((m) => ({ role: m.role, content: m.text })),
          { role: 'user', content: q + '\n\nSources:\n' + context },
        ];
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages }),
          signal: controller.signal,
        });
        if (!res.ok) throw Error('provider');
        reply = { text: (await res.json()).text, sources: selected.map((f) => ({ ...f, line: '' })) };
      } else {
        await new Promise((resolve) => setTimeout(resolve, 180));
        if (controller.signal.aborted) return;
        reply = localResearch(q, selected, mode, en);
      }
      if (!controller.signal.aborted)
        update(id, (c) => ({ ...c, turns: [...c.turns, { role: 'assistant', ...reply }] }));
    } catch {
      if (!controller.signal.aborted) {
        setNote(
          t(
            '模型暂时不可用。问题已放回输入框，可再次发送。',
            'Model unavailable. Your question is back in the composer.',
          ),
        );
        update(id, (c) => ({ ...c, draft: c.draft || q, turns: c.turns.slice(0, -1) }));
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(null);
      }
    }
  }
  async function upload(event) {
    const f = event.target.files[0];
    event.target.value = '';
    if (!f) return;
    if (f.size > 32000 || !/\.(txt|md)$/i.test(f.name)) {
      setNote(t('请选择 32 KB 以内的 TXT 或 Markdown 文件。', 'Choose a TXT or Markdown file under 32 KB.'));
      return;
    }
    try {
      const body = await f.text();
      if (!body.trim()) throw Error();
      const obj = { id: crypto.randomUUID(), name: f.name, body };
      setFiles((all) => [...all, obj]);
      update(thread.id, (c) => ({ ...c, files: [...c.files, obj.id] }));
      setPanel('sources');
    } catch {
      setNote(t('文档为空或无法读取。', 'The document is empty or unreadable.'));
    }
  }
  function exportNote() {
    const url = URL.createObjectURL(new Blob([thread.note], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'folio-note.md';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const prompts = [
    [Layers, 'summary', t('整理项目简报', 'Prepare a briefing')],
    [SearchCheck, 'risks', t('找出交付风险', 'Find delivery risks')],
    [ClipboardList, 'actions', t('提取负责人和待办', 'Extract owners and actions')],
  ];
  return (
    <div className="folio">
      <aside className="folio-aside">
        <Brand icon={Origami}>Folio</Brand>
        <Button icon={Plus} onClick={create}>
          {t('新对话', 'New chat')}
        </Button>
        <small>{t('研究记录', 'Research history')}</small>
        <nav>
          {threads.map((c) => (
            <button
              key={c.id}
              aria-current={thread.id === c.id}
              onClick={() => {
                setActive(c.id);
                setPanel(null);
                setNote('');
              }}
            >
              <MessageSquare size={14} />
              {c.title || t('工作室开放日', 'Studio open day')}
            </button>
          ))}
        </nav>
      </aside>
      <main className="folio-main">
        <header className="folio-bar">
          <span>
            <BookOpen size={15} /> {t('工作室项目', 'Studio project')}
          </span>
          <div className="actions">
            <Button icon={FileText} onClick={() => setPanel('sources')}>
              {t('资料', 'Sources')} {thread.files.length}
            </Button>
            <IconButton
              icon={PanelRight}
              label={t('打开笔记', 'Open notebook')}
              onClick={() => setPanel('note')}
            />
          </div>
        </header>
        <div className="folio-thread">
          {!thread.turns.length ? (
            <div className="folio-welcome">
              <div className="fold-mark">
                <Origami size={42} strokeWidth={1.3} />
              </div>
              <p className="folio-kicker">FOLIO / RESEARCH DESK</p>
              <h1>{t('从资料开始思考。', 'Start with the sources.')}</h1>
              <p>
                {t(
                  '围绕开放日项目提问，保留依据与工作笔记。',
                  'Explore the open studio project and keep your evidence alongside your notes.',
                )}
              </p>
              <div className="prompt-grid">
                {prompts.map(([Icon, mode, label]) => (
                  <button key={mode} onClick={() => ask(label, mode)} disabled={Boolean(pending)}>
                    <Icon size={20} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            thread.turns.map((m, i) => (
              <article key={i} className={'turn ' + m.role}>
                <b>{m.role === 'user' ? t('你', 'You') : 'Folio'}</b>
                <p>{m.text}</p>
                {m.sources && (
                  <div className="source-links">
                    {m.sources.map((f, j) => (
                      <button key={j} onClick={() => setSource(f)}>
                        [{j + 1}] {f.name}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        update(thread.id, (c) => ({
                          ...c,
                          note: [c.note, m.text].filter(Boolean).join('\n\n'),
                        }));
                        setPanel('note');
                      }}
                    >
                      <NotebookPen size={14} />
                      {t('存入笔记', 'Save to notebook')}
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
          {pending === thread.id && <p role="status">{t('正在整理资料…', 'Working with your sources…')}</p>}
          <div ref={end} />
        </div>
        <div className="composer-wrap">
          <form
            className="folio-composer"
            data-icen-flavor-surface="trim"
            onSubmit={(e) => {
              e.preventDefault();
              ask(thread.draft);
            }}
          >
            <textarea
              ref={composer}
              aria-label={t('输入问题', 'Your question')}
              placeholder={t('询问项目，或添加一份资料…', 'Ask about the project or add a source…')}
              rows="2"
              value={thread.draft}
              onChange={(e) => update(thread.id, (c) => ({ ...c, draft: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  ask(thread.draft);
                }
              }}
            />
            <div className="bar">
              <button type="button" onClick={() => fileInput.current?.click()}>
                <Paperclip size={16} />
                {t('添加资料', 'Attach file')}
              </button>
              {pending === thread.id ? (
                <Button icon={Square} onClick={stop}>
                  {t('停止', 'Stop')}
                </Button>
              ) : (
                <Button primary type="submit" icon={Send} disabled={!thread.draft.trim() || Boolean(pending)}>
                  {t('发送', 'Send')}
                </Button>
              )}
            </div>
          </form>
          <p className="model-label">
            {live
              ? t('使用配置的模型服务', 'Configured model service')
              : t(
                  '本地资料助手 · 在此浏览器检索和摘录',
                  'Local source assistant · searches and extracts in this browser',
                )}
          </p>
          <Notice>{note}</Notice>
        </div>
      </main>
      <input ref={fileInput} hidden type="file" accept=".txt,.md" onChange={upload} />
      {panel === 'sources' && (
        <Dialog title={t('项目资料', 'Project sources')} onClose={() => setPanel(null)}>
          <div className="stack">
            {files.map((f) => (
              <div key={f.id} className="source-row">
                <input
                  type="checkbox"
                  aria-label={t('使用 ', 'Use ') + f.name}
                  checked={thread.files.includes(f.id)}
                  onChange={() =>
                    update(thread.id, (c) => ({
                      ...c,
                      files: c.files.includes(f.id)
                        ? c.files.filter((id) => id !== f.id)
                        : [...c.files, f.id],
                    }))
                  }
                />
                <button
                  onClick={() => {
                    setPanel(null);
                    setSource(f);
                  }}
                >
                  <FileText size={16} />
                  {f.name}
                </button>
              </div>
            ))}
            <Button icon={Plus} onClick={() => fileInput.current?.click()}>
              {t('导入 TXT / Markdown', 'Import TXT / Markdown')}
            </Button>
          </div>
        </Dialog>
      )}
      {source && (
        <Dialog title={source.name} onClose={() => setSource(null)}>
          <p className="source-body">{source.body}</p>
        </Dialog>
      )}
      {panel === 'note' && (
        <Dialog title={t('项目笔记', 'Project notebook')} onClose={() => setPanel(null)}>
          <div className="stack">
            <textarea
              aria-label={t('笔记内容', 'Note contents')}
              rows="10"
              value={thread.note}
              onChange={(e) => update(thread.id, (c) => ({ ...c, note: e.target.value }))}
            />
            <div className="actions">
              <Button icon={Download} disabled={!thread.note.trim()} onClick={exportNote}>
                {t('导出 Markdown', 'Export Markdown')}
              </Button>
              <Button icon={Check} onClick={() => setPanel(null)}>
                {t('完成', 'Done')}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
mount(App);
