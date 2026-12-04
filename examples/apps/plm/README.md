# Formulary

旋转或展开灯具装配模型，选择物料并创建工程变更，分析对采购和装配的影响，送审、退回或批准。发布后可以对照新旧版本的用量和材料。

## 本地启动

解压独立源码包，在包含 `package.json` 的目录运行以下命令。[下载 plm 源码](https://ui.icen.ai/clients/source/plm.zip)

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点，使用 `npm run preview` 本地查看。在完整仓库中，可从 `examples/` 执行 `npm ci` 和 `npm run dev -- --open /apps/plm/`。
