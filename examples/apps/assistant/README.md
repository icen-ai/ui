# Folio

按项目资料检索段落、核对引用、导入 TXT 或 Markdown，将结果留在可编辑的笔记中。

## 本地启动

解压独立源码包，在包含 `package.json` 的目录运行以下命令。[下载 assistant 源码](https://ui.icen.ai/clients/source/assistant.zip)

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点，使用 `npm run preview` 本地查看。在完整仓库中，可从 `examples/` 执行 `npm ci` 和 `npm run dev -- --open /apps/assistant/`。

## 连接模型

默认在浏览器内按资料检索与摘录。若要使用真实模型，在运行 Vite 的终端设置 `ICEN_CHAT_BASE_URL`（OpenAI 兼容 API 根地址，如 `http://localhost:11434/v1`）、`ICEN_CHAT_MODEL`，以及服务要求的 `ICEN_CHAT_API_KEY`，然后重启开发服务。发送消息时，当前选中的资料和对话上下文会发送到你配置的服务。密钥仅由 Node 进程读取。静态托管默认使用本地助手；连接模型时使用附带的服务端中间件。
