/*
 * @icen.ai/ui — Behavior: events（统一事件体系：手势 × 协议 × 策略 三层）
 *
 * 顶层设计（全库事件心智模型，一次学习处处可用）：
 *
 *   1. 手势层 Gesture —— 通用指针/键盘手势的归一化：
 *      任意容器挂 data-icen-gestures="click dblclick contextmenu longpress text-select swipe"
 *      （空格分隔）即开通对应 icen: 事件；组件内建领域事件（icen:chart-* / icen:ai-* /
 *      icen:tab-change…）不变，两者互补。click 与 dblclick 同开时单击延迟 220ms 派发
 *      （双击到达即取消单击）。
 *      位移守卫：按下→松开位移 >5px 视为拖拽/划词，不派 click/dblclick；longpress 派发后
 *      尾随的松开单击也抑制。
 *      拖拽不在此层：文件拖放走 upload，排序/分割走各自组件，原生 HTML5 DnD 自行接线。
 *
 *      swipe（滑动手势，data-icen-gestures~="swipe"）：pointerdown→pointerup 位移 ≥48px
 *      且主轴明确（|dx|/|dy| 大者为主轴，次轴位移 < 主轴 1/2）派 icen:swipe-left/right/icen-up/icen-down，
 *      detail = 手势包络 + { dx, dy }。pointermove 期判定垂直滚动脉络（次轴/y 先行领先 12px）
 *      则抬手不派横向滑动；全程不 preventDefault（被动监听纪律）——滚动不被吞，
 *      只在抬手时判定派发；pointercancel 中止。click 消歧沿用现有 >5px 纪律。
 *      swipe 只有事件语义：策略层不收（无全站默认行为需求）。
 *
 *   2. 协议层 Protocol —— 全部 CustomEvent：bubbles + composed + cancelable。
 *      手势事件 detail 统一包络 IcenGestureDetail；领域事件 detail 契约登记在 IcenEventMap
 *      （onIcen 与 emitIcen 双侧共享同一张表，拼错事件名或 detail 结构不符都会被编译器拦下）。
 *      广播事件（如 icen:ai-done / icen:ai-usage，自 document 派发的全局生命周期通知）
 *      传播路径只经 [document, window]：只有全局形态能收到，within 为 Element 时收不到
 *      （不经过元素子树），要收广播请用全局形态；选择器委托形态不适用。
 *
 *   3. 策略层 Policy —— setEventPolicy(type, fn | null) 给手势事件注册全站默认行为：
 *      事件未被 preventDefault 时触发策略。用户在一处即可赋予/覆盖/禁用全站默认，
 *      如 setEventPolicy('icen:contextmenu', e => openMyMenu(e))。
 *      策略只作用于手势层 5 种事件（类型已收死，领域事件传不进来）；
 *      领域事件（icen:chart-* 等）由组件自带交互契约负责。
 *
 * 原生菜单抑制约定（contextmenu 特有）：有监听方 preventDefault 或存在策略时，
 * 压掉浏览器原生右键菜单；两者皆无则原生菜单照常出现（不打扰默认行为）。
 *
 * SSR 下全部 no-op；initGestures 幂等，返回销毁函数（摘除 document 级委托，可重新 init）。
 */

import type { ChartEventDetail } from './charts'; /* guard:allow-beta-type IcenEventMap 中央登记需要 detail 类型；纯类型引用，运行期擦除 */
import type { AiUsage } from './ai-core'; /* guard:allow-beta-type 同上：icen:ai-usage detail */
import type { AiDoneEventDetail } from './ai-provider'; /* guard:allow-beta-type 同上：icen:ai-done detail */
import type { AiComposerRefSource } from './ai-composer'; /* guard:allow-beta-type 同上：icen:ai-attach detail */
import type { MentionEntity, MentionValue } from './mentions';
import type { /* guard:allow-beta-type 同上：icen:kb-* 全族 detail（纯类型，运行期擦除） */
  KbAccessRequest, KbAclDecision, KbAclEntry, KbAuditChannel, KbCitation, KbChainStep, KbCheckpointScope,
  KbFilterNode, KbHygieneIssue, KbIdentity, KbRetrievalQuery, KbRole, KbSegmentConfig, KbSandboxMessage,
} from './kb-core';

