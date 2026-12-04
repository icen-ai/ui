/*
 * @icen.ai/ui — Behavior: command-palette（命令面板，与 components/command-palette.css 配套）
 *
 * 契约：
 *   <div class="icen-command-palette-backdrop" data-icen-command-palette="id" hidden>
 *     <div class="icen-command-palette">
 *       <div class="icen-command-palette-search">
 *         <span class="icen-command-palette-search-icon">…svg…</span>
 *         <icen-input class="icen-command-palette-input" placeholder="搜索命令…" />
 *         <icen-kbd class="icen-command-palette-esc">ESC</icen-kbd>
 *       </div>
 *       <div class="icen-command-palette-body">
 *         <div class="icen-command-palette-group">
 *           <p class="icen-command-palette-group-label">分组</p>
 *           <button class="icen-command-palette-item" type="button" data-icen-command-palette-keyword="别名 关键词">
 *             …
 *           </button>
 *         </div>
 *         <div class="icen-command-palette-empty" hidden>无匹配命令</div>
 *       </div>
 *       <div class="icen-command-palette-foot">…</div>
 *     </div>
 *   </div>
 *
 *   触发器（任选其一）：
 *   <button data-icen-command-palette-open="id">打开</button>
 *   全局快捷键 ⌘K / Ctrl+K → 打开键位匹配的面板（按文档序取第一个匹配者）。
 *   backdrop 上加 data-icen-command-palette-key="p" 可覆盖默认键 k（修饰键仍为
 *   ⌘/Ctrl），多个面板各自注册、互不冲突。
 *
 * 功能：搜索过滤 + ↑↓ 导航（跳过 disabled / aria-disabled / hidden 项）
 * + Enter 执行（DOM 条目走自身 click；编程条目走 onSelect 回调）
 * + ESC 关闭 + 外点关闭 + 焦点陷阱。同时只开一个。
 * 命令项支持：data-icen-command-palette-keyword 额外关键字、disabled / hidden 状态。
 * 点击 item 默认关闭面板，除非加 data-icen-command-palette-keep-open。
 * backdrop 被外部移除时关闭路径仍复位状态/监听/滚动锁。SSR 下为 no-op。
 *
 * 事件：打开/关闭从 document 广播 icen:command-palette-open / -close
 * （detail 为空对象）；条目选中（点击或 Enter）派 icen:menu-select
 * { source: 面板, item, value, label }——与 dropdown / context-menu 同一契约。
 *
 * 编程条目：openCommandPalette(id, { items }) 传入时重建面板条目 DOM
 * （沿用现有条目类名/data 契约），条目 onSelect 在选中时调用（先派
 * menu-select 再执行 onSelect，与 DOM 条目自带的 click 路径并存）；
 * opts.filter 可覆盖默认 includes 过滤。
 */

import { revealPopoverItem, applyPanelSizing, readPanelSizing } from './popover';
import { emitIcen } from './events';
import { preservePortalFlavor } from '../internal/flavor-portal';
/* emitMenuSelect（菜单选中统一事件）与 FOCUSABLE（焦点陷阱选择器）收敛为
   context-menu / modal 的唯一定义点，此处 import 复用（消除三份逐字拷贝） */
import { emitMenuSelect } from './context-menu';
import { focusableWithin } from './focus';

/** 编程命令条目（openCommandPalette 的 opts.items 元素类型）。 */
export interface CommandPaletteCommand {
  /** 条目名（.icen-command-palette-item-label，textContent 渲染） */
  label: string;
  /** 副标题（.icen-command-palette-item-hint） */
  hint?: string;
  /** 额外搜索关键字（data-icen-command-palette-keyword） */
  keyword?: string;
  /** 选中回调：先派 icen:menu-select，再执行本回调 */
  onSelect?: () => void;
  /** 选中后保持面板打开（data-icen-command-palette-keep-open） */
  keepOpen?: boolean;
  /** 附加到条目元素的自定义属性（如 data-*） */
  attrs?: Record<string, string>;
}

export interface CommandPaletteOpenOptions {
  /** 编程条目：传入时重建面板条目 DOM（替换面板内全部 .icen-command-palette-group） */
  items?: CommandPaletteCommand[];
  /** 覆盖默认 includes 过滤（query 为原始输入；空 query 仍视为匹配全部）。只作用于编程条目 */
  filter?: (query: string, item: CommandPaletteCommand) => boolean;
}

