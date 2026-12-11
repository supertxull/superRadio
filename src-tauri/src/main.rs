// Oculta la consola en Windows en la versión final
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{WebviewUrl, WebviewWindowBuilder};

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let mut win = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("superRadio")
                .inner_size(1080.0, 720.0)
                .min_inner_size(760.0, 520.0)
                .center();

            // Modo portable: favoritas y ajustes se guardan en la carpeta
            // «superRadio-datos» junto al .exe. Si esa carpeta no se puede
            // crear (p. ej. el .exe está en una carpeta protegida), se usa la
            // ubicación normal de Windows.
            if let Some(dir) = std::env::current_exe()
                .ok()
                .and_then(|exe| exe.parent().map(|p| p.join("superRadio-datos")))
            {
                if std::fs::create_dir_all(&dir).is_ok() {
                    win = win.data_directory(dir);
                }
            }

            win.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar superRadio");
}
