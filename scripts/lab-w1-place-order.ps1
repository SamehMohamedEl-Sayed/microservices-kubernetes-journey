<#
.SYNOPSIS  Week 1 lab helper: place one order through the gateway and print the result + timing.
.EXAMPLE   scripts\lab-w1-place-order.ps1
.EXAMPLE   scripts\lab-w1-place-order.ps1 -Gateway http://localhost:8090   # containerised gateway (-Apps profile)
#>
[CmdletBinding()]
param(
  [string]$Gateway = 'http://localhost:8080',
  [string]$CustomerId = 'cust-001',
  [string]$IdempotencyKey = [guid]::NewGuid().ToString(),
  [switch]$Quiet
)
$body = @{
  customerId = $CustomerId
  lines = @(
    @{ productId = '11111111-0000-0000-0000-000000000001'; quantity = 1 },
    @{ productId = '11111111-0000-0000-0000-000000000002'; quantity = 2 },
    @{ productId = '11111111-0000-0000-0000-000000000005'; quantity = 1 }
  )
} | ConvertTo-Json -Depth 5

$sw = [Diagnostics.Stopwatch]::StartNew()
try {
  $r = Invoke-WebRequest -UseBasicParsing -Method Post -Uri "$Gateway/ordering/orders" -Body $body `
        -ContentType 'application/json' -Headers @{ 'Idempotency-Key' = $IdempotencyKey }
  $sw.Stop()
  if ($Quiet) { Write-Host ("{0} {1,6} ms" -f $r.StatusCode, $sw.ElapsedMilliseconds) }
  else { Write-Host "HTTP $($r.StatusCode) in $($sw.ElapsedMilliseconds) ms  (key $IdempotencyKey)"; $r.Content }
} catch {
  $sw.Stop()
  $code = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 'ERR' }
  Write-Host ("{0} {1,6} ms  {2}" -f $code, $sw.ElapsedMilliseconds, $_.Exception.Message) -ForegroundColor Yellow
}
