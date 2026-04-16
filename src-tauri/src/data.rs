use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub hotkey: String,
    #[serde(default)]
    pub last_opened_class_id: Option<String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            hotkey: "Ctrl+Shift+S".to_string(),
            last_opened_class_id: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StudentConstraints {
    #[serde(default)]
    pub must_separate_from: Vec<String>,
    #[serde(default)]
    pub must_be_with: Vec<String>,
}

impl Default for StudentConstraints {
    fn default() -> Self {
        Self {
            must_separate_from: vec![],
            must_be_with: vec![],
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DailyNote {
    pub id: String,
    pub date: String,
    pub category: String,
    pub label: String,
    #[serde(default)]
    pub checked: bool,
    #[serde(default)]
    pub text: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Student {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub daily_notes: Vec<DailyNote>,
    #[serde(default)]
    pub constraints: StudentConstraints,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SeatingPlan {
    pub id: String,
    pub name: String,
    pub rows: usize,
    pub columns: usize,
    /// Maps "row-col" to student id, null for empty, "__blocked__" for blocked seats
    pub seats: HashMap<String, Option<String>>,
    #[serde(default = "default_tafel_position")]
    pub tafel_position: String,
}

fn default_tafel_position() -> String {
    "top".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Class {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub grade: Option<u32>,
    pub students: Vec<Student>,
    pub seating_plans: Vec<SeatingPlan>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppData {
    pub settings: Settings,
    pub classes: Vec<Class>,
}

impl Default for AppData {
    fn default() -> Self {
        Self {
            settings: Settings::default(),
            classes: vec![],
        }
    }
}

pub fn get_data_path() -> PathBuf {
    let app_dir = dirs::data_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("sitzplan-app");
    fs::create_dir_all(&app_dir).ok();
    app_dir.join("data.json")
}

pub fn load_data() -> AppData {
    let path = get_data_path();
    if path.exists() {
        match fs::read_to_string(&path) {
            Ok(content) => serde_json::from_str(&content).unwrap_or_default(),
            Err(_) => AppData::default(),
        }
    } else {
        AppData::default()
    }
}

pub fn save_data(data: &AppData) -> Result<(), String> {
    let path = get_data_path();
    let json = serde_json::to_string_pretty(data).map_err(|e| e.to_string())?;
    fs::write(&path, json).map_err(|e| e.to_string())?;
    Ok(())
}