export interface IcenGestureDetail {
  /** 手势命中源：最近的 [data-icen-gestures] 宿主 */
  source: HTMLElement;
  /** 原始 DOM 事件（click / contextmenu / pointerdown / mouseup…） */
  originalEvent: Event;
  /** 视口坐标（指针手势） */
  x: number;
  y: number;
  /** 划词文本（仅 icen:text-select） */
  text?: string;
}

export type IcenPolicy = (e: CustomEvent<IcenGestureDetail>) => void;

/** 手势层事件名（策略层只认这五种，编译期收死）。 */
export type IcenGestureEvent =
  | 'icen:click'
  | 'icen:dblclick'
  | 'icen:contextmenu'
  | 'icen:longpress'
  | 'icen:text-select';

/** 滑动手势事件名（策略层不收——swipe 只有事件语义，无全站默认行为需求）。 */
export type IcenSwipeEvent =
  | 'icen:swipe-left'
  | 'icen:swipe-right'
  | 'icen:swipe-up'
  | 'icen:swipe-down';

/* ── 协议层绑定：全库事件一个入口 ── */

/**
 * 全库事件注册表：事件名 → detail 契约。onIcen 推断、emitIcen 校验，双侧同表。
 * 新增事件必须在此登记（模板签名兜底只留给宿主自定义事件）。
 */
export interface IcenEventMap {
  /* 手势层（本模块） */
  'icen:click': IcenGestureDetail;
  'icen:dblclick': IcenGestureDetail;
  'icen:contextmenu': IcenGestureDetail;
  'icen:longpress': IcenGestureDetail;
  'icen:text-select': IcenGestureDetail;
  /* 滑动手势（data-icen-gestures="swipe" 开通；detail = 手势包络 + 位移） */
  'icen:swipe-left': IcenGestureDetail & { dx: number; dy: number };
  'icen:swipe-right': IcenGestureDetail & { dx: number; dy: number };
  'icen:swipe-up': IcenGestureDetail & { dx: number; dy: number };
  'icen:swipe-down': IcenGestureDetail & { dx: number; dy: number };

  /* 本地化（i18n.ts：setIcenLocale 合并后派发，组件可据此重渲染） */
  'icen:locale-change': { changed: string[] };

  /* 图表（charts.ts） */
  'icen:chart-hover': ChartEventDetail;
  'icen:chart-click': ChartEventDetail;
  'icen:chart-dblclick': ChartEventDetail;
  'icen:chart-contextmenu': ChartEventDetail;
  'icen:chart-legend-toggle': { key: string; seriesIndex: number; hidden: boolean };
  'icen:chart-legend-visibility': { visible: boolean };
  /** 缩放/刷选（renderChart spec.zoom）：类目索引区间 [from, to]（含端点） */
  'icen:chart-zoom': { chart: string; from: number; to: number };

  /* 基础交互 */
  'icen:tab-change': { tab: HTMLElement | null; panel: HTMLElement | null; index: number };
  'icen:tags-change': { tags: string[] };
  'icen:otp-complete': { code: string };
  'icen:slider-input': { value?: number; lo?: number; hi?: number };
  'icen:slider-change': { value?: number; lo?: number; hi?: number };
  'icen:switch-change': { el: HTMLElement; checked: boolean };
  'icen:check-change': { el: HTMLElement; checked: boolean | 'mixed' };
  'icen:stepper-change': { el: HTMLElement; value: number; delta: number };
  'icen:segmented-change': { el: HTMLElement; value: string; index: number };
  'icen:step-change': { step: HTMLElement; index: number };
  'icen:rating-change': { el: HTMLElement; value: number };
  'icen:page-change': { page: number };
  'icen:sort-change': { th: HTMLElement; key: string; dir: 'asc' | 'desc' | null };
  'icen:nav-select': { item: HTMLElement; index: number };
  'icen:sidebar-toggle': { group: HTMLElement; open: boolean };
  'icen:sidebar-collapse': { collapsed: boolean };
  'icen:split-change': { value: number };
  'icen:copy-success': { text: string };
  'icen:copy-error': { text: string; reason: string };
  'icen:code-block-toggle': { el: HTMLElement; action: 'num' | 'wrap' | 'fold'; value: boolean };
  'icen:back-top': Record<string, never>;

