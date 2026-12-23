# Installs Baku, a Blender without a window, for your user on Windows x64. On Linux and Macs: scripts/get-baku.sh
#   powershell -ExecutionPolicy Bypass -File scripts\get-baku.ps1
# It comes from GitHub, and Baku's installer checks its signature. For that it needs Windows' OpenSSH Client or Git for Windows.
# About 320 MB to download.
$ErrorActionPreference = 'Stop'
$version = '0.7.5'
# Of the installer itself. Change it together with the version.
$sha256 = '1975fb90bb0ba43375c454e264c2d3aa4659bfc1ff79d5248669d072fe15ab1e'

[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$file = Join-Path ([IO.Path]::GetTempPath()) "baku-install-$PID.ps1"
try {
    (New-Object Net.WebClient).DownloadFile("https://github.com/anomalyco/baku/releases/download/v$version/install.ps1", $file)
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $sha256) {
        throw "Baku's installer isn't the one we know. Nothing was installed."
    }
    & $file -Version $version
} finally {
    Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue
}
