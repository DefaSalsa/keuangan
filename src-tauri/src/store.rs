//! Penyimpanan lokal: satu berkas JSON (data.json) di folder data aplikasi.
//! Ditulis atomik (berkas sementara lalu rename) supaya tidak rusak bila aplikasi mati saat menulis.

use serde_json::{json, Map, Value};
use std::{fs, path::PathBuf, sync::{atomic::AtomicBool, Mutex, OnceLock}};

/// Sesi Firebase. Hanya uid, email, dan refresh token yang disimpan ke disk.
#[derive(Clone, Default)]
pub struct Session {
    pub uid: String,
    pub email: String,
    pub refresh: String,
    pub id_token: String,
    pub exp: i64,
}

#[derive(Default)]
pub struct Data {
    pub session: Option<Session>,
    pub debts: Vec<Value>,
    pub goals: Vec<Value>,
    pub cash: Vec<Value>,
    pub wallet: Value, // Null = tidak ada perjalanan aktif
    pub trips: Vec<Value>,
    pub sedekah: Vec<Value>, // semua catatan; yang sudah lewat jangka waktu hanya disembunyikan di layar
    pub pkat: Vec<Value>,      // kategori pelanggan (mis. Nomor HP, Token Listrik)
    pub pelanggan: Vec<Value>, // data pelanggan; cat = id kategori
    pub ui: Map<String, Value>, // theme, wtheme, lang
    pub dirty: Vec<String>,     // "koleksi/id" yang belum terkirim ke cloud
    pub migrated: Vec<String>,  // "uid:koleksi" yang sudah dicek untuk unggah data lokal awal
}

impl Data {
    pub fn mark(&mut self, key: String) {
        if !self.dirty.contains(&key) {
            self.dirty.push(key);
        }
    }

    /// Tandai semua entri sebuah koleksi untuk diunggah.
    pub fn mark_all(&mut self, coll: &str) {
        let ids: Vec<i64> = match coll {
            "debts" => &self.debts,
            "goals" => &self.goals,
            "sedekah" => &self.sedekah,
            "pkat" => &self.pkat,
            "pelanggan" => &self.pelanggan,
            _ => &self.cash,
        }
        .iter()
        .map(|x| int(x, "id"))
        .collect();
        for id in ids {
            self.mark(format!("{coll}/{id}"));
        }
    }
}

pub struct Store {
    path: PathBuf,
    data: Mutex<Data>,
    pub flushing: AtomicBool,
    hook: OnceLock<Box<dyn Fn() + Send + Sync>>,
}

fn strings(v: &Value, key: &str) -> Vec<String> {
    arr(v, key).iter().filter_map(|x| x.as_str().map(String::from)).collect()
}

fn int(v: &Value, key: &str) -> i64 {
    v.get(key).and_then(Value::as_i64).unwrap_or(0)
}

fn arr(v: &Value, key: &str) -> Vec<Value> {
    v.get(key).and_then(Value::as_array).cloned().unwrap_or_default()
}

/// Ganti entri ber-id sama, atau tambahkan bila belum ada.
pub fn upsert(list: &mut Vec<Value>, item: Value) {
    let id = int(&item, "id");
    match list.iter().position(|x| int(x, "id") == id) {
        Some(i) => list[i] = item,
        None => list.push(item),
    }
}

pub fn remove(list: &mut Vec<Value>, id: i64) {
    list.retain(|x| int(x, "id") != id);
}

/// Urutan sama dengan versi Kotlin: hutang dan tabungan terbaru dulu; tunai menurut waktu lalu id.
pub fn sort_all(d: &mut Data) {
    d.debts.sort_by(|a, b| int(b, "createdAt").cmp(&int(a, "createdAt")));
    d.goals.sort_by(|a, b| int(b, "createdAt").cmp(&int(a, "createdAt")));
    d.cash
        .sort_by(|a, b| int(b, "at").cmp(&int(a, "at")).then(int(b, "id").cmp(&int(a, "id"))));
}

