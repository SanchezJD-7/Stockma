$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
docker run --rm `
  -v "${root}:/src" `
  -w /src `
  node:22 `
  node scripts/check-neutral-es.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