let openId: string | null = null;
let restoreFocusTo: HTMLElement | null = null;
let prevBodyOverflow = '';
let keyHandler: ((e: KeyboardEvent) => void) | null = null;
let globalKeyHandler: ((e: KeyboardEvent) => void) | null = null;
let teardown: (() => void) | null = null;
/* 退场结算（backdrop 的 hidden 延迟到淡出落定；焦点/滚动锁/事件立即结算） */
let closingState: { id: string; backdrop: HTMLElement; timer: number; onEnd: (event: Event) => void } | null = null;
const CP_EXIT_FALLBACK_MS = 240;
// Palettes stay under body between openings. Read the authored scope again on each open.
const paletteHosts = new WeakMap<HTMLElement, HTMLElement>();
const paletteFinishes = new WeakMap<HTMLElement, () => void>();

function clearPaletteFlavor(backdrop: HTMLElement): void {
  paletteFinishes.get(backdrop)?.();
  paletteFinishes.delete(backdrop);
}

/* 编程条目运行时登记：DOM → 命令定义（供自定义过滤）+ 防与 Enter/点击路径双派 menu-select */
const programmaticCommands = new WeakMap<HTMLElement, CommandPaletteCommand>();
let customFilter: ((query: string, item: CommandPaletteCommand) => boolean) | null = null;

/** 用编程条目重建面板条目 DOM（沿用现有类名/data 契约，纯 textContent 渲染）。 */
function buildCommandItems(panel: HTMLElement, commands: CommandPaletteCommand[]): void {
  const body = panel.querySelector<HTMLElement>('.icen-command-palette-body');
  if (!body) return;
  body.querySelectorAll('.icen-command-palette-group').forEach((g) => g.remove());

  const group = document.createElement('div');
  group.className = 'icen-command-palette-group';
  for (const cmd of commands) group.appendChild(buildCommandItem(cmd));
  const empty = body.querySelector('.icen-command-palette-empty');
  if (empty) body.insertBefore(group, empty);
  else body.appendChild(group);
}

function buildCommandItem(cmd: CommandPaletteCommand): HTMLElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'icen-command-palette-item';
  const label = document.createElement('span');
  label.className = 'icen-command-palette-item-label';
  label.textContent = cmd.label;
  btn.appendChild(label);
  if (cmd.hint) {
    const hint = document.createElement('span');
    hint.className = 'icen-command-palette-item-hint';
    hint.textContent = cmd.hint;
    btn.appendChild(hint);
  }
  if (cmd.keyword) btn.setAttribute('data-icen-command-palette-keyword', cmd.keyword);
  if (cmd.keepOpen) btn.setAttribute('data-icen-command-palette-keep-open', '');
  if (cmd.attrs) {
    for (const [name, value] of Object.entries(cmd.attrs)) btn.setAttribute(name, value);
  }
  programmaticCommands.set(btn, cmd);
  /* 选中路径统一收敛到 click（鼠标点击与 Enter 的 active.click() 都会到达）：
     先派 icen:menu-select，再执行 onSelect；关闭与否交给 init 的委托逻辑（keepOpen 契约） */
  btn.addEventListener('click', () => {
    emitMenuSelect(btn.closest<HTMLElement>('.icen-command-palette') ?? btn, btn);
    cmd.onSelect?.();
  });
  return btn;
}

function findBackdrop(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `.icen-command-palette-backdrop[data-icen-command-palette="${CSS.escape(id)}"]`,
  );
}

function getVisibleItems(panel: HTMLElement): HTMLElement[] {
  return Array.from(
    panel.querySelectorAll<HTMLElement>(
      '.icen-command-palette-item:not([hidden]):not([disabled]):not([aria-disabled="true"])',
    ),
  ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
}

function isDisabledItem(el: HTMLElement): boolean {
  return (
    el.hasAttribute('disabled') ||
    el.getAttribute('aria-disabled') === 'true'
  );
}

function setActive(panel: HTMLElement, idx: number): void {
  const items = getVisibleItems(panel);
  items.forEach((el, i) => {
    el.classList.toggle('is-active', i === idx);
    el.setAttribute('aria-selected', String(i === idx));
  });
  const active = items[idx];
  const input = panel.querySelector<HTMLElement>('.icen-command-palette-input');
  if (input) {
    if (active?.id) input.setAttribute('aria-activedescendant', active.id);
    else input.removeAttribute('aria-activedescendant');
  }
  if (active) revealPopoverItem(active,panel.querySelector<HTMLElement>('.icen-command-palette-body') ?? panel);
}

/* combobox 语义：input（combobox + expanded + controls）↔ body（listbox）↔ item（option + 稳定 id） */
let itemSequence = 0;
function paintComboboxSemantics(panel: HTMLElement): void {
  const input = panel.querySelector<HTMLElement>('.icen-command-palette-input');
  const body = panel.querySelector<HTMLElement>('.icen-command-palette-body');
  if (body) {
    if (!body.id) body.id = `icen-cp-body-${++itemSequence}`;
    body.setAttribute('role', 'listbox');
  }
  if (input) {
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'true');
    if (body?.id) input.setAttribute('aria-controls', body.id);
  }
  panel.querySelectorAll<HTMLElement>('.icen-command-palette-item').forEach((item) => {
    item.setAttribute('role', 'option');
    if (!item.id) item.id = `icen-cp-item-${++itemSequence}`;
  });
}

