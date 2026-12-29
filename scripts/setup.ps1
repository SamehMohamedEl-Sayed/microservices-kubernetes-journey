<#
.SYNOPSIS
  One-time (idempotent) setup for the Microservices & Kubernetes program.
.DESCRIPTION
  1. Checks / installs prerequisites (Docker Desktop, .NET 10 SDK, kubectl, kind, Helm, k9s) via winget.
  2. Creates environment/.env with random local passwords (never overwrites an existing one).
  3. Restores and builds the Orderly platform.
  4. Builds the HTML guide content bundle.
  Safe to re-run. Does not touch the AI Engineering program.
#>
[CmdletBinding()]
param([switch]$SkipInstall, [switch]$SkipBuild)

$ErrorActionPreference = 'Continue'   # native tools (docker, kind, helm) write progress to stderr; we check $LASTEXITCODE instead
$root = Split-Path -Parent $PSScriptRoot

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Test-Cmd($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }

Write-Step "Prerequisites"
$tools = @(
  @{ Cmd = 'docker';  Id = 'Docker.DockerDesktop';    Note = 'Docker Desktop (WSL2 backend)' },
  @{ Cmd = 'dotnet';  Id = 'Microsoft.DotNet.SDK.10'; Note = '.NET 10 SDK' },
  @{ Cmd = 'kubectl'; Id = 'Kubernetes.kubectl';      Note = 'kubectl' },
  @{ Cmd = 'kind';    Id = 'Kubernetes.kind';         Note = 'kind (Kubernetes in Docker)' },
  @{ Cmd = 'helm';    Id = 'Helm.Helm';               Note = 'Helm 4' },
  @{ Cmd = 'k9s';     Id = 'Derailed.k9s';            Note = 'k9s terminal UI (optional)' }
)
foreach ($t in $tools) {
  if (Test-Cmd $t.Cmd) { Write-Host ("  [ok]      {0,-8} {1}" -f $t.Cmd, $t.Note) -ForegroundColor Green; continue }
  if ($SkipInstall) { Write-Host ("  [missing] {0,-8} install: winget install --id {1} -e" -f $t.Cmd, $t.Id) -ForegroundColor Yellow; continue }
  Write-Host ("  [install] {0} via winget ({1})" -f $t.Cmd, $t.Id) -ForegroundColor Yellow
  winget install --id $t.Id -e --silent --accept-source-agreements --accept-package-agreements | Out-Null
}
# winget puts shims here; make them visible to this session without a restart
$links = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links'
if ((Test-Path $links) -and ($env:Path -notlike "*$links*")) { $env:Path += ";$links" }

if (-not ((& dotnet --list-sdks) -match '^10\.')) { Write-Warning ".NET 10 SDK not found. Install: winget install Microsoft.DotNet.SDK.10" }
try { docker info --format '{{.ServerVersion}}' | Out-Null } catch { Write-Warning "Docker engine not reachable. Start Docker Desktop and re-run." }

Write-Step "environment/.env"
$envFile = Join-Path $root 'environment\.env'
if (Test-Path $envFile) { Write-Host "  exists, kept as-is" }
else {
  function New-Secret { -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ }) }
  $content = Get-Content (Join-Path $root 'environment\.env.example') | ForEach-Object {
    if ($_ -match '^(\w+)=CHANGE_ME$') { "$($Matches[1])=$(New-Secret)" } else { $_ }
  }
  [IO.File]::WriteAllLines($envFile, [string[]]$content)
  Write-Host "  created with random passwords"
}

# Platform appsettings for host-run services read user-secrets-free env: write a local override file
$devSettings = Join-Path $root 'platform\appsettings.Local.json'
$vals = @{}; Get-Content $envFile | Where-Object { $_ -match '^\w+=' } | ForEach-Object { $k, $v = $_ -split '=', 2; $vals[$k] = $v }
$pw = $vals['SERVICE_DB_PASSWORD']
@"
{
  "ConnectionStrings": {
    "CatalogDb":  "Host=localhost;Port=15432;Database=catalog;Username=catalog_svc;Password=$pw",
    "OrderingDb": "Host=localhost;Port=15432;Database=ordering;Username=ordering_svc;Password=$pw"
  }
}
"@ | Set-Content -Path $devSettings -Encoding utf8
Write-Host "  platform/appsettings.Local.json written (git-ignored; used by dotnet run)"

if (-not $SkipBuild) {
  Write-Step "Build Orderly platform"
  dotnet build (Join-Path $root 'platform\Orderly.slnx') -c Debug --nologo -v q
  if ($LASTEXITCODE -ne 0) { throw "platform build failed" }
}

Write-Step "Build HTML guide content"
& (Join-Path $PSScriptRoot 'build-guide.ps1')

Write-Host "`nSetup complete. Next:" -ForegroundColor Green
Write-Host "  scripts\infra-up.ps1            # start postgres, rabbitmq, redis"
Write-Host "  scripts\verify-env.ps1          # check everything"
Write-Host "  scripts\open-guide.ps1          # open the interactive guide"
