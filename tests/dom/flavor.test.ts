import { afterEach, expect, test } from 'bun:test';
import { applyFlavor, getFlavor, inheritFlavor, initFlavor, listFlavorPresets, registerFlavorPreset, setFlavor } from '../../src/behaviors/flavor';
import { mount, unmountAll } from '../helpers/dom';

afterEach(() => {
  unmountAll();
  document.documentElement.removeAttribute('data-icen-flavor');
  document.documentElement.style.removeProperty('--icen-flavor-strength');
  document.documentElement.removeAttribute('data-icen-flavor-finish');
  document.documentElement.style.removeProperty('--icen-flavor-mix');
  localStorage.removeItem('icen.flavor.v1');
});
test('invalid selections are rejected atomically and local settings never persist', () => {
  setFlavor({ flavor: 'paper', strength: .3 });
  for (const strength of [-1, 1.1, NaN, Infinity]) expect(() => setFlavor({ flavor: 'liquid', strength })).toThrow();
  expect(() => setFlavor({ flavor: 'x"]{}', strength: .3 })).toThrow();
  expect(getFlavor()).toEqual({ flavor: 'paper', strength: .3 });
  expect(localStorage.getItem('icen.flavor.v1')).toBeNull();
  const section = document.createElement('section');
  expect(() => setFlavor({ flavor: 'paper' }, { target: section, persist: true })).toThrow();
  expect(section.hasAttribute('data-icen-flavor')).toBe(false);
});
test('nested scope cleanup restores inline priority and portal snapshots independently', () => {
  const scope = document.createElement('section');
  const portal = document.createElement('aside');
  mount('').append(scope, portal);
  scope.style.setProperty('--icen-flavor-strength', '.7', 'important');
  const cleanup = applyFlavor(scope, { flavor: 'leather', strength: .2 });
  const disposePortal = inheritFlavor(scope, portal);
  expect(getFlavor(portal)).toEqual({ flavor: 'leather', strength: .2 });
  cleanup(); cleanup();
  expect(scope.hasAttribute('data-icen-flavor')).toBe(false);
  expect(scope.style.getPropertyValue('--icen-flavor-strength')).toBe('.7');
  expect(scope.style.getPropertyPriority('--icen-flavor-strength')).toBe('important');
  expect(getFlavor(portal).flavor).toBe('leather');
  disposePortal();
  expect(portal.hasAttribute('data-icen-flavor')).toBe(false);
});
test('custom recipes register metadata without injection and survive unregistering CSS names', () => {
  const dispose = registerFlavorPreset({ flavor: 'acme-linen', label: '亚麻', description: 'Woven stock', strength: .24 });
  expect(listFlavorPresets().at(-1)?.flavor).toBe('acme-linen');
  expect(() => registerFlavorPreset({ flavor: 'paper', label: 'X', description: 'X', strength: .2 })).toThrow();
  setFlavor({ flavor: 'acme-linen' });
  expect(getFlavor().strength).toBe(.24);
  dispose(); dispose();
  expect(listFlavorPresets().some(p => p.flavor === 'acme-linen')).toBe(false);
  setFlavor({ flavor: 'acme-linen', strength: .5 });
  expect(getFlavor().flavor).toBe('acme-linen');
});
test('saved preferences are versioned and repeated init has one cross-tab subscription', () => {
  localStorage.setItem('icen.flavor.v1', '{bad json');
  let stop = initFlavor();
  expect(document.documentElement.hasAttribute('data-icen-flavor')).toBe(false);
  stop();
  localStorage.setItem('icen.flavor.v1', JSON.stringify({ version: 99, flavor: 'liquid', strength: 1 }));
  stop = initFlavor(); stop();
  expect(document.documentElement.hasAttribute('data-icen-flavor')).toBe(false);
  setFlavor({ flavor: 'frosted', strength: .4 }, { persist: true });
  document.documentElement.removeAttribute('data-icen-flavor');
  stop = initFlavor();
  expect(getFlavor()).toEqual({ flavor: 'frosted', strength: .4 });
  const stop2 = initFlavor(); stop();
  let events = 0;
  const listener = () => { events++; };
  document.addEventListener('icen:flavor-change', listener);
  window.dispatchEvent(new StorageEvent('storage', { key: 'icen.flavor.v1', newValue: JSON.stringify({ version: 1, flavor: 'paper', strength: .6 }) }));
  expect(events).toBe(1);
  expect(getFlavor().strength).toBe(.6);
  stop2();
  window.dispatchEvent(new StorageEvent('storage', { key: 'icen.flavor.v1', newValue: null }));
  expect(events).toBe(1);
  document.removeEventListener('icen:flavor-change', listener);
});

test('a mixed finish is validated atomically, persisted and restored with its scope', () => {
  const clear = initFlavor();
  const blend = { flavor: 'wood', strength: .6, finish: 'liquid', mix: .45 };
  setFlavor(blend, { persist: true });
  for (const selection of [{ ...blend, finish: 'invalid"]' }, { ...blend, mix: NaN }, { ...blend, mix: -1 }]) {
    expect(() => setFlavor(selection, { persist: true })).toThrow();
  }
  expect(getFlavor()).toEqual(blend);
  const restore = applyFlavor(document.documentElement, { flavor: 'metal', mix: 0 });
  expect(getFlavor()).toEqual({ flavor: 'metal', strength: .42, mix: 0 });
  restore();
  expect(getFlavor()).toEqual(blend);
  setFlavor({ flavor: 'paper' });
  const stop = initFlavor();
  expect(getFlavor()).toEqual(blend);
  stop(); clear();
});
