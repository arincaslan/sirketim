<#
  Register (or remove) the Windows scheduled task that starts the weekly catalogue run.

  Task: "Counterscent weekly catalogue", every Thursday 10:00 local time (this machine is on
  Turkey Standard Time). If the computer is off at 10:00, the run starts as soon as it is back on.
  It runs as the logged-on user: git push and the Claude login are per-user, and a task running
  without a logon cannot reach them.

  The task runs run.ps1 from the dedicated clone, so procedure changes arrive through git.

  Usage:  register-task.ps1            create or update the task
          register-task.ps1 -Unregister  remove it
#>
param([switch]$Unregister)

$ErrorActionPreference = 'Stop'
$TaskName = 'Counterscent weekly catalogue'

if ($Unregister) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  "Removed '$TaskName'."
  return
}

$Script = Join-Path $env:USERPROFILE 'counterscent-catalogue-run\sirketim\products\affiliate-sites\fragrance-dupes\scripts\weekly-catalogue\run.ps1'
if (-not (Test-Path $Script)) { throw "Not found: $Script. Clone the repo there first (run.ps1 -DryRun from any copy does it)." }

$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Thursday -At '10:00'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit (New-TimeSpan -Hours 4) -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal `
  -Description 'Counterscent: weekly catalogue run (CATALOGUE-RUN.md). Remove with register-task.ps1 -Unregister.' -Force | Out-Null

$info = Get-ScheduledTask -TaskName $TaskName | Get-ScheduledTaskInfo
"Registered '$TaskName'. Next run: $($info.NextRunTime)"
