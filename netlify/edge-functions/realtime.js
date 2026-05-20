// 豆包实时语音 WebSocket 代理（密钥写死，仅供 Netlify 部署）
const UPSTREAM_URL = "wss://openspeech.bytedance.com/api/v3/realtime/dialogue";
const DOUBAO_APP_ID = "5974261493";
const DOUBAO_ACCESS_KEY = "WApBcCGx23tlYAZ9rw4ikSMqqAwhYZZC";
const DOUBAO_APP_KEY = "PlgvMymc7f3tQnJ6";
const DOUBAO_RESOURCE_ID = "volc.speech.dialog";

function relaySockets(a, b) {
  const forward = (from, to) => {
    from.addEventListener("message", (ev) => {
      if (to.readyState === WebSocket.OPEN) to.send(ev.data);
    });
    from.addEventListener("close", () => {
      try { to.close(); } catch (_) { /* ignore */ }
    });
    from.addEventListener("error", () => {
      try { to.close(); } catch (_) { /* ignore */ }
    });
  };
  forward(a, b);
  forward(b, a);
}

export default async (request) => {
  const upgrade = request.headers.get("upgrade") || "";
  if (upgrade.toLowerCase() !== "websocket") {
    return new Response("WebSocket upgrade required", { status: 426 });
  }

  if (typeof WebSocketPair === "undefined") {
    return new Response("WebSocket proxy not supported on this runtime", { status: 501 });
  }

  try {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    const upstream = new WebSocket(UPSTREAM_URL, {
      headers: {
        "X-Api-App-ID": DOUBAO_APP_ID,
        "X-Api-Access-Key": DOUBAO_ACCESS_KEY,
        "X-Api-Resource-Id": DOUBAO_RESOURCE_ID,
        "X-Api-App-Key": DOUBAO_APP_KEY,
        "X-Api-Connect-Id": crypto.randomUUID(),
      },
    });

    const pending = [];
    const onServerMessage = (ev) => {
      if (upstream.readyState === WebSocket.OPEN) upstream.send(ev.data);
      else pending.push(ev.data);
    };
    server.addEventListener("message", onServerMessage);
    upstream.addEventListener("open", () => {
      server.removeEventListener("message", onServerMessage);
      relaySockets(server, upstream);
      for (const data of pending) upstream.send(data);
      pending.length = 0;
    });

    upstream.addEventListener("error", () => {
      try { server.close(); } catch (_) { /* ignore */ }
    });

    return new Response(null, { status: 101, webSocket: client });
  } catch (err) {
    console.error("[realtime proxy]", err);
    return new Response("WebSocket proxy error", { status: 502 });
  }
};

export const config = { path: "/api/realtime" };
