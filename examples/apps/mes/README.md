# Linework

选择产线查看工单与实时汇总。试着隔离批次，查看处置建议、填写复检依据并放行，然后报工并查询班组日志。所有操作只修改浏览器里的样本工单。

## 本地启动

解压独立源码包，在包含 `package.json` 的目录运行以下命令。[下载 mes 源码](https://ui.icen.ai/clients/source/mes.zip)

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点，使用 `npm run preview` 本地查看。在完整仓库中，可从 `examples/` 执行 `npm ci` 和 `npm run dev -- --open /apps/mes/`。
