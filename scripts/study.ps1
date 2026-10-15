param([ValidateSet('start', 'stop', 'status')][string]$Mode = 'status')
$ErrorActionPreference = 'Stop'
$studyRepo = Split-Path -Parent $PSScriptRoot
$studyEntry = Join-Path $studyRepo 'study/scripts/serve.mjs'
$studyRuntime = Join-Path $studyRepo 'data/runtime'
$studyStateFile = Join-Path $studyRuntime 'study-server.json'
$studyProcess = $null
if (Test-Path -LiteralPath $studyStateFile) {
    $studySaved = Get-Content -LiteralPath $studyStateFile -Raw | ConvertFrom-Json
    $studyCandidate = Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$studySaved.processId)" -ErrorAction SilentlyContinue
    if ($studyCandidate -and $studyCandidate.Name -eq 'node.exe' -and $studyCandidate.CommandLine.Contains($studyEntry)) { $studyProcess = $studyCandidate }
}
if ($Mode -eq 'stop') {
    if ($studyProcess) { Stop-Process -Id $studyProcess.ProcessId; Write-Output 'Flow study stopped.' }
    else { Write-Output 'Flow study is not running.' }
    if (Test-Path -LiteralPath $studyStateFile) { Remove-Item -LiteralPath $studyStateFile }
    exit 0
}
if ($Mode -eq 'status') {
    if ($studyProcess) { Write-Output 'Flow study is running: http://localhost:2010/' }
    else { Write-Output 'Flow study is not running.' }
    exit 0
}
if ($studyProcess) { Write-Output 'Flow study is already running: http://localhost:2010/'; exit 0 }
if (-not (Test-Path -LiteralPath (Join-Path $studyRepo 'study/dist/index.html'))) { throw 'Run npm run study:build first.' }
$studyPort = Get-NetTCPConnection -LocalPort 2010 -State Listen -ErrorAction SilentlyContinue
if ($studyPort) { throw 'Port 2010 is in use. Stop the study development server before starting the background server.' }
New-Item -ItemType Directory -Force -Path $studyRuntime | Out-Null
$studyNode = (Get-Command node).Source
$studyStarted = Start-Process -FilePath $studyNode -ArgumentList @('"' + $studyEntry + '"') -WorkingDirectory $studyRepo -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $studyRuntime 'study.log') -RedirectStandardError (Join-Path $studyRuntime 'study.error.log')
@{ processId = $studyStarted.Id; port = 2010 } | ConvertTo-Json | Set-Content -LiteralPath $studyStateFile -Encoding utf8
Write-Output 'Flow study started: http://localhost:2010/'
Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.AddressState -eq 'Preferred' } | ForEach-Object { Write-Output ('Tablet on the same network: http://' + $_.IPAddress + ':2010/') }
