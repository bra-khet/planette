// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// NOTE: internal lib name kept as tauri_app_lib per Tauri template (see Cargo.toml [lib]).
fn main() {
    tauri_app_lib::run()
}
