$ErrorActionPreference = 'Stop'

$port = 5173
$root = Join-Path $PSScriptRoot 'dist'
if (-not (Test-Path $root)) {
  Write-Host '[Error] dist folder not found. Please extract the full zip archive first.' -ForegroundColor Red
  Read-Host 'Press Enter to exit'
  exit 1
}

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.mjs'  = 'application/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
  '.woff2' = 'font/woff2'
}

$listener = New-Object System.Net.HttpListener
$boundPort = $port
$started = $false

for ($i = 0; $i -lt 10; $i++) {
  try {
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Add("http://localhost:$boundPort/")
    $listener.Start()
    $started = $true
    break
  } catch {
    $boundPort++
  }
}

if (-not $started) {
  Write-Host '[Error] Failed to bind a local port.' -ForegroundColor Red
  Read-Host 'Press Enter to exit'
  exit 1
}

$url = "http://localhost:$boundPort/"
Write-Host '======================================================' -ForegroundColor Green
Write-Host '  VGN Flash 75 HE Pro Web Driver' -ForegroundColor Green
Write-Host "  Local URL: $url" -ForegroundColor Cyan
Write-Host '  Keep this window open while using the driver.' -ForegroundColor DarkGray
Write-Host '  Press Ctrl+C or close this window to stop.' -ForegroundColor DarkGray
Write-Host '======================================================' -ForegroundColor Green

Start-Process $url

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $reqPath = $ctx.Request.Url.AbsolutePath.TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($reqPath)) {
      $reqPath = 'index.html'
    }

    $localPath = Join-Path $root ($reqPath -replace '/', '\')
    if (-not (Test-Path $localPath -PathType Leaf)) {
      $localPath = Join-Path $root 'index.html'
    }

    $ext = [System.IO.Path]::GetExtension($localPath).ToLowerInvariant()
    $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
    $bytes = [System.IO.File]::ReadAllBytes($localPath)

    $ctx.Response.StatusCode = 200
    $ctx.Response.ContentType = $contentType
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $ctx.Response.OutputStream.Close()
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
