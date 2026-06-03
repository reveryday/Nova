use std::fs;
use tauri::Manager;

#[tauri::command]
fn save_data(app: tauri::AppHandle, data: String) -> Result<(), String> {
  let app_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
  fs::create_dir_all(&app_dir).map_err(|e| e.to_string())?;
  let file_path = app_dir.join("nova_diaries.json");
  fs::write(file_path, data).map_err(|e| e.to_string())?;
  Ok(())
}

#[tauri::command]
fn load_data(app: tauri::AppHandle) -> Result<String, String> {
  let app_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
  let file_path = app_dir.join("nova_diaries.json");
  if !file_path.exists() {
    return Ok("".to_string());
  }
  let data = fs::read_to_string(file_path).map_err(|e| e.to_string())?;
  Ok(data)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![save_data, load_data])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
