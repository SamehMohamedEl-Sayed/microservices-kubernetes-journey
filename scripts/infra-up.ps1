<#
.SYNOPSIS  Start the local Docker infrastructure (core always; extra profiles on request).
.EXAMPLE   scripts\infra-up.ps1                    # postgres, rabbitmq, redis
.EXAMPLE   scripts\infra-up.ps1 -Observability     # + otel-collector, jaeger, prometheus, grafana
.EXAMPLE   scripts\infra-up.ps1 -Apps -Observability  # + the Orderly services in containers
#>
[CmdletBinding()]
param([switch]$Observability, [switch]$Apps, [switch]$Chaos, [switch]$Build)
$ErrorActionPreference = 'Continue'   # native tools (docker, kind, helm) write progress to stderr; we check $LASTEXITCODE instead
$envDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'environment'
if (-not (Test-Path (Join-Path $envDir '.env'))) { throw "environment/.env missing: run scripts\setup.ps1 first" }

$args_ = @('compose', '--env-file', (Join-Path $envDir '.env'), '-f', (Join-Path $envDir 'docker-compose.yml'))
if ($Observability) { $args_ += @('--profile', 'observability') }
if ($Apps)          { $args_ += @('--profile', 'apps') }
if ($Chaos)         { $args_ += @('--profile', 'chaos') }
$args_ += @('up', '-d', '--wait')
if ($Build -or $Apps) { $args_ += '--build' }

& docker @args_
if ($LASTEXITCODE -ne 0) { throw "docker compose up failed" }
& docker compose --env-file (Join-Path $envDir '.env') -f (Join-Path $envDir 'docker-compose.yml') ps --format 'table {{.Name}}\t{{.Status}}\t{{.Ports}}'
Write-Host "`nUIs: RabbitMQ http://localhost:15673" -ForegroundColor Green
if ($Observability -or $Apps) { Write-Host "     Jaeger http://localhost:16686" -ForegroundColor Green }
if ($Observability) { Write-Host "     Grafana http://localhost:3300  Prometheus http://localhost:19090" -ForegroundColor Green }
if ($Apps) { Write-Host "     Gateway http://localhost:8090/catalog/products" -ForegroundColor Green }