  /* 浮层与菜单 */
  'icen:modal-open': { id: string };
  'icen:modal-close': { id: string };
  'icen:command-palette-open': Record<string, never>;
  'icen:command-palette-close': Record<string, never>;
  'icen:menu-select': { source: HTMLElement; item: HTMLElement; value: string; label: string };

  /* 选择类 */
  'icen:select-change': { value: string; values: string[]; label: string };
  'icen:date-change': { value: string; date: Date | null };

  /* 结构化交互 */
  'icen:panel-toggle': { panel: HTMLElement; expanded: boolean };
  'icen:accordion-toggle': { item: HTMLElement; index: number; open: boolean };
  'icen:tree-select': { node: HTMLElement };
  'icen:tree-toggle': { node: HTMLElement; open: boolean };
  'icen:carousel-change': { index: number; count: number };
  'icen:theme-change': { preset: string; dark: boolean; style: string };
  'icen:flavor-change': { flavor: string; strength: number; finish?: string; mix?: number };

  /* 数据表（datatable.ts；与 handle 回调双通道） */
  'icen:table-sort-change': { key: string; dir: 'asc' | 'desc' };
  'icen:table-page-change': { page: number; pageSize: number };
  'icen:table-page-size-change': { pageSize: number };
  'icen:table-filter-change': { key: string; values: string[] };
  'icen:table-search-change': { query: string };
  'icen:table-selection-change': { selected: unknown[] };
  'icen:table-row-click': { row: unknown; index: number };
  'icen:table-row-toggle': { row: unknown; index: number; expanded: boolean };
  'icen:table-columns-change': { hidden: string[] };
  'icen:table-export': { count: number };
  /** 单元格编辑提交（editable 列；宿主应用数据后调 handle.updateCell 或 setData） */
  'icen:table-cell-edit': { rowKey: string; field: string; value: unknown; row: unknown };
  /** 列拖拽重排完成 */
  'icen:table-column-reorder': { key: string; fromIndex: number; toIndex: number };
  /** 分组行展开/折叠 */
  'icen:table-group-toggle': { key: string; collapsed: boolean };
  /** 列宽拖拽完成（拖动过程中不派发，防事件洪泛） */
  'icen:table-column-resize': { key: string; width: string };

  /* 表单校验（form-validate.ts；与 handle 回调双通道） */
  'icen:form-field-validate': { name: string; valid: boolean; message?: string };
  'icen:form-valid': { names: string[] };
  'icen:form-invalid': { errors: Record<string, string>; first: string | null };

  /* 级联/树选择/提及/自动补全（cascader.ts / tree-select.ts / mentions.ts / autocomplete.ts） */
  'icen:cascader-change': { value: string[]; path: string[] };
  'icen:tree-select-change': { value: string[]; labels: string[] };
  'icen:mention-select': { item: MentionEntity<unknown>; query: string };
  'icen:mention-change': { value: MentionValue<unknown>[]; text: string; mentions: MentionEntity<unknown>[] };
  'icen:autocomplete-select': { value: string; label: string };
  'icen:autocomplete-change': { value: string };
  /* 上传（upload.ts） */
  'icen:upload': { files: File[] };
  'icen:upload-error': { file: File | null; reason: string };
  'icen:upload-remove': { file: File };

