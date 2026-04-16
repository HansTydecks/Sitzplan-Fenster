use crate::data::{self, AppData};
use std::sync::Mutex;
use tauri::State;

pub struct AppState(pub Mutex<AppData>);

#[tauri::command]
pub fn load_data(state: State<AppState>) -> AppData {
    let data = state.0.lock().unwrap();
    data.clone()
}

#[tauri::command]
pub fn save_data(state: State<AppState>, app_data: AppData) -> Result<(), String> {
    let mut data = state.0.lock().unwrap();
    *data = app_data.clone();
    data::save_data(&app_data)
}

#[tauri::command]
pub fn get_data_path() -> String {
    data::get_data_path().to_string_lossy().to_string()
}
