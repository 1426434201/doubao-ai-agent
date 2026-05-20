# Netlify 部署说明

## 一键部署

1. 解压 **`deploy/doubao-ai-agent-netlify.zip`**
2. 登录 [Netlify](https://app.netlify.com/) → **Add new site** → **Deploy manually**
3. 将 zip 解压后的**整个文件夹**拖入上传区（需包含 `netlify.toml`、`public/`、`netlify/`）
4. 部署完成后用 **HTTPS** 地址访问，例如：`https://你的站点名.netlify.app`

## 目录结构（zip 根目录）

```
netlify.toml          ← 必填
public/
  index.html          ← 已内联协议/音频模块
netlify/
  edge-functions/
    realtime.js       ← API 密钥已写死，WebSocket 代理必填
```

**不要只上传 `index.html` 一个文件**，必须包含 `netlify.toml` 和 `netlify/edge-functions/realtime.js`。

## 部署后自检（重要）

浏览器打开：

`https://你的站点.netlify.app/api/realtime`

- 若显示 **`WebSocket upgrade required`** → 代理已部署成功，可去首页点「唤醒 AI」
- 若显示 **404** → 未部署 Edge Function，请按下方方式 A/B 重新上传

## 使用注意

- 必须使用 **HTTPS** 页面，浏览器才允许麦克风。
- 控制台出现 **WebSocket 1006** 且 `/api/realtime` 为 404：说明只上传了网页，没有上传 `netlify` 代理。
- 若 Edge 仍不通：部署 `relay/` 到 [Render](https://render.com)（免费），把 `wss://你的服务.onrender.com` 填进 `index.html` 的 `EXTERNAL_WS_RELAY`。
- 密钥写在 `netlify/edge-functions/realtime.js` 中，公开仓库请勿泄露。

## 修改密钥

编辑 `netlify/edge-functions/realtime.js` 顶部的 `DOUBAO_APP_ID`、`DOUBAO_ACCESS_KEY` 等常量后重新上传部署。
