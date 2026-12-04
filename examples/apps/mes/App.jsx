import React, { useState } from 'react';
import {
  Factory,
  LayoutDashboard,
  ClipboardList,
  ShieldAlert,
  ChartNoAxesCombined,
  ArrowUpRight,
  Activity,
  Layers3,
  ScanLine,
  Play,
  Pause,
  CheckCheck,
  ClipboardCheck,
  TriangleAlert,
  History,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { mount, useText, useStored, Button, Brand, Dialog, Tag, Notice } from '@shared/ui.jsx';
import { orders, states, eventNames } from './orders';
import './style.css';

const time = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function App() {
  const t = useText();
  const [work, setWork] = useStored('mes.orders', orders);
  const [view, setView] = useState('floor'),
    [line, setLine] = useState('all'),
    [filter, setFilter] = useState('all'),
    [search, setSearch] = useState('');
  const [inspect, setInspect] = useState(null),
    [form, setForm] = useState(null),
    [error, setError] = useState(''),
    [recommend, setRecommend] = useState(false),
    [notice, setNotice] = useState('');
  const rows = work.filter((o) => line === 'all' || o.line === line);
  const selected = work.find((o) => o.id === inspect);
  const summary = rows.reduce(
    (s, o) => ({ good: s.good + o.good, reject: s.reject + o.reject, plan: s.plan + o.plan }),
    { good: 0, reject: 0, plan: 0 },
  );
  const yieldPct =
    summary.good + summary.reject
      ? Math.round((1000 * summary.good) / (summary.good + summary.reject)) / 10
      : 0;
  const holds = rows.filter((o) => o.status === 'hold');
  const visible = rows.filter(
    (o) =>
      (view !== 'quality' || o.status === 'hold') &&
      (filter === 'all' || o.status === filter) &&
      [o.id, o.part, t(...o.name)].join(' ').toLowerCase().includes(search.toLowerCase()),
  );
  const nav = [
    ['floor', LayoutDashboard, '生产现场', 'Shop floor'],
    ['orders', ClipboardList, '工单', 'Work orders'],
    ['quality', ShieldAlert, '质量处置', 'Quality'],
    ['log', History, '班组日志', 'Shift log'],
  ];
  function open(o) {
    setInspect(o.id);
    setRecommend(false);
    setForm(null);
    setError('');
  }
  function go(id) {
    setView(id);
    setFilter('all');
    setSearch('');
  }
  function apply(kind, patch, note) {
    setWork((all) =>
      all.map((o) =>
        o.id !== inspect ? o : { ...o, ...patch, events: [...o.events, { kind, time: time(), note }] },
      ),
    );
    setForm(null);
    setError('');
    setRecommend(false);
    setNotice(t('已更新工单 ', 'Updated ') + inspect);
  }
  function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const o = selected;
    if (form === 'report') {
      const good = Number(data.get('good')),
        reject = Number(data.get('reject')),
        remaining = o.plan - o.good - o.reject;
      if (
        !Number.isInteger(good) ||
        !Number.isInteger(reject) ||
        good < 0 ||
        reject < 0 ||
        good + reject === 0 ||
        good + reject > remaining
      ) {
        setError(
          t(
            '合格与不良数量之和须为正整数，且不能超过剩余数量。',
            'Enter whole units within the remaining batch quantity.',
          ),
        );
        return;
      }
      const done = good + reject === remaining;
      apply(
        done ? 'done' : 'report',
        { good: o.good + good, reject: o.reject + reject, status: done ? 'done' : 'running' },
        'OK +' + good + ' / NG +' + reject + (data.get('note') ? ' · ' + data.get('note') : ''),
      );
    } else if (form === 'hold') {
      apply('hold', { status: 'hold', issue: data.get('reason') }, String(data.get('note')).trim());
    } else if (form === 'release') {
      apply('release', { status: 'running', issue: null }, String(data.get('note')).trim());
    }
  }
  const issueText = (issue) =>
    issue === 'gauge'
      ? t('直径超出公差', 'Diameter outside tolerance')
      : issue === 'material'
        ? t('物料批号待核对', 'Material lot mismatch')
        : t('设备点检异常', 'Equipment inspection failed');
  function events(o) {
    return o.events.map((e, i) => (
      <li key={o.id + i}>
        <time>{e.time}</time>
        <b>{t(...eventNames[e.kind])}</b>
        <span>{e.note}</span>
      </li>
    ));
  }
  return (
    <div className="linework">
      <aside className="line-rail">
        <Brand icon={Factory}>Linework</Brand>
        <div className="line-context">
          PLANT 04 <i /> SUZHOU
        </div>
        <nav aria-label={t('生产导航', 'Production navigation')}>
          {nav.map(([id, Icon, z, e]) => (
            <button className="nav-item" key={id} aria-current={view === id} onClick={() => go(id)}>
              <Icon size={17} />
              <span>{t(z, e)}</span>
            </button>
          ))}
        </nav>
        <div className="line-worker">
          <i /> {t('早班 · 值班长', 'Shift A · Supervisor')}
        </div>
      </aside>
      <main className="line-main">
        <header className="bar">
          <span className="machine-label">OPERATIONS / 04</span>
          <label className="inline">
            <SlidersHorizontal size={14} />
            <select
              aria-label={t('产线筛选', 'Filter line')}
              value={line}
              onChange={(e) => setLine(e.target.value)}
            >
              <option value="all">{t('全部产线', 'All lines')}</option>
              {['A', 'B'].map((v) => (
                <option key={v} value={v}>
                  {t('产线 ', 'Line ') + v}
                </option>
              ))}
            </select>
          </label>
        </header>
        <div className="line-title">
          <h1>{t(...nav.find((n) => n[0] === view).slice(2))}</h1>
          <p>
            {t('精密加工车间', 'Precision machining')} <span>/</span> 08:00–16:00
          </p>
        </div>
        {view === 'floor' && (
          <>
            <div className="kpi-row">
              {[
                [Layers3, t('合格产出', 'Good units'), summary.good, ' / ' + summary.plan],
                [ChartNoAxesCombined, t('直通良率', 'First-pass yield'), yieldPct, ' %'],
                [ShieldAlert, t('隔离工单', 'Quality holds'), holds.length, t(' 单', ' orders')],
              ].map(([Icon, label, n, unit]) => (
                <div className="kpi icen-stat" key={label}>
                  <p>
                    <Icon size={16} />
                    {label}
                  </p>
                  <strong>
                    {n}
                    <small>{unit}</small>
                  </strong>
                </div>
              ))}
            </div>
            <div className="line-cells">
              {['A', 'B']
                .filter((v) => line === 'all' || line === v)
                .map((v) => {
                  const list = rows.filter((o) => o.line === v);
                  const job = list.find((o) => ['running', 'hold'].includes(o.status));
                  return (
                    <button
                      data-icen-flavor-surface="trim"
                      key={v}
                      className={'line-cell ' + (job?.status === 'hold' ? 'cell-hold' : '')}
                      onClick={() => (job ? open(job) : (setLine(v), go('orders')))}
                    >
                      <div>
                        <span className="mono">CELL / 0{v === 'A' ? 1 : 2}</span>
                        <h3>
                          {t('加工线 ', 'Machining line ')}
                          {v}
                        </h3>
                      </div>
                      <div className="cell-path" aria-hidden="true">
                        {[1, 2, 3, 4].map((n) => (
                          <i key={n} />
                        ))}
                      </div>
                      <span>{job ? job.id + ' · ' + t(...states[job.status]) : t('空闲', 'Idle')}</span>
                    </button>
                  );
                })}
            </div>
          </>
        )}
        {view === 'quality' && !holds.length && (
          <p className="empty">{t('当前产线没有隔离工单。', 'No held orders on this line.')}</p>
        )}
        {view === 'log' ? (
          <section className="log-panel">
            {rows
              .filter((o) => o.events.length)
              .map((o) => (
                <article key={o.id}>
                  <button onClick={() => open(o)}>
                    {o.id} <ArrowUpRight size={15} />
                  </button>
                  <ol className="event-list">{events(o)}</ol>
                </article>
              ))}
          </section>
        ) : (
          <section className="order-panel">
            <div className="order-tools">
              <h2>
                {view === 'quality'
                  ? t('等待处置', 'Awaiting disposition')
                  : t('生产工单', 'Production orders')}
              </h2>
              <div className="actions">
                <input
                  aria-label={t('查找工单', 'Find order')}
                  placeholder={t('工单号 / 零件', 'Order / part')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {view !== 'quality' && (
                  <select
                    aria-label={t('工单状态', 'Order status')}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="all">{t('全部状态', 'All statuses')}</option>
                    {Object.entries(states).map(([k, v]) => (
                      <option key={k} value={k}>
                        {t(...v)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            <div className="table-scroll">
              <table className="icen-table">
                <thead>
                  <tr>
                    {[
                      t('工单 / 零件', 'Order / part'),
                      t('产线', 'Line'),
                      t('产出 / 计划', 'Output / plan'),
                      t('状态', 'State'),
                    ].map((v) => (
                      <th key={v}>{v}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <button onClick={() => open(o)}>
                          {o.id}
                          <ArrowUpRight size={13} />
                        </button>
                        <small>{t(...o.name)}</small>
                      </td>
                      <td className="mono">{o.line}</td>
                      <td>
                        {o.good} / {o.plan}
                        <progress value={o.good + o.reject} max={o.plan} aria-label={o.id} />
                      </td>
                      <td>
                        <Tag tone={o.status === 'hold' ? 'warn' : o.status === 'running' ? 'good' : ''}>
                          {t(...states[o.status])}
                        </Tag>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!visible.length && <p className="empty">{t('没有匹配的工单。', 'No matching orders.')}</p>}
          </section>
        )}
        <Notice>{notice}</Notice>
      </main>
      {selected && (
        <Dialog title={selected.id + ' · ' + t(...selected.name)} onClose={() => setInspect(null)}>
          <div className="stack">
            <div className="bar">
              <span className="mono">
                {selected.part} / {selected.owner}
              </span>
              <Tag tone={selected.status === 'hold' ? 'warn' : 'good'}>{t(...states[selected.status])}</Tag>
            </div>
            <p>
              {t('合格', 'Good')} <b>{selected.good}</b> · {t('不良', 'Rejected')} <b>{selected.reject}</b> ·{' '}
              {t('计划', 'Plan')} <b>{selected.plan}</b>
            </p>
            {selected.status === 'hold' && (
              <div className="hold-box">
                <strong>
                  <TriangleAlert size={16} /> {issueText(selected.issue)}
                </strong>
                <Button icon={ScanLine} onClick={() => setRecommend(!recommend)}>
                  {t('查看辅助研判', 'Review suggested checks')}
                </Button>
                {recommend && (
                  <p>
                    {selected.issue === 'gauge'
                      ? t(
                          '核对 G-04 校准记录，隔离可疑轴套，复测三个样本并记录尺寸。',
                          'Check G-04 calibration, isolate suspect bushings and remeasure three samples.',
                        )
                      : selected.issue === 'material'
                        ? t(
                            '比对来料标签与领料单，记录批次后复检。',
                            'Compare the incoming label with the picking slip and verify the lot.',
                          )
                        : t(
                            '完成停机点检并记录维修确认号。',
                            'Inspect the stopped equipment and record its maintenance sign-off.',
                          )}
                  </p>
                )}
              </div>
            )}
            {!form && (
              <div className="actions">
                {selected.status === 'queued' && (
                  <Button
                    primary
                    icon={Play}
                    onClick={() => apply('start', { status: 'running' }, selected.owner)}
                  >
                    {t('开工', 'Start order')}
                  </Button>
                )}
                {selected.status === 'running' && (
                  <>
                    <Button primary icon={Plus} onClick={() => setForm('report')}>
                      {t('生产报工', 'Report output')}
                    </Button>
                    <Button icon={Pause} onClick={() => setForm('hold')}>
                      {t('隔离批次', 'Hold batch')}
                    </Button>
                  </>
                )}
                {selected.status === 'hold' && (
                  <Button primary icon={CheckCheck} onClick={() => setForm('release')}>
                    {t('复检放行', 'Release after inspection')}
                  </Button>
                )}
              </div>
            )}
            {form && (
              <form className="stack work-form" onSubmit={submit}>
                {form === 'report' && (
                  <div className="qty-inputs">
                    {[
                      ['good', '合格数量', 'Good units'],
                      ['reject', '不良数量', 'Rejected units'],
                    ].map(([n, z, e]) => (
                      <label className="field" key={n}>
                        {t(z, e)}
                        <input
                          name={n}
                          type="number"
                          min="0"
                          max={selected.plan - selected.good - selected.reject}
                          step="1"
                          required
                          defaultValue={n === 'good' ? '1' : '0'}
                        />
                      </label>
                    ))}
                  </div>
                )}
                {form === 'hold' && (
                  <label className="field">
                    {t('隔离原因', 'Hold reason')}
                    <select name="reason">
                      {['gauge', 'material', 'device'].map((v) => (
                        <option key={v} value={v}>
                          {issueText(v)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="field">
                  {form === 'release' ? t('复检依据', 'Inspection evidence') : t('记录', 'Operator note')}
                  <input
                    name="note"
                    required={form !== 'report'}
                    pattern={form === 'report' ? undefined : '.*\\S.*'}
                  />
                </label>
                {error && <p role="alert">{error}</p>}
                <div className="actions">
                  <Button primary type="submit" icon={ClipboardCheck}>
                    {t('确认记录', 'Confirm entry')}
                  </Button>
                  <Button
                    onClick={() => {
                      setForm(null);
                      setError('');
                    }}
                  >
                    {t('取消', 'Cancel')}
                  </Button>
                </div>
              </form>
            )}
            <h3>{t('批次追溯', 'Batch trace')}</h3>
            <ol className="event-list">{events(selected)}</ol>
            {!selected.events.length && (
              <p className="muted">{t('等待首个工序开始。', 'Awaiting first operation.')}</p>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
mount(App);
