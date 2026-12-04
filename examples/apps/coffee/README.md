# Roast Lab

自由切换商品、购物车、订单和个人护照。不同杯型和温度分开记入购物车，可继续逛店、收藏、下虚拟订单、追踪制作与取杯。咖啡产品图随源码提供。

## 本地启动

解压独立源码包，在包含 `package.json` 的目录运行以下命令。[下载 coffee 源码](https://ui.icen.ai/clients/source/coffee.zip)

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点，使用 `npm run preview` 本地查看。在完整仓库中，可从 `examples/` 执行 `npm ci` 和 `npm run dev -- --open /apps/coffee/`。
