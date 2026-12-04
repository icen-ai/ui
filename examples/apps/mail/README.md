# Postroom

在收件箱中查找邮件，查看附件与待办，将建议改写为草稿，再发送或归档。收发操作仅保存在本机。

## 本地启动

解压独立源码包，在包含 `package.json` 的目录运行以下命令。[下载 mail 源码](https://ui.icen.ai/clients/source/mail.zip)

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点，使用 `npm run preview` 本地查看。在完整仓库中，可从 `examples/` 执行 `npm ci` 和 `npm run dev -- --open /apps/mail/`。
