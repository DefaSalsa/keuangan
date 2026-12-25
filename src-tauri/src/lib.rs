mod cloud;
mod native;
mod pdf;
mod store;

use std::sync::Arc;
use serde_json::{json, Value};
use store::{remove, upsert, Store};
use tauri::{Manager, State};

type Res = Result<(), String>;

fn id_of(v: &Value, key: &str) -> i64 {
    v.get(key).and_then(Value::as_i64).unwrap_or(0)
}


#[tauri::command(async)]
fn state(s: State<Arc<Store>>) -> Result<Value, String> {
    Ok(s.state())
}

#[tauri::command(async)]
fn settings(s: State<Arc<Store>>) -> Result<Value, String> {
    Ok(s.settings())
}

#[tauri::command(async)]
fn app_name(app: tauri::AppHandle) -> String {
    app.config().product_name.clone().unwrap_or_else(|| "Keuangan".into())
}

#[tauri::command(async)]
fn set_setting(s: State<Arc<Store>>, key: String, value: String) -> Res {
    if !matches!(key.as_str(), "theme" | "wtheme" | "lang") {
        return Err("kunci pengaturan tidak dikenal".into());
    }
    s.edit(|d| {
        d.ui.insert(key, Value::String(value));
    })
}

#[tauri::command(async)]
fn upsert_debt(s: State<Arc<Store>>, json: Value) -> Res {
    let id = json.get("id").and_then(Value::as_i64).unwrap_or(0);
    s.edit(|d| {
        upsert(&mut d.debts, json);
        d.mark(format!("debts/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn delete_debt(s: State<Arc<Store>>, id: i64) -> Res {
    s.edit(|d| {
        remove(&mut d.debts, id);
        d.mark(format!("debts/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn upsert_goal(s: State<Arc<Store>>, json: Value) -> Res {
    let id = json.get("id").and_then(Value::as_i64).unwrap_or(0);
    s.edit(|d| {
        upsert(&mut d.goals, json);
        d.mark(format!("goals/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn delete_goal(s: State<Arc<Store>>, id: i64) -> Res {
    s.edit(|d| {
        remove(&mut d.goals, id);
        d.mark(format!("goals/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn upsert_cash(s: State<Arc<Store>>, json: Value) -> Res {
    let id = json.get("id").and_then(Value::as_i64).unwrap_or(0);
    s.edit(|d| {
        upsert(&mut d.cash, json);
        d.mark(format!("cash/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn delete_cash(s: State<Arc<Store>>, id: i64) -> Res {
    s.edit(|d| {
        remove(&mut d.cash, id);
        d.mark(format!("cash/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

/// Sedekah baru: tercatat di cloud dan mengurangi saldo tunai (tidak masuk riwayat Tunai).
#[tauri::command(async)]
fn add_sedekah(s: State<Arc<Store>>, json: Value) -> Res {
    let id = json.get("id").and_then(Value::as_i64).unwrap_or(0);
    s.edit(|d| {
        upsert(&mut d.sedekah, json);
        d.mark(format!("sedekah/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

/// Lama sedekah tampil sebelum hilang otomatis, dalam menit (1 menit sampai 3650 hari). Default 1440 (1 hari).
/// Kategori pelanggan (Nomor HP, Token Listrik, dll).
#[tauri::command(async)]
fn upsert_kategori(s: State<Arc<Store>>, json: Value) -> Res {
    let id = json.get("id").and_then(Value::as_i64).unwrap_or(0);
    s.edit(|d| {
        upsert(&mut d.pkat, json);
        d.mark(format!("pkat/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

/// Hapus kategori beserta semua data pelanggan di dalamnya.
#[tauri::command(async)]
fn delete_kategori(s: State<Arc<Store>>, id: i64) -> Res {
    s.edit(|d| {
        let kids: Vec<i64> = d.pelanggan.iter().filter(|x| id_of(x, "cat") == id).map(|x| id_of(x, "id")).collect();
        d.pelanggan.retain(|x| id_of(x, "cat") != id);
        for k in kids {
            d.mark(format!("pelanggan/{k}"));
        }
        remove(&mut d.pkat, id);
        d.mark(format!("pkat/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn upsert_pelanggan(s: State<Arc<Store>>, json: Value) -> Res {
    let id = json.get("id").and_then(Value::as_i64).unwrap_or(0);
    s.edit(|d| {
        upsert(&mut d.pelanggan, json);
        d.mark(format!("pelanggan/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn delete_pelanggan(s: State<Arc<Store>>, id: i64) -> Res {
    s.edit(|d| {
        remove(&mut d.pelanggan, id);
        d.mark(format!("pelanggan/{id}"));
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn set_sedekah_minutes(s: State<Arc<Store>>, minutes: i64) -> Res {
    if !(1..=5_256_000).contains(&minutes) {
        return Err("lama tampil harus 1 menit sampai 3650 hari".into());
    }
    s.edit(|d| {
        d.ui.insert("sedekahMinutes".into(), json!(minutes));
    })
}

#[tauri::command(async)]
fn save_wallet(s: State<Arc<Store>>, json: Value) -> Res {
    s.edit(|d| {
        d.wallet = json;
        d.mark("wallet/current".into());
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn clear_wallet(s: State<Arc<Store>>) -> Res {
    s.edit(|d| {
        d.wallet = Value::Null;
        d.mark("wallet/current".into());
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command(async)]
fn save_trips(s: State<Arc<Store>>, json: Value) -> Res {
    s.edit(|d| {
        d.trips = json.as_array().cloned().unwrap_or_default();
        d.mark("wallet/history".into());
    })?;
    cloud::spawn_flush(&s);
    Ok(())
}

#[tauri::command]
async fn login(s: State<'_, Arc<Store>>, email: String, pass: String) -> Res {
    let st = s.inner().clone();
    cloud::sign_in(&st, &email, &pass, false).await
}

#[tauri::command]
async fn register(s: State<'_, Arc<Store>>, email: String, pass: String) -> Res {
    let st = s.inner().clone();
    cloud::sign_in(&st, &email, &pass, true).await
}

#[tauri::command]
async fn reset(email: String) -> Result<String, String> {
    cloud::reset(&email).await
}

/// Sinkron penuh dengan Firestore; mengembalikan state terbaru.
#[tauri::command]
async fn pull(s: State<'_, Arc<Store>>) -> Result<Value, String> {
    let st = s.inner().clone();
    cloud::pull(&st).await?;
    Ok(st.state())
}

/// Ekspor riwayat Dompet: pages = PNG base64 dari canvas, mime = image/png atau application/pdf.
#[tauri::command]
async fn export_file(app: tauri::AppHandle, pages: Vec<String>, name: String, mime: String, share: bool) -> Result<String, String> {
    native::run(&app, pages, name, mime, share)
}

/// Warna status bar dan bilah navigasi Android mengikuti tema aplikasi.
#[tauri::command]
async fn system_theme(app: tauri::AppHandle, light: bool) -> Res {
    native::set_theme(&app, light)
}

/// Jarak aman status bar dan bilah gestur untuk tata letak (px CSS).
#[tauri::command]
async fn insets(app: tauri::AppHandle) -> Result<Value, String> {
    native::insets(&app)
}

/// Tab yang diminta lewat widget ("tab,add"), kosong bila tidak ada.
#[tauri::command]
async fn take_pending(app: tauri::AppHandle) -> Result<String, String> {
    native::take_pending(&app)
}

/// Keluar akun: kosongkan data lokal seperti versi Kotlin, pengaturan tema/bahasa dipertahankan.
#[tauri::command(async)]
fn logout(s: State<Arc<Store>>) -> Res {
    s.edit(|d| {
        d.session = None;
        d.dirty.clear();
        d.debts.clear();
        d.goals.clear();
        d.cash.clear();
        d.wallet = Value::Null;
        d.trips.clear();
        d.sedekah.clear();
        d.pkat.clear();
        d.pelanggan.clear();
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(native::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            let store = Arc::new(Store::open(dir));
            let (handle, for_hook) = (app.handle().clone(), store.clone());
            store.set_hook(Box::new(move || native::schedule_push(&handle, &for_hook)));
            native::schedule_push(app.handle(), &store); // isi awal widget
            app.manage(store);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            state, settings, app_name, set_setting,
            upsert_debt, delete_debt, upsert_goal, delete_goal,
            upsert_cash, delete_cash, add_sedekah, set_sedekah_minutes,
            upsert_kategori, delete_kategori, upsert_pelanggan, delete_pelanggan,
            save_wallet, clear_wallet, save_trips,
            login, register, reset, pull, export_file, system_theme, take_pending, insets, logout
        ])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan aplikasi");
}
