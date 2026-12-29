<#
.SYNOPSIS  Stop or delete the kind cluster.
.PARAMETER Delete  Delete the cluster entirely (default: just stop the node containers, keeping state).
#>
[CmdletBinding()]
param([switch]$Delete)
$links = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links'
if ((Test-Path $links) -and ($env:Path -notlike "*$links*")) { $env:Path += ";$links" }
if ($Delete) { & kind delete cluster --name orderly }
else {
  docker stop orderly-control-plane orderly-worker orderly-worker2 | Out-Null
  Write-Host "Cluster nodes stopped (state kept). Resume with scripts\cluster-up.ps1"
}
