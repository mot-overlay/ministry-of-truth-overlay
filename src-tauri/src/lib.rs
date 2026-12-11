//! Ministry of Truth Overlay — backend Tauri.
//!
//! Garantie anti-cheat : cette application est une fenêtre Windows *externe*
//! standard (topmost, transparente). Elle ne lit/n'écrit jamais la mémoire du
//! jeu, n'injecte aucune DLL et ne touche à aucune API DirectX/Vulkan.
//! Le raccourci global passe par `RegisterHotKey` (API Win32 standard).

use std::sync::Mutex;

use serde::Serialize;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, State, WebviewWindow,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};
use tauri_plugin_updater::UpdaterExt;

const MAIN_WINDOW: &str = "main";
const DEFAULT_SHORTCUT: &str = "Alt+H";
const MODE_EVENT: &str = "overlay://mode";

/// État partagé de l'overlay.
struct OverlayState {
    /// `true` = mode Interactif (menu), `false` = mode Passif (HUD click-through).
    interactive: bool,
    /// Si vrai, le mode Passif masque complètement la fenêtre au lieu d'afficher le HUD.
    hide_on_passive: bool,
    /// Raccourci global actuellement enregistré (format "Alt+H").
    shortcut: String,
}

type SharedState = Mutex<OverlayState>;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct OverlaySnapshot {
    interactive: bool,
    hide_on_passive: bool,
    shortcut: String,
    visible: bool,
}

fn main_window(app: &AppHandle) -> Result<WebviewWindow, String> {
    app.get_webview_window(MAIN_WINDOW)
        .ok_or_else(|| "fenêtre principale introuvable".to_string())
}

fn snapshot(app: &AppHandle) -> OverlaySnapshot {
    let state = app.state::<SharedState>();
    let s = state.lock().unwrap();
    let visible = main_window(app)
        .and_then(|w| w.is_visible().map_err(|e| e.to_string()))
        .unwrap_or(false);
    OverlaySnapshot {
        interactive: s.interactive,
        hide_on_passive: s.hide_on_passive,
        shortcut: s.shortcut.clone(),
        visible,
    }
}

fn emit_mode(app: &AppHandle) {
    let _ = app.emit(MODE_EVENT, snapshot(app));
}

/// Applique un mode à la fenêtre : click-through, visibilité et focus.
fn apply_mode(app: &AppHandle, interactive: bool) -> Result<(), String> {
    let window = main_window(app)?;
    let hide_on_passive = {
        let state = app.state::<SharedState>();
        let mut s = state.lock().unwrap();
        s.interactive = interactive;
        s.hide_on_passive
    };

    if interactive {
        window.show().map_err(|e| e.to_string())?;
        window
            .set_ignore_cursor_events(false)
            .map_err(|e| e.to_string())?;
        let _ = window.set_focus();
    } else {
        // Les clics traversent l'overlay vers le jeu.
        window
            .set_ignore_cursor_events(true)
            .map_err(|e| e.to_string())?;
        if hide_on_passive {
            window.hide().map_err(|e| e.to_string())?;
        } else {
            window.show().map_err(|e| e.to_string())?;
        }
    }
    emit_mode(app);
    Ok(())
}

fn toggle(app: &AppHandle) {
    let interactive = app.state::<SharedState>().lock().unwrap().interactive;
    if let Err(e) = apply_mode(app, !interactive) {
        eprintln!("[overlay] bascule de mode impossible : {e}");
    }
}

/// Replace la fenêtre en haut à droite de l'écran principal.
fn reset_window_position(app: &AppHandle) -> Result<(), String> {
    let window = main_window(app)?;
    let monitor = window
        .primary_monitor()
        .map_err(|e| e.to_string())?
        .or(window.current_monitor().map_err(|e| e.to_string())?);
    let Some(monitor) = monitor else {
        return Err("aucun écran détecté".into());
    };
    let margin = (24.0 * monitor.scale_factor()).round() as i32;
    let m_pos = monitor.position();
    let m_size = monitor.size();
    let w_size = window.outer_size().map_err(|e| e.to_string())?;
    let x = m_pos.x + m_size.width as i32 - w_size.width as i32 - margin;
    let y = m_pos.y + margin;
    window
        .set_position(PhysicalPosition::new(x.max(m_pos.x), y))
        .map_err(|e| e.to_string())
}

fn toggle_visibility(app: &AppHandle) {
    let Ok(window) = main_window(app) else { return };
    let visible = window.is_visible().unwrap_or(false);
    if visible {
        // Masquer = retour en Passif + fenêtre cachée.
        app.state::<SharedState>().lock().unwrap().interactive = false;
        let _ = window.set_ignore_cursor_events(true);
        let _ = window.hide();
        emit_mode(app);
    } else {
        app.state::<SharedState>().lock().unwrap().interactive = false;
        let _ = window.set_ignore_cursor_events(true);
        let _ = window.show();
        emit_mode(app);
    }
}

// ---------------------------------------------------------------------------
// Commandes exposées au frontend
// ---------------------------------------------------------------------------

#[tauri::command]
fn get_overlay_state(app: AppHandle) -> OverlaySnapshot {
    snapshot(&app)
}

#[tauri::command]
fn set_mode(app: AppHandle, interactive: bool) -> Result<(), String> {
    apply_mode(&app, interactive)
}

#[tauri::command]
fn toggle_mode(app: AppHandle) {
    toggle(&app);
}

