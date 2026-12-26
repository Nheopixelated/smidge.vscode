# Claude Code runs this small script when something happens (a "hook").
# It writes ONE short line to a file on this computer so the mascot can react.
#
# Saved:     the time, the kind of event, the tool name, the file NAME, and the project folder.
# NOT saved: your messages, Claude's replies, commands, or anything inside your files.
# It never sends anything over the internet and never blocks Claude.
param([string]$Out)

$ErrorActionPreference = 'Stop'
try {
    $time = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    $reader = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), $utf8)
    $data = $reader.ReadToEnd() | ConvertFrom-Json

    $file = ''
    if ($data.tool_input) {
        $full = $data.tool_input.file_path
        if (-not $full) { $full = $data.tool_input.notebook_path }
        if ($full) { $file = ([string]$full -split '[\\/]')[-1] }
    }

    $line = [ordered]@{
        time   = $time
        event  = [string]$data.hook_event_name
        tool   = [string]$data.tool_name
        file   = $file
        notice = [string]$data.notification_type
        folder = [string]$data.cwd
    } | ConvertTo-Json -Compress
    $bytes = $utf8.GetBytes($line + "`n")

    # Start a fresh file once it grows past about 200 KB.
    $mode = [System.IO.FileMode]::Append
    if ((Test-Path -LiteralPath $Out) -and (Get-Item -LiteralPath $Out).Length -gt 200000) {
        $mode = [System.IO.FileMode]::Create
    }

    for ($try = 0; $try -lt 10; $try++) {
        try {
            $stream = New-Object System.IO.FileStream($Out, $mode, [System.IO.FileAccess]::Write, [System.IO.FileShare]::Read)
            try { $stream.Write($bytes, 0, $bytes.Length) } finally { $stream.Dispose() }
            break
        } catch {
            Start-Sleep -Milliseconds 25
        }
    }
} catch {
    # The mascot missing one reaction is fine. Disturbing Claude is not.
}
exit 0