function filterPanel(panel: HTMLElement, query: string): void {
  const q = query.trim().toLowerCase();
  let visibleCount = 0;
  panel.querySelectorAll<HTMLElement>('.icen-command-palette-item').forEach((item) => {
    if (isDisabledItem(item)) return;
    const def = programmaticCommands.get(item);
    let match: boolean;
    if (def && customFilter) {
      /* 自定义过滤（仅编程条目）：空 query 仍视为匹配全部，保持「打开即见全量」语义 */
      match = !q || customFilter(query, def);
    } else {
      const label = (item.querySelector('.icen-command-palette-item-label')?.textContent ?? '').toLowerCase();
      const hint = (item.querySelector('.icen-command-palette-item-hint')?.textContent ?? '').toLowerCase();
      const keyword = (item.dataset.icenCommandPaletteKeyword ?? '').toLowerCase();
      match = !q || label.includes(q) || hint.includes(q) || keyword.includes(q);
    }
    item.hidden = !match;
    item.classList.remove('is-active');
    if (match) visibleCount++;
  });
  // 隐藏空分组
  panel.querySelectorAll<HTMLElement>('.icen-command-palette-group').forEach((group) => {
    const hasVisible = Array.from(group.querySelectorAll<HTMLElement>('.icen-command-palette-item')).some(
      (it) => !it.hidden,
    );
    group.hidden = !hasVisible;
  });
  const empty = panel.querySelector<HTMLElement>('.icen-command-palette-empty');
  if (empty) empty.hidden = visibleCount !== 0;
  if (visibleCount > 0) setActive(panel, 0);
}

/**
 * 打开指定 id 的命令面板。打开成功后从 document 广播 icen:command-palette-open。
 * opts.items 传入时重建面板条目 DOM（编程条目，onSelect 选中时调用）；
 * opts.filter 覆盖默认 includes 过滤（仅编程条目生效）；幂等不变（同 id 重复打开 no-op）。
 */
