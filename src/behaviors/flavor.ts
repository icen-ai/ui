import { emitIcen } from './events';

export interface FlavorSelection {
  flavor: string;
  strength?: number;
  /** Omit for a finish chosen by the primitive and the component part. */
  finish?: string;
  /** Reflected-light contribution, independent of base material strength. */
  mix?: number;
}
export interface FlavorState extends FlavorSelection { strength: number; }
export interface FlavorPreset extends FlavorState { label: string; description: string; }
export interface FlavorOptions { target?: HTMLElement; persist?: boolean; }

/** Metadata only. Recipes live in CSS; new materials never rewrite adapters. */
export const FLAVOR_PRESETS: readonly Readonly<FlavorPreset>[] = Object.freeze([
  { flavor: 'none', label: '原味', description: '保持组件原本的表面', strength: 0 },
  { flavor: 'paper', label: '纸张', description: '细纤维、哑光与轻压印', strength: .35 },
  { flavor: 'leather', label: '皮革', description: '细皮纹与温润的边缘', strength: .28 },
  { flavor: 'metal', label: '金属', description: '细密拉丝与定向反光', strength: .42 },
  { flavor: 'wood', label: '木头', description: '顺切木纹与温暖的生长线', strength: .46 },
  { flavor: 'silicone', label: '硅胶', description: '柔软倒边与宽幅哑光', strength: .38 },
  { flavor: 'frosted', label: '磨砂玻璃', description: '柔和透光与漫反射', strength: .4 },
  { flavor: 'glass', label: '拟态玻璃', description: '层叠透色与平直的镜面高光', strength: .36 },
  { flavor: 'liquid', label: '液态玻璃', description: '通透表面与克制的折光边缘', strength: .3 },
].map(preset => Object.freeze(preset)));
const custom = new Map<string, Readonly<FlavorPreset>>();
const NAME = /^[a-z][a-z0-9-]{0,47}$/;
const STORAGE_KEY = 'icen.flavor.v1';
const STRENGTH = '--icen-flavor-strength';
const MIX = '--icen-flavor-mix';
const DEFAULT_MIX = .35;

