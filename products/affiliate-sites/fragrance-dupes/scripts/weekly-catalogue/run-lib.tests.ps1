<#
  Tests for run-lib.ps1. Plain assertions, no framework:
    powershell -NoProfile -ExecutionPolicy Bypass -File run-lib.tests.ps1
  Exit 0 = all passed. Each test works in a temp folder and never touches the real clone.
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'run-lib.ps1')

$script:failed = 0
function Test-Case([string]$Name, [scriptblock]$Body) {
  try { & $Body; "PASS $Name" } catch { $script:failed++; "FAIL $Name :: $($_.Exception.Message)" }
}
function Assert-True($Condition, [string]$Message) { if (-not $Condition) { throw $Message } }
function New-TempDir { $d = Join-Path ([IO.Path]::GetTempPath()) ("crun-" + [Guid]::NewGuid().ToString('N').Substring(0, 8)); New-Item -ItemType Directory $d | Out-Null; $d }
function Invoke-Git { $ErrorActionPreference = 'Continue'; & git @args 2>&1 | Out-Null; if ($LASTEXITCODE -ne 0) { throw "git $args failed" } }

Test-Case 'Remove-SecretEnv strips credentials and keeps CJ_DT_PASS and PATH' {
  $env:CRUN_TEST_API_KEY = 'x'; $env:CRUN_TEST_TOKEN = 'x'; $env:CRUN_TEST_SECRET = 'x'; $env:CJ_DT_PASS_BACKUP_TEST = $null
  $hadCj = [bool]$env:CJ_DT_PASS; if (-not $hadCj) { $env:CJ_DT_PASS = 'test-only' }
  $removed = Remove-SecretEnv
  Assert-True (-not $env:CRUN_TEST_API_KEY -and -not $env:CRUN_TEST_TOKEN -and -not $env:CRUN_TEST_SECRET) 'a secret survived'
  Assert-True ([bool]$env:CJ_DT_PASS) 'CJ_DT_PASS was removed'
  Assert-True ([bool]$env:Path) 'Path was removed'
  Assert-True ($removed -contains 'CRUN_TEST_API_KEY') 'removed list does not name what it removed'
  if (-not $hadCj) { Remove-Item Env:CJ_DT_PASS }
}

Test-Case 'Invoke-Logged returns 127 and logs when the program does not exist' {
  $log = Join-Path (New-TempDir) 'x.log'
  $global:LASTEXITCODE = 0
  $code = Invoke-Logged -Exe 'definitely-not-a-program-xyz.cmd' -Arguments @() -Log $log
  Assert-True ($code -eq 127) "expected 127, got $code"
  Assert-True ((Get-Content $log -Raw) -match 'not found') 'log does not say the program was not found'
}

Test-Case 'Invoke-Logged returns the program exit code' {
  $log = Join-Path (New-TempDir) 'x.log'
  $code = Invoke-Logged -Exe 'cmd.exe' -Arguments @('/c', 'exit 3') -Log $log
  Assert-True ($code -eq 3) "expected 3, got $code"
}

function New-OriginAndClone {
  $root = New-TempDir
  $origin = Join-Path $root 'origin.git'; $seed = Join-Path $root 'seed'; $clone = Join-Path $root 'clone'
  Invoke-Git init -q --bare -b main $origin
  Invoke-Git clone -q $origin $seed
  New-Item -ItemType Directory (Join-Path $seed 'products\affiliate-sites\fragrance-dupes\catalogue-runs') -Force | Out-Null
  Set-Content (Join-Path $seed 'products\affiliate-sites\fragrance-dupes\catalogue-runs\.gitkeep') ''
  Invoke-Git -C $seed add -A; Invoke-Git -C $seed commit -q -m seed; Invoke-Git -C $seed push -q origin HEAD:main
  Invoke-Git clone -q $origin $clone
  @{ Root = $root; Origin = $origin; Seed = $seed; Clone = $clone }
}

Test-Case 'Reset-Clone recovers from a stuck rebase on another branch' {
  $r = New-OriginAndClone
  Set-Content (Join-Path $r.Seed 'f.txt') 'origin'; Invoke-Git -C $r.Seed add -A; Invoke-Git -C $r.Seed commit -q -m o; Invoke-Git -C $r.Seed push -q origin HEAD:main
  Invoke-Git -C $r.Clone checkout -q -b side
  Set-Content (Join-Path $r.Clone 'f.txt') 'local'; Invoke-Git -C $r.Clone add -A; Invoke-Git -C $r.Clone commit -q -m l
  Invoke-Git -C $r.Clone fetch -q origin
  & { $ErrorActionPreference = 'Continue'; & git -C $r.Clone rebase origin/main 2>&1 | Out-Null }   # conflicts, leaves .git/rebase-merge
  Assert-True (Test-Path (Join-Path $r.Clone '.git\rebase-merge')) 'test setup: rebase did not get stuck'
  Reset-Clone -Clone $r.Clone -Log (Join-Path $r.Root 'x.log')
  Assert-True (-not (Test-Path (Join-Path $r.Clone '.git\rebase-merge'))) 'rebase state survived'
  Assert-True ((& git -C $r.Clone branch --show-current) -eq 'main') 'not on main'
  Assert-True ((Get-Content (Join-Path $r.Clone 'f.txt')) -eq 'origin') 'tree does not match origin/main'
}

Test-Case 'Get-MissingFeeds names the dupe feeds that are absent' {
  $d = New-TempDir
  Set-Content (Join-Path $d 'opulensi.csv') 'x'
  $missing = Get-MissingFeeds -FeedsDir $d
  Assert-True (($missing -join ',') -eq 'clone-of-perfume.csv,aromapassions.csv') "got: $($missing -join ',')"
}

Test-Case 'Publish-FailureReport commits and pushes only the report when none exists' {
  $r = New-OriginAndClone
  Set-Content (Join-Path $r.Clone 'stray.txt') 'must not be committed'
  $pushed = Publish-FailureReport -Clone $r.Clone -Date '2026-12-24' -Reason 'claude exited with 1' -Log (Join-Path $r.Root 'x.log')
  Assert-True $pushed 'reported not pushed'
  Invoke-Git -C $r.Seed pull -q origin main
  $report = Join-Path $r.Seed 'products\affiliate-sites\fragrance-dupes\catalogue-runs\2026-12-24.md'
  Assert-True (Test-Path $report) 'report not on origin'
  Assert-True ((Get-Content $report -Raw -Encoding UTF8) -match 'claude exited with 1') 'reason missing from report'
  Assert-True (-not (Test-Path (Join-Path $r.Seed 'stray.txt'))) 'a stray file was committed'
}

Test-Case 'Publish-FailureReport does nothing when the run already pushed a report' {
  $r = New-OriginAndClone
  $p = Join-Path $r.Seed 'products\affiliate-sites\fragrance-dupes\catalogue-runs\2026-12-24.md'
  Set-Content $p 'real report'; Invoke-Git -C $r.Seed add -A; Invoke-Git -C $r.Seed commit -q -m r; Invoke-Git -C $r.Seed push -q origin HEAD:main
  $pushed = Publish-FailureReport -Clone $r.Clone -Date '2026-12-24' -Reason 'x' -Log (Join-Path $r.Root 'x.log')
  Assert-True (-not $pushed) 'overwrote an existing report'
  Invoke-Git -C $r.Seed pull -q origin main
  Assert-True ((Get-Content $p) -eq 'real report') 'existing report changed'
}

if ($script:failed) { "$script:failed failed"; exit 1 } else { 'all passed'; exit 0 }
