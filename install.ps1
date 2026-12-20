# Puts the skills where Claude Code finds them and prepares the engine. Run it again after every change or "git pull".
#   powershell -ExecutionPolicy Bypass -File install.ps1 [-Flats D:\workspace\flats] [-Blender "D:\...\blender.exe"]
param([string]$Flats = 'D:\workspace\flats', [string]$Blender = 'D:\Software\Blender Foundation\Blender 5.3\blender.exe', [string]$Target = (Join-Path $env:USERPROFILE '.claude\skills'))
$ErrorActionPreference = 'Stop'
$fw = Join-Path $PSScriptRoot 'flat-walkthrough'
foreach ($t in 'node', 'npm', 'python') { if (-not (Get-Command $t -ErrorAction SilentlyContinue)) { throw "$t was not found. Please install it first." } }
Push-Location (Join-Path $fw 'engine')
try { npm.cmd ci --no-audit --no-fund; if ($LASTEXITCODE) { throw 'npm ci failed' } } finally { Pop-Location }
$py = Join-Path $fw '.venv\Scripts\python.exe'
if (-not (Test-Path $py)) { python -m venv (Join-Path $fw '.venv'); if ($LASTEXITCODE) { throw 'The Python folder could not be made' } }
& $py -m pip install --quiet --disable-pip-version-check --no-cache-dir pymupdf pillow
if ($LASTEXITCODE) { throw 'pip failed' }
New-Item -ItemType Directory -Force $Flats | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding $false
foreach ($d in Get-ChildItem (Join-Path $PSScriptRoot 'skills') -Directory) {
  $text = [IO.File]::ReadAllText((Join-Path $d.FullName 'SKILL.md'), $utf8)
  $text = $text.Replace('D:\workspace\skills\flat-walkthrough', $fw).Replace('D:\workspace\flats', $Flats).Replace('D:\Software\Blender Foundation\Blender 5.3\blender.exe', $Blender)
  $to = Join-Path $Target $d.Name; New-Item -ItemType Directory -Force $to | Out-Null
  [IO.File]::WriteAllText((Join-Path $to 'SKILL.md'), $text, $utf8); Write-Host "Installed $($d.Name)"
}
$agents = Join-Path (Split-Path $Target) 'agents'; New-Item -ItemType Directory -Force $agents | Out-Null
foreach ($f in Get-ChildItem (Join-Path $PSScriptRoot 'agents') -Filter *.md) {
  $text = [IO.File]::ReadAllText($f.FullName, $utf8).Replace('D:\workspace\skills\flat-walkthrough', $fw)
  [IO.File]::WriteAllText((Join-Path $agents $f.Name), $text, $utf8); Write-Host "Installed the agent $($f.BaseName)"
}
if (-not (Test-Path $Blender)) { Write-Host "Note: Blender was not found at $Blender. Only blender-walkthrough needs it." }
Write-Host 'Done. Open a new Claude Code session to use the skills.'
