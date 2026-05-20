/**
 * 豆包 WebSocket 中继（备用方案）
 * 若 Netlify Edge 无法代理 WebSocket，可部署本文件到 Render/Railway，
 * 并在 public/index.html 顶部设置 EXTERNAL_WS_RELAY = 'wss://你的域名.onrender.com'
 */
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = process.env.PORT || 10000;
const UPSTREAM = 'wss://openspeech.bytedance.com/api/v3/realtime/dialogue';
const APP_ID = process.env.DOUBAO_APP_ID || '5974261493';
const ACCESS_KEY = process.env.DOUBAO_ACCESS_KEY || 'WApBcCGx23tlYAZ9rw4ikSMqqAwhYZZC';
const APP_KEY = process.env.DOUBAO_APP_KEY || 'PlgvMymc7f3tQnJ6';
const RESOURCE_ID = process.env.DOUBAO_RESOURCE_ID || 'volc.speech.dialog';

const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Doubao WebSocket relay OK. Connect via wss://this-host/');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (client) => {
    const upstream = new WebSocket(UPSTREAM, {
        headers: {
            'X-Api-App-ID': APP_ID,
            'X-Api-Access-Key': ACCESS_KEY,
            'X-Api-Resource-Id': RESOURCE_ID,
            'X-Api-App-Key': APP_KEY,
            'X-Api-Connect-Id': crypto.randomUUID(),
        },
    });

    const pipe = (from, to) => {
        from.on('message', (data) => {
            if (to.readyState === WebSocket.OPEN) to.send(data);
        });
        from.on('close', () => to.close());
        from.on('error', () => to.close());
    };

    upstream.on('open', () => {
        pipe(client, upstream);
        pipe(upstream, client);
    });
    upstream.on('error', () => client.close());
});

server.listen(PORT, () => {
    console.log('Doubao WS relay on port', PORT);
});
