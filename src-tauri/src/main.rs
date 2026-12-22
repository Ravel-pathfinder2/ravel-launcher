#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod release_check;
mod signed_update;
mod discord_auth;
mod presence;
mod maintenance;
mod official_theme;
mod theme_media;

use std::sync::{atomic::{AtomicBool, AtomicU64, Ordering}, Mutex};
use tauri::{
    webview::{NewWindowResponse, PermissionResponse, WebviewBuilder, PageLoadEvent},
    AppHandle, LogicalPosition, LogicalSize, Manager, State, WebviewUrl, WindowEvent,
};

static VIEW_SEQUENCE: AtomicU64 = AtomicU64::new(1);

#[derive(Default)]
struct CurrentView(Mutex<Option<(String, String, String, bool, String)>>, AtomicBool);

// One native lease prevents opening/resetting an integrated session during installation.
#[derive(Default)]
struct UpdateGate(AtomicBool);
struct UpdateLease<'a>(&'a AtomicBool);
impl Drop for UpdateLease<'_> {
    fn drop(&mut self) { self.0.store(false, Ordering::Release); }
}
impl UpdateGate {
    fn acquire(&self) -> Result<UpdateLease<'_>, String> {
        self.0.compare_exchange(false, true, Ordering::AcqRel, Ordering::Acquire)
            .map_err(|_| "Une opération de session ou de mise à jour est déjà en cours.")?;
        Ok(UpdateLease(&self.0))
    }
}

fn authorized(caller: &tauri::webview::Webview) -> Result<(), String> {
    if caller.label() != "main" {
        return Err("Commande interdite hors de l'interface locale".into());
    }
    Ok(())
}

fn profile(kind: &str) -> [u8; 16] {
    if kind == "codex" { [11; 16] } else { [22; 16] }
}

fn foundry_profile_id(role: &str) -> [u8; 16] {
    match role { "player" => [33; 16], "gm" => [44; 16], _ => profile("foundry") }
}

fn game_profile(raw: Option<&str>) -> Result<&str, String> {
    match raw.unwrap_or("manual") {
        role @ ("manual" | "player" | "gm") => Ok(role),
        _ => Err("Profil Foundry invalide".into()),
    }
}

// Only exact official HTTPS roots may receive saved credentials.
fn official_foundry_server(address: &url::Url) -> Option<&'static str> {
    if address.scheme() != "https" || address.port().is_some()
        || !address.username().is_empty() || address.password().is_some()
        || address.path() != "/" || address.query().is_some() || address.fragment().is_some() {
        return None;
    }
    match address.host_str()? {
        "play.ravel.pathfinder2.fr" => Some("hub"),
        "play2.ravel.pathfinder2.fr" => Some("world2"),
        "play3.ravel.pathfinder2.fr" => Some("world3"),
        "play4.ravel.pathfinder2.fr" => Some("world4"),
        _ => None,
    }
}

