//! Bounded official media from fixed public HTTPS files. No user-supplied URL.
use serde::{Deserialize, Serialize};
const MANIFEST_URL: &str = concat!("https://raw.githubusercontent.com/", env!("RAVEL_REPOSITORY"), "/dev/public/ravel-theme.json");
const MOTION_URL: &str = concat!("https://raw.githubusercontent.com/", env!("RAVEL_REPOSITORY"), "/dev/public/ravel-portal-motion.mp4");
const MUSIC_URL: &str = concat!("https://raw.githubusercontent.com/", env!("RAVEL_REPOSITORY"), "/dev/public/ravel-portal-music.mp3");
const MANIFEST_LIMIT: usize = 4096;
const MOTION_LIMIT: usize = 8 * 1024 * 1024;
const MUSIC_LIMIT: usize = 5 * 1024 * 1024;
const UNAVAILABLE: &str = "Média officiel indisponible.";

#[derive(Deserialize, Serialize)]
pub struct MediaManifest {
    #[serde(default)]
    motion: Option<String>,
    #[serde(default)]
    music: Option<String>,
}

fn valid_revision(value: &str) -> bool {
    !value.is_empty() && value.len() <= 48
        && value.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
}

fn parse_manifest(body: &[u8]) -> Result<MediaManifest, String> {
    if body.len() > MANIFEST_LIMIT { return Err(UNAVAILABLE.into()); }
    let manifest: MediaManifest = serde_json::from_slice(body).map_err(|_| UNAVAILABLE.to_owned())?;
    if [&manifest.motion, &manifest.music].iter().any(|revision|
        revision.as_deref().is_some_and(|r| !valid_revision(r))) {
        return Err(UNAVAILABLE.into());
    }
    Ok(manifest)
}

async fn get(url: &str, revision: Option<&str>, limit: usize) -> Result<Vec<u8>, String> {
    let client = reqwest::Client::builder()
        .https_only(true).redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(20))
        .user_agent("RavelLauncher").build().map_err(|_| UNAVAILABLE.to_owned())?;
    let request = client.get(url);
    let request = if let Some(revision) = revision { request.query(&[("v", revision)]) } else { request };
    let mut response = request.send().await.map_err(|_| UNAVAILABLE.to_owned())?;
    if !response.status().is_success()
        || response.content_length().is_some_and(|length| length > limit as u64) {
        return Err(UNAVAILABLE.into());
    }
    let mut body = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| UNAVAILABLE.to_owned())? {
        if chunk.len() > limit.saturating_sub(body.len()) { return Err(UNAVAILABLE.into()); }
        body.extend_from_slice(&chunk);
    }
    Ok(body)
}

pub async fn manifest() -> Result<MediaManifest, String> {
    parse_manifest(&get(MANIFEST_URL, None, MANIFEST_LIMIT).await?)
}

fn supported_header(kind: &str, bytes: &[u8]) -> bool {
    match kind {
        "motion" => bytes.len() >= 12 && &bytes[4..8] == b"ftyp",
        "music" => bytes.len() >= 4 && (bytes.starts_with(b"ID3")
            || (bytes[0] == 0xff && bytes[1] & 0xe0 == 0xe0)),
        _ => false,
    }
}

pub async fn fetch(kind: &str, revision: &str) -> Result<Vec<u8>, String> {
    if !valid_revision(revision) { return Err(UNAVAILABLE.into()); }
    let (url, limit) = match kind {
        "motion" => (MOTION_URL, MOTION_LIMIT),
        "music" => (MUSIC_URL, MUSIC_LIMIT),
        _ => return Err(UNAVAILABLE.into()),
    };
    let body = get(url, Some(revision), limit).await?;
    if !supported_header(kind, &body) { return Err(UNAVAILABLE.into()); }
    Ok(body)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn manifest_supports_optional_assets_and_rejects_urls() {
        let manifest = parse_manifest(include_bytes!("../../public/ravel-theme.json")).unwrap();
        for revision in [&manifest.motion, &manifest.music] {
            assert!(revision.as_deref().map_or(true, valid_revision));
        }
        assert!(parse_manifest(br#"{"motion":"winter-1","music":null}"#).is_ok());
        assert!(parse_manifest(br#"{"motion":"https://example.org/a","music":null}"#).is_err());
        assert!(parse_manifest(br#"{"motion":"../../a"}"#).is_err());
        assert!(parse_manifest(br#"{"music":true}"#).is_err());
        assert!(parse_manifest(&vec![b' '; MANIFEST_LIMIT + 1]).is_err());
    }
    #[test]
    fn media_headers_preflight_before_decoding() {
        assert!(supported_header("motion", b"\0\0\0\x18ftypisom"));
        assert!(supported_header("music", b"ID3\x03"));
        assert!(!supported_header("motion", b"<svg></svg>"));
        assert!(!supported_header("music", b"ID"));
        assert!(!supported_header("other", b"ID3\x03"));
    }
}
