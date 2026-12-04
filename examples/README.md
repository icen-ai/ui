# ICEN 应用示例

六款 React + Vite 客户端与文档站使用同一套源码。在线可以切换工作空间，也可以独立打开一个应用。每款应用的下载包都带有可编辑的组件、样式、示例数据、资源和 npm 锁文件。[在线体验](https://ui.icen.ai/demo/)

| 应用 | 可体验的工作流程 | 源码 |
| --- | --- | --- |
| 月黑客 · 手机咖啡馆 | 门店自提与外送、客制化饮品、商城寄送与电子礼卡、会员钱包、订单与再来一单 | [目录](apps/coffee/) · [ZIP](https://ui.icen.ai/clients/source/coffee.zip) |
| Postroom 邮件 | 多账号收发、会话与通讯录、附件、定时投递、AI 回执和写信润色 | [目录](apps/mail/) · [ZIP](https://ui.icen.ai/clients/source/mail.zip) |
| Side A 音乐 | 浏览唱片、试听六首原创音轨、拖动进度、收藏、编排电台与队列 | [目录](apps/music/) · [ZIP](https://ui.icen.ai/clients/source/music.zip) |
| Folio 研究助手 | 导入文档、选择资料、提问、核对引用、编辑和导出研究笔记 | [目录](apps/assistant/) · [ZIP](https://ui.icen.ai/clients/source/assistant.zip) |
| Linework 制造执行 | 按产线跟踪工单，开工、隔离批次、复检放行、报工、追溯记录 | [目录](apps/mes/) · [ZIP](https://ui.icen.ai/clients/source/mes.zip) |
| Formulary 产品生命周期 | 检视可旋转的装配图和物料清单，创建、退回或批准工程变更，核对历史版本 | [目录](apps/plm/) · [ZIP](https://ui.icen.ai/clients/source/plm.zip) |

## 从单个应用开始

以咖啡应用为例。在装有 Node.js 22 和 npm 的机器上运行以下命令。

```sh
curl -fL https://ui.icen.ai/clients/source/coffee.zip -o coffee.zip
unzip coffee.zip
cd coffee
npm ci
npm run dev
```

打开终端输出的本地地址，修改 `App.jsx` 和 `style.css` 即可查看效果。运行 `npm run build` 可将 `dist/` 放到静态站点，`npm run preview` 可以在本机预览构建结果。

## 从仓库开发

```sh
git clone --filter=blob:none --sparse https://github.com/icen-ai/ui.git
cd ui
git sparse-checkout set examples
cd examples
npm ci
npm run dev -- --open /apps/coffee/
```

将地址中的 `coffee` 换成表中目录的名称即可切换应用。`apps/` 存放各客户端的交互、数据和素材，`shared/` 提供基于 ICEN UI 的控件、弹窗和语言适配。`catalog.json` 登记展示顺序、名称与主材和饰面。文档站根据这些目录构建展示页面和源码包。

## 数据和助手

业务数据保存在当前浏览器。订单、邮件发送和工单审批都可以用样例身份体验。音乐文件和封面随源码提供，可在本地播放。Folio 默认在所选资料中检索并摘录，支持连接自己运行或托管的 OpenAI 兼容模型。服务端配置和数据流见 [Folio 接入说明](apps/assistant/README.md)。
