#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::sync::{atomic::{AtomicBool, AtomicU64, Ordering}, Mutex};
use tauri::{
    webview::{NewWindowResponse, PermissionResponse, WebviewBuilder},
    AppHandle, LogicalPosition, LogicalSize, Manager, State, WebviewUrl, WindowEvent,
};

static VIEW_SEQUENCE: AtomicU64 = AtomicU64::new(1);

#[derive(Default)]
struct CurrentView(Mutex<Option<(String, String, String, bool)>>, AtomicBool);

fn authorized(caller: &tauri::webview::Webview) -> Result<(), String> {
    if caller.label() != "main" {
        return Err("Commande interdite hors de l'interface locale".into());
    }
    Ok(())
}

fn profile(kind: &str) -> [u8; 16] {
    if kind == "codex" { [11; 16] } else { [22; 16] }
}

fn valid_url(raw: &str, kind: &str) -> Result<url::Url, String> {
    if kind != "foundry" && kind != "codex" { return Err("Type de vue invalide".into()); }
    if raw.len() > 2048 { return Err("Adresse trop longue".into()); }
    let parsed = url::Url::parse(raw).map_err(|_| "Adresse invalide".to_string())?;
    if (parsed.scheme() != "https" && !(kind == "foundry" && parsed.scheme() == "http"))
        || !parsed.username().is_empty() || parsed.password().is_some() || parsed.host_str().is_none() {
        return Err("Adresse non autorisée".into());
    }
    Ok(parsed)
}

fn valid_resource_url(raw: &str) -> Result<url::Url, String> {
    if raw.len() > 2048 || raw.chars().any(|c| c.is_ascii_control() || c == ' ') {
        return Err("Adresse de ressource invalide".into());
    }
    let parsed = url::Url::parse(raw).map_err(|_| "Adresse invalide".to_string())?;
    if parsed.scheme() != "https" || !parsed.username().is_empty()
        || parsed.password().is_some() || parsed.host_str().is_none() {
        return Err("Seules les adresses HTTPS sans identifiants sont autorisées".into());
    }
    Ok(parsed)
}

#[tauri::command]
async fn open_resource(caller: tauri::webview::Webview, url: String) -> Result<(), String> {
    authorized(&caller)?;
    let address = valid_resource_url(&url)?;
    open::that(address.as_str()).map_err(|_| "Impossible d’ouvrir le navigateur".into())
}

fn close_current(app: &AppHandle, current: &CurrentView) -> Result<(), String> {
    let previous = current.0.lock().map_err(|_| "État indisponible")?.clone();
    if let Some((label, _, _, _)) = previous {
        if let Some(webview) = app.get_webview(&label) {
            webview.close().map_err(|e| e.to_string())?;
        }
        let mut state = current.0.lock().map_err(|_| "État indisponible")?;
        if state.as_ref().map(|(name, _, _, _)| name) == Some(&label) {
            *state = None;
        }
    }
    Ok(())
}

fn restore_launcher_bounds(app: &AppHandle) -> Result<(), String> {
    let window = app.get_window("main").ok_or("Fenêtre principale introuvable")?;
    let view = app.get_webview("main").ok_or("Interface locale introuvable")?;
    let size = window.inner_size().map_err(|e| e.to_string())?;
    view.set_position(tauri::PhysicalPosition::new(0, 0)).map_err(|e| e.to_string())?;
    view.set_size(size).map_err(|e| e.to_string())?;
    Ok(())
}

fn resize_current(app: &AppHandle, current: &CurrentView) {
    let _ = restore_launcher_bounds(app);
    let label = current.0.lock().ok().and_then(|state| state.as_ref().filter(|(_, _, _, visible)| *visible).map(|(name, _, _, _)| name.clone()));
    let Some(label) = label else { return; };
    let (Some(window), Some(view)) = (app.get_window("main"), app.get_webview(&label)) else { return; };
    if let (Ok(size), Ok(scale)) = (window.inner_size(), window.scale_factor()) {
        let logical = size.to_logical::<f64>(scale);
        let toolbar = if current.1.load(Ordering::Relaxed) { 32. } else { 64. };
        let _ = view.set_position(LogicalPosition::new(0., toolbar));
        let _ = view.set_size(LogicalSize::new(logical.width.max(1.), (logical.height - toolbar).max(1.)));
    }
}