  /* AI 族 */
  'icen:ai-toggle': { el: HTMLElement; open: boolean };
  'icen:ai-copy': { el: HTMLElement };
  'icen:ai-retry': { el: HTMLElement };
  'icen:ai-approve': { id: string; kind: string };
  'icen:ai-reject': { id: string; kind: string };
  'icen:ai-diff-accept': { path: string };
  'icen:ai-diff-reject': { path: string };
  'icen:ai-send': { text: string; refs?: AiComposerRefSource[]; files?: File[] };
  'icen:ai-stop': Record<string, never>;
  'icen:ai-queue': { text: string; refs?: AiComposerRefSource[]; files?: File[] };
  'icen:ai-dequeue': { index: number };
  'icen:ai-attach': { files: File[] };
  'icen:ai-attachment-remove': { file: File; files: File[] };
  'icen:ai-model-change': { provider: string; model: string; label: string; context?: number };
  'icen:ai-command': { name: string; args: string };
  'icen:ai-ref': { action: 'add' | 'remove'; ref: AiComposerRefSource };
  'icen:ai-todo-toggle': { index: number; status: string };
  'icen:ai-audit-clear': Record<string, never>;
  'icen:ai-context-open': Record<string, never>;
  'icen:ai-context-close': Record<string, never>;
  'icen:ai-tool-call': { name: string; input: unknown; el: HTMLElement };
  'icen:ai-tool-result': { name: string; ok: boolean; el: HTMLElement; error?: string; count: number };
  'icen:ai-tool-evict': { name: string; el: HTMLElement };
  /** 工具审批（requiresApproval 的工具在挂载卡上等待宿主裁决；approve 才执行 run） */
  'icen:ai-tool-approve': { name: string; input: Record<string, unknown>; el: HTMLElement };
  'icen:ai-tool-reject': { name: string; input: Record<string, unknown>; el: HTMLElement };
  /* 广播（ai-provider 从 document 派发的全局生命周期，见文件头「广播事件」） */
  'icen:ai-usage': AiUsage;
  'icen:ai-done': AiDoneEventDetail;

  /* AI 族扩展（ai-threads / ai-feedback / ai-branch，见 docs/spec/kb-family.md §5.27） */
  'icen:ai-thread-select': { key: string };
  'icen:ai-thread-action': { action: 'rename' | 'pin' | 'archive' | 'delete' | 'move'; key: string };
  'icen:ai-feedback': { value: 1 | -1 | 0; reason?: string; el?: HTMLElement };
  'icen:ai-branch-change': { index: number; count: number };

  /* 知识库族（kb-*；契约源 docs/spec/kb-family.md §5–6，类型自 kb-core） */
  'icen:kb-citation-open': { citation: KbCitation };
  'icen:kb-source-open': { source: KbCitation };
  'icen:kb-passage-jump': { citation: KbCitation };
  'icen:kb-passage-close': Record<string, never>;
  'icen:kb-pipeline-toggle': { el: HTMLElement; open: boolean };
  'icen:kb-pipeline-rerun': { documentId: string };
  'icen:kb-chunk-toggle': { chunkId: string; available: boolean };
  'icen:kb-chunk-edit': { chunkId: string };
  'icen:kb-chunk-remove': { chunkId: string };
  'icen:kb-chunk-add': { documentId: string };
  'icen:kb-chunk-search': { mode: 'text' | 'vector'; query: string };
  'icen:kb-segment-change': { config: KbSegmentConfig };
  'icen:kb-connector-sync': { connectorId: string };
  'icen:kb-connector-reauth': { connectorId: string };
  'icen:kb-connector-schedule': { connectorId: string; schedule: string };
  'icen:kb-metadata-change': { action: 'define' | 'bind' | 'remove'; key: string };
  'icen:kb-qa-change': { op: 'add' | 'edit' | 'remove'; index: number };
  'icen:kb-qa-import': { source: string };
  'icen:kb-retrieval-run': { query: KbRetrievalQuery };
  'icen:kb-filter-change': { node: KbFilterNode | null; valid: boolean };
  'icen:kb-rerank-toggle': { enabled: boolean; model?: string };
  'icen:kb-hittest-add': { question: string };
  'icen:kb-hittest-run': Record<string, never>;
  'icen:kb-sql-edit': { sql: string };
  'icen:kb-sql-rerun': { sql: string };
  'icen:kb-clarify-answer': { id?: string; value: string; label: string };
  'icen:kb-verified-open': { assetId: string };
  'icen:kb-explain-toggle': { el: HTMLElement; open: boolean };
  'icen:kb-trace-select': { spanId: string };
  'icen:kb-trace-toggle': { spanId: string; open: boolean };
  'icen:kb-review-assign': { taskId: string; assignee: string };
  'icen:kb-review-score': { taskId: string; name: string; value: string | number };
  'icen:kb-review-submit': { taskId: string };
  'icen:kb-gap-action': { query: string; action: 'create-doc' | 'add-synonym' };
  'icen:kb-eval-compare': { runA: string; runB: string };
  'icen:kb-canvas-ai': { instruction: string; selection?: { text: string } };
  'icen:kb-canvas-version': { versionId: string };
  'icen:kb-checkpoint-restore': { checkpointId: string; scope: KbCheckpointScope };
  'icen:kb-sandbox-message': { channel: 'in' | 'out'; payload: KbSandboxMessage };
  'icen:kb-chain-step': { index: number; step: KbChainStep };
  /* 权限域 kb-perm（spec §9.7） */
  'icen:kb-acl-grant': {};
  'icen:kb-acl-remove': { subject: KbAclEntry['subject'] };
  'icen:kb-acl-inherit': { action: 'break' | 'restore' };
  'icen:kb-whocan-check': { identity: KbIdentity; decision: KbAclDecision };
  'icen:kb-access-request': { request: KbAccessRequest };
  'icen:kb-access-decide': { id: string; decision: 'approve' | 'deny'; role?: KbRole };
  'icen:kb-access-expire': { id: string };
  'icen:kb-audit-filter': { channel: KbAuditChannel | 'all' };
  'icen:kb-audit-export': { channel: KbAuditChannel | 'all' };
  'icen:kb-hygiene-action': { issue: KbHygieneIssue };
  'icen:kb-visibility-identity': { identity: KbIdentity };
  'icen:kb-visibility-layer': { layer: 'pre' | 'post' | 'none' };