export function openCommandPalette(id: string, opts?: CommandPaletteOpenOptions): void {
  if (typeof document === 'undefined') return;
  if (openId === id) return;
  if (openId) closeCommandPalette(openId);

  const backdrop = findBackdrop(id);
  if (!backdrop) {
    console.warn(`[@icen.ai/ui] command-palette: 未找到 data-icen-command-palette="${id}" 的 .command-palette-backdrop，已跳过打开`);
    return;
  }
  const panel = backdrop.querySelector<HTMLElement>('.icen-command-palette');
  if (!panel) return;

  /* 面板尺寸契约（PanelSizing）：backdrop 上 data-icen-panel-width / data-icen-panel-max-height 覆盖 CSS 默认 */
  applyPanelSizing(panel, readPanelSizing(backdrop));

  /* 编程条目：每次打开重置过滤面（不传 items 则沿用面板现有 DOM） */
  customFilter = opts?.filter ?? null;
  if (opts?.items) buildCommandItems(panel, opts.items);

  /* backdrop 首开 portal 到 body 后不再还原原位：palette 是单例 backdrop，
     常驻 body 让重开免重建/免回流；与 popover 的 placeholder 还原是两种策略——
     popover 面板多实例、需归还原宿主，palette 无此需求 */
  clearPaletteFlavor(backdrop);
  const host = backdrop.parentElement;
  if (host && host !== document.body) paletteHosts.set(backdrop, host);
  const origin = paletteHosts.get(backdrop);
  const trigger = document.activeElement?.closest('[data-icen-command-palette-open]');
  const anchor = origin?.isConnected ? origin : trigger?.getAttribute('data-icen-command-palette-open') === id ? trigger : undefined;
  const restore = preservePortalFlavor(backdrop, anchor);
  if (restore) paletteFinishes.set(backdrop, restore);
  if (host !== document.body) document.body.appendChild(backdrop);

  restoreFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  openId = id;
  /* 重开中断退场：取消 delayed hidden，从当前淡出位置续接 */
  if (closingState) {
    window.clearTimeout(closingState.timer);
    closingState.backdrop.removeEventListener('transitionend', closingState.onEnd);
    delete closingState.backdrop.dataset.icenState;
    /* 换开另一块 backdrop 时，被中断退场的那块必须立即落定 hidden，
       否则 finalize 被取消后它会以全屏遮罩形态滞留页面并吞掉下一次点击 */
    if (closingState.backdrop !== backdrop) {
      closingState.backdrop.hidden = true;
      clearPaletteFlavor(closingState.backdrop);
    }
    closingState = null;
  }
  backdrop.hidden = false;
  paintComboboxSemantics(panel);

  prevBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const input = panel.querySelector<HTMLInputElement>('.icen-command-palette-input');
  if (input) {
    input.value = '';
    input.focus();
  } else {
    panel.focus();
  }

  filterPanel(panel, '');

  keyHandler = (e: KeyboardEvent): void => {
    if(e.defaultPrevented || e.isComposing || e.keyCode === 229)return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeCommandPalette(id);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const items = getVisibleItems(panel);
      if (items.length === 0) return;
      const cur = items.findIndex((el) => el.classList.contains('is-active'));
      const next = e.key === 'ArrowDown'
        ? (cur + 1) % items.length
        : (cur - 1 + items.length) % items.length;
      setActive(panel, next);
      return;
    }
    /* Home/End 跳首末（与菜单/列表一致） */
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const items = getVisibleItems(panel);
      if (items.length === 0) return;
      setActive(panel, e.key === 'Home' ? 0 : items.length - 1);
      return;
    }
    if (e.key === 'Enter') {
      const active = panel.querySelector<HTMLElement>('.icen-command-palette-item.is-active');
      // isDisabledItem 兜底拦截（getVisibleItems 已排除 disabled / aria-disabled）
      if (active && !isDisabledItem(active)) {
        e.preventDefault();
        /* 选中统一收敛到 click 路径：active.click() 冒泡到 document 委托派
           menu-select（DOM 条目）或触发编程条目自身监听——此处不再补派（曾因此双派） */
        active.click();
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const els = focusableWithin(panel);
      if (els.length === 0) return;
      const cur = els.findIndex((el) => el === document.activeElement);
      const next = e.shiftKey
        ? (cur - 1 + els.length) % els.length
        : (cur + 1) % els.length;
      els[next]?.focus();
    }
  };
  /* 捕获阶段：palette 叠在 modal 之上时，Escape 必须先关最上层（palette），
     若走冒泡则先注册的 modal 处理器会抢先关掉底层 */
  window.addEventListener('keydown', keyHandler, true);

  emitIcen(document, 'icen:command-palette-open', {});
}

/**
 * 关闭指定 id 的命令面板（backdrop 已被外部移除时也照常复位状态/监听/滚动锁）。
 * 关闭已打开的面板后从 document 广播 icen:command-palette-close；
 * 关闭未被接管打开的面板（幂等空操作路径）不派发。
 * 默认带一段可中断的淡出（hidden 延迟到落定）；opts.immediate 供销毁/换页路径跳过。
 */
