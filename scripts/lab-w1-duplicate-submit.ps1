<#
.SYNOPSIS  Week 1 Lab L2: fire N concurrent POST /orders with the SAME Idempotency-Key and report what happened.
.DESCRIPTION
  A correct implementation yields exactly ONE order; every response is the same 201 (or a replayed 201 / a 409
  while the first is in flight). The naive starter implementation will not.
.EXAMPLE   scripts\lab-w1-duplicate-submit.ps1 -Parallel 20
#>
[CmdletBinding()]
param(
  [int]$Parallel = 20,
  [string]$Gateway = 'http://localhost:8080'
)
Add-Type -AssemblyName System.Net.Http
$key = [guid]::NewGuid().ToString()
$customer = "dup-" + $key.Substring(0, 8)
$json = '{"customerId":"' + $customer + '","lines":[{"productId":"11111111-0000-0000-0000-000000000003","quantity":1}]}'

$client = [System.Net.Http.HttpClient]::new()
$client.Timeout = [TimeSpan]::FromSeconds(30)
$tasks = for ($i = 0; $i -lt $Parallel; $i++) {
  $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, "$Gateway/ordering/orders")
  $req.Headers.Add('Idempotency-Key', $key)
  $req.Content = [System.Net.Http.StringContent]::new($json, [Text.Encoding]::UTF8, 'application/json')
  $client.SendAsync($req)
}
try { [Threading.Tasks.Task]::WaitAll([Threading.Tasks.Task[]]$tasks) } catch { }

$codes = $tasks | ForEach-Object { if ($_.IsFaulted) { 'EXC' } else { [int]$_.Result.StatusCode } }
$bodies = $tasks | Where-Object { -not $_.IsFaulted -and [int]$_.Result.StatusCode -eq 201 } |
          ForEach-Object { $_.Result.Content.ReadAsStringAsync().Result } | Sort-Object -Unique

Write-Host "`nIdempotency-Key: $key   customer: $customer   requests: $Parallel" -ForegroundColor Cyan
Write-Host "Status codes:"
$codes | Group-Object | Sort-Object Name | ForEach-Object { Write-Host ("  {0,-4} x {1}" -f $_.Name, $_.Count) }
Write-Host "Distinct 201 bodies: $(@($bodies).Count)"

$orders = Invoke-RestMethod "$Gateway/ordering/orders?customerId=$customer"
$n = @($orders).Count
$color = if ($n -eq 1) { 'Green' } else { 'Red' }
Write-Host "Orders actually created: $n" -ForegroundColor $color
if ($n -eq 1 -and -not ($codes -contains 500)) { Write-Host "PASS: idempotent under concurrency" -ForegroundColor Green }
else { Write-Host "FAIL: see weeks/week-01/sessions/02-idempotency-under-concurrency.md" -ForegroundColor Red }
$client.Dispose()