#[tauri::command]
async fn open_view(
    app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>,
    url: String, kind: String,
) -> Result<(), String> {
    authorized(&caller)?;
    let address = valid_url(&url, &kind)?;
    current.1.store(false, Ordering::Relaxed);
    let origin = address.origin();
    let canonical = address.to_string();
    let previous = current.0.lock().map_err(|_| "État indisponible")?.clone();
    if let Some((label, previous_kind, previous_url, false)) = previous {
        if kind == "foundry" && previous_kind == kind && previous_url == canonical {
            if let Some(view) = app.get_webview(&label) {
                view.show().map_err(|e| e.to_string())?;
                *current.0.lock().map_err(|_| "État indisponible")? =
                    Some((label, kind, canonical, true));
                resize_current(&app, &current);
                return Ok(());
            }
        }
    }
    close_current(&app, &current)?;
    let parent = app.get_window("main").ok_or("Fenêtre principale introuvable")?;
    let size = parent.inner_size().map_err(|e| e.to_string())?;
    let scale = parent.scale_factor().map_err(|e| e.to_string())?;
    let logical = size.to_logical::<f64>(scale);
    let label = format!("ravel-{}", VIEW_SEQUENCE.fetch_add(1, Ordering::Relaxed));
    let builder = WebviewBuilder::new(label.clone(), WebviewUrl::External(address))
        .profile_identifier(profile(&kind))
        .disable_drag_drop_handler()
        .on_navigation(move |next| next.origin() == origin)
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .on_permission_request(|_, _| PermissionResponse::Deny);
    parent.add_child(
        builder,
        LogicalPosition::new(0., 64.),
        LogicalSize::new(logical.width.max(1.), (logical.height - 64.).max(1.)),
    ).map_err(|e| e.to_string())?;
    *current.0.lock().map_err(|_| "État indisponible")? = Some((label, kind, canonical, true));
    Ok(())
}

#[tauri::command]
fn close_view(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>) -> Result<(), String> {
    authorized(&caller)?;
    let previous = current.0.lock().map_err(|_| "État indisponible")?.clone();
    if let Some((label, kind, url, true)) = previous {
        if kind == "foundry" {
            if let Some(view) = app.get_webview(&label) {
                view.hide().map_err(|e| e.to_string())?;
                *current.0.lock().map_err(|_| "État indisponible")? =
                    Some((label, kind, url, false));
            } else {
                close_current(&app, &current)?;
            }
        } else {
            close_current(&app, &current)?;
        }
    }
    current.1.store(false, Ordering::Relaxed);
    let window = app.get_window("main").ok_or("Fenêtre principale introuvable")?;
    if window.is_fullscreen().map_err(|e| e.to_string())? {
        window.set_fullscreen(false).map_err(|e| e.to_string())?;
    }
    restore_launcher_bounds(&app)?;
    caller.set_focus().map_err(|e| e.to_string())?;
    Ok(())
}

fn active(app: &AppHandle, current: &CurrentView) -> Result<tauri::webview::Webview, String> {
    let label = current.0.lock().map_err(|_| "État indisponible")?
        .as_ref().filter(|(_, _, _, visible)| *visible).map(|(label, _, _, _)| label.clone()).ok_or("Aucune vue ouverte")?;
    app.get_webview(&label).ok_or("Vue indisponible".into())
}

#[tauri::command]
fn set_immersive(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>, enabled: bool) -> Result<(), String> {
    authorized(&caller)?;
    let view = active(&app, &current)?;
    let window = app.get_window("main").ok_or("Fenêtre principale introuvable")?;
    let logical = window.inner_size().map_err(|e| e.to_string())?.to_logical::<f64>(window.scale_factor().map_err(|e| e.to_string())?);
    let toolbar = if enabled { 32. } else { 64. };
    view.set_position(LogicalPosition::new(0., toolbar)).map_err(|e| e.to_string())?;
    if let Err(error) = view.set_size(LogicalSize::new(logical.width.max(1.), (logical.height - toolbar).max(1.))) {
        resize_current(&app, &current);
        return Err(error.to_string());
    }
    current.1.store(enabled, Ordering::Relaxed);
    Ok(())
}

