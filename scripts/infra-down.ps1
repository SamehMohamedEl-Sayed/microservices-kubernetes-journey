<#
.SYNOPSIS  Stop all Orderly containers (every profile). -Purge also deletes the data volumes.
#>
[CmdletBinding()]
param([switch]$Purge)
$envDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'environment'
$a = @('compose', '--env-file', (Join-Path $envDir '.env'), '-f', (Join-Path $envDir 'docker-compose.yml'),
       '--profile', 'observability', '--profile', 'apps', '--profile', 'chaos', 'down', '--remove-orphans')
if ($Purge) {
  $answer = Read-Host "Delete ALL Orderly volumes (postgres, rabbitmq, redis, prometheus, grafana data)? Type yes"
  if ($answer -ne 'yes') { Write-Host "Aborted."; return }
  $a += '-v'
}
& docker @a
