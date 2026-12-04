# 风味 · Flavor v1

风味是正交的表面材质轴，与配色、原语、明暗、密度独立。它不修改布局、文字颜色、状态色或交互语义。默认不启用；应用可选择任意风味为默认。

## 三层职责

1. 配方：纸张、皮革、拉丝金属、顺纹木头、硅胶、磨砂玻璃、拟态玻璃、液态玻璃及消费方扩展，定义纹理、漫反射、透光与边缘。
2. 组件适配：决定哪些部位承载材质、部位的权重。新增配方不需要重写组件。
3. 作用域：全局默认、局部覆盖、禁用和强度。使用 HTML/CSS 即可，JS 只是设置、保存与工作台入口。

## 公共使用面

```html
<html data-icen-flavor="paper" style="--icen-flavor-strength: .35">
  <article class="icen-card">自动采用组件的材质落点</article>
  <section data-icen-flavor="leather" style="--icen-flavor-strength: .2">局部风味</section>
  <section data-icen-flavor="none">整个子树不使用风味</section>
  <article class="icen-card" data-icen-flavor-surface="off">
    <header data-icen-flavor-surface="cover">只在这个封面使用继承的风味</header>
    <button>保持干净的操作</button>
  </article>
  <div class="my-widget" data-icen-flavor-surface>第三方组件也能使用</div>
</html>
```

- `data-icen-flavor` 是配方作用域，支持 `none`、内置 ID 和自定义 ID；最近的作用域获胜。`none` 下可再次显式启用。
- `--icen-flavor-strength` 是 0–1 的小数，CSS 使用时 clamp；JS 拒绝越界、NaN 和 Infinity。0 是无效果，不隐藏内容。
- `data-icen-flavor-surface` 指定一个表面；`cover` 为完整表现，`trim` 为轻量表现，`off` 只关闭当前表面，不关闭子表面。
- 风味不自动作用于任意 DOM。内置组件有适配，外部元素显式标记表面。不要把纹理直接涂在图像、视频、canvas 或输入文字上。
- 可在表面用 `--icen-flavor-weight` 细调组件权重，默认 1。权重与用户强度相乘，最终强度不会超过 1。
- 通用表面使用 `::before`。已有此伪元素的第三方组件、input/img 等替换元素，应给外层容器加表面标记，避免争抢渲染部位。
- 玻璃表面的自定义底色使用 `--icen-flavor-surface-color`；消费方无层样式仍优先。
- 透明材质仅是视觉处理，不能替代可读性底色；不改变原语圆角，不给正文应用 blur，不随鼠标持续动效。

## 扩展与兼容

风味 ID 使用小写字母开头的 kebab-case，最长 48 字符；建议品牌前缀，如 `acme-linen`。`registerFlavorPreset` 只注册名称、说明与推荐浓度，CSS 配方由消费方提供，不从网络加载或执行代码。注册元数据与渲染配方解耦，SSR 可直接输出 data 属性。

配方扩展遵循 `src/tokens/flavor.css` 中的 `--icen-token-flavor-*` 通道：texture（背景图层）、wash（漫反射图层）、gain（纹理系数）、glass（透光系数）、blur（模糊半径）、rim（边缘系数）。这些值独立于用户 strength；强度只在最终表面上计算，避免祖先变量提前计算导致局部旋钮无效。

表面使用 `::before` 绘制纹理。在需要独立玻璃底层的浏览器上，`::after` 绘制透光与模糊。第三方组件已有装饰伪元素时，可将表面标记放在单独的容器上。

### 主材与饰面

主材决定底纹与透光。饰面提供反光的方向、色调与过渡宽度。默认按原语与部位自动调配。现代卡片带平直的玻璃反光，中式卡片带纸面暖光，苏式卡片带窄金属反光，像素原语保留硬边。按钮与键帽用硅胶式宽高光，旋钮和工具条用金属式窄高光。暗色主题降低装饰曝光。

同一作用域可选第二种材质作为饰面。木头加液态玻璃会保留木纹和实体底，产生清漆般的反光。换以拟态玻璃为主材，表面才会透出背景。八种内置材质均可作主材或饰面。

```html
<article class="icen-card" data-icen-flavor="wood" data-icen-flavor-finish="liquid"
  style="--icen-flavor-strength: .6; --icen-flavor-mix: .45">木纹漆面</article>
```

`--icen-flavor-mix` 独立控制饰面贡献（0–1，默认 .35）。设为 0 可单独查看主材。省略 `data-icen-flavor-finish` 使用自动饰面。局部重新指定主材时，饰面也回到自动。JS 的 `setFlavor({ flavor: 'wood', finish: 'liquid', strength: .6, mix: .45 })`、恢复、持久化及 portal 快照使用同一配方。旧 v1 设置直接沿用。

未知 ID 无效果，保留属性，以便延迟加载品牌 CSS。持久化包含版本号，忽略不支持的版本；不保存生成 CSS 或任意脚本。

## 数据展示适配原则

| 组件 | 计划承载部位 | 保持清晰的部位 |
| --- | --- | --- |
| 按钮 / 分段选择 / 滑块 / 开关 | 实体按钮面、选中段与握持钮 | 透明按钮、轨道、加载标记与焦点环 |
| 输入框 / 选择器 | 输入框边唇、选择器触发面 | 编辑区、插入点与错误边框 |
| 工具条 / 弹窗 / 浮层 | 工具条底、弹窗与浮层标题 | 弹层正文、菜单选项与遮罩 |
| card / media-card | 默认卡片底或显式封面 | 图像、前景按钮、徽章 |
| table / datatable | 表头、工具栏与页脚 | 单元格正文、选中状态、排序和拖拽手柄 |
| list / accordion | 列表承载面、折叠标题 | 勾选、文本、展开内容 |
| desc / timeline / tree | 描述标签、时间节点、树图标 | 值、连接线、选择状态 |
| code-block | 标题栏 | 代码、行号、diff 颜色 |
| avatar / badge / kbd | 非照片头像底、徽章底、键帽 | 照片、字形、语义颜色 |
| carousel / scroll-area | 导航序号、滚动区承载面 | 媒体、滚动条与遮罩 |
| empty / rating | 空态图标底；评分保留原样 | 说明与操作、评分图标和数值 |

“无适配”是有意设计，不为覆盖率强行加材质。所有数据展示文档需要说明落点，并提供同一风味选择与浓度控制用于验收。

## 可访问性、浮层与生命周期

高对比度和打印模式移除装饰纹理。减少透明度时玻璃回到不透明表面；不透明背景也是不支持 backdrop-filter 浏览器的降级。默认不产生动画。材质伪元素位于内容下面且不参与点击，不覆盖已有焦点环。

全局设置挂 html，body portal 自动继承。内置 modal 与 popover 在搬到 body 前会保留局部配方，关闭后恢复。自定义 portal 用 `inheritFlavor(source, portal)` 在创建时传递快照，销毁时调用返回的清理函数；需要跟随源设置变化时重新同步。`applyFlavor` 也提供可恢复的局部设置。全局变更派发类型化事件。默认不写存储；仅显式 persist 保存偏好，`initFlavor` 恢复并监听跨标签页变化。

## 验收

验证作用域覆盖、局部 off 与 none 区别、重新启用、0/.35/1 强度、自定义配方、scope 到 portal 的快照、损坏/旧版存储、SSR、销毁恢复、明暗/原语组合、减少透明度、高对比度、第三方元素、手机宽度和组件交互。构建同时保证 tokens.css + 单个 kit 与 ui.css 两条引入路径可用。
