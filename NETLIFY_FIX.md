# Netlify 上 WebSocket 1006 的解决办法

## 原因

你的站点 `https://xxx.netlify.app/api/realtime` 返回 **404**。  
Netlify **拖拽部署** 通常**不会**运行 Edge Function，因此没有 WebSocket 代理，豆包语音连不上。

这不是密钥错误，而是 **Netlify 托管方式不支持本项目的实时语音代理**。

---

## 方案一（推荐）：改用 Render 部署整站

1. 注册 [Render](https://render.com)（可用 GitHub 登录）
2. **New → Web Service**
3. 连接本仓库，或上传项目文件夹
4. Render 会自动读 `render.yaml`，或手动设置：
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
5. 部署完成后用 Render 给的地址访问，例如：  
   `https://doubao-ai-agent.onrender.com`  
6. 用 **HTTPS 地址** 打开页面，点「唤醒 AI」即可

本地测试：`npm install` → `node server.js` → `http://localhost:3000`

---

## 方案二：Netlify 静态 + Render 只做 WebSocket 中继

1. 在 Render 部署 **`relay`** 文件夹（内有 `render.yaml`）
   - Root Directory 填：`relay`
   - Start Command：`node server.js`
2. 得到地址，例如：`https://doubao-ws-relay.onrender.com`
3. 打开 `public/index.html`，修改：

   ```javascript
   const EXTERNAL_WS_RELAY = 'wss://doubao-ws-relay.onrender.com';
   ```

   （把域名换成你的 Render 服务地址，`https` 改成 `wss`）

4. 只把更新后的 **`public/index.html`** 重新上传到 Netlify
5. 再访问 Netlify 站点测试

---

## 方案三：Cloudflare Worker 中继

1. [Cloudflare](https://dash.cloudflare.com) → Workers → 创建 Worker
2. 粘贴 `cloudflare-worker/worker.js` 全部内容 → 部署
3. 得到 `wss://你的worker.子域.workers.dev`
4. 填入 `index.html` 的 `EXTERNAL_WS_RELAY`，重新上传 Netlify

---

## 自检

| 检查项 | 正常表现 |
|--------|----------|
| Netlify `/api/realtime` | 你当前是 **404** = 不可用 |
| Render 整站 | 首页能打开，唤醒 AI 能连上 |
| 填了 EXTERNAL_WS_RELAY | Netlify 首页能唤醒 AI |

---

## 总结

- **继续只用 Netlify 拖 public 文件夹 → 一定会 1006**
- **最快**：Render 部署整站（方案一）
- **坚持 Netlify 域名**：必须加 Render/Cloudflare 中继（方案二/三）
