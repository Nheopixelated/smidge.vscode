# Starts a robot in a separate, throwaway VS Code. Uses the Node inside VS Code.
# vscode.ps1 plays the packed game, and vscode.ps1 arcade.cjs tries the other parts of smidge.vscode.
param([string]$Robot = 'vscode.cjs', [Parameter(ValueFromRemainingArguments)][string[]]$More)
# To try another version, for example the oldest one we support, set OTHER_CODE to the Code.exe of an unpacked VS Code.
$code = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe"
if ($env:OTHER_CODE) { $code = $env:OTHER_CODE }
if (-not (Test-Path $code)) { $code = "$env:ProgramFiles\Microsoft VS Code\Code.exe" }
if (-not (Test-Path $code)) { throw 'I could not find VS Code on this computer.' }
$env:ELECTRON_RUN_AS_NODE = '1'
try { & $code (Join-Path $PSScriptRoot $Robot) @More | Out-Host } finally { Remove-Item Env:ELECTRON_RUN_AS_NODE }
