import { getFlavor, listFlavorPresets, setFlavor } from '../../../src/behaviors/flavor';

import { linkedRecipe } from './flavor-links';

export function initFlavorWorkbench(root: HTMLElement): () => void {
  const abort = new AbortController();
  const signal = abort.signal;
  const stage = root.querySelector<HTMLElement>('[data-fw-stage]')!;
  const themePreview = document.getElementById('tw-preview');
  const slider = root.querySelector<HTMLInputElement>('[data-fw-strength]')!;
  const output = root.querySelector<HTMLOutputElement>('[data-fw-strength-output]')!;
  const code = root.querySelector<HTMLElement>('[data-fw-code]')!;
  const status = root.querySelector<HTMLElement>('[data-fw-status]')!;
  const finish = root.querySelector<HTMLSelectElement>('[data-fw-finish]')!;
  const mix = root.querySelector<HTMLInputElement>('[data-fw-mix]')!;
  const mixOutput = root.querySelector<HTMLOutputElement>('[data-fw-mix-output]')!;
  const current = getFlavor();
  const initial = linkedRecipe(window.location.search) ??
    (current.flavor === 'none' ? { ...current, flavor: 'paper', strength: .35 } : current);
  let state = { version: 1, ...initial, surfaces: { cover: true, gift: true, attachment: true } };
  const say = (text: string) => { status.textContent = text; };
  const render = () => {
    setFlavor(state, { target:stage });
    if (themePreview) setFlavor(state, { target:themePreview });
    const selectedFinish = state.finish ?? 'auto';
    const imported = finish.querySelector<HTMLOptionElement>('[data-imported]');
    if (imported && imported.value !== selectedFinish) imported.remove();
    if (!Array.from(finish.options).some(option => option.value === selectedFinish)) {
      const option = new Option(selectedFinish, selectedFinish);
      option.dataset.imported = '';
      finish.add(option);
    }
    finish.value = selectedFinish;
    mix.value = String(state.mix ?? .35);
    mixOutput.value = `${Math.round(Number(mix.value) * 100)}%`;
    finish.disabled = mix.disabled = state.flavor === 'none';
    slider.value = String(state.strength);
    output.value = `${Math.round(state.strength * 100)}%`;
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-fw-recipe]')) button.setAttribute('aria-pressed', String(button.dataset.fwRecipe === state.flavor));
    root.querySelector<HTMLElement>('[data-fw-description]')!.textContent = listFlavorPresets().find(p => p.flavor === state.flavor)?.description ?? `自定义风味：${state.flavor}（需要对应的配方 CSS）`;
    for (const input of root.querySelectorAll<HTMLInputElement>('[data-fw-part]')) {
      const part = input.dataset.fwPart as keyof typeof state.surfaces;
      input.checked = state.surfaces[part];
      root.querySelector(`[data-fw-surface="${part}"]`)!.setAttribute('data-icen-flavor-surface', input.checked ? (part === 'attachment' ? 'trim' : 'cover') : 'off');
    }
    code.textContent = `<!-- 引入 @icen.ai/ui/tokens.css + 所需组件，或全量 ui.css -->\n<html data-icen-flavor="${state.flavor}" ${state.finish ? `data-icen-flavor-finish="${state.finish}" ` : ''}style="--icen-flavor-strength: ${state.strength}; --icen-flavor-mix: ${mix.value}">\n\n<!-- 局部部位控制，表面也可以是你自己的组件 -->\n<article class="icen-card" data-icen-flavor-surface="off">\n  <header data-icen-flavor-surface="${state.surfaces.cover ? 'cover' : 'off'}">贝叶诗</header>\n  <button>干净的操作区</button>\n</article>\n<div class="my-gift" data-icen-flavor-surface="${state.surfaces.gift ? 'cover' : 'off'}">礼品卡</div>\n<div class="my-document" data-icen-flavor-surface="${state.surfaces.attachment ? 'trim' : 'off'}">文档</div>`;
  };
  root.addEventListener('click', async event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.dataset.fwRecipe) {
      state.flavor = button.dataset.fwRecipe;
      state.strength = listFlavorPresets().find(p => p.flavor === state.flavor)?.strength ?? .35;
      render();
    }
    if (button.dataset.fwDose !== undefined) { state.strength = Number(button.dataset.fwDose); render(); }
    if (button.hasAttribute('data-fw-apply')) { setFlavor(state, { persist:true }); say('已保存为全站默认。组件将采用各自适合的部位。'); }
    if (button.hasAttribute('data-fw-reset')) { state.flavor = 'none'; state.strength = 0; delete state.finish; delete state.mix; setFlavor(state, { persist:true }); render(); say('已恢复原味，并保存为全站默认。'); }
    if (button.hasAttribute('data-fw-follow')) { const following = button.getAttribute('aria-pressed') !== 'true'; button.setAttribute('aria-pressed', String(following)); button.textContent = following ? '已关注' : '关注贝叶诗'; }
    if (button.hasAttribute('data-fw-copy')) { try { await navigator.clipboard.writeText(code.textContent ?? ''); if (!signal.aborted) say('代码已复制。'); } catch { if (!signal.aborted) say('复制未获授权，可以直接选择下方代码复制。'); } }
    if (button.hasAttribute('data-fw-download')) {
      const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)], { type:'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = `icen-flavor-${state.flavor}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); say('配方已导出。');
    }
  }, { signal });
  finish.addEventListener('change', () => {
    state.finish = finish.value === 'auto' ? undefined : finish.value;
    render();
  }, { signal });
  mix.addEventListener('input', () => { state.mix = Number(mix.value); render(); }, { signal });
  const recipient = root.querySelector<HTMLInputElement>('[data-fw-recipient-input]')!;
  recipient.addEventListener('input', () => {
    root.querySelector<HTMLElement>('[data-fw-recipient]')!.textContent = recipient.value;
  }, { signal });
  slider.addEventListener('input', () => { state.strength = Number(slider.value); if (state.flavor === 'none' && state.strength > 0) state.flavor = 'paper'; render(); }, { signal });
  root.addEventListener('change', async event => {
    const input = event.target as HTMLInputElement;
    if (input.dataset.fwPart) { state.surfaces[input.dataset.fwPart as keyof typeof state.surfaces] = input.checked; render(); }
    if (input.hasAttribute('data-fw-import')) {
      try {
        const file = input.files?.[0]; if (!file) return;
        if (file.size > 16384) throw new Error('文件过大');
        const next = JSON.parse(await file.text()); if (signal.aborted) return;
        if (next.version !== 1 || typeof next.strength !== 'number' || !next.surfaces || !['cover','gift','attachment'].every(key => typeof next.surfaces[key] === 'boolean')) throw new Error('不支持的配方格式');
        setFlavor(next, { target:stage }); // Validate before adopting external state.
        state = { version:1, ...getFlavor(stage), surfaces:{ cover:next.surfaces.cover, gift:next.surfaces.gift, attachment:next.surfaces.attachment } };
        render(); say('已导入配方；点击「设为全站默认」才会保存到全站。');
      } catch { if (!signal.aborted) say('无法导入：需要版本 1 的配方，浓度为 0–1，且包含三个部位开关。'); }
      input.value = '';
    }
  }, { signal });
  render();
  return () => abort.abort();
}
