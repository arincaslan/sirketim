<#
  Helpers for run.ps1 (weekly catalogue run). Dot-sourced; tested by run-lib.tests.ps1.
  Saved as UTF-8 WITH BOM: Windows PowerShell 5.1 reads a BOM-less script as ANSI, which would
  garble the Turkish failure report below.
#>

# The Awin dupe feeds the runbook's step 5 reads. They cannot be downloaded unattended (no Awin API
# key), so they are copied into the clone once by hand; the run says when one is missing.
$script:DupeFeeds = @('opulensi.csv', 'clone-of-perfume.csv', 'aromapassions.csv')

function Remove-SecretEnv([string[]]$Keep = @('CJ_DT_PASS')) {
  # The unattended agent reads untrusted text (mail, merchant pages, web results), so it must not
  # hold credentials it does not need: the Cloudflare Global API Key above all. Returns the names removed.
  $removed = @()
  foreach ($item in @(Get-ChildItem Env:)) {
    if ($Keep -contains $item.Name) { continue }
    if ($item.Name -match 'KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|(^|_)PASS$') {
      Remove-Item -Path ("Env:" + $item.Name)
      $removed += $item.Name
    }
  }
  return $removed
}

function Write-LogLine([string]$Log, [string]$Message) {
  Add-Content -Path $Log -Value ('{0} {1}' -f (Get-Date -Format 'HH:mm:ss'), $Message) -Encoding UTF8
}

function Invoke-Logged([string]$Exe, [string[]]$Arguments, [string]$Log) {
  # Native output goes to the log line by line, stderr merged. A missing program returns 127:
  # otherwise $LASTEXITCODE keeps the PREVIOUS command's 0 and a failure reads as success.
  if (-not (Get-Command $Exe -ErrorAction SilentlyContinue)) {
    Write-LogLine $Log "ERROR: program not found: $Exe"
    return 127
  }
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    & $Exe @Arguments 2>&1 | ForEach-Object { Add-Content -Path $Log -Value "$_" -Encoding UTF8 }
    return $LASTEXITCODE
  } finally { $ErrorActionPreference = $previous }
}

function Reset-Clone([string]$Clone, [string]$Log) {
  # The clone holds no human work. Recover from anything a previous run can leave behind: a
  # half-finished rebase or merge, another branch checked out, an unpushed local commit.
  Invoke-Logged 'git' @('-C', $Clone, 'rebase', '--abort') $Log | Out-Null
  Invoke-Logged 'git' @('-C', $Clone, 'merge', '--abort') $Log | Out-Null
  foreach ($gitArgs in @(@('fetch', 'origin'), @('checkout', '-f', '-B', 'main', 'origin/main'), @('clean', '-fd'))) {
    if ((Invoke-Logged 'git' (@('-C', $Clone) + $gitArgs) $Log) -ne 0) { throw "git $($gitArgs -join ' ') failed" }
  }
  $branch = (& git -C $Clone branch --show-current)
  if ($branch -ne 'main') { throw "clone is on '$branch', not main" }
}

function Get-MissingFeeds([string]$FeedsDir) {
  return @($script:DupeFeeds | Where-Object { -not (Test-Path (Join-Path $FeedsDir $_)) })
}

function Publish-FailureReport([string]$Clone, [string]$Date, [string]$Reason, [string]$Log) {
  # Spec: "A failed run also writes its report." When the agent could not, this does: a short
  # Turkish report, committed alone. Returns $true when pushed, $false when a report already exists.
  $rel = "products/affiliate-sites/fragrance-dupes/catalogue-runs/$Date.md"
  Invoke-Logged 'git' @('-C', $Clone, 'fetch', 'origin') $Log | Out-Null
  if ((Invoke-Logged 'git' @('-C', $Clone, 'cat-file', '-e', "origin/main:$rel") $Log) -eq 0) { return $false }

  Reset-Clone -Clone $Clone -Log $Log
  $text = @"
# Katalog çalışması ${Date}: başarısız

Bu hafta katalog çalışması tamamlanamadı, sitede hiçbir şey değişmedi.

- **Neden:** $Reason
- **Ayrıntı:** bu bilgisayarda ``%USERPROFILE%\counterscent-catalogue-run\logs\$Date.log``
- Bir sonraki perşembe kendiliğinden yeniden dener. Elle denemek için: ``run.ps1 -DryRun`` (yayına bir şey göndermez).

Bu rapor, Claude raporu yazamadığı için başlatıcı (run.ps1) tarafından yazıldı.
"@
  $path = Join-Path $Clone ($rel -replace '/', '\')
  New-Item -ItemType Directory -Force -Path (Split-Path $path) | Out-Null
  [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding($false)))

  Invoke-Logged 'git' @('-C', $Clone, 'add', '--', $rel) $Log | Out-Null
  $msg = "Catalogue run ${Date}: failed (report only)"
  if ((Invoke-Logged 'git' @('-C', $Clone, 'commit', '-m', $msg, '--', $rel) $Log) -ne 0) { throw 'commit of the failure report failed' }
  for ($i = 1; $i -le 3; $i++) {
    if ((Invoke-Logged 'git' @('-C', $Clone, 'pull', '--rebase', 'origin', 'main') $Log) -eq 0 -and
        (Invoke-Logged 'git' @('-C', $Clone, 'push', 'origin', 'main') $Log) -eq 0) { return $true }
    Invoke-Logged 'git' @('-C', $Clone, 'rebase', '--abort') $Log | Out-Null
  }
  throw 'push of the failure report failed three times'
}
