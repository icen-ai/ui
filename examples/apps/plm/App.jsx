import React, { useState } from 'react';
import {
  Component,
  Box,
  GitPullRequest,
  Layers3,
  FileClock,
  Plus,
  ArrowRight,
  Check,
  Send,
  RotateCcw,
  SlidersHorizontal,
  ScanSearch,
} from 'lucide-react';
import { mount, useStored, useText, Button, Brand, Dialog, Tag, Notice } from '@shared/ui.jsx';
import Assembly from './Assembly';
import './style.css';

const parts = [
  ['A-110', '底座', 'Base casting', 'Aluminium 6061', 1],
  ['A-120', '立柱', 'Upright', 'Anodized aluminium', 1],
  ['A-130', '旋转套', 'Swivel collar', 'Brass C260', 1],
  ['A-140', '灯罩', 'Shade', 'Powder-coated steel', 1],
  ['A-150', '扩散板', 'Diffuser', 'Opal polycarbonate', 1],
].map(([id, zh, en, material, qty]) => ({ id, zh, en, material, qty }));
const initial = { rev: 3, parts, changes: [], history: [{ rev: 3, note: 'EVT-03 · Baseline', parts }] };
const statusNames = {
  draft: ['草稿', 'Draft'],
  review: ['待审批', 'In review'],
  released: ['已发布', 'Released'],
};
function App() {
  const t = useText();
  const [data, setData] = useStored('plm.product', initial);
  const [tab, setTab] = useState('bom'),
    [selected, setSelected] = useState('A-140'),
    [editing, setEditing] = useState(null),
    [review, setReview] = useState(null),
    [impact, setImpact] = useState(false),
    [notice, setNotice] = useState('');
  const part = data.parts.find((p) => p.id === selected),
    change = data.changes.find((c) => c.id === review);
  function edit(existing) {
    setEditing(
      existing
        ? { ...existing }
        : { id: null, title: '', part: selected, material: part.material, qty: part.qty, reason: '' },
    );
    setReview(null);
  }
  function save(event) {
    event.preventDefault();
    if (!editing.title.trim() || !editing.reason.trim() || !editing.material.trim()) return;
    const base = data.parts.find((p) => p.id === editing.part);
    if (base.material === editing.material.trim() && base.qty === Number(editing.qty)) {
      setNotice(t('请更改材料或用量。', 'Change the material or quantity.'));
      return;
    }
    const id = editing.id || 'ECO-' + String(104 + data.changes.length);
    const item = {
      ...editing,
      id,
      title: editing.title.trim(),
      reason: editing.reason.trim(),
      material: editing.material.trim(),
      qty: Number(editing.qty),
      status: 'draft',
      base: data.rev,
      previous: { material: base.material, qty: base.qty },
    };
    setData((d) => ({ ...d, changes: [item, ...d.changes.filter((c) => c.id !== id)] }));
    setEditing(null);
    setTab('changes');
    setReview(id);
    setImpact(false);
    setNotice('');
  }
  function transition(next) {
    if (!change) return;
    if (next === 'released' && change.base !== data.rev) {
      setNotice(
        t(
          '基线已有更新。请退回草稿，核对当前物料后重新送审。',
          'The baseline changed. Return to draft, reconcile the current part and resubmit.',
        ),
      );
      return;
    }
    setData((d) => {
      const c = d.changes.find((item) => item.id === review);
      const updated = d.changes.map((item) => (item.id === review ? { ...item, status: next } : item));
      if (next !== 'released') return { ...d, changes: updated };
      const revised = d.parts.map((p) => (p.id === c.part ? { ...p, qty: c.qty, material: c.material } : p));
      const rev = d.rev + 1;
      return {
        ...d,
        rev,
        parts: revised,
        changes: updated,
        history: [{ rev, note: c.id + ' · ' + c.title, parts: revised }, ...d.history],
      };
    });
    setNotice(
      next === 'released'
        ? t('新版物料清单已发布。', 'New BOM revision released.')
        : t('变更状态已更新。', 'Change status updated.'),
    );
  }
  return (
    <div className="formulary">
      <header className="plm-head">
        <Brand icon={Component}>Formulary</Brand>
        <span>PRODUCT ENGINEERING</span>
        <span className="eng-avatar">KL</span>
      </header>
      <main className="plm-body">
        <div className="product-id">
          <span>ASSEMBLY / LW–01</span>
          <Tag tone="good">REV {String(data.rev).padStart(2, '0')}</Tag>
        </div>
        <div className="product-title">
          <div>
            <h1>Luma Worklight</h1>
            <p>{t('可维修工作灯', 'Serviceable task light')} · EVT</p>
          </div>
          <Button primary icon={Plus} onClick={() => edit(null)}>
            {t('工程变更', 'Create change')}
          </Button>
        </div>
        <div className="product-grid">
          <div>
            <Assembly selected={selected} />
            <div className="part-note">
              <Box size={17} />
              <span>
                <strong>{t(part.zh, part.en)}</strong>
                <small>
                  {part.id} · {part.material}
                </small>
              </span>
            </div>
          </div>
          <section className="product-data" data-icen-flavor-surface="trim">
            <nav aria-label={t('产品资料', 'Product records')}>
              {[
                ['bom', Layers3, '物料清单', 'BOM'],
                ['changes', GitPullRequest, '变更', 'Changes'],
                ['history', FileClock, '版本', 'Versions'],
              ].map(([id, Icon, z, e]) => (
                <button key={id} aria-current={tab === id} onClick={() => setTab(id)}>
                  <Icon size={15} />
                  {t(z, e)}
                </button>
              ))}
            </nav>
            {tab === 'bom' && (
              <>
                <div className="bar part-heading">
                  <h2>{t('装配结构', 'Assembly structure')}</h2>
                  <small>05 PARTS</small>
                </div>
                {data.parts.map((p) => (
                  <button
                    key={p.id}
                    className="bom-row"
                    aria-pressed={selected === p.id}
                    onClick={() => setSelected(p.id)}
                  >
                    <Box size={18} />
                    <span>
                      <b>{t(p.zh, p.en)}</b>
                      <small>
                        {p.id} · {p.material}
                      </small>
                    </span>
                    <em>×{p.qty}</em>
                  </button>
                ))}
                <Button icon={SlidersHorizontal} onClick={() => edit(null)}>
                  {t('修改所选零件', 'Propose part change')}
                </Button>
              </>
            )}
            {tab === 'changes' && (
              <div className="records">
                <h2>{t('工程变更单', 'Engineering changes')}</h2>
                {!data.changes.length && (
                  <p className="muted">
                    {t(
                      '基线已冻结。提交工程变更单可以修改材料或用量。',
                      'The baseline is frozen. Open a change to revise a material or quantity.',
                    )}
                  </p>
                )}
                {data.changes.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setReview(c.id);
                      setImpact(false);
                      setNotice('');
                    }}
                  >
                    <span>
                      <small>{c.id}</small>
                      <b>{c.title}</b>
                    </span>
                    <Tag>{t(...statusNames[c.status])}</Tag>
                  </button>
                ))}
              </div>
            )}
            {tab === 'history' && (
              <div className="records">
                <h2>{t('发布记录', 'Released baselines')}</h2>
                {data.history.map((h) => (
                  <details key={h.rev}>
                    <summary>
                      REV {String(h.rev).padStart(2, '0')} · {h.note}
                    </summary>
                    {h.parts.map((p) => (
                      <p key={p.id}>
                        {p.id} · {p.material} ×{p.qty}
                      </p>
                    ))}
                  </details>
                ))}
              </div>
            )}
          </section>
        </div>
        <Notice>{notice}</Notice>
      </main>
      {editing && (
        <Dialog title={t('工程变更草稿', 'Engineering change draft')} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={save}>
            <label className="field">
              {t('变更标题', 'Change title')}
              <input
                required
                maxLength="80"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </label>
            <label className="field">
              {t('关联零件', 'Affected part')}
              <select
                value={editing.part}
                onChange={(e) => {
                  const p = data.parts.find((p) => p.id === e.target.value);
                  setEditing({ ...editing, part: p.id, material: p.material, qty: p.qty });
                }}
              >
                {data.parts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {t(p.zh, p.en)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              {t('新材料', 'Proposed material')}
              <input
                required
                value={editing.material}
                onChange={(e) => setEditing({ ...editing, material: e.target.value })}
              />
            </label>
            <label className="field">
              {t('用量', 'Quantity')}
              <input
                type="number"
                min="1"
                max="999"
                required
                value={editing.qty}
                onChange={(e) => setEditing({ ...editing, qty: e.target.value })}
              />
            </label>
            <label className="field">
              {t('变更理由', 'Rationale')}
              <textarea
                required
                rows="2"
                value={editing.reason}
                onChange={(e) => setEditing({ ...editing, reason: e.target.value })}
              />
            </label>
            <Notice>{notice}</Notice>
            <Button primary type="submit">
              {t('保存草稿', 'Save draft')}
            </Button>
          </form>
        </Dialog>
      )}
      {change && (
        <Dialog title={change.id + ' · ' + change.title} onClose={() => setReview(null)}>
          <div className="stack">
            <div className="bar">
              <Tag>{t(...statusNames[change.status])}</Tag>
              <span className="mono">
                {change.part} · REV {change.base}
              </span>
            </div>
            <p>{change.reason}</p>
            <div className="diff">
              <span>
                {change.previous.material} ×{change.previous.qty}
              </span>
              <ArrowRight size={16} />
              <b>
                {change.material} ×{change.qty}
              </b>
            </div>
            <Button icon={ScanSearch} aria-expanded={impact} onClick={() => setImpact(!impact)}>
              {t('分析变更影响', 'Analyze impact')}
            </Button>
            {impact && (
              <div className="impact">
                <p>
                  {t(
                    '涉及采购清单、装配图与来料检验。',
                    'Affects procurement, assembly drawing and incoming inspection.',
                  )}
                </p>
                <p>
                  {change.previous.material !== change.material
                    ? t(
                        '材料已变更，需复核供应商与表面处理。',
                        'Material changed. Requalify the supplier and finish.',
                      )
                    : t('材料相同，复核工位备料数量。', 'Material unchanged. Review kitting quantities.')}
                </p>
                {change.previous.qty !== change.qty && (
                  <p>
                    {t('每 100 套物料数量变化 ', 'Unit delta per 100 assemblies: ')}
                    {(change.qty - change.previous.qty) * 100}
                  </p>
                )}
              </div>
            )}
            <div className="actions">
              {change.status === 'draft' && (
                <>
                  <Button onClick={() => edit(change)}>{t('编辑', 'Edit')}</Button>
                  <Button primary icon={Send} onClick={() => transition('review')}>
                    {t('提交评审', 'Submit for review')}
                  </Button>
                </>
              )}
              {change.status === 'review' && (
                <>
                  <Button icon={RotateCcw} onClick={() => transition('draft')}>
                    {t('退回草稿', 'Return to draft')}
                  </Button>
                  <Button primary icon={Check} onClick={() => transition('released')}>
                    {t('批准并发布', 'Approve & release')}
                  </Button>
                </>
              )}
            </div>
            <Notice>{notice}</Notice>
          </div>
        </Dialog>
      )}
    </div>
  );
}
mount(App);
