param([switch]$Stop)
$ErrorActionPreference = 'Stop'
$flowRoot = Split-Path $PSScriptRoot -Parent
$flowData = Join-Path $flowRoot 'data/mysql'
$flowRun = Join-Path $flowRoot 'data/runtime'
$flowBin = 'C:/Program Files/MySQL/MySQL Server 8.0/bin'
New-Item -ItemType Directory -Force -Path $flowRun | Out-Null
$flowPidPath = Join-Path $flowRun 'mysql-process.json'
if ($Stop) {
  if (Test-Path -LiteralPath $flowPidPath) {
    $flowInfo = Get-Content -LiteralPath $flowPidPath -Raw | ConvertFrom-Json
    $flowExisting = Get-CimInstance Win32_Process -Filter "ProcessId=$($flowInfo.pid)"
    if ($flowExisting -and $flowExisting.CommandLine.Contains($flowData.Replace('\','/'))) { Stop-Process -Id $flowInfo.pid }
  }
  exit 0
}
if (!(Test-Path -LiteralPath (Join-Path $flowBin 'mysqld.exe'))) { throw 'MySQL 8.0 바이너리를 찾을 수 없습니다. scripts/mysql.ps1의 경로를 설정해 주세요.' }
$flowEnvPath = Join-Path $flowRoot '.env'
if (!(Test-Path -LiteralPath $flowEnvPath)) {
  $flowAppPassword = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).ToLowerInvariant()
  $flowRootPassword = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).ToLowerInvariant()
  @("DB_URL=jdbc:mysql://127.0.0.1:3307/flow?connectionTimeZone=UTC",'DB_HOST=127.0.0.1','DB_PORT=3307','DB_NAME=flow','DB_USERNAME=flow',"DB_PASSWORD=$flowAppPassword", "DB_ROOT_PASSWORD=$flowRootPassword",'APP_ORIGIN=http://localhost:2005') | Set-Content -LiteralPath $flowEnvPath -Encoding utf8NoBOM
}
$flowSettings = @{}
Get-Content -LiteralPath $flowEnvPath | ForEach-Object { if ($_ -match '^([A-Z_]+)=(.*)$') { $flowSettings[$Matches[1]] = $Matches[2] } }
$flowPort = [int]$flowSettings['DB_PORT']
if (Test-Path -LiteralPath $flowPidPath) {
  $flowInfo = Get-Content -LiteralPath $flowPidPath -Raw | ConvertFrom-Json
  $flowExisting = Get-CimInstance Win32_Process -Filter "ProcessId=$($flowInfo.pid)"
  if ($flowExisting -and $flowExisting.CommandLine.Contains($flowData.Replace('\','/'))) { Write-Output 'Flow MySQL is already running.'; exit 0 }
}
if (Get-NetTCPConnection -LocalPort $flowPort -State Listen -ErrorAction SilentlyContinue) { throw "포트 $flowPort 사용 중: 기존 서비스를 종료하지 말고 .env의 DB_PORT와 DB_URL을 변경해 주세요." }
$flowFirst = !(Test-Path -LiteralPath (Join-Path $flowData 'mysql'))
if ($flowFirst) {
  New-Item -ItemType Directory -Force -Path $flowData | Out-Null
  & (Join-Path $flowBin 'mysqld.exe') --no-defaults --initialize-insecure "--basedir=$((Split-Path $flowBin -Parent).Replace('\','/'))" "--datadir=$($flowData.Replace('\','/'))" 2> (Join-Path $flowRun 'mysql-init.log')
  if ($LASTEXITCODE -ne 0) { throw '프로젝트 MySQL 초기화 실패: data/runtime/mysql-init.log 확인' }
}
$flowArgs = @('--no-defaults',"--basedir=`"$((Split-Path $flowBin -Parent).Replace('\','/'))`"","--datadir=`"$($flowData.Replace('\','/'))`"","--port=$flowPort",'--bind-address=127.0.0.1','--mysqlx=OFF','--skip-log-bin','--console')
if ($flowFirst) {
  $flowInitFile = Join-Path $flowRun 'mysql-bootstrap.sql'
  $flowPass = $flowSettings['DB_PASSWORD']; $flowRootPass = $flowSettings['DB_ROOT_PASSWORD']
  if ($flowPass -notmatch '^[a-f0-9]{64}$' -or $flowRootPass -notmatch '^[a-f0-9]{64}$') { throw '자동 초기화에는 자동 생성한 로컬 비밀번호가 필요합니다.' }
  @("ALTER USER 'root'@'localhost' IDENTIFIED BY '$flowRootPass';","CREATE DATABASE IF NOT EXISTS flow CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;","CREATE DATABASE IF NOT EXISTS flow_test CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;","CREATE USER IF NOT EXISTS 'flow'@'127.0.0.1' IDENTIFIED BY '$flowPass';","GRANT ALL PRIVILEGES ON flow.* TO 'flow'@'127.0.0.1';","GRANT ALL PRIVILEGES ON flow_test.* TO 'flow'@'127.0.0.1';") | Set-Content -LiteralPath $flowInitFile -Encoding utf8NoBOM
  $flowArgs += "--init-file=`"$($flowInitFile.Replace('\','/'))`""
}
$flowProcess = Start-Process -FilePath (Join-Path $flowBin 'mysqld.exe') -ArgumentList $flowArgs -WorkingDirectory $flowRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $flowRun 'mysql.log') -RedirectStandardError (Join-Path $flowRun 'mysql.error.log') -PassThru
@{pid=$flowProcess.Id} | ConvertTo-Json | Set-Content -LiteralPath $flowPidPath
Write-Output 'Project MySQL starting on local port 3307.'
