<#
  Counterscent weekly catalogue run: launcher.

  Windows Task Scheduler starts this every Thursday 10:00 (register-task.ps1). It:
    1. works in a DEDICATED clone (%USERPROFILE%\counterscent-catalogue-run\sirketim), never the
       founder's working copy, and resets that clone to origin/main;
    2. installs the project's dependencies;
    3. starts headless Claude Code with a one-line prompt that points at CATALOGUE-RUN.md.
       The procedure lives in that runbook. Change the runbook, not this file.
  Everything goes to %USERPROFILE%\counterscent-catalogue-run\logs\<yyyy-MM-dd>.log, which stays local.

  Credentials: the CJ password comes from the CJ_DT_PASS user environment variable and is only
  ever read by scripts/fetch-cj-feeds.mjs. This file never prints it. Every OTHER credential in the
  environment (Cloudflare, Hostinger, ...) is removed before Claude starts: the agent reads
  untrusted text and must not hold keys it does not need.

  If the run fails, or ends without pushing its report, this file pushes a short Turkish failure
  report itself (catalogue-runs/<date>.md), so a failure is never silent. Helpers: run-lib.ps1.

  Usage: run.ps1 [-DryRun] [-Model claude-sonnet-5-5]
  -DryRun: the run does steps 0-6 and writes its report, but commits and pushes nothing.
#>
param(
  [switch]$DryRun,
  [string]$Model = 'claude-sonnet-5-5'
)

$ErrorActionPreference = 'Stop'
$Base = Join-Path $env:USERPROFILE 'counterscent-catalogue-run'
$Clone = Join-Path $Base 'sirketim'
$Project = Join-Path $Clone 'products\affiliate-sites\fragrance-dupes'
$Logs = Join-Path $Base 'logs'
$Lock = Join-Path $Base 'run.lock'
$Today = Get-Date -Format 'yyyy-MM-dd'
$Log = Join-Path $Logs "$Today.log"

New-Item -ItemType Directory -Force -Path $Logs | Out-Null

. (Join-Path $PSScriptRoot 'run-lib.ps1')
function Write-RunLog([string]$Message) { Write-LogLine $Log $Message }

# One run at a time. A lock younger than 4 hours means a run is in progress.
if (Test-Path $Lock) {
  $age = (Get-Date) - (Get-Item $Lock).LastWriteTime
  if ($age.TotalHours -lt 4) {
    Write-RunLog "Another run is in progress (lock is $([int]$age.TotalMinutes) min old). Exiting."
    exit 0
  }
  Write-RunLog 'Stale lock found (over 4 h). Taking over.'
}
Set-Content -Path $Lock -Value "$PID $(Get-Date -Format o)" -Encoding ASCII

