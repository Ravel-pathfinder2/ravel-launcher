//! Native-only updater: the published release channel selects a fixed GitHub asset.
use semver::Version;
use std::time::Duration;
use tauri::AppHandle;
use tauri_plugin_updater::{Update, UpdaterExt};

const RELEASE_ROOT: &str = concat!("https://github.com/", env!("RAVEL_REPOSITORY"), "/releases/download");
const FAILED: &str = "Mise à jour signée indisponible. Consultez les releases officielles.";

#[derive(serde::Serialize)]
pub struct Offer {
    pub version: String,
    pub installable: bool,
    pub reason: Option<String>,
}

fn configured() -> bool {
    let config: serde_json::Value = serde_json::from_str(include_str!("../tauri.conf.json"))
        .unwrap_or_default();
    config["plugins"]["updater"]["pubkey"].as_str().is_some_and(|key| !key.trim().is_empty())
}

fn installed_asset_suffix() -> Option<&'static str> {
    #[cfg(all(windows, target_arch = "x86_64"))]
    {
        // Never run an NSIS installer over a standalone or ZIP portable executable.
        let exe = std::env::current_exe().ok()?;
        if exe.file_name()?.to_str()?.eq_ignore_ascii_case("ravel-launcher-tauri.exe")
            && exe.parent()?.join("uninstall.exe").is_file() {
            return Some("windows-x64-setup.exe");
        }
    }
    #[cfg(target_os = "macos")]
    {
        let exe = std::env::current_exe().ok()?;
        let macos = exe.parent()?;
        let contents = macos.parent()?;
        let bundle = contents.parent()?;
        if macos.file_name()?.to_str()? == "MacOS" && contents.file_name()?.to_str()? == "Contents"
            && bundle.extension()?.to_str()? == "app" {
            #[cfg(target_arch = "aarch64")]
            return Some("macos-arm64.app.tar.gz");
            #[cfg(target_arch = "x86_64")]
            return Some("macos-x64.app.tar.gz");
        }
    }
    #[cfg(all(target_os = "linux", target_arch = "x86_64"))]
    {
        let image = std::path::PathBuf::from(std::env::var_os("APPIMAGE")?);
        if image.is_absolute() && image.is_file() && image.extension()?.to_str()? == "AppImage" {
            return Some("linux-x64.AppImage");
        }
    }
    None
}

fn valid_upgrade(version: &str) -> Option<Version> {
    if version.len() > 128 { return None; }
    let next = Version::parse(version).ok()?;
    let current = Version::parse(env!("CARGO_PKG_VERSION")).ok()?;
    if next.to_string() != version || !next.build.is_empty()
        || !next.cmp_precedence(&current).is_gt()
        || (current.pre.is_empty() && !next.pre.is_empty()) {
        return None;
    }
    Some(next)
}

async fn signed_package(app: &AppHandle, version: &str, suffix: &str, timeout: Duration) -> Result<Update, String> {
    let expected = valid_upgrade(version).ok_or(FAILED)?;
    let root = format!("{RELEASE_ROOT}/v{version}");
    let endpoint = url::Url::parse(&format!("{root}/latest.json")).map_err(|_| FAILED)?;
    let asset = url::Url::parse(&format!("{root}/Ravel-Launcher-Tauri-{version}-{suffix}")).map_err(|_| FAILED)?;
    let updater = app.updater_builder()
        .endpoints(vec![endpoint]).map_err(|_| FAILED)?
        .version_comparator(move |current, remote| remote.version == expected && remote.version.cmp_precedence(&current).is_gt())
        .timeout(timeout)
        .configure_client(|client| client.https_only(true))
        .build().map_err(|_| FAILED)?;
    let update = updater.check().await.map_err(|_| FAILED)?.ok_or(FAILED)?;
    if update.version != version || update.download_url != asset || update.signature.trim().is_empty() {
        return Err(FAILED.into());
    }
    Ok(update)
}

pub async fn offer(app: &AppHandle, version: String) -> Offer {
    let reason = if !configured() {
        Some("La clé publique de signature n’est pas encore configurée.")
    } else if let Some(suffix) = installed_asset_suffix() {
        if signed_package(app, &version, suffix, Duration::from_secs(15)).await.is_ok() { None }
        else { Some(FAILED) }
    } else {
        Some("Cette édition (portable ou installation non reconnue) se met à jour manuellement.")
    };
    Offer { version, installable: reason.is_none(), reason: reason.map(str::to_owned) }
}

pub async fn install(app: &AppHandle, version: String) -> Result<(), String> {
    if !configured() { return Err(FAILED.into()); }
    let suffix = installed_asset_suffix().ok_or("Installation automatique non compatible avec cette édition.")?;
    valid_upgrade(&version).ok_or(FAILED)?;
    // Re-check the actual published stable/preview channel before accepting any package.
    if super::release_check::check_for_update().await?.as_deref() != Some(version.as_str()) {
        return Err("La version disponible a changé. Relancez la vérification.".into());
    }
    let update = signed_package(app, &version, suffix, Duration::from_secs(180)).await?;
    // Tauri verifies the cryptographic signature AND its signed version before install.
    update.download_and_install(|_, _| {}, || {}).await
        .map_err(|_| "Téléchargement ou signature invalide, ou installation impossible. Aucune mise à jour non vérifiée n’est installée.".to_owned())?;
    #[cfg(not(windows))]
    app.request_restart();
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_canonical_newer_versions() {
        for version in ["", "0.0.1", "99.0.0+build", "v99.0.0", "99.0.0/../../", "099.0.0"] {
            assert!(valid_upgrade(version).is_none());
        }
        assert!(valid_upgrade("99.0.0").is_some());
        assert!(valid_upgrade(env!("CARGO_PKG_VERSION")).is_none());
    }
}
