// CHANGED: Register the Phase 2 filesystem plugin for app-data profile storage.
// WHY: ProfilesStore remains TypeScript-owned, but Tauri must host the fs bridge for profiles.json.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
