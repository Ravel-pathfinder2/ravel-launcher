# Build and package the exact Windows x64 Tauri executable used by NSIS.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'The Windows installer must be built on Windows.' }
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$target = 'x86_64-pc-windows-msvc'
$cliVersion = '2.13.1'
$version = (Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
$nativeVersion = (Get-Content (Join-Path $root 'src-tauri/tauri.conf.json') -Raw | ConvertFrom-Json).version
if ($nativeVersion -ne $version) { throw 'Tauri and package versions must match.' }
if ($version -notmatch '^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$') { throw 'Unexpected release version.' }

$sign = $env:RAVEL_SIGN_UPDATES -eq 'true'
$extraConfig = @()
if ($sign) {
    $publicKey = (Get-Content (Join-Path $root 'src-tauri/tauri.conf.json') -Raw | ConvertFrom-Json).plugins.updater.pubkey
    if ([string]::IsNullOrWhiteSpace($publicKey) -or [string]::IsNullOrWhiteSpace($env:TAURI_SIGNING_PRIVATE_KEY)) {
        throw 'Signed release requires the configured public key and signing secret.'
    }
    $extraConfig = @('--config', 'src-tauri/tauri.updater.conf.json')
}
Push-Location $root
try {
    npm.cmd run tauri:ui
    if ($LASTEXITCODE -ne 0) { throw 'React build failed.' }

    # The explicit target ensures that the ZIP and installer share one x64 binary.
    # Limit the clean-up to generated installer candidates in the build directory.
    $nativeOutput = Join-Path $root "src-tauri/target/$target/release"
    $nsisOutput = Join-Path $nativeOutput 'bundle/nsis'
    if (Test-Path $nsisOutput) {
        Get-ChildItem -LiteralPath $nsisOutput -File -Filter '*-setup.exe' | Remove-Item -Force
        Get-ChildItem -LiteralPath $nsisOutput -File -Filter '*-setup.exe.sig' | Remove-Item -Force
    }
    npm.cmd exec --yes --package="@tauri-apps/cli@$cliVersion" -- tauri build --config src-tauri/tauri.installer.conf.json @extraConfig --bundles nsis --target $target
    if ($LASTEXITCODE -ne 0) { throw 'Tauri NSIS build failed.' }

    $setups = @(Get-ChildItem -LiteralPath $nsisOutput -File -Filter '*-setup.exe')
    if ($setups.Count -ne 1 -or $setups[0].Length -lt 1024) { throw 'Expected exactly one non-empty NSIS installer.' }
    $stream = [System.IO.File]::OpenRead($setups[0].FullName)
    try {
        if ($stream.ReadByte() -ne 0x4D -or $stream.ReadByte() -ne 0x5A) { throw 'Invalid installer executable header.' }
    } finally { $stream.Dispose() }

    $folder = Join-Path $root 'release'
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $setup = Join-Path $folder "Ravel-Launcher-Tauri-$version-windows-x64-setup.exe"
    Copy-Item -LiteralPath $setups[0].FullName -Destination $setup -Force
    if ($sign) {
        $signature = $setups[0].FullName + '.sig'
        if (!(Test-Path -LiteralPath $signature) -or (Get-Item -LiteralPath $signature).Length -eq 0) { throw 'Missing NSIS update signature.' }
        Copy-Item -LiteralPath $signature -Destination "$setup.sig" -Force
    }
    $hash = (Get-FileHash -LiteralPath $setup -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  $([System.IO.Path]::GetFileName($setup))" | Set-Content -Encoding ascii "$setup.sha256"

    & (Join-Path $PSScriptRoot 'package-tauri-win.ps1') -ExecutablePath (Join-Path $nativeOutput 'ravel-launcher-tauri.exe')
    Write-Host "NSIS installer: $setup"
    Write-Host "SHA256: $hash"
} finally { Pop-Location }