#[tauri::command]
fn reload_view(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>) -> Result<(), String> {
    authorized(&caller)?;
    active(&app, &current)?.reload().map_err(|e| e.to_string())
}

#[tauri::command]
fn navigate_view(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>, direction: String) -> Result<(), String> {
    authorized(&caller)?;
    let script = match direction.as_str() {
        "back" => "history.back()",
        "forward" => "history.forward()",
        _ => return Err("Navigation invalide".into()),
    };
    active(&app, &current)?.eval(script).map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_fullscreen(app: AppHandle, caller: tauri::webview::Webview) -> Result<(), String> {
    authorized(&caller)?;
    let window = app.get_window("main").ok_or("Fenêtre principale introuvable")?;
    let enabled = window.is_fullscreen().map_err(|e| e.to_string())?;
    window.set_fullscreen(!enabled).map_err(|e| e.to_string())
}

#[tauri::command]
async fn clear_session(
    app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>, scope: String
) -> Result<(), String> {
    authorized(&caller)?;
    if scope != "codex" && scope != "foundry" { return Err("Session invalide".into()); }
    // A temporary view uses precisely the same WebView2 profile as the selected service.
    close_current(&app, &current)?;
    let parent = app.get_window("main").ok_or("Fenêtre introuvable")?;
    let label = format!("ravel-reset-{}", VIEW_SEQUENCE.fetch_add(1, Ordering::Relaxed));
    let temporary = parent.add_child(
        WebviewBuilder::new(label, WebviewUrl::External(url::Url::parse("about:blank").map_err(|e| e.to_string())?))
            .profile_identifier(profile(&scope))
            .on_new_window(|_, _| NewWindowResponse::Deny)
            .on_permission_request(|_, _| PermissionResponse::Deny),
        LogicalPosition::new(0., 0.),
        LogicalSize::new(1., 1.),
    ).map_err(|e| e.to_string())?;
    let cleared = temporary.clear_all_browsing_data().map_err(|e| e.to_string());
    // WebView2 clearing is asynchronous; this delay does not certify completion.
    if cleared.is_ok() {
        std::thread::sleep(std::time::Duration::from_millis(750));
    }
    let closed = temporary.close().map_err(|e| e.to_string());
    let restored = restore_launcher_bounds(&app);
    let focused = caller.set_focus().map_err(|e| e.to_string());
    cleared?;
    closed?;
    restored?;
    focused?;
    Ok(())
}

#[derive(serde::Deserialize, serde::Serialize)]
struct AccessData { identifier: String, key: String }
#[derive(serde::Serialize)]
struct AccessState { available: bool, saved: bool }

#[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
fn keyring_entry() -> Result<keyring::Entry, String> {
    keyring::Entry::new("fr.ravel.launcher.tauri", "foundry-access").map_err(|e| e.to_string())
}
#[tauri::command]
fn save_access(caller: tauri::webview::Webview, data: AccessData) -> Result<(), String> {
    authorized(&caller)?;
    if data.identifier.trim().is_empty() || data.identifier.len() > 256
        || data.key.trim().is_empty() || data.key.len() > 2048 {
        return Err("Accès invalides".into());
    }
    #[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
    { return keyring_entry()?.set_password(&serde_json::to_string(&data).map_err(|e| e.to_string())?).map_err(|e| e.to_string()); }
    #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
    { Err("Coffre sécurisé indisponible sur ce système".into()) }
}
#[tauri::command]
fn access_status(caller: tauri::webview::Webview) -> Result<AccessState, String> {
    authorized(&caller)?;
    #[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
    { return match keyring_entry()?.get_password() {
        Ok(_) => Ok(AccessState {available:true,saved:true}),
        Err(keyring::Error::NoEntry) => Ok(AccessState {available:true,saved:false}),
        Err(e) => Err(e.to_string()),
    }; }
    #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
    { Ok(AccessState {available:false,saved:false}) }
}
#[tauri::command]
fn clear_access(caller: tauri::webview::Webview) -> Result<(), String> {
    authorized(&caller)?;
    #[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
    { return match keyring_entry()?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }; }
    #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
    { Err("Coffre non disponible".into()) }
}

