/**
 * Cloudflare Worker — 豆包 WebSocket 代理
 * 部署：Cloudflare 控制台 → Workers → 创建 → 粘贴本文件 → 保存并部署
 * 得到地址如 wss://doubao-ws.你的子域.workers.dev ，填到 index.html 的 EXTERNAL_WS_RELAY
 */
const UPSTREAM = "wss://openspeech.bytedance.com/api/v3/realtime/dialogue";
const APP_ID = "5974261493";
const ACCESS_KEY = "WApBcCGx23tlYAZ9rw4ikSMqqAwhYZZC";
const APP_KEY = "PlgvMymc7f3tQnJ6";
const RESOURCE_ID = "volc.speech.dialog";

export default {
  async fetch(request) {
    const upgrade = request.headers.get("Upgrade") || "";
    if (upgrade.toLowerCase() !== "websocket") {
      return new Response("Doubao WS relay OK. Connect via WebSocket.", {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    const upstream = new WebSocket(UPSTREAM, {
      headers: {
        "X-Api-App-ID": APP_ID,
        "X-Api-Access-Key": ACCESS_KEY,
        "X-Api-Resource-Id": RESOURCE_ID,
        "X-Api-App-Key": APP_KEY,
        "X-Api-Connect-Id": crypto.randomUUID(),
      },
    });

    const pending = [];
    const onClientMsg = (ev) => {
      if (upstream.readyState === WebSocket.OPEN) upstream.send(ev.data);
      else pending.push(ev.data);
    };
    server.addEventListener("message", onClientMsg);

    upstream.addEventListener("open", () => {
      server.removeEventListener("message", onClientMsg);
      const pipe = (a, b) => {
        a.addEventListener("message", (e) => {
          if (b.readyState === WebSocket.OPEN) b.send(e.data);
        });
        a.addEventListener("close", () => { try { b.close(); } catch (_) {} });
        a.addEventListener("error", () => { try { b.close(); } catch (_) {} });
      };
      pipe(server, upstream);
      pipe(upstream, server);
      for (const d of pending) upstream.send(d);
    });

    upstream.addEventListener("error", () => {
      try { server.close(); } catch (_) {}
    });

    return new Response(null, { status: 101, webSocket: client });
  },
};
