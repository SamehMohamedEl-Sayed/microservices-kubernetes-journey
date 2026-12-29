<#
.SYNOPSIS  Check tools, Docker, containers, databases, endpoints and (if present) the kind cluster.
.PARAMETER Services  Also check the Orderly services on :8080-8082 (when you're running them).
#>
[CmdletBinding()]
param([switch]$Services)
$root = Split-Path -Parent $PSScriptRoot
$links = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links'
if ((Test-Path $links) -and ($env:Path -notlike "*$links*")) { $env:Path += ";$links" }
$fail = 0
function Ok($m)   { Write-Host "  [ok]   $m" -ForegroundColor Green }
function Bad($m)  { Write-Host "  [FAIL] $m" -ForegroundColor Red; $script:fail++ }
function Info($m) { Write-Host "  [--]   $m" -ForegroundColor DarkGray }
function First($cmd) { try { (& $cmd[0] $cmd[1..($cmd.Length-1)] 2>$null | Select-Object -First 1) } catch { $null } }

Write-Host "`nTools" -ForegroundColor Cyan
$checks = [ordered]@{
  'docker'  = @('docker', '--version')
  'dotnet'  = @('dotnet', '--version')
  'kubectl' = @('kubectl', 'version', '--client')
  'kind'    = @('kind', 'version')
  'helm'    = @('helm', 'version', '--short')
  'k9s'     = @('k9s', 'version', '--short')
}
foreach ($k in $checks.Keys) {
  if (Get-Command $k -ErrorAction SilentlyContinue) { Ok ("{0,-8} {1}" -f $k, (First $checks[$k])) }
  elseif ($k -eq 'k9s') { Info "k9s (optional) not installed" }
  else { Bad "$k missing: run scripts\setup.ps1" }
}
if (-not ((& dotnet --list-sdks 2>$null) -match '^10\.')) { Bad ".NET 10 SDK not found" }

Write-Host "`nDocker" -ForegroundColor Cyan
$engine = docker info --format '{{.ServerVersion}} | {{.NCPU}} CPUs | {{.MemTotal}}' 2>$null
if ($LASTEXITCODE -ne 0 -or -not $engine) { Bad "Docker engine not reachable (start Docker Desktop)"; Write-Host ""; exit 1 }
$parts = $engine -split ' \| '; Ok ("engine {0}, {1}, {2:N1} GB RAM" -f $parts[0], $parts[1], ([double]$parts[2] / 1GB))
if (-not (Test-Path (Join-Path $root 'environment\.env'))) { Bad "environment/.env missing: run scripts\setup.ps1" }

Write-Host "`nContainers" -ForegroundColor Cyan
$running = docker ps --filter "name=orderly-" --format '{{.Names}}|{{.Status}}'
foreach ($c in 'orderly-postgres', 'orderly-rabbitmq', 'orderly-redis') {
  $line = $running | Where-Object { $_ -like "$c|*" }
  if (-not $line) { Bad "$c not running (scripts\infra-up.ps1)"; continue }
  if ($line -match 'healthy') { Ok $line.Replace('|', '  ') } else { Bad "$($line.Replace('|','  ')) (not healthy yet)" }
}
$running | Where-Object { $_ -notmatch '^orderly-(postgres|rabbitmq|redis)\|' } | ForEach-Object { Info ($_.Replace('|', '  ')) }

if ($running -match 'orderly-postgres') {
  Write-Host "`nDatabases (database-per-service)" -ForegroundColor Cyan
  $dbs = docker exec orderly-postgres psql -U orderly_admin -d postgres -tAc "select string_agg(datname, ',' order by datname) from pg_database where datname not in ('postgres','template0','template1')" 2>$null
  if ($dbs -match 'catalog' -and $dbs -match 'ordering') { Ok "databases: $dbs" } else { Bad "service databases missing (got '$dbs'); volume predates init script? see environment/README.md" }
  $svcPw = ((Get-Content (Join-Path $root 'environment\.env')) | Where-Object { $_ -like 'SERVICE_DB_PASSWORD=*' }) -replace '^SERVICE_DB_PASSWORD=', ''
  $own = docker exec -e PGPASSWORD=$svcPw orderly-postgres psql -h 127.0.0.1 -U catalog_svc -d catalog -tAc "select 1" 2>&1
  $cross = docker exec -e PGPASSWORD=$svcPw orderly-postgres psql -h 127.0.0.1 -U catalog_svc -d ordering -tAc "select 1" 2>&1
  if ("$own".Trim() -eq '1' -and "$cross" -match 'permission denied') { Ok "catalog_svc can open catalog but NOT ordering (ownership enforced)" }
  else { Bad "ownership check unexpected: own='$own' cross='$cross'" }
}

Write-Host "`nEndpoints" -ForegroundColor Cyan
function Probe($name, $url) {
  try { $r = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 4; Ok "$name $url -> $($r.StatusCode)" }
  catch { Bad "$name $url -> $($_.Exception.Message)" }
}
if ($running -match 'orderly-rabbitmq') { Probe 'RabbitMQ UI ' 'http://localhost:15673' }
if ($running -match 'orderly-jaeger')   { Probe 'Jaeger      ' 'http://localhost:16686' }
if ($running -match 'orderly-grafana')  { Probe 'Grafana     ' 'http://localhost:3300/api/health' }
if ($running -match 'orderly-prometheus') { Probe 'Prometheus  ' 'http://localhost:19090/-/ready' }
if ($running -match 'orderly-gateway')  { Probe 'Gateway (container)' 'http://localhost:8090/catalog/products' }
if ($Services) {
  Probe 'Catalog  ' 'http://localhost:8081/health/ready'
  Probe 'Ordering ' 'http://localhost:8082/health/ready'
  Probe 'Gateway  ' 'http://localhost:8080/catalog/products'
}

Write-Host "`nKubernetes" -ForegroundColor Cyan
if ((& kind get clusters 2>$null) -contains 'orderly') {
  $nodes = kubectl --context kind-orderly get nodes --no-headers 2>$null
  if ($nodes) { $nodes | ForEach-Object { Ok ($_ -replace '\s+', ' ') } } else { Info "cluster 'orderly' exists but is stopped (scripts\cluster-up.ps1)" }
} else { Info "no kind cluster (create with scripts\cluster-up.ps1; needed from Week 7)" }

Write-Host "`nGuide" -ForegroundColor Cyan
if (Test-Path (Join-Path $root 'guide\content.js')) { Ok "guide/content.js present (open index.html)" } else { Bad "guide/content.js missing: scripts\build-guide.ps1" }

Write-Host ""
if ($fail) { Write-Host "$fail check(s) failed" -ForegroundColor Red; exit 1 } else { Write-Host "All checks passed" -ForegroundColor Green; exit 0 }
