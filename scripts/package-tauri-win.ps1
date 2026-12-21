[CmdletBinding()]
param([string]$ExecutablePath)
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$exe = if ($ExecutablePath) { $ExecutablePath } else { Join-Path $root 'src-tauri/target/release/ravel-launcher-tauri.exe' }
if (-not (Test-Path $exe -PathType Leaf)) { throw "Tauri executable missing: $exe" }
$version = (Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
$folder = Join-Path $root 'release'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$zip = Join-Path $folder "Ravel-Launcher-Tauri-$version-windows-x64.zip"
$staging = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
try {
    New-Item -ItemType Directory -Path $staging | Out-Null
    $portableExe = Join-Path $staging 'Ravel-Launcher.exe'
    Copy-Item $exe $portableExe
    Compress-Archive -LiteralPath $portableExe -DestinationPath $zip -CompressionLevel Optimal -Force
    $smoke = Join-Path $staging 'smoke'
    Expand-Archive -LiteralPath $zip -DestinationPath $smoke
    $files = @(Get-ChildItem $smoke -Recurse -File)
    if ($files.Count -ne 1 -or $files[0].Name -ne 'Ravel-Launcher.exe' -or
        (Get-FileHash $files[0].FullName -Algorithm SHA256).Hash -ne (Get-FileHash $exe -Algorithm SHA256).Hash) {
        throw 'Portable ZIP verification failed'
    }
    $hash = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  $([System.IO.Path]::GetFileName($zip))" | Set-Content -Encoding ascii "$zip.sha256"
    # Also expose the original portable executable directly, with its own checksum.
    $direct = Join-Path $folder "Ravel-Launcher-Tauri-$version-windows-x64.exe"
    Copy-Item -LiteralPath $exe -Destination $direct -Force
    $directHash = (Get-FileHash -LiteralPath $direct -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($directHash -ne (Get-FileHash $exe -Algorithm SHA256).Hash.ToLowerInvariant()) {
        throw 'Portable EXE verification failed'
    }
    "$directHash  $([System.IO.Path]::GetFileName($direct))" | Set-Content -Encoding ascii "$direct.sha256"
    Write-Host "Portable standalone Tauri EXE: $direct"
    Write-Host "Portable Tauri ZIP: $zip"
    Write-Host "ZIP bytes: $((Get-Item $zip).Length)"
    Write-Host "SHA256: $hash"
} finally {
    if (Test-Path $staging) { Remove-Item -LiteralPath $staging -Recurse -Force }
}

