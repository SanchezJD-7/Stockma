$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
docker run --rm `
  -v "${root}:/src" `
  -v /var/run/docker.sock:/var/run/docker.sock `
  -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal `
  -e TESTCONTAINERS_RYUK_DISABLED=true `
  -w /tmp/backend `
  mcr.microsoft.com/dotnet/sdk:9.0 `
  bash -lc "cp -r /src/backend /tmp/backend && find /tmp/backend -type d \( -name bin -o -name obj \) -prune -exec rm -rf {} + && dotnet restore Stockma.sln && dotnet build Stockma.sln --no-restore -c Release && dotnet test Stockma.sln --no-build -c Release --verbosity normal"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