  /* 宿主自定义事件兜底 */
  [key: `icen:${string}`]: unknown;
}

export interface IcenListenOptions {
  /** 只监听该子树内冒泡上来的事件（组件实例级绑定）。
   *  广播事件（自 document 派发）不经过元素子树：within 为 Element 时收不到，要收广播请用全局形态 */
  within?: Element | Document;
  /** AbortSignal：abort 即解绑（React useEffect 清理 / 批量卸载场景） */
  signal?: AbortSignal;
  /** 只触发一次（触发后自动解绑） */
  once?: boolean;
}

/**
 * 统一绑定器（全库事件一个入口）：
 *   onIcen('icen:tab-change', (e) => e.detail.index)                       全局
 *   onIcen('icen:chart-click', '.icen-chart', (e) => …)                          选择器委托
 *   onIcen('icen:upload', (e) => …, { within: formEl })                     子树限定
 *   onIcen('icen:ai-done', (e) => …, { signal: ctrl.signal })               广播 + 信号解绑
 * 返回解绑函数 —— React useEffect / Vue onUnmounted 直接 return。
 */
export function onIcen<K extends keyof IcenEventMap>(
  type: K,
  handler: (e: CustomEvent<IcenEventMap[K]>) => void,
  opts?: IcenListenOptions,
): () => void;
export function onIcen<K extends keyof IcenEventMap>(
  type: K,
  selector: string,
  handler: (e: CustomEvent<IcenEventMap[K]>) => void,
  opts?: IcenListenOptions,
): () => void;
export function onIcen(
  type: string,
  a: ((e: CustomEvent) => void) | string,
  b?: ((e: CustomEvent) => void) | IcenListenOptions,
  c?: IcenListenOptions,
): () => void {
  if (typeof document === 'undefined') return () => {};
  const selector = typeof a === 'string' ? a : null;
  const handler = (selector ? b : a) as (e: CustomEvent) => void;
  const opts = (selector ? c : b) as IcenListenOptions | undefined;
  const within = opts?.within ?? document;
  const once = opts?.once === true;
  let off: () => void = () => {};
  const fn = (e: Event): void => {
    /* 广播事件（target 非 Element，如自 document 派发的 icen:ai-done）传播路径只经
       [document, window]：只有全局形态（within 缺省 = document）能收到；within 为 Element
       时监听器不在传播路径上收不到；选择器委托无 DOM 源可匹配，不适用。 */
    const broadcast = !(e.target instanceof Element);
    if (selector) {
      if (broadcast) return;
      const detail = (e as CustomEvent).detail as { source?: unknown } | undefined;
      /* 手势事件的 target 可能是 [data-icen-gestures] 宿主内的深层子节点，委托匹配以
         detail.source 宿主为准，否则选择器永远匹配不到深子节点命中的手势 */
      const src = detail?.source instanceof Element ? detail.source : e.target;
      if (!(src instanceof Element) || !src.closest(selector)) return;
    }
    handler(e as CustomEvent);
    if (once) off();
  };
  within.addEventListener(type, fn);
  off = (): void => {
    within.removeEventListener(type, fn);
    opts?.signal?.removeEventListener('abort', off);
  };
  if (opts?.signal) {
    if (opts.signal.aborted) { off(); return () => {}; }
    opts.signal.addEventListener('abort', off, { once: true });
  }
  return off;
}

