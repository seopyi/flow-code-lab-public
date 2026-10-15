param([ValidateSet('start','dev','build','test','stop')][string]$Mode='start')
$ErrorActionPreference = 'Stop'
$flowRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $flowRoot
if ($Mode -eq 'stop') {
  $flowProcesses = Join-Path $flowRoot 'data/runtime/app-processes.json'
  if (Test-Path -LiteralPath $flowProcesses) {
    $flowState = Get-Content -LiteralPath $flowProcesses -Raw | ConvertFrom-Json
    foreach ($flowId in @($flowState.backend,$flowState.frontend)) {
      if ($flowId) {
        $flowProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$flowId"
        if ($flowProcess -and ($flowProcess.CommandLine.Contains('flow-backend') -or $flowProcess.CommandLine.Contains($flowRoot))) { Stop-Process -Id $flowId }
      }
    }
  }
  exit 0
}
if ($Mode -in @('start','dev','test')) { & (Join-Path $PSScriptRoot 'mysql.ps1'); }
. (Join-Path $PSScriptRoot 'env.ps1')
if ($Mode -in @('start','dev','test')) { & node scripts/db-ready.mjs; if ($LASTEXITCODE) { throw 'DB not ready' } }
if ($Mode -in @('build','start','test')) {
  & npm --prefix frontend run build; if ($LASTEXITCODE) { throw 'Frontend build failed' }
  & node scripts/copy-frontend.mjs
}
if ($Mode -eq 'test') {
  $env:DB_URL = "jdbc:mysql://$($env:DB_HOST):$($env:DB_PORT)/flow_test?connectionTimeZone=UTC"
  & "$flowRoot/backend/mvnw.cmd" -f "$flowRoot/backend/pom.xml" -q verify
  if ($LASTEXITCODE) { throw 'Backend tests failed' }
  exit 0
}
if ($Mode -in @('build','start','dev')) {
  & "$flowRoot/backend/mvnw.cmd" -f "$flowRoot/backend/pom.xml" -q -DskipTests package
  if ($LASTEXITCODE) { throw 'Backend build failed' }
  if ($Mode -eq 'build') { exit 0 }
}
$flowJar = (Get-ChildItem -LiteralPath "$flowRoot/backend/target" -Filter 'flow-backend-*.jar' | Select-Object -First 1).FullName
$flowRun = Join-Path $flowRoot 'data/runtime'
New-Item -ItemType Directory -Force -Path $flowRun | Out-Null
$env:PORT = if ($Mode -eq 'dev') { '2006' } else { '2005' }
if (Get-NetTCPConnection -LocalPort ([int]$env:PORT) -State Listen -ErrorAction SilentlyContinue) { throw "포트 $env:PORT 사용 중입니다. 기존 실행을 먼저 종료해 주세요." }
$flowRunningJar = Join-Path $flowRun 'flow-backend-running.jar'
Copy-Item -LiteralPath $flowJar -Destination $flowRunningJar -Force
$flowBackend = Start-Process -FilePath "$env:JAVA_HOME/bin/java.exe" -ArgumentList '-jar',"`"$flowRunningJar`"" -WorkingDirectory $flowRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $flowRun 'backend.log') -RedirectStandardError (Join-Path $flowRun 'backend.error.log') -PassThru
@{backend=$flowBackend.Id;frontend=$null} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $flowRun 'app-processes.json')
$flowReady = $false
for ($flowAttempt=0; $flowAttempt -lt 120; $flowAttempt++) {
  if ($flowBackend.HasExited) { throw 'Spring startup failed. Check data/runtime/backend.log.' }
  try { $flowResponse = Invoke-WebRequest "http://127.0.0.1:$env:PORT/api/auth/csrf" -TimeoutSec 2; if ($flowResponse.StatusCode -eq 200) { $flowReady=$true;break } } catch {}
  Start-Sleep -Milliseconds 500
}
if (!$flowReady) { throw 'Spring startup timed out. Check data/runtime/backend.log.' }
& node scripts/migrate-legacy.mjs; if ($LASTEXITCODE) { throw 'Legacy account import failed' }
if ($Mode -eq 'dev') {
  $flowNode = (Get-Command node).Source
  $flowVite = Join-Path $flowRoot 'node_modules/vite/bin/vite.js'
  $flowFrontend = Start-Process -FilePath $flowNode -ArgumentList "`"$flowVite`"",'--host','127.0.0.1','--port','2005','--strictPort' -WorkingDirectory "$flowRoot/frontend" -WindowStyle Hidden -RedirectStandardOutput (Join-Path $flowRun 'frontend.log') -RedirectStandardError (Join-Path $flowRun 'frontend.error.log') -PassThru
  @{backend=$flowBackend.Id;frontend=$flowFrontend.Id} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $flowRun 'app-processes.json')
}
Write-Output 'Flow running at http://localhost:2005'
