#!/usr/bin/env bash
# Build the native DMG or AppImage without a signing secret or updater.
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
# Avoid selecting a stale candidate after a local rebuild.
stale=("$bundle_dir"/*."$extension")
if (( ${#stale[@]} )); then rm -f -- "${stale[@]}"; fi
APPIMAGE_EXTRACT_AND_RUN=1 "${cli[@]}" build --config src-tauri/tauri.unix-bundle.conf.json --bundles "$bundle" --target "$target"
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
printf 'Packaged %s\n' "$name"