/**
 * 全库唯一派生口：bubbles + composed + cancelable。返回 false = 被消费方 preventDefault。
 * 组件作者派发领域事件一律走这里（不要裸写 new CustomEvent）；detail 契约见 IcenEventMap。
 * 从 document 派发 = 全局广播（传播只经 [document, window]，仅 onIcen 全局形态可收；
 * within 为 Element 收不到，要收广播请用全局形态）。
 */
export function emitIcen<K extends keyof IcenEventMap>(
  source: Element | Document,
  type: K,
  detail: IcenEventMap[K],
): boolean {
  return source.dispatchEvent(
    new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable: true }),
  );
}

const policies = new Map<IcenGestureEvent, IcenPolicy>();

/** 注册/覆盖某手势事件的全站默认行为；传 null 移除（= 禁用该默认）。
 *  只接受手势层五种事件——领域事件的默认行为归组件交互契约，不会被静默忽略。 */
export function setEventPolicy(type: IcenGestureEvent, policy: IcenPolicy | null): void {
  if (policy) policies.set(type, policy);
  else policies.delete(type);
}

/** 读取某手势事件当前注册的策略（与 setEventPolicy 对称的调试/测试读取器；未注册返回 undefined）。 */
export function getEventPolicy(type: IcenGestureEvent): IcenPolicy | undefined {
  return policies.get(type);
}

/** 清空全部策略（测试/热重载用）。 */
export function resetEventPolicies(): void {
  policies.clear();
}

/* ── 手势引擎 ── */

const LONGPRESS_MS = 520;
const LONGPRESS_MOVE = 12;
const CLICK_DELAY = 220;
const CLICK_DRAG_TOLERANCE = 5;
const SWIPE_MIN = 48;        /* 位移阈值：按下→抬起主轴位移 ≥48px 才算滑动 */
const SWIPE_AXIS_RATIO = 2;  /* 主轴明确性：次轴位移须 < 主轴 1/2 */
const SWIPE_SCROLL_HINT = 12; /* 滚动脉络提示：次轴（y）位移领先主轴达此值即判垂直滚动，抬手不派横向 */

function gestureHost(e: Event, name: string): HTMLElement | null {
  const t = e.target;
  if (!(t instanceof Element)) return null;
  return t.closest<HTMLElement>(`[data-icen-gestures~="${name}"]`);
}

function pointOf(e: Event): { x: number; y: number } {
  return e instanceof MouseEvent || (typeof PointerEvent !== 'undefined' && e instanceof PointerEvent)
    ? { x: e.clientX, y: e.clientY }
    : { x: 0, y: 0 };
}

/** 派发 →（未被拦截且有策略）→ 跑策略。返回事件对象。 */
function emit(
  host: HTMLElement,
  type: IcenGestureEvent,
  originalEvent: Event,
  text?: string,
): CustomEvent<IcenGestureDetail> {
  const { x, y } = pointOf(originalEvent);
  const detail: IcenGestureDetail = { source: host, originalEvent, x, y };
  if (text != null) detail.text = text;
  /* 需要事件对象本体（给策略与 defaultPrevented 判定），emitIcen 只返回布尔，这里自建后同协议派发 */
  const ev = new CustomEvent<IcenGestureDetail>(type, {
    detail,
    bubbles: true,
    composed: true,
    cancelable: true,
  });
  const delivered = host.dispatchEvent(ev);
  if (delivered) policies.get(type)?.(ev);
  return ev;
}

let gesturesInit = false;
let gesturesTeardown: (() => void) | null = null;

/**
 * 启动手势层（全局委托一次，幂等；重复调用安全）。
 * 返回销毁函数：摘除全部 document 级委托并复位幂等标记，销毁后可重新 init。
 */
