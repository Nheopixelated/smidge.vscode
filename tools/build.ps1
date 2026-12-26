# Draws the icons, runs the quick tests, and packs cursed-arcade.vsix.
# Uses the Node that lives inside VS Code, so you don't need to install anything.
#   powershell -ExecutionPolicy Bypass -File tools\build.ps1
$ErrorActionPreference = 'Stop'
$code = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe"
if (-not (Test-Path $code)) { $code = "$env:ProgramFiles\Microsoft VS Code\Code.exe" }
if (-not (Test-Path $code)) { throw 'I could not find VS Code on this computer.' }

$env:ELECTRON_RUN_AS_NODE = '1'
try {
    foreach ($step in 'tools\build-icons.js', 'test\unit.js', 'tools\package.js') {
        $script = Join-Path (Split-Path $PSScriptRoot) $step
        & $code $script | Out-Host
        if ($LASTEXITCODE -ne 0) { throw "$step did not finish correctly." }
    }
} finally {
    Remove-Item Env:ELECTRON_RUN_AS_NODE
}
