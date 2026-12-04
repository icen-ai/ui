import React from 'react';
import { Bold, Italic, Underline, List } from 'lucide-react';
import { IconButton, useText } from '@shared/ui.jsx';

export function adjustedMarks(oldText, text, marks = []) {
  let left = 0;
  while (left < oldText.length && left < text.length && oldText[left] === text[left]) left++;
  let a = oldText.length,
    b = text.length;
  while (a > left && b > left && oldText[a - 1] === text[b - 1]) {
    a--;
    b--;
  }
  const delta = b - a;
  function shift(pos, end) {
    if (pos <= left) return pos;
    if (pos >= a) return pos + delta;
    return end ? b : left;
  }
  return marks
    .map((m) => ({ ...m, start: shift(m.start, false), end: shift(m.end, true) }))
    .filter((m) => m.start < m.end);
}
function toggle(marks, kind, start, end) {
  const relevant = marks.filter((m) => m.kind === kind).sort((a, b) => a.start - b.start);
  let covered = start;
  for (const r of relevant) if (r.start <= covered) covered = Math.max(covered, r.end);
  const trim = covered >= end;
  const result = marks.filter((m) => m.kind !== kind);
  if (!trim) relevant.push({ kind, start, end });
  const intervals = trim
    ? relevant.flatMap((m) =>
        m.end <= start || m.start >= end
          ? [m]
          : [
              { ...m, end: start },
              { ...m, start: end },
            ].filter((v) => v.start < v.end),
      )
    : relevant;
  const merged = [];
  for (const r of intervals.sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1);
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else merged.push({ ...r });
  }
  return [...result, ...merged];
}
export function RichBody({ text, marks = [] }) {
  const stops = [
    ...new Set([
      0,
      text.length,
      ...marks.flatMap((m) => [m.start, m.end]).filter((n) => n >= 0 && n <= text.length),
    ]),
  ].sort((a, b) => a - b);
  return stops.slice(0, -1).map((start, i) => {
    let part = text.slice(start, stops[i + 1]);
    for (const kind of ['bold', 'italic', 'underline']) {
      if (!marks.some((m) => m.kind === kind && m.start <= start && m.end >= stops[i + 1])) continue;
      const Tag = { bold: 'strong', italic: 'em', underline: 'u' }[kind];
      part = <Tag>{part}</Tag>;
    }
    return <React.Fragment key={start}>{part}</React.Fragment>;
  });
}
export function Formatting({ draft, editor, patch }) {
  const t = useText(),
    marks = draft.marks || [];
  function apply(kind) {
    const el = editor.current;
    if (!el) return;
    const start = el.selectionStart,
      end = el.selectionEnd;
    if (kind === 'list') {
      const from = draft.body.lastIndexOf('\n', Math.max(0, start) - 1) + 1;
      const stop = draft.body.indexOf('\n', Math.max(start, end - 1)),
        to = stop < 0 ? draft.body.length : stop;
      const lines = draft.body.slice(from, to).split('\n'),
        remove = lines.every((s) => s.startsWith('• '));
      let text = draft.body,
        updated = marks;
      let offset = from;
      for (const line of lines) {
        const next =
          text.slice(0, offset) + (remove ? line.slice(2) : '• ' + line) + text.slice(offset + line.length);
        updated = adjustedMarks(text, next, updated);
        text = next;
        offset += line.length + (remove ? -2 : 2) + 1;
      }
      patch({ body: text, marks: updated });
      return;
    }
    if (start !== end) patch({ marks: toggle(marks, kind, start, end) });
    el.focus();
    el.setSelectionRange(start, end);
  }
  return (
    <div className="format-panel">
      <div className="format-bar">
        {[
          [Bold, 'bold', '加粗', 'Bold'],
          [Italic, 'italic', '斜体', 'Italic'],
          [Underline, 'underline', '下划线', 'Underline'],
          [List, 'list', '项目列表', 'Bullet list'],
        ].map(([Icon, id, z, en]) => (
          <IconButton
            key={id}
            icon={Icon}
            label={t(z, en)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(id)}
          />
        ))}
        <small>{t('选中正文后设置格式', 'Select text to format')}</small>
      </div>
      {draft.body && (
        <div className="format-preview" aria-label={t('排版预览', 'Formatting preview')}>
          <RichBody text={draft.body} marks={marks} />
        </div>
      )}
    </div>
  );
}