export function closeCommandPalette(id: string, opts?: { immediate?: boolean }): void {
  if (typeof document === 'undefined') return;
  const backdrop = findBackdrop(id);
  if (backdrop && openId !== id) {
    /* 未被接管打开的面板：保持既有「强制隐藏」语义（不经过退场阶段） */
    backdrop.hidden = true;
    return;
  }
  if (openId !== id) return;
  openId = null;
  if (keyHandler) {
    window.removeEventListener('keydown', keyHandler, true);
    keyHandler = null;
  }
  document.body.style.overflow = prevBodyOverflow;
  if (restoreFocusTo && restoreFocusTo.isConnected) restoreFocusTo.focus();
  restoreFocusTo = null;
  emitIcen(document, 'icen:command-palette-close', {});
  if (!backdrop) return;

  const calm = opts?.immediate || (typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (calm || !backdrop.isConnected) {
    clearPaletteFlavor(backdrop);
    backdrop.hidden = true;
    return;
  }
  backdrop.dataset.icenState = 'closing';
  const finalize = (): void => {
    if (!closingState || closingState.backdrop !== backdrop) return;
    window.clearTimeout(closingState.timer);
    backdrop.removeEventListener('transitionend', closingState.onEnd);
    closingState = null;
    delete backdrop.dataset.icenState;
    clearPaletteFlavor(backdrop);
    backdrop.hidden = true;
  };
  const onEnd = (event: Event): void => {
    if (event.target === backdrop && (event as TransitionEvent).propertyName === 'opacity') finalize();
  };
  backdrop.addEventListener('transitionend', onEnd);
  closingState = { id, backdrop, timer: window.setTimeout(finalize, CP_EXIT_FALLBACK_MS), onEnd };
}

/**
 * 初始化：委托监听触发器 / 搜索 / 外点 / 全局快捷键。
 * 返回销毁函数：摘除全部委托监听并复位幂等标记（销毁后可重新 init）；
 * 销毁时若有面板开着会顺带关闭（复位滚动锁/监听/焦点）。
 * 重复调用安全：已初始化时返回既有销毁函数（同一份，共享）。SSR 下返回 no-op。
 */
export function initCommandPalette(root?: ParentNode): () => void {
  if (typeof document === 'undefined') return () => {};
  if (typeof window === 'undefined') return () => {};
  const scope = root ?? document;

  scope
    .querySelectorAll<HTMLElement>('[data-icen-command-palette-open]')
    .forEach((el) => el.setAttribute('aria-haspopup', 'dialog'));

  if (teardown) return teardown;

  const onClick = (e: MouseEvent): void => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const opener = target.closest<HTMLElement>('[data-icen-command-palette-open]');
    if (opener?.dataset.icenCommandPaletteOpen) {
      openCommandPalette(opener.dataset.icenCommandPaletteOpen);
      return;
    }

    // 点击命令项：DOM 条目在此派 menu-select（编程条目自带监听，跳过防双派）；默认关闭面板（除非 keep-open）
    const item = target.closest<HTMLElement>('.icen-command-palette-item');
    if (item) {
      const backdrop = item.closest<HTMLElement>('[data-icen-command-palette]');
      if (backdrop?.dataset.icenCommandPalette) {
        const panelEl = item.closest<HTMLElement>('.icen-command-palette');
        if (panelEl && !programmaticCommands.has(item)) emitMenuSelect(panelEl, item);
        if (!item.hasAttribute('data-icen-command-palette-keep-open')) {
          closeCommandPalette(backdrop.dataset.icenCommandPalette);
        }
      }
      return;
    }

    // 外点 / backdrop 点击
    if (
      target instanceof HTMLElement &&
      target.classList.contains('icen-command-palette-backdrop') &&
      target.dataset.icenCommandPalette
    ) {
      closeCommandPalette(target.dataset.icenCommandPalette);
    }
  };
  document.addEventListener('click', onClick);

  // 输入过滤（事件委托）
  const onInput = (e: Event): void => {
    if (!(e.target instanceof HTMLElement)) return;
    if (!e.target.matches('.icen-command-palette-input')) return;
    const backdrop = e.target.closest<HTMLElement>('[data-icen-command-palette]');
    const panel = backdrop?.querySelector<HTMLElement>('.icen-command-palette');
    if (panel) filterPanel(panel, (e.target as HTMLInputElement).value);
  };
  document.addEventListener('input', onInput);

  // 全局快捷键：默认 ⌘K / Ctrl+K；backdrop 的 data-icen-command-palette-key 覆盖键位
  globalKeyHandler = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    const key = e.key.toLowerCase();
    const palettes = document.querySelectorAll<HTMLElement>(
      '.icen-command-palette-backdrop[data-icen-command-palette]',
    );
    for (const backdrop of Array.from(palettes)) {
      const paletteKey = (backdrop.dataset.icenCommandPaletteKey ?? 'k').toLowerCase();
      if (paletteKey !== key) continue;
      const id = backdrop.dataset.icenCommandPalette;
      if (!id) continue;
      e.preventDefault();
      if (openId === id) closeCommandPalette(id);
      else openCommandPalette(id);
      return;
    }
  };
  window.addEventListener('keydown', globalKeyHandler);

  teardown = (): void => {
    document.removeEventListener('click', onClick);
    document.removeEventListener('input', onInput);
    if (globalKeyHandler) {
      window.removeEventListener('keydown', globalKeyHandler);
      globalKeyHandler = null;
    }
    if (openId) closeCommandPalette(openId, { immediate: true });
    /* 复位幂等标记（teardown 本身即标记），销毁后可重新 init */
    teardown = null;
  };
  return teardown;
}