impl Store {
    pub fn open(dir: PathBuf) -> Store {
        let _ = fs::create_dir_all(&dir);
        let path = dir.join("data.json");
        let mut d = Data::default();
        if let Some(v) = fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<Value>(&s).ok())
        {
            if let Some(se) = v.get("session").filter(|x| x.is_object()) {
                let g = |k: &str| se.get(k).and_then(Value::as_str).unwrap_or("").to_string();
                if !g("uid").is_empty() {
                    d.session = Some(Session { uid: g("uid"), email: g("email"), refresh: g("refresh"), ..Default::default() });
                }
            }
            d.dirty = strings(&v, "dirty");
            d.migrated = strings(&v, "migrated");
            d.debts = arr(&v, "debts");
            d.goals = arr(&v, "goals");
            d.cash = arr(&v, "cash");
            d.wallet = v.get("wallet").cloned().unwrap_or(Value::Null);
            d.trips = arr(&v, "trips");
            d.sedekah = arr(&v, "sedekah");
            d.pkat = arr(&v, "pkat");
            d.pelanggan = arr(&v, "pelanggan");
            d.ui = v.get("ui").and_then(Value::as_object).cloned().unwrap_or_default();
            sort_all(&mut d);
        }
        Store { path, data: Mutex::new(d), flushing: AtomicBool::new(false), hook: OnceLock::new() }
    }

    fn to_value(d: &Data) -> Value {
        json!({
            "session": d.session.as_ref().map(|s| json!({"uid": s.uid, "email": s.email, "refresh": s.refresh})),
            "debts": d.debts, "goals": d.goals, "cash": d.cash,
            "wallet": d.wallet, "trips": d.trips, "ui": d.ui,
            "sedekah": d.sedekah, "pkat": d.pkat, "pelanggan": d.pelanggan,
            "dirty": d.dirty, "migrated": d.migrated
        })
    }

    fn write(&self, d: &Data) -> Result<(), String> {
        let tmp = self.path.with_extension("json.tmp");
        let text = serde_json::to_string(&Self::to_value(d)).map_err(|e| e.to_string())?;
        fs::write(&tmp, text).map_err(|e| e.to_string())?;
        fs::rename(&tmp, &self.path).map_err(|e| e.to_string())
    }

    /// Dipanggil setiap data selesai berubah (dipakai untuk memperbarui widget).
    pub fn set_hook(&self, f: Box<dyn Fn() + Send + Sync>) {
        let _ = self.hook.set(f);
    }

    /// Ubah data lalu simpan ke disk.
    pub fn edit(&self, f: impl FnOnce(&mut Data)) -> Result<(), String> {
        {
            let mut d = self.data.lock().map_err(|_| "kunci data rusak".to_string())?;
            f(&mut d);
            sort_all(&mut d);
            self.write(&d)?;
        }
        if let Some(h) = self.hook.get() {
            h();
        }
        Ok(())
    }

    pub fn read<T>(&self, f: impl FnOnce(&Data) -> T) -> T {
        let d = self.data.lock().unwrap_or_else(|e| e.into_inner());
        f(&d)
    }

    /// Bentuk yang sama dengan stateJson() di MainActivity.kt.
    pub fn state(&self) -> Value {
        self.read(|d| {
            json!({
                "email": d.session.as_ref().map(|s| s.email.clone()), "debts": d.debts, "goals": d.goals,
                "cash": d.cash, "wallet": d.wallet, "trips": d.trips,
                "sedekah": d.sedekah, "pkat": d.pkat, "pelanggan": d.pelanggan,
                "sedekahMinutes": d.ui.get("sedekahMinutes").cloned().unwrap_or(json!(1440))
            })
        })
    }

    pub fn session(&self) -> Option<Session> {
        self.read(|d| d.session.clone())
    }

    pub fn settings(&self) -> Value {
        self.read(|d| Value::Object(d.ui.clone()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tmp() -> PathBuf {
        let p = std::env::temp_dir().join(format!("keuangan-test-{}-{}", std::process::id(), line!()));
        let _ = fs::remove_dir_all(&p);
        p
    }

    #[test]
    fn upsert_and_remove() {
        let mut l = vec![];
        upsert(&mut l, json!({"id": 1, "name": "a"}));
        upsert(&mut l, json!({"id": 1, "name": "b"}));
        upsert(&mut l, json!({"id": 2}));
        assert_eq!(l.len(), 2);
        assert_eq!(l[0]["name"], "b");
        remove(&mut l, 1);
        assert_eq!(l.len(), 1);
    }

    #[test]
    fn sorted_and_persisted() {
        let dir = tmp();
        let s = Store::open(dir.clone());
        s.edit(|d| {
            upsert(&mut d.debts, json!({"id": 1, "createdAt": 10}));
            upsert(&mut d.debts, json!({"id": 2, "createdAt": 20}));
            upsert(&mut d.cash, json!({"id": 1, "at": 5}));
            upsert(&mut d.cash, json!({"id": 2, "at": 5}));
            d.session = Some(Session { uid: "u1".into(), email: "a@b.co".into(), refresh: "r".into(), ..Default::default() });
            d.mark("debts/2".into());
        })
        .unwrap();
        let s2 = Store::open(dir);
        let st = s2.state();
        assert_eq!(st["debts"][0]["id"], 2);
        assert_eq!(st["cash"][0]["id"], 2);
        assert_eq!(st["email"], "a@b.co");
        assert_eq!(s2.read(|d| d.dirty.clone()), vec!["debts/2".to_string()]);
        assert_eq!(s2.session().unwrap().refresh, "r");
        assert!(st["wallet"].is_null());
    }
}
