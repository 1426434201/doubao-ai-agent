$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$DeployDir = Join-Path $Root "deploy"
$StageDir = Join-Path $DeployDir "doubao-ai-agent-netlify"
$ZipPath = Join-Path $DeployDir "doubao-ai-agent-netlify.zip"

if (-not (Test-Path $DeployDir)) { New-Item -ItemType Directory -Path $DeployDir | Out-Null }
if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
New-Item -ItemType Directory -Path $StageDir | Out-Null

Copy-Item (Join-Path $Root "netlify.toml") $StageDir -Force
Copy-Item (Join-Path $Root "NETLIFY_DEPLOY.md") $StageDir -Force
Copy-Item (Join-Path $Root "public") (Join-Path $StageDir "public") -Recurse -Force
Copy-Item (Join-Path $Root "netlify") (Join-Path $StageDir "netlify") -Recurse -Force

# 说明：若用户只上传 public 文件夹，其内已自带 netlify.toml + netlify/edge-functions
$readme = @"
========================================
  重要：Netlify 拖拽部署无法使用实时语音
========================================

/api/realtime 在 Netlify 上通常是 404，唤醒 AI 会报 WebSocket 1006。

请改用以下任一方案（详见 NETLIFY_FIX.md）：

1. 【推荐】deploy/doubao-ai-agent-render.zip
   上传到 Render.com 部署整站

2. 把 relay/ 部署到 Render，把 wss 地址填进
   public/index.html 的 EXTERNAL_WS_RELAY，再上传 Netlify

========================================
"@
Copy-Item (Join-Path $Root "NETLIFY_FIX.md") (Join-Path $StageDir "NETLIFY_FIX.md") -Force
Set-Content -Path (Join-Path $StageDir "请先读我-部署说明.txt") -Value $readme -Encoding UTF8

if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }
Compress-Archive -Path $StageDir -DestinationPath $ZipPath -CompressionLevel Optimal
Remove-Item -Recurse -Force $StageDir

$mb = [math]::Round((Get-Item $ZipPath).Length / 1MB, 2)
Write-Host "Netlify zip: $ZipPath ($mb MB)" -ForegroundColor Green