#[tauri::command]
fn set_hide_on_passive(app: AppHandle, state: State<'_, SharedState>, value: bool) {
    state.lock().unwrap().hide_on_passive = value;
    emit_mode(&app);
}

/// Change le raccourci global. En cas d'échec, l'ancien raccourci est conservé.
#[tauri::command]
fn set_toggle_shortcut(
    app: AppHandle,
    state: State<'_, SharedState>,
    accelerator: String,
) -> Result<String, String> {
    let new: Shortcut = accelerator
        .parse()
        .map_err(|e| format!("raccourci invalide « {accelerator} » : {e}"))?;
    let old_str = state.lock().unwrap().shortcut.clone();
    let old: Option<Shortcut> = old_str.parse().ok();

    if old.as_ref() == Some(&new) {
        return Ok(old_str);
    }

    let gs = app.global_shortcut();
    if let Some(old) = old {
        let _ = gs.unregister(old);
    }
    if let Err(e) = gs.register(new) {
        if let Some(old) = old {
            let _ = gs.register(old);
        }
        return Err(format!(
            "impossible d'enregistrer « {accelerator} » (déjà utilisé ?) : {e}"
        ));
    }
    state.lock().unwrap().shortcut = accelerator.clone();
    emit_mode(&app);
    Ok(accelerator)
}

#[tauri::command]
fn reset_position(app: AppHandle) -> Result<(), String> {
    reset_window_position(&app)
}

#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

// ---------------------------------------------------------------------------
// Mises à jour (signées ; vérifiées avec la clé publique de tauri.conf.json)
// ---------------------------------------------------------------------------

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct UpdateInfo {
    version: String,
    current_version: String,
    notes: Option<String>,
}

/// Renvoie la mise à jour disponible, ou `None` si l'app est à jour.
/// Les endpoints sont essayés dans l'ordre (Tailscale puis GitHub).
#[tauri::command]
async fn check_update(app: AppHandle) -> Result<Option<UpdateInfo>, String> {
    let update = app
        .updater()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| e.to_string())?;
    Ok(update.map(|u| UpdateInfo {
        version: u.version.clone(),
        current_version: u.current_version.clone(),
        notes: u.body.clone(),
    }))
}

/// Télécharge, vérifie la signature et installe. Sous Windows, l'installeur
/// NSIS ferme l'application puis la relance automatiquement.
#[tauri::command]
async fn install_update(app: AppHandle) -> Result<(), String> {
    let update = app
        .updater()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "aucune mise à jour disponible".to_string())?;
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|e| e.to_string())?;
    app.restart();
}

// ---------------------------------------------------------------------------
// System tray
// ---------------------------------------------------------------------------

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let toggle_item = MenuItem::with_id(app, "toggle", "Afficher / Masquer", true, None::<&str>)?;
    let menu_item = MenuItem::with_id(app, "menu", "Ouvrir le menu", true, None::<&str>)?;
    let reset_item =
        MenuItem::with_id(app, "reset", "Réinitialiser la position", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "quit", "Quitter", true, None::<&str>)?;
    let menu = Menu::with_items(
        app,
        &[&toggle_item, &menu_item, &reset_item, &separator, &quit_item],
    )?;

    let mut builder = TrayIconBuilder::with_id("mot-tray")
        .tooltip("Ministry of Truth Overlay")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "toggle" => toggle_visibility(app),
            "menu" => {
                let _ = apply_mode(app, true);
            }
            "reset" => {
                if let Err(e) = reset_window_position(app) {
                    eprintln!("[overlay] reset position : {e}");
                }
            }
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            // Clic gauche sur l'icône = Afficher / Masquer.
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_visibility(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

// ---------------------------------------------------------------------------
// Point d'entrée
// ---------------------------------------------------------------------------

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage::<SharedState>(Mutex::new(OverlayState {
            interactive: false,
            hide_on_passive: false,
            shortcut: DEFAULT_SHORTCUT.to_string(),
        }))
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    // Un seul raccourci est enregistré : la bascule de mode.
                    if event.state() == ShortcutState::Pressed {
                        toggle(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            let handle = app.handle().clone();

            // Raccourci par défaut (le frontend peut le remplacer au démarrage).
            let default: Shortcut = DEFAULT_SHORTCUT.parse()?;
            if let Err(e) = handle.global_shortcut().register(default) {
                eprintln!("[overlay] raccourci {DEFAULT_SHORTCUT} indisponible : {e}");
            }

            build_tray(&handle)?;

            // Démarrage en mode Passif : positionné, click-through, sans voler le focus.
            if let Ok(window) = main_window(&handle) {
                let _ = reset_window_position(&handle);
                let _ = window.set_ignore_cursor_events(true);
                let _ = window.show();
            }

            // Le jeu (fenêtré sans bordure) peut repasser au-dessus de l'overlay
            // quand il reprend le focus (chargement de mission, alt-tab…).
            // On réaffirme régulièrement HWND_TOPMOST ; tao utilise
            // SWP_NOACTIVATE, donc le focus du jeu n'est jamais volé.
            let keeper = handle.clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(std::time::Duration::from_secs(2));
                if let Ok(window) = main_window(&keeper) {
                    if window.is_visible().unwrap_or(false) {
                        let _ = window.set_always_on_top(true);
                    }
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_overlay_state,
            set_mode,
            toggle_mode,
            set_hide_on_passive,
            set_toggle_shortcut,
            reset_position,
            quit_app,
            check_update,
            install_update
        ])
        .run(tauri::generate_context!())
        .expect("erreur au lancement de Ministry of Truth Overlay");
}