export function initGestures(): () => void {
  if (gesturesInit || typeof document === 'undefined') return () => {};
  gesturesInit = true;

  /* click / dblclick：同开时单击延迟派发，双击到达即取消单击。
     位移守卫：按下→松开的位移超阈值视为拖拽/划词，不派单击/双击；
     长按已派 icen:longpress 时，尾随的单击也抑制（意图是长按）。 */
  let clickTimer: ReturnType<typeof setTimeout> | null = null;
  let pending: { host: HTMLElement; e: MouseEvent } | null = null;
  let downPos: { x: number; y: number } | null = null;
  let suppressTrailingClick = false;
  const cancelPendingClick = (): void => {
    if (clickTimer) clearTimeout(clickTimer);
    clickTimer = null;
    pending = null;
  };
  const onDownPos = (e: PointerEvent): void => {
    downPos = { x: e.clientX, y: e.clientY };
    suppressTrailingClick = false;
  };
  const onUpPos = (e: PointerEvent): void => {
    /* 原地松开 = 正常轻按：清掉落点。不清的话，之后键盘激活（clientX/Y 恒为 0）
       拿旧落点算距离必超阈值，icen:click 会被永久吞掉；拖拽/划词位移松开则保留落点压制尾随 click */
    if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) <= CLICK_DRAG_TOLERANCE) {
      downPos = null;
    }
  };
  /** 拖拽/划词判定：true = 这次松开不构成单击 */
  const isDragRelease = (e: MouseEvent): boolean =>
    downPos != null && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > CLICK_DRAG_TOLERANCE;
  const onClick = (e: MouseEvent): void => {
    const host = gestureHost(e, 'click');
    if (!host) return;
    if (suppressTrailingClick) { suppressTrailingClick = false; return; }
    if (isDragRelease(e)) {
      /* 一次性压制：吞掉这次尾随 click 后即清落点，避免陈旧落点连坐后续键盘/合成点击 */
      downPos = null;
      return;
    }
    if (host.matches('[data-icen-gestures~="dblclick"]')) {
      if (clickTimer) clearTimeout(clickTimer);
      pending = { host, e };
      clickTimer = setTimeout(() => {
        clickTimer = null;
        const p = pending;
        pending = null;
        if (p) emit(p.host, 'icen:click', p.e);
      }, CLICK_DELAY);
    } else {
      emit(host, 'icen:click', e);
    }
  };
  const onDblClick = (e: MouseEvent): void => {
    const host = gestureHost(e, 'dblclick');
    if (!host) return;
    cancelPendingClick();
    if (isDragRelease(e)) return;
    emit(host, 'icen:dblclick', e);
  };

  /* contextmenu：有拦截或策略时压掉原生菜单，否则原生照常 */
  const onContextMenu = (e: MouseEvent): void => {
    const host = gestureHost(e, 'contextmenu');
    if (!host) return;
    const hasPolicy = policies.has('icen:contextmenu');
    const ev = emit(host, 'icen:contextmenu', e);
    if (ev.defaultPrevented || hasPolicy) e.preventDefault();
  };

  /* longpress：pointerdown 起 520ms，位移 >12px 或抬起即取消（触屏为主） */
  let lp: { host: HTMLElement; e: PointerEvent; x: number; y: number; timer: ReturnType<typeof setTimeout> } | null = null;
  const clearLp = (): void => {
    if (lp) clearTimeout(lp.timer);
    lp = null;
  };
  const onLpDown = (e: PointerEvent): void => {
    const host = gestureHost(e, 'longpress');
    if (!host) return;
    clearLp();
    lp = {
      host,
      e,
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        const cur = lp;
        lp = null;
        if (cur) {
          suppressTrailingClick = true;   /* 长按已派发，松开的尾随单击不算 */
          emit(cur.host, 'icen:longpress', cur.e);
        }
      }, LONGPRESS_MS),
    };
  };
  const onLpMove = (e: PointerEvent): void => {
    if (!lp) return;
    if (Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > LONGPRESS_MOVE) clearLp();
  };

  /* swipe：见文件头词表。move 期只做滚动脉络判定与位移记录，不 preventDefault
     （被动纪律：原生滚动照常）；派发判定全部留到 pointerup。 */
  let sw: {
    host: HTMLElement;
    x: number;
    y: number;
    scroll: boolean;
  } | null = null;
  const clearSwipe = (): void => {
    sw = null;
  };
  const onSwipeDown = (e: PointerEvent): void => {
    const host = gestureHost(e, 'swipe');
    if (!host) return;
    sw = { host, x: e.clientX, y: e.clientY, scroll: false };
  };
  const onSwipeMove = (e: PointerEvent): void => {
    if (!sw) return;
    const adx = Math.abs(e.clientX - sw.x);
    const ady = Math.abs(e.clientY - sw.y);
    /* 垂直滚动脉络：y 位移领先 x（次轴先行）——抬手时横向滑动被抑制，纵向判定不受影响 */
    if (ady > adx && ady >= SWIPE_SCROLL_HINT) sw.scroll = true;
  };
  const onSwipeUp = (e: PointerEvent): void => {
    const cur = sw;
    sw = null;
    if (!cur) return;
    const dx = e.clientX - cur.x;
    const dy = e.clientY - cur.y;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    const main = Math.max(adx, ady);
    if (main < SWIPE_MIN) return;
    if (Math.min(adx, ady) * SWIPE_AXIS_RATIO >= main) return; /* 次轴 ≥ 主轴 1/2：主轴不明确 */
    let dir: 'left' | 'right' | 'up' | 'down';
    if (adx >= ady) dir = dx < 0 ? 'left' : 'right';
    else dir = dy < 0 ? 'up' : 'down';
    if (cur.scroll && (dir === 'left' || dir === 'right')) return;
    const { x, y } = pointOf(e);
    emitIcen(cur.host, `icen:swipe-${dir}`, { source: cur.host, originalEvent: e, x, y, dx, dy });
  };

  /* text-select（划词）：mouseup 后选区非空且锚点在宿主内才派发 */
  const onTextSelect = (e: MouseEvent): void => {
    const host = gestureHost(e, 'text-select');
    if (!host) return;
    const sel = window.getSelection();
    const text = sel?.toString() ?? '';
    if (!text.trim() || !sel || !host.contains(sel.anchorNode)) return;
    emit(host, 'icen:text-select', e, text);
  };

  document.addEventListener('pointerdown', onDownPos);
  document.addEventListener('pointerup', onUpPos);
  document.addEventListener('click', onClick);
  document.addEventListener('dblclick', onDblClick);
  document.addEventListener('contextmenu', onContextMenu);
  document.addEventListener('pointerdown', onLpDown);
  document.addEventListener('pointermove', onLpMove);
  document.addEventListener('pointerup', clearLp);
  document.addEventListener('pointercancel', clearLp);
  document.addEventListener('pointerdown', onSwipeDown);
  document.addEventListener('pointermove', onSwipeMove);
  document.addEventListener('pointerup', onSwipeUp);
  document.addEventListener('pointercancel', clearSwipe);
  document.addEventListener('mouseup', onTextSelect);

  gesturesTeardown = (): void => {
    document.removeEventListener('pointerdown', onDownPos);
    document.removeEventListener('pointerup', onUpPos);
    document.removeEventListener('click', onClick);
    document.removeEventListener('dblclick', onDblClick);
    document.removeEventListener('contextmenu', onContextMenu);
    document.removeEventListener('pointerdown', onLpDown);
    document.removeEventListener('pointermove', onLpMove);
    document.removeEventListener('pointerup', clearLp);
    document.removeEventListener('pointercancel', clearLp);
    document.removeEventListener('pointerdown', onSwipeDown);
    document.removeEventListener('pointermove', onSwipeMove);
    document.removeEventListener('pointerup', onSwipeUp);
    document.removeEventListener('pointercancel', clearSwipe);
    document.removeEventListener('mouseup', onTextSelect);
    cancelPendingClick();
    clearLp();
    clearSwipe();
    gesturesInit = false;
    gesturesTeardown = null;
  };
  return gesturesTeardown;
}

/** 摘除手势层委托（等同 initGestures 返回的销毁函数；未启动时为 no-op）。 */
export function destroyGestures(): void {
  gesturesTeardown?.();
}
