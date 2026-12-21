//! Native Discord OAuth2. The renderer never receives access/refresh tokens.
use base64::{engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD}, Engine};
use rand::{rngs::OsRng, RngCore};
use reqwest::{blocking::{Client, Response}, redirect::Policy, StatusCode};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    io::{Read, Write},
    net::{TcpListener, TcpStream},
    sync::{Arc, Mutex, atomic::{AtomicBool, Ordering}},
    thread, time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use tauri::{webview::Webview, State};
use url::Url;

const CLIENT_ID: &str = "1584699688789999739";
const LOOPBACK: &str = "127.0.0.1:53682";
const REDIRECT: &str = "http://127.0.0.1:53682/callback";
const AUTH: &str = "https://discord.com/oauth2/authorize";
const TOKEN: &str = "https://discord.com/api/oauth2/token";
const REVOKE: &str = "https://discord.com/api/oauth2/token/revoke";
const USER: &str = "https://discord.com/api/v10/users/@me";
const CANCELLED: &str = "Connexion Discord annulée.";
const VAULT_ERROR: &str = "Coffre sécurisé Discord indisponible.";
const NETWORK_ERROR: &str = "Discord indisponible. Réessayez.";
const INVALID: &str = "Réponse Discord invalide.";

#[derive(Default, Clone)]
pub struct DiscordState(Arc<Mutex<Option<Arc<AtomicBool>>>>);
struct Operation {
    state: DiscordState,
    cancelled: Arc<AtomicBool>,
}
impl Drop for Operation {
    fn drop(&mut self) {
        if let Ok(mut slot) = self.state.0.lock() { *slot = None; }
    }
}
impl DiscordState {
    fn begin(&self) -> Result<Operation, String> {
        let mut slot = self.0.lock().map_err(|_| "État Discord indisponible")?;
        if slot.is_some() { return Err("Une opération Discord est déjà en cours.".into()); }
        let cancelled = Arc::new(AtomicBool::new(false));
        *slot = Some(cancelled.clone());
        Ok(Operation { state: self.clone(), cancelled })
    }
}
impl Operation {
    fn check(&self) -> Result<(), String> {
        if self.cancelled.load(Ordering::Acquire) { Err(CANCELLED.into()) } else { Ok(()) }
    }
}

#[derive(Deserialize, Serialize)]
struct Session {
    access_token: String,
    refresh_token: Option<String>,
    expires_at: u64,
}
#[derive(Deserialize)]
struct TokenReply {
    access_token: String,
    refresh_token: Option<String>,
    token_type: String,
    expires_in: u64,
    scope: Option<String>,
}
#[derive(Deserialize)]
struct DiscordUser {
    id: String,
    username: String,
    global_name: Option<String>,
    avatar: Option<String>,
}
#[derive(Serialize)]
pub struct DiscordProfile {
    id: String,
    name: String,
    username: String,
    avatar: Option<String>, // PNG data URL, not a remote URL or token.
}
#[derive(Serialize)]
pub struct LogoutResult { revoked: bool }

fn vault() -> Result<keyring::Entry, String> {
    keyring::Entry::new("fr.ravel.launcher.tauri", "discord-oauth").map_err(|_| VAULT_ERROR.into())
}
fn load_session() -> Result<Option<Session>, String> {
    match vault()?.get_password() {
        Ok(value) => {
            let session: Session = serde_json::from_str(&value).map_err(|_| "Session Discord illisible. Déconnectez-la.")?;
            if !valid_token(&session.access_token) || session.refresh_token.as_deref().is_some_and(|t| !valid_token(t)) {
                return Err("Session Discord invalide. Déconnectez-la.".into());
            }
            Ok(Some(session))
        }
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(_) => Err(VAULT_ERROR.into()),
    }
}
fn store_session(session: &Session) -> Result<(), String> {
    let value = serde_json::to_string(session).map_err(|_| VAULT_ERROR)?;
    vault()?.set_password(&value).map_err(|_| VAULT_ERROR.into())
}
fn delete_session() -> Result<(), String> {
    match vault()?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(_) => Err(VAULT_ERROR.into()),
    }
}
fn unix_now() -> Result<u64, String> {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).map_err(|_| "Horloge système invalide".into())
}
fn valid_token(value: &str) -> bool {
    !value.is_empty() && value.len() <= 2048 && value.bytes().all(|b| b.is_ascii_graphic())
}
fn random_value() -> Result<String, String> {
    let mut bytes = [0u8; 32];
    OsRng.try_fill_bytes(&mut bytes).map_err(|_| "Générateur sécurisé indisponible")?;
    Ok(URL_SAFE_NO_PAD.encode(bytes))
}
fn challenge(verifier: &str) -> String { URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes())) }
fn authorize_url(state: &str, verifier: &str) -> Result<Url, String> {
    let mut url = Url::parse(AUTH).map_err(|_| INVALID)?;
    url.query_pairs_mut()
        .append_pair("response_type", "code").append_pair("client_id", CLIENT_ID)
        .append_pair("redirect_uri", REDIRECT).append_pair("scope", "identify")
        .append_pair("state", state).append_pair("code_challenge", &challenge(verifier))
        .append_pair("code_challenge_method", "S256").append_pair("prompt", "consent");
    Ok(url)
}

