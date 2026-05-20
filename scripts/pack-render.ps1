$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$DeployDir = Join-Path $Root "deploy"
$StageDir = Join-Path $DeployDir "doubao-ai-agent-render"
$ZipPath = Join-Path $DeployDir "doubao-ai-agent-render.zip"

$Include = @(
    "server.js", "package.json", "package-lock.json", "render.yaml",
    "public", "NETLIFY_FIX.md", "README.md"
)

if (-not (Test-Path $DeployDir)) { New-Item -ItemType Directory -Path $DeployDir | Out-Null }
if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
New-Item -ItemType Directory -Path $StageDir | Out-Null

foreach ($item in $Include) {
    $src = Join-Path $Root $item
    if (Test-Path $src) { Copy-Item $src (Join-Path $StageDir $item) -Recurse -Force }
}

if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }
Compress-Archive -Path $StageDir -DestinationPath $ZipPath -CompressionLevel Optimal
Remove-Item -Recurse -Force $StageDir
Write-Host "Render zip: $ZipPath" -ForegroundColor Green
