import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Serve static files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Set up WebSocket proxy for Doubao Realtime API
// Since the frontend cannot set custom HTTP headers for WebSocket connection,
// this proxy intercepts the request and injects the required API keys.
const wsProxy = createProxyMiddleware({
    target: 'wss://openspeech.bytedance.com',
    changeOrigin: true,
    ws: true, // Enable WebSocket proxy
    pathRewrite: {
        '^/api/realtime': '/api/v3/realtime/dialogue'
    },
    on: {
        proxyReqWs: (proxyReq, req, socket, options, head) => {
            console.log('[Proxy] Intercepted WS Upgrade request, injecting auth headers...');
            // REPLACE THESE WITH YOUR ACTUAL DOUBAO API CREDENTIALS
            // 获取方式参考文档: 火山引擎控制台
            const appId ='5974261493';
            const accessKey =  'WApBcCGx23tlYAZ9rw4ikSMqqAwhYZZC';
            
            proxyReq.setHeader('X-Api-App-ID', appId);
            proxyReq.setHeader('X-Api-Access-Key', accessKey);
            proxyReq.setHeader('X-Api-Resource-Id', 'volc.speech.dialog');
            proxyReq.setHeader('X-Api-App-Key', 'PlgvMymc7f3tQnJ6');
            
            // Optional: Generate a random UUID for connection tracking
            proxyReq.setHeader('X-Api-Connect-Id', crypto.randomUUID());
        },
        error: (err, req, res) => {
            console.error('[Proxy Error]', err);
        }
    }
});

app.use('/api/realtime', wsProxy);

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const server = app.listen(PORT, HOST, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    console.log(`Please ensure you have set DOUBAO_APP_ID and DOUBAO_ACCESS_KEY in your environment,`);
    console.log(`or replaced 'YOUR_APP_ID' and 'YOUR_ACCESS_KEY' in server.js before using.`);
});

server.on('upgrade', wsProxy.upgrade);