const OFFICIAL_ENDPOINTS: [&str; 6] = [
    "https://www.ravel.pathfinder2.fr/",
    "https://www.ravel.pathfinder2.fr/codex/",
    "https://play.ravel.pathfinder2.fr/",
    "https://play2.ravel.pathfinder2.fr/",
    "https://play3.ravel.pathfinder2.fr/",
    "https://play4.ravel.pathfinder2.fr/",
];

#[tauri::command]
async fn server_availability(caller: tauri::webview::Webview, url: String) -> Result<String, String> {
    authorized(&caller)?;
    if !OFFICIAL_ENDPOINTS.contains(&url.as_str()) { return Err("Serveur non officiel".into()); }
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(5))
        .redirect(reqwest::redirect::Policy::none())
        .build().map_err(|_| "Client HTTP indisponible")?;
    match client.get(&url).send().await {
        Ok(response) if response.status().is_success() || response.status().is_redirection() => Ok("responding".into()),
        Ok(_) => Ok("http-error".into()),
        Err(_) => Ok("unreachable".into()),
    }
}

fn main() {
    tauri::Builder::default()
        .manage(CurrentView::default())
        .invoke_handler(tauri::generate_handler![
            open_view, close_view, reload_view, navigate_view, toggle_fullscreen, set_immersive,
            clear_session, save_access, access_status, clear_access, server_availability, open_resource
        ])
        .on_window_event(|window, event| {
            if window.label() == "main" && matches!(event, WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. }) {
                let app = window.app_handle();
                let state = app.state::<CurrentView>();
                resize_current(app, &state);
            }
        })
        .run(tauri::generate_context!())
        .expect("Ravel launcher failed to start");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn validates_service_urls() {
        assert!(valid_url("https://www.ravel.pathfinder2.fr/codex/", "codex").is_ok());
        assert!(valid_url("https://play.ravel.pathfinder2.fr/", "foundry").is_ok());
        assert!(valid_url("http://localhost:30000/", "foundry").is_ok());
        for address in ["file:///etc/passwd", "javascript:alert(1)", "https://user:pass@example.org/", "http://example.org/"] {
            assert!(valid_url(address, "codex").is_err());
        }
        assert!(valid_url("https://example.org/", "unknown").is_err());
    }
    #[test]
    fn validates_external_resources() {
        assert!(valid_resource_url("https://ravel.fandom.com/fr/wiki/Wiki_Ravel").is_ok());
        assert!(valid_resource_url("https://example.org/a?view=1#heading").is_ok());
        for address in ["file:///etc/passwd", "javascript:alert(1)", "http://example.org/",
            "https://user:pass@example.org/", "https://exam\nple.org/", "mailto:x@example.org"] {
            assert!(valid_resource_url(address).is_err());
        }
        assert!(valid_resource_url(&format!("https://example.org/{}", "a".repeat(2048))).is_err());
    }
    #[test]
    fn checks_only_official_status_endpoints() {
        assert_eq!(OFFICIAL_ENDPOINTS.len(), 6);
        assert!(OFFICIAL_ENDPOINTS.contains(&"https://www.ravel.pathfinder2.fr/"));
        assert!(OFFICIAL_ENDPOINTS.contains(&"https://www.ravel.pathfinder2.fr/codex/"));
        assert!(!OFFICIAL_ENDPOINTS.contains(&"https://example.org/"));
        assert!(!OFFICIAL_ENDPOINTS.contains(&"http://localhost:30000/"));
    }
    #[test]
    fn separates_service_profiles() {
        assert_ne!(profile("codex"), profile("foundry"));
    }
}
