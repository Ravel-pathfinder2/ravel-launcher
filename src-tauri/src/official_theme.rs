//! One fixed, public, static WebP. No configurable destinations or credentials.
use base64::{engine::general_purpose::STANDARD, Engine as _};

const THEME_URL: &str = "https://raw.githubusercontent.com/Saurusius/ravel-launcher/dev/public/ravel-portal.webp";
const RESPONSE_LIMIT: usize = 300_000;
const MAX_WIDTH: u32 = 2560;
const MAX_HEIGHT: u32 = 1440;
const UNAVAILABLE: &str = "Thème officiel indisponible.";

fn le32(bytes: &[u8]) -> Option<u32> {
    Some(u32::from_le_bytes(bytes.try_into().ok()?))
}
fn static_webp_dimensions(bytes: &[u8]) -> Option<(u32, u32)> {
    if bytes.len() < 20 || bytes.len() > RESPONSE_LIMIT
        || &bytes[..4] != b"RIFF" || &bytes[8..12] != b"WEBP"
        || le32(&bytes[4..8])? as usize != bytes.len() - 8 {
        return None;
    }
    let mut at = 12usize;
    let mut canvas = None;
    let mut image = None;
    while at < bytes.len() {
        let header = bytes.get(at..at.checked_add(8)?)?;
        let size = le32(&header[4..8])? as usize;
        let start = at.checked_add(8)?;
        let end = start.checked_add(size)?;
        let chunk = bytes.get(start..end)?;
        at = end.checked_add(size & 1)?;
        if at > bytes.len() { return None; }
        let dimensions = match &header[..4] {
            b"VP8X" => {
                if canvas.is_some() || chunk.len() != 10 || chunk[0] & 0x02 != 0 { return None; }
                let n = |i: usize| 1 + u32::from_le_bytes([chunk[i],chunk[i+1],chunk[i+2],0]);
                canvas = Some((n(4),n(7)));
                continue;
            }
            b"VP8 " => {
                if chunk.len() < 10 || chunk[0] & 1 != 0 || &chunk[3..6] != b"\x9d\x01\x2a" { return None; }
                let w = u16::from_le_bytes([chunk[6],chunk[7]]) & 0x3fff;
                let h = u16::from_le_bytes([chunk[8],chunk[9]]) & 0x3fff;
                (u32::from(w),u32::from(h))
            }
            b"VP8L" => {
                if chunk.len() < 5 || chunk[0] != 0x2f { return None; }
                let bits = le32(&chunk[1..5])?;
                if bits >> 29 != 0 { return None; }
                (1 + (bits & 0x3fff),1 + ((bits >> 14) & 0x3fff))
            }
            b"ANIM" | b"ANMF" => return None,
            _ => continue,
        };
        if image.replace(dimensions).is_some() { return None; }
    }
    let (w,h) = image?;
    if canvas.is_some_and(|c| c != (w,h)) || w == 0 || h == 0 || w > MAX_WIDTH || h > MAX_HEIGHT {
        return None;
    }
    Some((w,h))
}

pub async fn fetch_theme() -> Result<String, String> {
    let client = reqwest::Client::builder()
        .https_only(true)
        .redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(8))
        .user_agent("RavelLauncher")
        .build().map_err(|_| UNAVAILABLE.to_owned())?;
    let mut response = client.get(THEME_URL).send().await.map_err(|_| UNAVAILABLE.to_owned())?;
    if !response.status().is_success()
        || response.content_length().is_some_and(|n| n > RESPONSE_LIMIT as u64) {
        return Err(UNAVAILABLE.into());
    }
    let mut body = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| UNAVAILABLE.to_owned())? {
        if chunk.len() > RESPONSE_LIMIT.saturating_sub(body.len()) { return Err(UNAVAILABLE.into()); }
        body.extend_from_slice(&chunk);
    }
    // Container preflight only; the local webview verifies that it can decode the image.
    static_webp_dimensions(&body).ok_or_else(|| UNAVAILABLE.to_owned())?;
    Ok(format!("data:image/webp;base64,{}", STANDARD.encode(body)))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn riff(chunks: &[(&[u8;4],Vec<u8>)]) -> Vec<u8> {
        let mut bytes=b"RIFF\0\0\0\0WEBP".to_vec();
        for (tag,payload) in chunks {
            bytes.extend_from_slice(*tag);
            bytes.extend_from_slice(&(payload.len() as u32).to_le_bytes());
            bytes.extend_from_slice(payload);
            if payload.len() & 1 != 0 { bytes.push(0); }
        }
        let size=(bytes.len()-8) as u32;
        bytes[4..8].copy_from_slice(&size.to_le_bytes());
        bytes
    }
    fn lossless(w:u32,h:u32)->Vec<u8> {
        let mut bytes=vec![0x2f];
        bytes.extend_from_slice(&((w-1)|((h-1)<<14)).to_le_bytes());
        bytes
    }
    #[test]
    fn bundled_official_art_matches_the_remote_image_policy() {
        let art=include_bytes!("../../public/ravel-portal.webp");
        assert!(art.len() < RESPONSE_LIMIT);
        assert!(static_webp_dimensions(art).is_some());
    }
    #[test]
    fn preflights_static_webp_headers_and_dimensions() {
        let vp8=vec![0,0,0,0x9d,1,0x2a,0x80,7,0x38,4];
        assert_eq!(static_webp_dimensions(&riff(&[(b"VP8 ",vp8)])),Some((1920,1080)));
        assert_eq!(static_webp_dimensions(&riff(&[(b"VP8L",lossless(1920,1080))])),Some((1920,1080)));
        assert_eq!(static_webp_dimensions(&riff(&[(b"VP8L",lossless(3000,1080))])),None);
    }
    #[test]
    fn rejects_animation_invalid_container_and_missing_frames() {
        let animated=vec![2,0,0,0,0,0,0,0,0,0];
        assert_eq!(static_webp_dimensions(&riff(&[(b"VP8X",animated),(b"VP8L",lossless(1,1))])),None);
        assert_eq!(static_webp_dimensions(&riff(&[(b"ANIM",vec![0;6])])),None);
        assert_eq!(static_webp_dimensions(b"<svg>fake</svg>"),None);
        let mut truncated=riff(&[(b"VP8L",lossless(1,1))]);
        truncated.pop();
        assert_eq!(static_webp_dimensions(&truncated),None);
    }
    #[test]
    fn extended_canvas_must_match_image() {
        let mut canvas=vec![0;10];
        canvas[4]=1;
        assert_eq!(static_webp_dimensions(&riff(&[(b"VP8X",canvas.clone()),(b"VP8L",lossless(2,1))])),Some((2,1)));
        assert_eq!(static_webp_dimensions(&riff(&[(b"VP8X",canvas),(b"VP8L",lossless(1,1))])),None);
    }
}
