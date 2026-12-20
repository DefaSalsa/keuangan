//! Jembatan ke Android lewat plugin Kotlin kecil (android/kotlin/NativePlugin.kt): ekspor, widget, tema, intent widget.
//!
//! Ekspor riwayat Dompet. HTML menggambar halaman (canvas) dan mengirim PNG base64; Rust membuat berkas
//! (PNG apa adanya, atau PDF A4 per halaman) lalu menyerahkannya ke plugin Kotlin kecil (android/kotlin/NativePlugin.kt)
//! untuk disimpan ke Download/Keuangan atau dibagikan lewat menu bagikan Android.

use crate::pdf;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::Value;
use std::{fs, sync::{atomic::{AtomicBool, Ordering}, Arc}, time::Duration};

use crate::store::Store;
use tauri::{plugin::{Builder, TauriPlugin}, AppHandle, Manager};

#[cfg(target_os = "android")]
pub struct Handle(pub tauri::plugin::PluginHandle<tauri::Wry>);

pub fn init() -> TauriPlugin<tauri::Wry> {
    Builder::new("native")
        .setup(|app, api| {
            #[cfg(target_os = "android")]
            {
                let h = api.register_android_plugin(&app.config().identifier, "NativePlugin")?;
                app.manage(Handle(h));
            }
            #[cfg(not(target_os = "android"))]
            let _ = (app, api);
            Ok(())
        })
        .build()
}

/// Sama dengan Regex("[^A-Za-z0-9._-]") di Exporter.kt.
pub fn safe_name(raw: &str) -> String {
    let n: String = raw
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-') { c } else { '_' })
        .collect();
    if n.is_empty() { "ekspor".into() } else { n }
}

pub fn make_bytes(pages: &[String], mime: &str) -> Result<Vec<u8>, String> {
    if pages.is_empty() {
        return Err("Tidak ada halaman untuk diekspor".into());
    }
    let raw: Vec<Vec<u8>> = pages
        .iter()
        .map(|p| STANDARD.decode(p.trim()).map_err(|e| format!("Data gambar rusak: {e}")))
        .collect::<Result<_, _>>()?;
    if mime == "application/pdf" {
        let imgs: Vec<pdf::Img> = raw.iter().map(|b| pdf::decode_png(b)).collect::<Result<_, _>>()?;
        pdf::build(&imgs)
    } else {
        Ok(raw.into_iter().next().unwrap_or_default())
    }
}

pub fn run(app: &AppHandle, pages: Vec<String>, raw_name: String, mime: String, share: bool) -> Result<String, String> {
    let bytes = make_bytes(&pages, &mime)?;
    let name = safe_name(&raw_name);
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("exports");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join(&name);
    fs::write(&file, &bytes).map_err(|e| e.to_string())?;

    #[cfg(target_os = "android")]
    {
        let h = app.state::<Handle>();
        let payload = serde_json::json!({"path": file.to_string_lossy(), "name": name, "mime": mime, "share": share});
        let r: serde_json::Value = h.0.run_mobile_plugin("export", payload).map_err(|e| e.to_string())?;
        Ok(format!("ok:{}", r["message"].as_str().unwrap_or("Selesai")))
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = share;
        let out = app.path().download_dir().map_err(|e| e.to_string())?.join("Keuangan");
        fs::create_dir_all(&out).map_err(|e| e.to_string())?;
        fs::copy(&file, out.join(&name)).map_err(|e| e.to_string())?;
        Ok("ok:Tersimpan di Download/Keuangan".into())
    }
}

/// Tema sistem (status bar dan bilah navigasi) mengikuti tema aplikasi.
pub fn set_theme(app: &AppHandle, light: bool) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        let h = app.state::<Handle>();
        h.0.run_mobile_plugin::<Value>("theme", serde_json::json!({"light": light}))
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, light);
        Ok(())
    }
}

/// Jarak status bar / bilah gestur yang menutupi WebView, dalam px CSS: {"top", "bottom"}.
pub fn insets(app: &AppHandle) -> Result<Value, String> {
    #[cfg(target_os = "android")]
    {
        let h = app.state::<Handle>();
        h.0.run_mobile_plugin::<Value>("insets", serde_json::json!({})).map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Ok(serde_json::json!({"top": 0, "bottom": 0}))
    }
}

/// Tab yang diminta widget ("tab,add") atau teks kosong; dibaca sekali lalu dikosongkan.
pub fn take_pending(app: &AppHandle) -> Result<String, String> {
    #[cfg(target_os = "android")]
    {
        let h = app.state::<Handle>();
        let r: Value = h.0.run_mobile_plugin("takePending", serde_json::json!({})).map_err(|e| e.to_string())?;
        Ok(r["value"].as_str().unwrap_or("").to_string())
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Ok(String::new())
    }
}

static BUSY: AtomicBool = AtomicBool::new(false);
static AGAIN: AtomicBool = AtomicBool::new(false);

/// Kirim data terbaru ke widget. Dikumpulkan (debounce 300 ms) supaya rentetan perubahan hanya sekali kirim.
pub fn schedule_push(app: &AppHandle, store: &Arc<Store>) {
    #[cfg(target_os = "android")]
    {
        AGAIN.store(true, Ordering::SeqCst);
        if BUSY.swap(true, Ordering::SeqCst) {
            return;
        }
        let (app, store) = (app.clone(), store.clone());
        std::thread::spawn(move || loop {
            std::thread::sleep(Duration::from_millis(300));
            if AGAIN.swap(false, Ordering::SeqCst) {
                let mut v = store.state();
                v["ui"] = store.settings();
                let h = app.state::<Handle>();
                let _ = h.0.run_mobile_plugin::<Value>("widgets", serde_json::json!({"json": v.to_string()}));
                continue;
            }
            BUSY.store(false, Ordering::SeqCst);
            if AGAIN.load(Ordering::SeqCst) && !BUSY.swap(true, Ordering::SeqCst) {
                continue;
            }
            break;
        });
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, store, &BUSY, &AGAIN, Duration::from_millis(0), Ordering::SeqCst);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_are_sanitized() {
        assert_eq!(safe_name("Dompet_Bali 2026/ü.pdf"), "Dompet_Bali_2026__.pdf");
        assert_eq!(safe_name(""), "ekspor");
    }

    #[test]
    fn png_passthrough_and_errors() {
        assert!(make_bytes(&[], "image/png").is_err());
        let b64 = STANDARD.encode([1u8, 2, 3]);
        assert_eq!(make_bytes(&[b64], "image/png").unwrap(), vec![1, 2, 3]);
        assert!(make_bytes(&["###".into()], "image/png").is_err());
    }
}
