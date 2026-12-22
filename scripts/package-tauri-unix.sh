#!/usr/bin/env bash
# Build native packages; sign updater artifacts only for explicitly enabled trusted releases.
set -euo pipefail
shopt -s nullglob
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
version="$(node -p "require('./package.json').version")"
native_version="$(node -p "require('./src-tauri/tauri.conf.json').version")"
[[ "$version" = "$native_version" && "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]] || { echo 'Invalid or mismatched version' >&2; exit 1; }
case "$(uname -s):$(uname -m)" in
  Darwin:arm64) os=macos; arch=arm64; target=aarch64-apple-darwin; bundle=dmg; extension=dmg ;;
  Darwin:x86_64) os=macos; arch=x64; target=x86_64-apple-darwin; bundle=dmg; extension=dmg ;;
  Linux:x86_64) os=linux; arch=x64; target=x86_64-unknown-linux-gnu; bundle=appimage; extension=AppImage ;;
  *) echo 'Unsupported packaging host or architecture' >&2; exit 1 ;;
esac
out="src-tauri/target/$target/release"
bundle_dir="$out/bundle/$bundle"
mkdir -p release src-tauri/target/ravel-icons
# The existing Ravel icon remains intact; generated platform icons stay in target/.
cli=(npm exec --yes --package=@tauri-apps/cli@2.13.1 -- tauri)
"${cli[@]}" icon --output src-tauri/target/ravel-icons src-tauri/icons/icon.png
npm run tauri:ui
# Always keep this array non-empty: macOS ships Bash 3.2, which rejects
# expansion of an empty array under set -u even when the array was initialized.
config_args=(--config src-tauri/tauri.unix-bundle.conf.json)
if [[ "${RAVEL_SIGN_UPDATES:-false}" = true ]]; then
  node -e "if (!require('./src-tauri/tauri.conf.json').plugins.updater.pubkey.trim()) process.exit(1)"
  [[ -n "${TAURI_SIGNING_PRIVATE_KEY:-}" ]] || { echo 'Signing secret missing' >&2; exit 1; }
  config_args+=(--config src-tauri/tauri.updater.conf.json)
fi
# Avoid selecting a stale candidate after a local rebuild.
stale=("$bundle_dir"/*."$extension" "$bundle_dir"/*."$extension".sig "$out/bundle/macos"/*.app.tar.gz "$out/bundle/macos"/*.app.tar.gz.sig)
if (( ${#stale[@]} )); then rm -f -- "${stale[@]}"; fi
if [[ "${RAVEL_SIGN_UPDATES:-false}" = true && "$os" = macos ]]; then
  APPIMAGE_EXTRACT_AND_RUN=1 "${cli[@]}" build "${config_args[@]}" --bundles app,dmg --target "$target"
else
  APPIMAGE_EXTRACT_AND_RUN=1 "${cli[@]}" build "${config_args[@]}" --bundles "$bundle" --target "$target"
fi
candidates=("$bundle_dir"/*."$extension")
(( ${#candidates[@]} == 1 )) && [[ -s "${candidates[0]}" ]] || { echo 'Expected exactly one non-empty native package' >&2; exit 1; }
binary="$out/ravel-launcher-tauri"
test -x "$binary"
case "$os:$arch" in
  macos:arm64) file "$binary" | grep -q 'arm64' ;;
  macos:x64) file "$binary" | grep -q 'x86_64' ;;
  linux:x64) file "$binary" | grep -q 'x86-64' ;;
esac
name="Ravel-Launcher-Tauri-$version-$os-$arch.$extension"
cp "${candidates[0]}" "release/$name"
if [[ "$os" = macos ]]; then
  hdiutil verify "release/$name"
  (cd release && shasum -a 256 "$name" > "$name.sha256" && shasum -a 256 -c "$name.sha256")
else
  chmod +x "release/$name"
  file "release/$name" | grep -q 'ELF 64-bit.*x86-64'
  (cd release && sha256sum "$name" > "$name.sha256" && sha256sum -c "$name.sha256")
fi
if [[ "${RAVEL_SIGN_UPDATES:-false}" = true ]]; then
  if [[ "$os" = macos ]]; then
    updates=("$out/bundle/macos"/*.app.tar.gz)
    (( ${#updates[@]} == 1 )) && [[ -s "${updates[0]}" && -s "${updates[0]}.sig" ]] || { echo 'Missing macOS updater archive or signature' >&2; exit 1; }
    updater_name="Ravel-Launcher-Tauri-$version-$os-$arch.app.tar.gz"
    cp "${updates[0]}" "release/$updater_name"
    cp "${updates[0]}.sig" "release/$updater_name.sig"
    (cd release && shasum -a 256 "$updater_name" > "$updater_name.sha256")
  else
    [[ -s "${candidates[0]}.sig" ]] || { echo 'Missing AppImage update signature' >&2; exit 1; }
    cp "${candidates[0]}.sig" "release/$name.sig"
  fi
fi
printf 'Packaged %s\n' "$name"
