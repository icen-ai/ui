import { FLAVOR_PRESETS } from '../../../src/behaviors/flavor';
import { studioHref } from './flavor-links';
import type { ComponentDoc } from './components';
export const FLAVOR_DOC: ComponentDoc = {
  slug:'flavor', name:'风味', group:'基础',
  desc:'独立于配色与原语的材质层。八种材质按组件部位调配纹理、反光和透光。',
  demoLayout:'stretch',
  demo:`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px;align-self:stretch">
${FLAVOR_PRESETS.filter(p => p.flavor !== 'none').map(({flavor:id,label,description,strength}) => `<article class="icen-card" data-icen-flavor="${id}" style="--icen-flavor-strength:${strength};padding:24px"><h3 class="icen-card-title">${label}</h3><p>${description}</p><a href="${studioHref({flavor:id})}">进入调配台</a></article>`).join('\n')}
</div>`,
  detail:{ features:['**独立作用域**：全局默认、局部覆盖、嵌套关闭与重新启用','**主材与饰面**：按原语与部位自动调配，也可用 `data-icen-flavor-finish` 和 `--icen-flavor-mix` 调节第二种材质的反光','**浓度**：`--icen-flavor-strength` 控制 0–1 强度，0 回到原始表面','**按部位设计**：`data-icen-flavor-surface="off"` 只关闭这一面，`data-icen-flavor="none"` 关闭子树','**开放配方**：自定义 ID 与材质通道复用全部组件适配；第三方组件只需标记表面'], notes:['风味属于下一版本能力，本站先行预览；当前 npm 0.11.2 尚不包含风味 API。','玻璃遵守减少透明度设置，高对比度与打印移除纹理。头像照片、评分星形与代码正文不会强制叠加材质。','在定制工作台可调配、导入导出 JSON、复制代码并设置全站默认。'] },
  usage:`<html data-icen-flavor="paper" style="--icen-flavor-strength:.35">
<article class="icen-card" data-icen-flavor-surface="off">
  <header data-icen-flavor-surface="cover">贝叶诗 / Bayes</header>
  <button>干净的操作区</button>
</article>
<div class="my-card" data-icen-flavor="leather" data-icen-flavor-surface>第三方组件</div>
<section data-icen-flavor="none">整个子树恢复原味</section>`,
};