$exitCode = 1
try {
  Write-RunLog "=== Catalogue run $Today (DryRun=$DryRun, Model=$Model) ==="
  if (-not $env:CJ_DT_PASS) { Write-RunLog 'WARN: CJ_DT_PASS is not set; the feed fetch will fail and the report will say so.' }

  if (-not (Test-Path (Join-Path $Clone '.git'))) {
    Write-RunLog "Cloning into $Clone"
    if ((Invoke-Logged 'git' @('clone', 'https://github.com/arincaslan/sirketim', $Clone) $Log) -ne 0) { throw 'git clone failed' }
  }
  # The clone holds no human work: force it to origin/main. clean -fd (not -fdx) keeps ignored feeds and node_modules.
  Reset-Clone -Clone $Clone -Log $Log

  Push-Location $Project
  try {
    if ((Invoke-Logged 'npm.cmd' @('install', '--no-audit', '--no-fund') $Log) -ne 0) { throw 'npm install failed' }
  } finally { Pop-Location }
  # npm install rewrites lockfiles as a side effect; the run must never commit that.
  Invoke-Logged 'git' @('-C', $Clone, 'checkout', '--', '.') $Log | Out-Null

  $prompt = "Follow products/affiliate-sites/fragrance-dupes/CATALOGUE-RUN.md exactly. Today is $Today."
  if ($DryRun) {
    $prompt += ' DRY RUN: do steps 0-6 and write the report, but commit nothing and push nothing; print the report instead.'
  }
  $missingFeeds = Get-MissingFeeds -FeedsDir (Join-Path $Project 'scripts\feeds')
  if ($missingFeeds.Count) {
    Write-RunLog "Missing dupe feeds: $($missingFeeds -join ', ')"
    $prompt += " These dupe feeds are missing from scripts/feeds/ in this clone: $($missingFeeds -join ', '). Report them as missing feeds; do not describe the gap as low dupe supply."
  }

  # Tools. Headless Claude refuses any tool not in $allowed (nobody is there to approve it), so the
  # allowlist is the real fence; $denied removes the rest outright as a second layer.
  # --strict-mcp-config is NOT used: measured 2026-12-18, it also drops the claude.ai Gmail
  # connector, which step 1 of the runbook needs to read a renamed CJ file name.
  $allowed = 'Bash,Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,mcp__claude_ai_Gmail__search_threads,mcp__claude_ai_Gmail__get_message'
  # Every other MCP server, whole (local ones from .mcp.json and claude.ai connectors).
  $deniedServers = @(
    'mcp__Neon', 'mcp__claude_ai_Claude_Docs', 'mcp__claude_ai_Hostinger_Mail', 'mcp__21st', 'mcp__claude-artifacts',
    'mcp__openart', 'mcp__fanvue', 'mcp__motion', 'mcp__chrome-devtools', 'mcp__claude-code-remote',
    'mcp__hostinger-dns', 'mcp__hostinger-domains', 'mcp__hostinger-hosting', 'mcp__hostinger-vps', 'mcp__hostinger-email',
    'mcp__plugin_cloudflare_cloudflare'
  )
  # No sub-agents: measured 2026-12-18, the dry run spawned one. Keep one agent, one transcript, one cost.
  $deniedServers += @('Agent', 'Task')
  # Read-only Gmail: every tool that sends, changes, labels, trashes or downloads is refused by name.
  $gmailWrite = @(
    'send_message', 'reply', 'forward', 'create_draft', 'update_draft', 'delete_draft', 'get_draft', 'list_drafts',
    'trash_message', 'trash_thread', 'untrash_message', 'untrash_thread',
    'mark_message_spam', 'mark_thread_spam', 'unmark_message_spam', 'unmark_thread_spam',
    'label_message', 'label_thread', 'unlabel_message', 'unlabel_thread', 'update_message_labels',
    'create_label', 'update_label', 'delete_label', 'list_labels',
    'apply_sensitive_message_label', 'apply_sensitive_thread_label', 'download_gmail_attachment', 'get_thread'
  ) | ForEach-Object { "mcp__claude_ai_Gmail__$_" }
  $denied = $deniedServers + $gmailWrite

  $claudeArgs = @(
    '-p', $prompt,
    '--model', $Model,
    '--allowedTools', $allowed,
    '--disallowedTools', ($denied -join ','),
    '--permission-mode', 'acceptEdits',
    '--output-format', 'stream-json', '--verbose'
  )
  $removedSecrets = Remove-SecretEnv
  Write-RunLog "Removed from the agent's environment: $(if ($removedSecrets.Count) { $removedSecrets -join ', ' } else { 'nothing' })"
  Write-RunLog 'Starting claude -p'
  Push-Location $Clone
  try { $exitCode = Invoke-Logged 'claude.cmd' $claudeArgs $Log } finally { Pop-Location }
  Write-RunLog "claude exited with $exitCode"
  $failure = if ($exitCode -ne 0) { "Claude $exitCode koduyla durdu (çıkış kodu)." } else { 'Claude bitti ama raporunu yayına göndermedi.' }
}
catch {
  Write-RunLog "FAILED before or during the run: $($_.Exception.Message)"
  $exitCode = 1
  $failure = "Başlatıcı hata verdi: $($_.Exception.Message)"
}
try {
  # Publish-FailureReport does nothing when the run already pushed its report.
  if (-not $DryRun -and (Test-Path (Join-Path $Clone '.git'))) {
    if (Publish-FailureReport -Clone $Clone -Date $Today -Reason $failure -Log $Log) {
      Write-RunLog 'Pushed a failure report.'
      if ($exitCode -eq 0) { $exitCode = 2 }
    }
  }
}
catch { Write-RunLog "Could not push a failure report: $($_.Exception.Message)" }
finally {
  Remove-Item -Path $Lock -Force -ErrorAction SilentlyContinue
}
exit $exitCode
