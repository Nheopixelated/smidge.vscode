# Plays the packed game in a separate, throwaway VS Code. Uses the Node inside VS Code.
$code = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe"
if (-not (Test-Path $code)) { $code = "$env:ProgramFiles\Microsoft VS Code\Code.exe" }
if (-not (Test-Path $code)) { throw 'I could not find VS Code on this computer.' }
$env:ELECTRON_RUN_AS_NODE = '1'
try { & $code (Join-Path $PSScriptRoot 'vscode.cjs') | Out-Host } finally { Remove-Item Env:ELECTRON_RUN_AS_NODE }
