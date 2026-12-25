use std::fs;

/// Nilai Firebase dibaca dari google-services.json (dibuat CI dari Secret GOOGLE_SERVICES_JSON) dan ditanam saat kompilasi.
/// Bila berkas tidak ada, nilainya kosong dan aplikasi menampilkan pesan "Firebase belum dikonfigurasi".
fn main() {
    tauri_build::build();
    println!("cargo:rerun-if-changed=google-services.json");
    println!("cargo:rerun-if-env-changed=ANDROID_PACKAGE");
    println!("cargo:rerun-if-env-changed=ANDROID_CERT_SHA1");
    let (mut key, mut project) = (String::new(), String::new());
    if let Ok(text) = fs::read_to_string("google-services.json") {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&text) {
            project = v["project_info"]["project_id"].as_str().unwrap_or("").to_string();
            key = v["client"][0]["api_key"][0]["current_key"].as_str().unwrap_or("").to_string();
        }
    }
    println!("cargo:rustc-env=KEUANGAN_FB_KEY={key}");
    println!("cargo:rustc-env=KEUANGAN_FB_PROJECT={project}");
    println!("cargo:rustc-env=KEUANGAN_ANDROID_PKG={}", std::env::var("ANDROID_PACKAGE").unwrap_or_default());
    println!("cargo:rustc-env=KEUANGAN_ANDROID_CERT={}", std::env::var("ANDROID_CERT_SHA1").unwrap_or_default());
}
