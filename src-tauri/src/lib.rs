// Phase 0: minimal Rust backend.
// Windowing, fs, clipboard etc. added via plugins and config in later phases.
// The globe, time calc, and UI logic live in the frontend (per roadmap principles).

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        // No commands yet in Phase 0 (all in TS/Three for the widget)
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