/** Custom CSS identifiers work without registration; registration adds picker metadata. */
export function listFlavorPresets(): readonly Readonly<FlavorPreset>[] { return [...FLAVOR_PRESETS, ...custom.values()]; }
function normalize(selection: FlavorSelection): FlavorState {
  if (!selection || typeof selection.flavor !== 'string' || !NAME.test(selection.flavor)) throw new TypeError('Invalid flavor name.');
  const strength = selection.strength ?? listFlavorPresets().find(p => p.flavor === selection.flavor)?.strength ?? .35;
  if (typeof strength !== 'number' || !Number.isFinite(strength) || strength < 0 || strength > 1) throw new RangeError('Flavor strength must be between 0 and 1.');
  const { finish, mix = DEFAULT_MIX } = selection;
  if (finish !== undefined && (typeof finish !== 'string' || !NAME.test(finish))) throw new TypeError('Invalid finish name.');
  if (typeof mix !== 'number' || !Number.isFinite(mix) || mix < 0 || mix > 1) throw new RangeError('Finish mix must be between 0 and 1.');
  const state: FlavorState = { flavor: selection.flavor, strength };
  if (finish && finish !== 'auto') state.finish = finish;
  if (state.finish || mix !== DEFAULT_MIX) state.mix = mix;
  return state;
}
/** Register trusted CSS recipe metadata. Returns an idempotent unregister function. */
export function registerFlavorPreset(preset: FlavorPreset): () => void {
  normalize(preset);
  if (!preset.label?.trim() || !preset.description?.trim()) throw new TypeError('Flavor label and description are required.');
  if (listFlavorPresets().some(p => p.flavor === preset.flavor)) throw new Error('Flavor already registered.');
  const record = Object.freeze({ ...preset });
  custom.set(record.flavor, record);
  return () => { if (custom.get(record.flavor) === record) custom.delete(record.flavor); };
}
/** Apply globally or to a scope. Persistence is opt-in and global-only; SSR safe. */
export function setFlavor(selection: FlavorSelection, options: FlavorOptions = {}): void {
  const state = normalize(selection);
  if (typeof document === 'undefined') return;
  const target = options.target ?? document.documentElement;
  if (options.persist && target !== document.documentElement) throw new Error('Only the global flavor can be persisted.');
  target.setAttribute('data-icen-flavor', state.flavor);
  target.style.setProperty(STRENGTH, String(state.strength));
  if (state.finish) target.setAttribute('data-icen-flavor-finish', state.finish);
  else target.removeAttribute('data-icen-flavor-finish');
  if (state.mix !== undefined) target.style.setProperty(MIX, String(state.mix));
  else target.style.removeProperty(MIX);
  if (options.persist) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...state })); } catch { /* Storage is optional. */ }
  }
  emitIcen(target, 'icen:flavor-change', state);
}
/** Resolve the closest scope and the actual inherited CSS strength. */
export function getFlavor(target?: HTMLElement): FlavorState {
  if (typeof document === 'undefined') return { flavor: 'none', strength: 0 };
  const element = target ?? document.documentElement;
  const flavor = element.closest('[data-icen-flavor]')?.getAttribute('data-icen-flavor') ?? 'none';
  const style = getComputedStyle(element);
  const raw = style.getPropertyValue(STRENGTH).trim();
  const value = raw === '' ? (listFlavorPresets().find(p => p.flavor === flavor)?.strength ?? .35) : Number(raw);
  const state: FlavorState = { flavor, strength: Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : .35 };
  const finish = element.closest('[data-icen-flavor],[data-icen-flavor-finish]')?.getAttribute('data-icen-flavor-finish');
  if (finish && finish !== 'auto') state.finish = finish;
  const mix = Number(style.getPropertyValue(MIX).trim() || DEFAULT_MIX);
  if (state.finish || mix !== DEFAULT_MIX) state.mix = Number.isFinite(mix) ? Math.min(1, Math.max(0, mix)) : DEFAULT_MIX;
  return state;
}
/** Reversible scope settings for framework effects and temporary previews. */
export function applyFlavor(target: HTMLElement, selection: FlavorSelection): () => void {
  const attribute = target.getAttribute('data-icen-flavor');
  const finish = target.getAttribute('data-icen-flavor-finish');
  const inline = [STRENGTH, MIX].map(property => ({
    property, value: target.style.getPropertyValue(property), priority: target.style.getPropertyPriority(property),
  }));
  setFlavor(selection, { target });
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    if (attribute === null) target.removeAttribute('data-icen-flavor'); else target.setAttribute('data-icen-flavor', attribute);
    if (finish === null) target.removeAttribute('data-icen-flavor-finish'); else target.setAttribute('data-icen-flavor-finish', finish);
    for (const { property, value, priority } of inline) {
      if (value) target.style.setProperty(property, value, priority); else target.style.removeProperty(property);
    }
  };
}
/** Snapshot local appearance onto a body portal; call cleanup when it is removed. */
export function inheritFlavor(source: HTMLElement, portal: HTMLElement): () => void { return applyFlavor(portal, getFlavor(source)); }

function decode(raw: string | null): FlavorState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    return data?.version === 1 ? normalize(data) : null;
  } catch { return null; }
}
let stopListening: (() => void) | undefined;
/** Restore an explicitly saved preference; repeated init replaces its own listener. */
export function initFlavor(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {};
  stopListening?.();
  try {
    const saved = decode(localStorage.getItem(STORAGE_KEY));
    if (saved) setFlavor(saved);
  } catch { /* Private contexts can deny storage. */ }
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    const saved = decode(event.newValue);
    if (saved) setFlavor(saved);
    else if (event.newValue === null) setFlavor({ flavor: 'none', strength: 0 });
  };
  window.addEventListener('storage', onStorage);
  const cleanup = () => { window.removeEventListener('storage', onStorage); if (stopListening === cleanup) stopListening = undefined; };
  stopListening = cleanup;
  return cleanup;
}
