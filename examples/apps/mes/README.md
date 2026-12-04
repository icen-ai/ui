# Linework

选择产线查看工单与实时汇总。试着隔离批次，查看处置建议、填写复检依据并放行，然后报工并查询班组日志。所有操作只修改浏览器里的样本工单。

## 本地启动

下载文档站的独立源码 ZIP，解压后在含有 `package.json` 的目录运行：

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点，使用 `npm run preview` 本地查看。在完整仓库中，可从 `examples/` 执行 `npm ci` 和 `npm run dev -- --open /apps/mes/`。
