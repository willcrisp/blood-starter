# scripts/art.sh for Windows: renders the pieces in art/pieces to art/out. Needs Baku: scripts\get-baku.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\art.ps1                       all of them
#   powershell -ExecutionPolicy Bypass -File scripts\art.ps1 ship tree             only these
#   powershell -ExecutionPolicy Bypass -File scripts\art.ps1 ship -Samples 8       rough, to look at while you work
param(
    [Parameter(Position = 0, ValueFromRemainingArguments = $true)][string[]]$Only = @(),
    [int]$Scale = 2,
    [int]$Samples = 64
)
$ErrorActionPreference = 'Stop'

$ba = Join-Path $env:LOCALAPPDATA 'baku\current\bin\ba.exe'
if (-not (Test-Path -LiteralPath $ba)) {
    $found = Get-Command ba -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $found) { throw "Baku isn't installed. Run scripts\get-baku.ps1" }
    $ba = $found.Source
}
foreach ($name in $Only) {
    if ($name -cnotmatch '^[a-z0-9]+$') { throw "A piece has only small letters and digits in its name: $name" }
}

$art = (Resolve-Path (Join-Path $PSScriptRoot '..\art')).Path.Replace('\', '/')
New-Item -ItemType Directory -Force -Path "$art/out" | Out-Null

# In a file, because Windows PowerShell loses the quotes of what it hands to a program.
$job = Join-Path ([IO.Path]::GetTempPath()) "art-$PID.json"
$what = @{
    path = "$art/render.js"; root = $art; module_paths = @($art); timeout_ms = 1800000
    params = @{ out = "$art/out"; only = @($Only); scale = $Scale; samples = $Samples }
}
[IO.File]::WriteAllText($job, (ConvertTo-Json $what -Depth 5))

# A session of its own, so that this never touches one that someone is working in.
$session = "art-$PID"
$ErrorActionPreference = 'Continue' # or a program that writes a warning counts as failed
try {
    & $ba --session $session script.run --json "@$job"
    $code = $LASTEXITCODE
} finally {
    & $ba --session $session session.shutdown | Out-Null
    Remove-Item -LiteralPath $job -Force -ErrorAction SilentlyContinue
}
exit $code
