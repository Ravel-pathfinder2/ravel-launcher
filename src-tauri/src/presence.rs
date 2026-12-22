//! Optional local Discord Rich Presence. Never uses the OAuth account or tokens.
use discord_rich_presence::{activity, DiscordIpc, DiscordIpcClient};
use serde::{Deserialize, Serialize};
use std::{
    sync::{mpsc, Arc, Mutex},
    thread,
    time::Duration,
};

const APPLICATION_ID: &str = "1584699688789999739";
const RETRY_DELAY: Duration = Duration::from_secs(30);

#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PresenceActivity {
    Launcher,
    Codex,
    Table,
}
impl PresenceActivity {
    fn label(self) -> &'static str {
        match self {
            Self::Launcher => "Dans le launcher Ravel",
            Self::Codex => "Consulte le Codex",
            Self::Table => "Table virtuelle ouverte",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PresenceStatus {
    Off,
    Pending,
    Sent, // Written to local IPC; not a Discord visibility acknowledgement.
    Unavailable,
    ClearUnconfirmed,
}
struct Desired {
    activity: Option<PresenceActivity>,
    status: PresenceStatus,
    revision: u64,
    reconnect: bool,
}
impl Default for Desired {
    fn default() -> Self {
        Self { activity: None, status: PresenceStatus::Off, revision: 0, reconnect: false }
    }
}
impl Desired {
    fn request(&mut self, activity: Option<PresenceActivity>, retry: bool) -> bool {
        if self.activity == activity && !(retry && activity.is_some()) {
            return false;
        }
        self.activity = activity;
        self.revision = self.revision.wrapping_add(1);
        self.reconnect = retry && activity.is_some();
        self.status = PresenceStatus::Pending;
        true
    }
}

pub struct PresenceState {
    desired: Arc<Mutex<Desired>>,
    wake: mpsc::Sender<()>,
    worker_available: bool,
}
impl Default for PresenceState {
    fn default() -> Self {
        let desired = Arc::new(Mutex::new(Desired::default()));
        let (wake, receiver) = mpsc::channel();
        let shared = desired.clone();
        let worker_available = thread::Builder::new().name("ravel-presence".into())
            .spawn(move || worker(shared, receiver)).is_ok();
        Self { desired, wake, worker_available }
    }
}
impl PresenceState {
    pub fn request(&self, activity: Option<PresenceActivity>, retry: bool) -> Result<PresenceStatus, String> {
        if !self.worker_available {
            return Ok(if activity.is_none() { PresenceStatus::Off } else { PresenceStatus::Unavailable });
        }
        let mut desired = self.desired.lock().map_err(|_| "Presence Discord indisponible")?;
        if desired.request(activity, retry) && self.wake.send(()).is_err() {
            desired.status = PresenceStatus::Unavailable;
        }
        Ok(desired.status)
    }
}

fn clear(client: &mut Option<DiscordIpcClient>) -> PresenceStatus {
    match client.take() {
        Some(mut client) => {
            let removed = client.clear_activity().is_ok();
            let closed = client.close().is_ok();
            if removed && closed { PresenceStatus::Off } else { PresenceStatus::ClearUnconfirmed }
        }
        None => PresenceStatus::Off,
    }
}
fn still_current(shared: &Mutex<Desired>, revision: u64) -> bool {
    shared.lock().map(|state| state.revision == revision && state.activity.is_some()).unwrap_or(false)
}
fn worker(shared: Arc<Mutex<Desired>>, receiver: mpsc::Receiver<()>) {
    let mut client = None;
    let mut retry_pending = false;
    loop {
        // With sharing disabled the worker sleeps and never opens an IPC socket.
        if retry_pending {
            match receiver.recv_timeout(RETRY_DELAY) {
                Ok(()) | Err(mpsc::RecvTimeoutError::Timeout) => (),
                Err(mpsc::RecvTimeoutError::Disconnected) => break,
            }
        } else if receiver.recv().is_err() { break; }
        while receiver.try_recv().is_ok() {} // Coalesce rapid navigation changes.
        let (requested, revision, reconnect) = match shared.lock() {
            Ok(mut desired) => {
                let snapshot = (desired.activity, desired.revision, desired.reconnect);
                desired.reconnect = false;
                snapshot
            }
            Err(_) => break,
        };
        retry_pending = false;
        let status = match requested {
            None => clear(&mut client),
            Some(kind) => {
                if reconnect { let _ = clear(&mut client); }
                if client.is_none() && still_current(&shared, revision) {
                    let mut candidate = DiscordIpcClient::new(APPLICATION_ID);
                    if candidate.connect().is_ok() { client = Some(candidate); }
                }
                // A user may disable sharing while the local connection opens.
                // Do not publish a superseded activity.
                if !still_current(&shared, revision) { continue; }
                let sent = client.as_mut().is_some_and(|client| {
                    client.set_activity(activity::Activity::new().details(kind.label())).is_ok()
                });
                if sent { PresenceStatus::Sent } else {
                    drop(client.take());
                    PresenceStatus::Unavailable
                }
            }
        };
        if let Ok(mut desired) = shared.lock() {
            if desired.revision == revision {
                desired.status = status;
                retry_pending = desired.activity.is_some() && status == PresenceStatus::Unavailable;
            }
        } else { break; }
    }
    let _ = clear(&mut client);
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn disabled_by_default_and_duplicate_requests_are_noops() {
        let mut desired=Desired::default();
        assert_eq!(desired.activity,None);
        assert_eq!(desired.status,PresenceStatus::Off);
        assert!(!desired.request(None,false));
        assert!(desired.request(Some(PresenceActivity::Launcher),false));
        assert_eq!(desired.status,PresenceStatus::Pending);
        assert!(!desired.request(Some(PresenceActivity::Launcher),false));
        assert!(desired.request(None,false));
        assert!(!still_current(&Mutex::new(desired),1));
    }
    #[test]
    fn retry_is_explicit_and_never_activates_disabled_presence() {
        let mut desired=Desired::default();
        assert!(!desired.request(None,true));
        assert!(desired.request(Some(PresenceActivity::Codex),false));
        assert!(desired.request(Some(PresenceActivity::Codex),true));
        assert!(desired.reconnect);
        assert!(desired.request(None,false));
        assert!(!desired.reconnect);
    }
    #[test]
    fn only_generic_activity_enum_is_accepted() {
        for (raw,label) in [
            ("launcher","Dans le launcher Ravel"),
            ("codex","Consulte le Codex"),
            ("table","Table virtuelle ouverte"),
        ] {
            let kind:PresenceActivity=serde_json::from_value(serde_json::json!(raw)).unwrap();
            assert_eq!(kind.label(),label);
        }
        assert!(serde_json::from_str::<PresenceActivity>("\"https://example.test/\"").is_err());
        assert!(serde_json::from_str::<PresenceActivity>("{\"server\":\"private\"}").is_err());
    }
}
