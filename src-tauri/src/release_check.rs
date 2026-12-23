//! Metadata-only lookup of official, published Ravel Launcher releases.
use semver::Version;
use serde::Deserialize;

const RELEASES_API: &str = concat!("https://api.github.com/repos/", env!("RAVEL_REPOSITORY"), "/releases?per_page=30");
const RESPONSE_LIMIT: usize = 2 * 1024 * 1024;
const UNAVAILABLE: &str = "Impossible de consulter les versions officielles pour le moment.";

#[derive(Deserialize)]
struct GitHubRelease {
    tag_name: String,
    draft: bool,
    prerelease: bool,
    published_at: Option<String>,
}

/// The installed version selects the channel: stable never proposes previews.
/// Previews may advance to a newer preview or a stable release.
fn newer_version(current: &Version, releases: &[GitHubRelease]) -> Option<Version> {
    releases.iter()
        .filter(|release| !release.draft && release.published_at.is_some())
        .filter_map(|release| {
            let tag = release.tag_name.strip_prefix('v')?;
            if tag.len() > 128 { return None; }
            let version = Version::parse(tag).ok()?;
            if !version.build.is_empty() || version.to_string() != tag {
                return None;
            }
            if release.prerelease != !version.pre.is_empty() {
                return None;
            }
            if current.pre.is_empty() && !version.pre.is_empty() {
                return None;
            }
            (version.cmp_precedence(current).is_gt()).then_some(version)
        })
        .max_by(|a, b| a.cmp_precedence(b))
}

/// No client-supplied URLs, credentials, destination files or installers.
/// Only the newest compatible version string is returned to the local UI.
pub async fn check_for_update() -> Result<Option<String>, String> {
    let current = Version::parse(env!("CARGO_PKG_VERSION")).map_err(|_| UNAVAILABLE.to_owned())?;
    let client = reqwest::Client::builder()
        .https_only(true)
        .redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(8))
        .user_agent("RavelLauncher")
        .build().map_err(|_| UNAVAILABLE.to_owned())?;
    let mut response = client.get(RELEASES_API)
        .header("Accept", "application/vnd.github+json")
        .send().await.map_err(|_| UNAVAILABLE.to_owned())?;
    if response.status().as_u16() == 403 || response.status().as_u16() == 429 {
        return Err("GitHub ne peut pas répondre actuellement. Réessayez plus tard.".into());
    }
    if !response.status().is_success() {
        return Err(UNAVAILABLE.into());
    }
    if response.content_length().is_some_and(|len| len > RESPONSE_LIMIT as u64) {
        return Err(UNAVAILABLE.into());
    }
    let mut body = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| UNAVAILABLE.to_owned())? {
        if chunk.len() > RESPONSE_LIMIT.saturating_sub(body.len()) {
            return Err(UNAVAILABLE.into());
        }
        body.extend_from_slice(&chunk);
    }
    let releases: Vec<GitHubRelease> = serde_json::from_slice(&body)
        .map_err(|_| UNAVAILABLE.to_owned())?;
    Ok(newer_version(&current, &releases).map(|version| version.to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn release(tag: &str, prerelease: bool) -> GitHubRelease {
        GitHubRelease {
            tag_name: tag.into(),
            draft: false,
            prerelease,
            published_at: Some("2026-12-21T00:00:00Z".into()),
        }
    }
    fn select(current: &str, releases: &[GitHubRelease]) -> Option<String> {
        newer_version(&Version::parse(current).unwrap(), releases).map(|v| v.to_string())
    }
    #[test]
    fn stable_never_offers_a_preview() {
        assert_eq!(select("1.0.0", &[release("v2.0.0-alpha.1", true)]), None);
        assert_eq!(select("1.0.0", &[release("v2.0.0-rc.1", true), release("v1.1.0", false)]).as_deref(), Some("1.1.0"));
    }
    #[test]
    fn preview_offers_newer_preview_and_stable() {
        assert_eq!(select("0.3.0-alpha.2", &[release("v0.3.0-alpha.10", true), release("v0.3.0-alpha.3", true)]).as_deref(), Some("0.3.0-alpha.10"));
        assert_eq!(select("0.3.0-alpha.2", &[release("v0.3.0-alpha.10", true), release("v0.3.0", false)]).as_deref(), Some("0.3.0"));
    }
    #[test]
    fn sorts_by_semver_not_api_order_and_never_downgrades() {
        assert_eq!(select("0.3.0", &[release("v0.4.0", false), release("v0.10.0", false), release("v0.5.0", false)]).as_deref(), Some("0.10.0"));
        assert_eq!(select("0.3.0", &[release("v0.3.0", false), release("v0.2.0", false), release("v0.3.0-alpha.99", true)]), None);
    }
    #[test]
    fn rejects_drafts_unpublished_and_inconsistent_tags() {
        let mut draft = release("v9.0.0", false);
        draft.draft = true;
        let mut unpublished = release("v8.0.0", false);
        unpublished.published_at = None;
        assert_eq!(select("1.0.0", &[draft, unpublished, release("v7.0.0-alpha.1", false), release("v6.0.0", true), release("latest", false), release("5.0.0", false), release("v4.0.0+build", false), release("v03.0.0", false)]), None);
    }
    #[test]
    fn handles_empty_and_untrusted_fields_without_interpreting_urls() {
        assert_eq!(select("1.0.0", &[]), None);
        let fixture = br#"[{"tag_name":"v1.1.0","draft":false,"prerelease":false,"published_at":"2026-12-21","html_url":"https://example.invalid","assets":[{"browser_download_url":"https://example.invalid/payload.exe"}]}]"#;
        let releases: Vec<GitHubRelease> = serde_json::from_slice(fixture).unwrap();
        assert_eq!(select("1.0.0", &releases).as_deref(), Some("1.1.0"));
        assert!(serde_json::from_slice::<Vec<GitHubRelease>>(b"{\"error\":\"rate limit\"}").is_err());
    }
}
