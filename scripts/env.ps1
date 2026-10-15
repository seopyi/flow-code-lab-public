$ErrorActionPreference = 'Stop'
$flowRoot = Split-Path $PSScriptRoot -Parent
$flowEnv = Join-Path $flowRoot '.env'
if (!(Test-Path -LiteralPath $flowEnv)) { throw '먼저 npm run db:start로 로컬 설정을 생성해 주세요.' }
Get-Content -LiteralPath $flowEnv | ForEach-Object {
  if ($_ -match '^([A-Z_]+)=(.*)$' -and $Matches[1] -ne 'DB_ROOT_PASSWORD') { [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process') }
}
$flowJavaSettings = & java -XshowSettings:properties -version 2>&1
$env:JAVA_HOME = ($flowJavaSettings | Select-String 'java.home =').Line.Split('=',2)[1].Trim()
