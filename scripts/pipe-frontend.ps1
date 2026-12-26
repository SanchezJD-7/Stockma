$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
docker run --rm `
  -v "${root}:/src" `
  -w /tmp `
  node:22 `
  bash -lc "cp -r /src/frontend/web /tmp/web && rm -rf /tmp/web/node_modules && cd /tmp/web && npm ci && npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
