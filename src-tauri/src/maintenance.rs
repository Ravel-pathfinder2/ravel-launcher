//! Read-only public operational notices. No OAuth, server credentials or configurable URL.
const FEED_URL: &str = concat!("https://raw.githubusercontent.com/", env!("RAVEL_REPOSITORY"), "/dev/announcements/maintenance.json");
const RESPONSE_LIMIT: usize = 32 * 1024;
const UNAVAILABLE: &str = "Annonces de maintenance indisponibles.";

pub async fn fetch_feed() -> Result<String, String> {
    let client = reqwest::Client::builder()
        .https_only(true)
        .redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(8))
        .user_agent("RavelLauncher")
        .build().map_err(|_| UNAVAILABLE.to_owned())?;
    let mut response = client.get(FEED_URL).send().await.map_err(|_| UNAVAILABLE.to_owned())?;
    if !response.status().is_success()
        || response.content_length().is_some_and(|len| len > RESPONSE_LIMIT as u64) {
        return Err(UNAVAILABLE.into());
    }
    let mut body = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| UNAVAILABLE.to_owned())? {
        if chunk.len() > RESPONSE_LIMIT.saturating_sub(body.len()) {
            return Err(UNAVAILABLE.into());
        }
        body.extend_from_slice(&chunk);
    }
    String::from_utf8(body).map_err(|_| UNAVAILABLE.to_owned())
}
