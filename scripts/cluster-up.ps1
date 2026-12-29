<#
.SYNOPSIS  Create the 3-node kind cluster "orderly" (idempotent) and install metrics-server.
.PARAMETER Smoke  Deploy a 2-replica echo service and test in-cluster DNS + Service routing.
.NOTES     ~1-2 min first time. Uses ~1.5 GB RAM. Stop with scripts\cluster-down.ps1.
#>
[CmdletBinding()]
param([switch]$Smoke, [switch]$SkipMetricsServer)
$ErrorActionPreference = 'Continue'   # native tools (docker, kind, helm) write progress to stderr; we check $LASTEXITCODE instead
$k8sDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'environment\kubernetes'
$links = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links'
if ((Test-Path $links) -and ($env:Path -notlike "*$links*")) { $env:Path += ";$links" }

$existing = & kind get clusters 2>$null
if ($existing -contains 'orderly') {
  Write-Host "kind cluster 'orderly' already exists"
  # nodes may be stopped after a Docker restart
  docker start orderly-control-plane orderly-worker orderly-worker2 | Out-Null
} else {
  & kind create cluster --config (Join-Path $k8sDir 'kind-cluster.yaml') --wait 120s
  if ($LASTEXITCODE -ne 0) { throw "kind create cluster failed" }
}
& kubectl config use-context kind-orderly | Out-Null
# After a resume the API server answers before RBAC is loaded (transient 403s): wait until it really serves.
for ($i = 0; $i -lt 30; $i++) { & kubectl get nodes 2>$null | Out-Null; if ($LASTEXITCODE -eq 0) { break }; Start-Sleep 2 }
& kubectl wait --for=condition=Ready nodes --all --timeout=120s
& kubectl get nodes -L zone -o wide

if (-not $SkipMetricsServer) {
  Write-Host "`nInstalling metrics-server (needed for kubectl top + HPA)..."
  & helm repo add metrics-server https://kubernetes-sigs.github.io/metrics-server/ --force-update | Out-Null
  & helm upgrade --install metrics-server metrics-server/metrics-server -n kube-system `
      --set 'args={--kubelet-insecure-tls}' --wait --timeout 3m | Out-Null
  Write-Host "metrics-server ready"
}

if ($Smoke) {
  Write-Host "`nSmoke test..."
  & kubectl apply -f (Join-Path $k8sDir 'smoke-test.yaml') | Out-Null
  & kubectl -n smoke rollout status deploy/echo --timeout=120s
  & kubectl -n smoke get pods -o wide
  $out = & kubectl -n smoke run curl --rm -i --restart=Never --image=curlimages/curl:8.11.1 -- -s http://echo.smoke.svc.cluster.local
  if ("$out" -match 'orderly-cluster-ok') { Write-Host "SMOKE OK: DNS + Service + Pod networking work" -ForegroundColor Green }
  else { Write-Warning "Smoke test unexpected output: $out" }
  & kubectl delete namespace smoke --wait=false | Out-Null
}
