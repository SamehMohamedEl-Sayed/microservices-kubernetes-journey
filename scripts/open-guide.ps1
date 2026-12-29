<#
.SYNOPSIS  Rebuild the guide bundle and open index.html in the default browser (works from file://, no server).
#>
& (Join-Path $PSScriptRoot 'build-guide.ps1')
Start-Process (Join-Path (Split-Path -Parent $PSScriptRoot) 'index.html')
