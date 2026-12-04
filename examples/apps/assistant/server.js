// Optional OpenAI-compatible provider. Credentials are read by Node, never Vite's client.
export function chatService() {
  const base = process.env.ICEN_CHAT_BASE_URL,
    model = process.env.ICEN_CHAT_MODEL;
  const enabled = Boolean(base && model);
  function install(server) {
    server.middlewares.use('/api/chat', async (req, res) => {
      const send = (code, data) => {
        res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(data));
      };
      if (!enabled) return send(503, { error: 'Provider is not configured' });
      if (req.method !== 'POST') return send(405, { error: 'POST required' });
      if (!['http://', 'https://'].some((scheme) => req.headers.origin === scheme + req.headers.host))
        return send(403, { error: 'Same-origin requests only' });
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      res.on('close', () => controller.abort());
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body) > 160000) return send(413, { error: 'Context is too large' });
        }
        const { messages } = JSON.parse(body);
        if (
          !Array.isArray(messages) ||
          !messages.length ||
          messages.length > 30 ||
          messages.some((m) => !m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string')
        )
          return send(400, { error: 'Invalid conversation' });
        const result = await fetch(base.replace(/\/$/, '') + '/chat/completions', {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.ICEN_CHAT_API_KEY
              ? { Authorization: 'Bearer ' + process.env.ICEN_CHAT_API_KEY }
              : {}),
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content:
                  'Use only the attached sources as reference material. Cite them by number. Clearly identify missing evidence.',
              },
              ...messages,
            ],
          }),
        });
        if (!result.ok) return send(502, { error: 'The configured model returned an error' });
        const content = (await result.json()).choices?.[0]?.message?.content;
        if (typeof content !== 'string') return send(502, { error: 'No text response' });
        send(200, { text: content });
      } catch {
        if (!res.destroyed) send(400, { error: 'Request failed or timed out' });
      } finally {
        clearTimeout(timeout);
      }
    });
  }
  return {
    name: 'folio-local-provider',
    config: () => ({ define: { 'import.meta.env.VITE_ICEN_CHAT': JSON.stringify(enabled ? 'on' : 'off') } }),
    configureServer: install,
    configurePreviewServer: install,
  };
}