#[derive(Debug, PartialEq)]
enum Callback { Ignore, Denied, Code(String) }
fn parse_callback(request: &str, expected_state: &str) -> Callback {
    let mut lines = request.split("\r\n");
    let Some(line) = lines.next() else { return Callback::Ignore };
    let parts: Vec<_> = line.split(' ').collect();
    if parts.len()!=3 || parts[0]!="GET" || !matches!(parts[2], "HTTP/1.1" | "HTTP/1.0")
        || !parts[1].starts_with("/callback?") || parts[1].contains('#') { return Callback::Ignore; }
    let hosts: Vec<_> = lines.take_while(|line| !line.is_empty())
        .filter_map(|line| line.split_once(':'))
        .filter(|(name,_)| name.eq_ignore_ascii_case("host"))
        .map(|(_,value)| value.trim()).collect();
    if hosts != vec![LOOPBACK] { return Callback::Ignore; }
    let Ok(url) = Url::parse(&format!("http://{LOOPBACK}{}", parts[1])) else { return Callback::Ignore };
    if url.path() != "/callback" { return Callback::Ignore; }
    let (mut state, mut code, mut error, mut issuer) = (None, None, None, None);
    for (key,value) in url.query_pairs() {
        let slot = match key.as_ref() {
            "state"=> &mut state, "code"=> &mut code, "error"=> &mut error, "iss"=> &mut issuer,
            _=> continue,
        };
        if slot.replace(value.into_owned()).is_some() { return Callback::Ignore; }
    }
    if state.as_deref()!=Some(expected_state) || issuer.as_deref().is_some_and(|v| v!="https://discord.com") {
        return Callback::Ignore;
    }
    match (code, error) {
        (Some(code),None) if valid_token(&code) => Callback::Code(code),
        (None,Some(_)) => Callback::Denied,
        _ => Callback::Ignore,
    }
}
fn read_callback(stream: &mut TcpStream, deadline: Instant) -> Option<String> {
    stream.set_nonblocking(false).ok()?;
    stream.set_read_timeout(Some(Duration::from_millis(250))).ok()?;
    let mut bytes = Vec::new();
    let mut buf = [0; 1024];
    // Bound the entire read even if a different local process keeps writing.
    let limit = (Instant::now()+Duration::from_secs(2)).min(deadline);
    while bytes.len() < 8192 && Instant::now() < limit {
        let n = stream.read(&mut buf).ok()?;
        if n == 0 { return None; }
        bytes.extend_from_slice(&buf[..n]);
        if bytes.len()>8192 { return None; }
        if let Some(end) = bytes.windows(4).position(|w| w==b"\r\n\r\n") {
            return String::from_utf8(bytes[..end+4].to_vec()).ok();
        }
    }
    None
}
fn reply(stream: &mut TcpStream, valid: bool) {
    let (status, body) = if valid {
        ("200 OK", "Retour Discord reçu. Revenez dans Ravel Launcher pour vérifier le résultat.")
    } else { ("400 Bad Request", "Retour inattendu. Revenez dans Ravel Launcher.") };
    let _ = stream.set_write_timeout(Some(Duration::from_millis(250)));
    let _ = write!(stream, "HTTP/1.1 {status}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n{body}", body.len());
}
fn wait_callback(listener: TcpListener, state: &str, op: &Operation) -> Result<String, String> {
    let deadline = Instant::now()+Duration::from_secs(180);
    while Instant::now()<deadline {
        op.check()?;
        match listener.accept() {
            Ok((mut stream, _)) => {
                let callback = read_callback(&mut stream, deadline).map(|r| parse_callback(&r,state)).unwrap_or(Callback::Ignore);
                reply(&mut stream, callback!=Callback::Ignore);
                match callback {
                    Callback::Code(code) => return Ok(code),
                    Callback::Denied => return Err(CANCELLED.into()),
                    Callback::Ignore => {}
                }
            }
            Err(e) if e.kind()==std::io::ErrorKind::WouldBlock => thread::sleep(Duration::from_millis(50)),
            Err(_) => return Err("Retour local Discord indisponible.".into()),
        }
    }
    Err("Délai Discord expiré. Réessayez.".into())
}
fn client() -> Result<Client, String> {
    Client::builder().https_only(true).redirect(Policy::none()).timeout(Duration::from_secs(12))
        .build().map_err(|_| NETWORK_ERROR.into())
}
fn bounded_body(response: Response, max: u64) -> Result<Vec<u8>, String> {
    let mut bytes = Vec::new();
    response.take(max+1).read_to_end(&mut bytes).map_err(|_| NETWORK_ERROR)?;
    if bytes.len() as u64>max { return Err(INVALID.into()); }
    Ok(bytes)
}
enum ExchangeError { InvalidGrant, Other }
fn exchange(client: &Client, form: &[(&str,&str)], previous_refresh: Option<&str>) -> Result<Session, ExchangeError> {
    let response = client.post(TOKEN).form(form).send().map_err(|_| ExchangeError::Other)?;
    let status = response.status();
    let body = bounded_body(response, 32_768).map_err(|_| ExchangeError::Other)?;
    if !status.is_success() {
        let invalid = serde_json::from_slice::<serde_json::Value>(&body).ok()
            .and_then(|v| v.get("error").and_then(|v|v.as_str()).map(|v|v=="invalid_grant")).unwrap_or(false);
        return Err(if status==StatusCode::BAD_REQUEST && invalid { ExchangeError::InvalidGrant } else { ExchangeError::Other });
    }
    let reply: TokenReply = serde_json::from_slice(&body).map_err(|_| ExchangeError::Other)?;
    if !reply.token_type.eq_ignore_ascii_case("bearer") || !valid_token(&reply.access_token)
        || reply.refresh_token.as_deref().is_some_and(|t| !valid_token(t))
        || reply.expires_in==0 || reply.expires_in>31_536_000
        || reply.scope.as_deref().is_some_and(|s| s.trim()!="identify") {
        return Err(ExchangeError::Other);
    }
    let expires_at = unix_now().map_err(|_| ExchangeError::Other)?.checked_add(reply.expires_in).ok_or(ExchangeError::Other)?;
    Ok(Session { access_token: reply.access_token, refresh_token: reply.refresh_token.or_else(||previous_refresh.map(str::to_owned)), expires_at })
}
fn revoke(client: &Client, session: &Session) -> bool {
    let token = session.refresh_token.as_deref().unwrap_or(&session.access_token);
    client.post(REVOKE).form(&[("client_id",CLIENT_ID),("token",token)])
        .send().map(|r| r.status().is_success()).unwrap_or(false)
}
fn avatar_data(client:&Client, user:&DiscordUser) -> Option<String> {
    let hash=user.avatar.as_deref()?;
    let hex=hash.strip_prefix("a_").unwrap_or(hash);
    if hex.len()!=32 || !hex.bytes().all(|b| b.is_ascii_hexdigit()) { return None; }
    // Only the official CDN, no bearer token; do not broaden renderer CSP.
    let url=format!("https://cdn.discordapp.com/avatars/{}/{}.png?size=64",user.id,hash);
    let response=client.get(url).send().ok()?;
    if !response.status().is_success() { return None; }
    let bytes=bounded_body(response,128*1024).ok()?;
    if !bytes.starts_with(b"\x89PNG\r\n\x1a\n") { return None; }
    Some(format!("data:image/png;base64,{}",STANDARD.encode(bytes)))
}
enum IdentityError { Unauthorized, Other }
fn identity(client: &Client, session: &Session) -> Result<DiscordProfile, IdentityError> {
    let response=client.get(USER).bearer_auth(&session.access_token).send().map_err(|_| IdentityError::Other)?;
    if response.status()==StatusCode::UNAUTHORIZED { return Err(IdentityError::Unauthorized); }
    if !response.status().is_success() { return Err(IdentityError::Other); }
    let body=bounded_body(response,32_768).map_err(|_| IdentityError::Other)?;
    let user:DiscordUser=serde_json::from_slice(&body).map_err(|_| IdentityError::Other)?;
    if user.id.is_empty() || user.id.len()>20 || !user.id.bytes().all(|b|b.is_ascii_digit())
        || user.username.is_empty() || user.username.len()>128 { return Err(IdentityError::Other); }
    let avatar=avatar_data(client,&user);
    let name=user.global_name.filter(|s|!s.trim().is_empty() && s.len()<=256).unwrap_or_else(||user.username.clone());
    Ok(DiscordProfile {id:user.id,name,username:user.username,avatar})
}
fn refresh(client:&Client, old:&Session) -> Result<Option<Session>, String> {
    let Some(refresh_token)=old.refresh_token.as_deref() else { delete_session()?; return Ok(None); };
    match exchange(client,&[("client_id",CLIENT_ID),("grant_type","refresh_token"),("refresh_token",refresh_token)],Some(refresh_token)) {
        Ok(next) => {
            // Refresh tokens may rotate; persist the replacement immediately.
            if let Err(e)=store_session(&next) { let _=revoke(client,&next); return Err(e); }
            Ok(Some(next))
        }
        Err(ExchangeError::InvalidGrant)=>{delete_session()?;Ok(None)}
        Err(ExchangeError::Other)=>Err(NETWORK_ERROR.into()),
    }
}
fn login(op:Operation) -> Result<DiscordProfile, String> {
    if load_session()?.is_some() { return Err("Déconnectez d’abord la session Discord enregistrée.".into()); }
    let listener=TcpListener::bind(LOOPBACK).map_err(|_| "Port local Discord occupé (53682). Réessayez.")?;
    listener.set_nonblocking(true).map_err(|_| "Retour local Discord indisponible.")?;
    let state=random_value()?;
    let verifier=random_value()?;
    let url=authorize_url(&state,&verifier)?;
    op.check()?;
    open::that(url.as_str()).map_err(|_| "Impossible d’ouvrir le navigateur.")?;
    let code=wait_callback(listener,&state,&op)?;
    op.check()?;
    let client=client()?;
    let session=exchange(&client,&[
        ("client_id",CLIENT_ID),("grant_type","authorization_code"),("code",&code),
        ("redirect_uri",REDIRECT),("code_verifier",&verifier)
    ],None).map_err(|_| "Échange Discord refusé ou indisponible.")?;
    let result=(|| {
        op.check()?;
        let profile=identity(&client,&session).map_err(|_| "Identité Discord non vérifiée.")?;
        op.check()?;
        store_session(&session)?;
        if let Err(e)=op.check() { delete_session()?; return Err(e); }
        Ok(profile)
    })();
    if result.is_err() { let _=revoke(&client,&session); }
    result
}
fn status(_op:Operation) -> Result<Option<DiscordProfile>, String> {
    let Some(mut session)=load_session()? else { return Ok(None); };
    let client=client()?;
    let mut refreshed=false;
    if session.expires_at <= unix_now()?.saturating_add(30) {
        let Some(next)=refresh(&client,&session)? else {return Ok(None)};
        session=next;refreshed=true;
    }
    match identity(&client,&session) {
        Ok(profile)=>Ok(Some(profile)),
        Err(IdentityError::Other)=>Err(NETWORK_ERROR.into()),
        Err(IdentityError::Unauthorized) if !refreshed=>{
            let Some(next)=refresh(&client,&session)? else{return Ok(None)};
            match identity(&client,&next) {
                Ok(profile)=>Ok(Some(profile)),
                Err(IdentityError::Unauthorized)=>{delete_session()?;Ok(None)}
                Err(IdentityError::Other)=>Err(NETWORK_ERROR.into()),
            }
        }
        Err(IdentityError::Unauthorized)=>{delete_session()?;Ok(None)}
    }
}
fn logout(_op:Operation) -> Result<LogoutResult, String> {
    let revoked=match load_session() {
        Ok(Some(session)) => client().map(|client|revoke(&client,&session)).unwrap_or(false),
        Ok(None) => true,
        Err(_) => false,
    };
    delete_session()?;
    Ok(LogoutResult{revoked})
}
#[tauri::command]
pub async fn discord_login(caller:Webview, state:State<'_,DiscordState>) -> Result<DiscordProfile,String> {
    super::authorized(&caller)?;
    let op=state.begin()?;
    tauri::async_runtime::spawn_blocking(move||login(op)).await.map_err(|_| "Opération Discord interrompue.")?
}
#[tauri::command]
pub async fn discord_status(caller:Webview, state:State<'_,DiscordState>) -> Result<Option<DiscordProfile>,String> {
    super::authorized(&caller)?;
    let op=state.begin()?;
    tauri::async_runtime::spawn_blocking(move||status(op)).await.map_err(|_| "Opération Discord interrompue.")?
}
#[tauri::command]
pub async fn discord_logout(caller:Webview, state:State<'_,DiscordState>) -> Result<LogoutResult,String> {
    super::authorized(&caller)?;
    let op=state.begin()?;
    tauri::async_runtime::spawn_blocking(move||logout(op)).await.map_err(|_| "Opération Discord interrompue.")?
}
#[tauri::command]
pub fn discord_cancel(caller:Webview,state:State<'_,DiscordState>) -> Result<(),String> {
    super::authorized(&caller)?;
    if let Some(flag)=state.0.lock().map_err(|_| "État Discord indisponible")?.as_ref() {
        flag.store(true,Ordering::Release);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pkce_rfc7636_vector() {
        assert_eq!(challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),"E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
        let u=authorize_url("state","verifier").unwrap();
        let pairs:std::collections::HashMap<_,_>=u.query_pairs().collect();
        assert_eq!(pairs.get("redirect_uri").map(|v|v.as_ref()),Some(REDIRECT));
        assert_eq!(pairs.get("scope").map(|v|v.as_ref()),Some("identify"));
        assert_eq!(pairs.get("code_challenge_method").map(|v|v.as_ref()),Some("S256"));
        assert!(!pairs.contains_key("client_secret"));
    }
    #[test]
    fn callback_requires_exact_host_path_and_state() {
        let request=|path:&str|format!("GET {path} HTTP/1.1\r\nHost: {LOOPBACK}\r\n\r\n");
        assert_eq!(parse_callback(&request("/callback?state=ok&code=abc"),"ok"),Callback::Code("abc".into()));
        assert_eq!(parse_callback(&request("/callback?state=ok&error=access_denied"),"ok"),Callback::Denied);
        for path in ["/callback?code=abc","/callback?state=wrong&code=abc","/callback?state=ok&state=ok&code=abc",
            "/callback?state=ok&code=abc&code=xyz","/callback?state=ok&code=abc&error=denied",
            "/other?state=ok&code=abc","/callback?state=ok&code=abc&iss=https://example.com"] {
            assert_eq!(parse_callback(&request(path),"ok"),Callback::Ignore);
        }
        assert_eq!(parse_callback("GET /callback?state=ok&code=abc HTTP/1.1\r\nHost: evil.test\r\n\r\n","ok"),Callback::Ignore);
    }
    #[test]
    fn operation_serialization_and_cancellation() {
        let state=DiscordState::default();
        let op=state.begin().unwrap();
        assert!(state.begin().is_err());
        op.cancelled.store(true,Ordering::Release);
        assert!(op.check().is_err());
        drop(op);
        assert!(state.begin().is_ok());
    }
}