fn is_join_page(address: &url::Url, expected_origin: &url::Origin) -> bool {
    address.origin() == *expected_origin && address.path() == "/join"
        && address.query().is_none() && address.fragment().is_none()
        && address.username().is_empty() && address.password().is_none()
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
    if let Some((label, _, _, _, _)) = previous {
        if let Some(webview) = app.get_webview(&label) {
            webview.close().map_err(|e| e.to_string())?;
        }
        let mut state = current.0.lock().map_err(|_| "État indisponible")?;
        if state.as_ref().map(|(name, _, _, _, _)| name) == Some(&label) {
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
    let label = current.0.lock().ok().and_then(|state| state.as_ref().filter(|(_, _, _, visible, _)| *visible).map(|(name, _, _, _, _)| name.clone()));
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
    url: String, kind: String, foundry_profile: Option<String>, gate: State<'_, UpdateGate>,
) -> Result<(), String> {
    authorized(&caller)?;
    let _lease = gate.acquire()?;
    let address = valid_url(&url, &kind)?;
    let game_profile = game_profile(foundry_profile.as_deref())?.to_owned();
    if kind != "foundry" && game_profile != "manual" {
        return Err("Profil réservé à Foundry".into());
    }
    if !cfg!(windows) && game_profile != "manual" {
        return Err("Les profils de jeu sont disponibles sur Windows.".into());
    }
    current.1.store(false, Ordering::Relaxed);
    let origin = address.origin();
    let canonical = address.to_string();
    let previous = current.0.lock().map_err(|_| "État indisponible")?.clone();
    if let Some((label, previous_kind, previous_url, false, previous_profile)) = previous {
        if kind == "foundry" && previous_kind == kind && previous_profile != game_profile {
            return Err("Fermez la table conservée avant de changer de profil.".into());
        }
        if kind == "foundry" && previous_kind == kind && previous_url == canonical && previous_profile == game_profile {
            if let Some(view) = app.get_webview(&label) {
                view.show().map_err(|e| e.to_string())?;
                *current.0.lock().map_err(|_| "État indisponible")? =
                    Some((label, kind, canonical, true, game_profile.clone()));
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
    // Fetch the credential only for the chosen role and official server, and never
    // return it to the launcher UI. Missing/unavailable credentials leave manual login.
    let access = if kind == "foundry" && game_profile != "manual" && official_foundry_server(&address).is_some() {
        stored_access(&game_profile, &address).ok().flatten()
    } else { None };
    let join_origin = origin.clone();
    let pending_access = Mutex::new(access);
    let launch_time = std::time::Instant::now();
    let profile_id = if kind == "foundry" { foundry_profile_id(&game_profile) } else { profile(&kind) };
    let builder = WebviewBuilder::new(label.clone(), WebviewUrl::External(address))
        .profile_identifier(profile_id)
        .on_page_load(move |view, payload| {
            if !matches!(payload.event(), PageLoadEvent::Finished) { return; }
            // One attempt per explicit launch, only on the exact official join page.
            if launch_time.elapsed() > std::time::Duration::from_secs(30) || !is_join_page(payload.url(), &join_origin) {
                if launch_time.elapsed() > std::time::Duration::from_secs(30) || payload.url().path() != "/" {
                    if let Ok(mut pending) = pending_access.lock() { pending.take(); }
                }
                return;
            }
            if let Some(data) = pending_access.lock().ok().and_then(|mut pending| pending.take()) {
                if let (Ok(data), Ok(origin)) = (serde_json::to_string(&data), serde_json::to_string(&join_origin.ascii_serialization())) {
                    let script = format!("({})({},{});", include_str!("foundry-login.js"), data, origin);
                    // Do not log errors or the script (it contains the user's access key).
                    let _ = view.eval(&script);
                }
            }
        })
        .disable_drag_drop_handler()
        .on_navigation(move |next| next.origin() == origin)
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .on_permission_request(|_, _| PermissionResponse::Deny);
    // Distinct directories also isolate the roles on older WebView2 runtimes.
    // Named views are private so a previous manual login cannot override the role.
    #[cfg(windows)]
    let builder = if kind == "foundry" && game_profile != "manual" {
        builder.data_directory(app.path().app_local_data_dir().map_err(|_| "Dossier de profil indisponible")?
            .join("foundry-profiles").join(&game_profile)).incognito(true)
    } else { builder };
    let view = parent.add_child(
        builder,
        LogicalPosition::new(0., 64.),
        LogicalSize::new(logical.width.max(1.), (logical.height - 64.).max(1.)),
    ).map_err(|e| e.to_string())?;
    *current.0.lock().map_err(|_| "État indisponible")? = Some((label, kind, canonical, true, game_profile.clone()));
    #[cfg(windows)]
    install_game_accelerator(&view, &app);
    #[cfg(not(windows))]
    let _ = view;
    Ok(())
}

#[tauri::command]
fn close_view(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>, terminate: Option<bool>) -> Result<bool, String> {
    authorized(&caller)?;
    let previous = current.0.lock().map_err(|_| "État indisponible")?.clone();
    if terminate.unwrap_or(false) {
        // Only an explicit user action closes a retained Foundry session.
        if previous.as_ref().is_some_and(|(_, kind, _, visible, _)| kind != "foundry" || *visible) {
            return Err("Seule une table Foundry masquée peut être fermée depuis le launcher.".into());
        }
        close_current(&app, &current)?;
    } else if let Some((label, kind, url, true, game_profile)) = previous {
        if kind == "foundry" {
            if let Some(view) = app.get_webview(&label) {
                view.hide().map_err(|e| e.to_string())?;
                *current.0.lock().map_err(|_| "État indisponible")? =
                    Some((label, kind, url, false, game_profile));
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
    let retained = current.0.lock().map_err(|_| "État indisponible")?
        .as_ref().is_some_and(|(_, kind, _, _, _)| kind == "foundry");
    Ok(retained)
}

fn active(app: &AppHandle, current: &CurrentView) -> Result<tauri::webview::Webview, String> {
    let label = current.0.lock().map_err(|_| "État indisponible")?
        .as_ref().filter(|(_, _, _, visible, _)| *visible).map(|(label, _, _, _, _)| label.clone()).ok_or("Aucune vue ouverte")?;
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

fn toggle_main_fullscreen(app: &AppHandle) -> Result<(), String> {
    let window = app.get_window("main").ok_or("Fenêtre principale introuvable")?;
    let enabled = window.is_fullscreen().map_err(|e| e.to_string())?;
    window.set_fullscreen(!enabled).map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_fullscreen(app: AppHandle, caller: tauri::webview::Webview) -> Result<(), String> {
    authorized(&caller)?;
    toggle_main_fullscreen(&app)
}

// F11 is a native accelerator, not an IPC command sent by untrusted content.
// WM_KEYDOWN bit 30 is set on repeat; bit 31 is set on key release.
#[cfg(any(windows, test))]
fn first_f11_press(key: u32, lparam: i32) -> bool {
    key == 0x7A && (lparam as u32 & 0xC000_0000) == 0
}

#[cfg(windows)]
fn install_game_accelerator(view: &tauri::webview::Webview, app: &AppHandle) {
    use webview2_com::{AcceleratorKeyPressedEventHandler, Microsoft::Web::WebView2::Win32::COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN};

    let app = app.clone();
    let label = view.label().to_owned();
    // The controller owns the handler for the lifetime of this child WebView.
    // It fires only for real keyboard input while this WebView is focused.
    if let Err(error) = view.with_webview(move |platform| {
        let handler = AcceleratorKeyPressedEventHandler::create(Box::new(move |_, args| {
            let Some(args) = args else { return Ok(()); };
            let mut key = 0;
            let mut kind = COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN;
            let mut lparam = 0;
            unsafe {
                args.VirtualKey(&mut key)?;
                args.KeyEventKind(&mut kind)?;
                if key != 0x7A || kind != COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN { return Ok(()); }
                args.KeyEventLParam(&mut lparam)?;
                // Release WebView2's synchronous input callback before resizing.
                args.SetHandled(true)?;
            }
            if first_f11_press(key, lparam) {
                let app_for_toggle = app.clone();
                let label = label.clone();
                let _ = app.run_on_main_thread(move || {
                    let current = app_for_toggle.state::<CurrentView>();
                    let is_active = current.0.lock().ok().is_some_and(|state|
                        state.as_ref().is_some_and(|(active, _, _, visible, _)| *visible && active == &label));
                    if is_active {
                        let _ = toggle_main_fullscreen(&app_for_toggle);
                    }
                });
            }
            Ok(())
        }));
        let mut token = 0i64;
        if let Err(error) = unsafe { platform.controller().add_AcceleratorKeyPressed(&handler, &mut token) } {
            eprintln!("F11 natif indisponible : {error}");
        }
    }) {
        eprintln!("F11 natif indisponible : {error}");
    }
}

#[tauri::command]
async fn clear_session(
    app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>, scope: String, gate: State<'_, UpdateGate>
) -> Result<(), String> {
    authorized(&caller)?;
    let _lease = gate.acquire()?;
    if scope != "codex" && scope != "foundry" { return Err("Session invalide".into()); }
    // A temporary view uses precisely the same WebView2 profile as the selected service.
    close_current(&app, &current)?;
    let parent = app.get_window("main").ok_or("Fenêtre introuvable")?;
    let roles: &[&str] = if scope == "foundry" && cfg!(windows) { &["manual", "player", "gm"] } else { &["manual"] };
    for role in roles {
        let label = format!("ravel-reset-{}", VIEW_SEQUENCE.fetch_add(1, Ordering::Relaxed));
        let builder = WebviewBuilder::new(label, WebviewUrl::External(url::Url::parse("about:blank").map_err(|e| e.to_string())?))
                .profile_identifier(if scope == "foundry" { foundry_profile_id(role) } else { profile(&scope) })
                .on_new_window(|_, _| NewWindowResponse::Deny)
                .on_permission_request(|_, _| PermissionResponse::Deny);
        #[cfg(windows)]
        let builder = if scope == "foundry" && *role != "manual" {
            builder.data_directory(app.path().app_local_data_dir().map_err(|_| "Dossier de profil indisponible")?
                .join("foundry-profiles").join(role))
        } else { builder };
        let temporary = parent.add_child(
            builder,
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
    }
    Ok(())
}

#[derive(serde::Deserialize, serde::Serialize)]
struct AccessData { identifier: String, key: String }
#[derive(serde::Serialize)]
struct AccessState { available: bool, saved: bool }

#[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
fn keyring_entry(role: Option<&str>, server_url: Option<&str>) -> Result<keyring::Entry, String> {
    let account = match (role, server_url) {
        (None, None) => "foundry-access".to_owned(), // legacy, never auto-used
        (Some(role @ ("player" | "gm")), Some(server_url)) if cfg!(windows) => {
            let address = valid_url(server_url, "foundry")?;
            let server = official_foundry_server(&address).ok_or("Serveur officiel requis")?;
            format!("foundry-access-{role}-{server}")
        }
        _ => return Err("Profil ou serveur Foundry invalide".into()),
    };
    keyring::Entry::new("fr.ravel.launcher.tauri", &account).map_err(|_| "Coffre sécurisé indisponible".into())
}

fn stored_access(role: &str, address: &url::Url) -> Result<Option<AccessData>, String> {
    #[cfg(windows)]
    {
        match keyring_entry(Some(role), Some(address.as_str()))?.get_password() {
            Ok(raw) => serde_json::from_str(&raw).map(Some).map_err(|_| "Accès enregistré invalide".into()),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(_) => Err("Coffre sécurisé indisponible".into()),
        }
    }
    #[cfg(not(windows))]
    { let _ = (role, address); Ok(None) }
}
#[tauri::command]
fn save_access(caller: tauri::webview::Webview, data: AccessData, foundry_profile: Option<String>, server_url: Option<String>) -> Result<(), String> {
    authorized(&caller)?;
    if data.identifier.trim().is_empty() || data.identifier.len() > 256
        || data.key.trim().is_empty() || data.key.len() > 2048 {
        return Err("Accès invalides".into());
    }
    #[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
    { return keyring_entry(foundry_profile.as_deref(), server_url.as_deref())?.set_password(&serde_json::to_string(&data).map_err(|e| e.to_string())?).map_err(|e| e.to_string()); }
    #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
    { Err("Coffre sécurisé indisponible sur ce système".into()) }
}
#[tauri::command]
fn access_status(caller: tauri::webview::Webview, foundry_profile: Option<String>, server_url: Option<String>) -> Result<AccessState, String> {
    authorized(&caller)?;
    #[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
    { return match keyring_entry(foundry_profile.as_deref(), server_url.as_deref())?.get_password() {
        Ok(_) => Ok(AccessState {available:true,saved:true}),
        Err(keyring::Error::NoEntry) => Ok(AccessState {available:true,saved:false}),
        Err(e) => Err(e.to_string()),
    }; }
    #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
    { Ok(AccessState {available:false,saved:false}) }
}
#[tauri::command]
fn clear_access(caller: tauri::webview::Webview, foundry_profile: Option<String>, server_url: Option<String>) -> Result<(), String> {
    authorized(&caller)?;
    #[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
    { return match keyring_entry(foundry_profile.as_deref(), server_url.as_deref())?.delete_credential() {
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

#[tauri::command]
async fn fetch_official_theme(caller: tauri::webview::Webview, current: State<'_, CurrentView>) -> Result<String, String> {
    authorized(&caller)?;
    let playing = current.0.lock().map_err(|_| "État indisponible")?
        .as_ref().is_some_and(|(_, _, _, visible, _)| *visible);
    if playing { return Err("Thème officiel indisponible pendant une session intégrée.".into()); }
    official_theme::fetch_theme().await
}

#[tauri::command]
async fn fetch_theme_media_manifest(caller: tauri::webview::Webview, current: State<'_, CurrentView>) -> Result<theme_media::MediaManifest, String> {
    authorized(&caller)?;
    if current.0.lock().map_err(|_| "État indisponible")?.is_some() {
        return Err("Médias du launcher suspendus pendant une session intégrée.".into());
    }
    theme_media::manifest().await
}

#[tauri::command]
async fn fetch_theme_media(caller: tauri::webview::Webview, current: State<'_, CurrentView>, kind: String, revision: String) -> Result<tauri::ipc::Response, String> {
    authorized(&caller)?;
    if current.0.lock().map_err(|_| "État indisponible")?.is_some() {
        return Err("Médias du launcher suspendus pendant une session intégrée.".into());
    }
    let bytes = theme_media::fetch(&kind, &revision).await?;
    Ok(tauri::ipc::Response::new(bytes))
}

#[tauri::command]
async fn fetch_maintenance(caller: tauri::webview::Webview, current: State<'_, CurrentView>) -> Result<String, String> {
    authorized(&caller)?;
    let playing = current.0.lock().map_err(|_| "État indisponible")?
        .as_ref().is_some_and(|(_, _, _, visible, _)| *visible);
    if playing { return Err("Annonces indisponibles pendant une session intégrée.".into()); }
    maintenance::fetch_feed().await
}

#[tauri::command]
async fn check_updates(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>) -> Result<Option<signed_update::Offer>, String> {
    authorized(&caller)?;
    let playing = current.0.lock().map_err(|_| "État indisponible")?
        .as_ref().is_some_and(|(_, _, _, visible, _)| *visible);
    if playing {
        return Err("Revenez au launcher avant de vérifier les mises à jour.".into());
    }
    match release_check::check_for_update().await? {
        Some(version) => Ok(Some(signed_update::offer(&app, version).await)),
        None => Ok(None),
    }
}

#[tauri::command]
async fn install_update(app: AppHandle, caller: tauri::webview::Webview, current: State<'_, CurrentView>, gate: State<'_, UpdateGate>, version: String) -> Result<(), String> {
    authorized(&caller)?;
    let _lease = gate.acquire()?;
    // A hidden Foundry view can still be in a live game. Do not close it.
    if current.0.lock().map_err(|_| "État indisponible")?.is_some() {
        return Err("Une session intégrée est encore ouverte, même si elle est masquée. Quittez la partie puis relancez le launcher avant la mise à jour.".into());
    }
    signed_update::install(&app, version).await
}

#[tauri::command]
fn presence_sync(caller: tauri::webview::Webview, state: State<'_, presence::PresenceState>, activity: Option<presence::PresenceActivity>, retry: bool) -> Result<presence::PresenceStatus, String> {
    authorized(&caller)?;
    state.request(activity, retry)
}

fn main() {
    tauri::Builder::default()
        .manage(CurrentView::default())
        .manage(UpdateGate::default())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(discord_auth::DiscordState::default())
        .manage(presence::PresenceState::default())
        .invoke_handler(tauri::generate_handler![
            open_view, close_view, reload_view, navigate_view, toggle_fullscreen, set_immersive,
            clear_session, save_access, access_status, clear_access, server_availability, open_resource, check_updates, install_update,
            discord_auth::discord_login, discord_auth::discord_status, discord_auth::discord_logout, discord_auth::discord_cancel,
            presence_sync, fetch_maintenance, fetch_official_theme, fetch_theme_media_manifest, fetch_theme_media
        ])
        .on_window_event(|window, event| {
            if window.label() == "main" && matches!(event, WindowEvent::Destroyed) {
                let _ = window.app_handle().state::<presence::PresenceState>().request(None, false);
            }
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
    fn f11_ignores_repeats_releases_and_other_keys() {
        assert!(first_f11_press(0x7A, 1));
        assert!(!first_f11_press(0x7A, 0x4000_0001));
        assert!(!first_f11_press(0x7A, 0xC000_0001u32 as i32));
        assert!(!first_f11_press(0x79, 1));
    }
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
        assert_ne!(foundry_profile_id("player"), foundry_profile_id("gm"));
        assert_ne!(foundry_profile_id("manual"), foundry_profile_id("gm"));
        assert_ne!(foundry_profile_id("player"), profile("codex"));
    }
    #[test]
    fn credentials_are_bound_to_official_servers_and_join_path() {
        let start = url::Url::parse("https://play2.ravel.pathfinder2.fr/").unwrap();
        assert_eq!(official_foundry_server(&start), Some("world2"));
        for raw in ["http://play2.ravel.pathfinder2.fr/", "https://play2.ravel.pathfinder2.fr:444/",
            "https://play2.ravel.pathfinder2.fr.evil.example/", "https://play2.ravel.pathfinder2.fr/join",
            "https://play2.ravel.pathfinder2.fr/?x=1", "https://user@play2.ravel.pathfinder2.fr/"] {
            assert!(official_foundry_server(&url::Url::parse(raw).unwrap()).is_none(), "{raw}");
        }
        let origin = start.origin();
        assert!(is_join_page(&start.join("join").unwrap(), &origin));
        assert!(!is_join_page(&start.join("join?x=1").unwrap(), &origin));
        assert!(!is_join_page(&start.join("game").unwrap(), &origin));
        assert!(!is_join_page(&url::Url::parse("https://play3.ravel.pathfinder2.fr/join").unwrap(), &origin));
        assert!(game_profile(Some("gm")).is_ok());
        assert!(game_profile(Some("../gm")).is_err());
    }
}


