//! Login dan sinkron Firebase lewat REST (pengganti SDK Firebase di CloudRepo.kt).
//! Struktur Firestore sama dengan versi Kotlin:
//!   users/{uid}/debts|goals|cash/{id}, users/{uid}/wallet/current dan wallet/history (field "json").
//! Model: data lokal selalu ditulis dulu; perubahan yang belum terkirim dicatat di `dirty` dan dikirim
//! begitu ada koneksi. Pull mengganti data lokal dengan isi server, seperti listener di versi Kotlin.

use crate::store::{Data, Session, Store};
use serde_json::{json, Map, Value};
use std::{
    sync::{atomic::Ordering, Arc, OnceLock},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

const KEY: &str = env!("KEUANGAN_FB_KEY");
const PROJECT: &str = env!("KEUANGAN_FB_PROJECT");
const PKG: &str = env!("KEUANGAN_ANDROID_PKG");
const CERT: &str = env!("KEUANGAN_ANDROID_CERT");
const NET: &str = "Tidak ada koneksi internet.";

fn client() -> &'static reqwest::Client {
    static C: OnceLock<reqwest::Client> = OnceLock::new();
    C.get_or_init(|| {
        reqwest::Client::builder()
            .timeout(Duration::from_secs(20))
            .build()
            .expect("klien http")
    })
}

/// Kunci API Firebase boleh dibatasi ke aplikasi Android; SDK mengirim dua header ini, jadi kita juga.
fn android(rb: reqwest::RequestBuilder) -> reqwest::RequestBuilder {
    let mut rb = rb;
    if !PKG.is_empty() {
        rb = rb.header("X-Android-Package", PKG);
    }
    if !CERT.is_empty() {
        rb = rb.header("X-Android-Cert", CERT);
    }
    rb
}

fn now() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0)
}

// ------------------------------------------------------------------ Akun

pub fn friendly(msg: &str) -> String {
    let code = msg.split(|c| c == ' ' || c == ':').next().unwrap_or("");
    match code {
        "WEAK_PASSWORD" => "Password terlalu lemah.",
        "EMAIL_EXISTS" => "Email sudah terdaftar. Coba masuk.",
        "EMAIL_NOT_FOUND" | "INVALID_PASSWORD" | "INVALID_LOGIN_CREDENTIALS" | "INVALID_EMAIL" => {
            "Email atau password salah."
        }
        "TOO_MANY_ATTEMPTS_TRY_LATER" => "Terlalu banyak percobaan. Coba lagi nanti.",
        "USER_DISABLED" => "Akun dinonaktifkan.",
        _ => "Gagal, coba lagi.",
    }
    .into()
}

async fn auth(endpoint: &str, body: Value) -> Result<Value, String> {
    if KEY.is_empty() {
        return Err("Firebase belum dikonfigurasi (google-services.json tidak ada saat build).".into());
    }
    let url = format!("https://identitytoolkit.googleapis.com/v1/accounts:{endpoint}?key={KEY}");
    let r = android(client().post(url)).json(&body).send().await.map_err(|_| NET.to_string())?;
    let ok = r.status().is_success();
    let v: Value = r.json().await.unwrap_or(Value::Null);
    if ok {
        Ok(v)
    } else {
        Err(friendly(v["error"]["message"].as_str().unwrap_or("")))
    }
}

pub async fn sign_in(store: &Arc<Store>, email: &str, pass: &str, register: bool) -> Result<(), String> {
    let endpoint = if register { "signUp" } else { "signInWithPassword" };
    let v = auth(endpoint, json!({"email": email, "password": pass, "returnSecureToken": true})).await?;
    let ttl = v["expiresIn"].as_str().and_then(|s| s.parse::<i64>().ok()).unwrap_or(3600);
    let sess = Session {
        uid: v["localId"].as_str().unwrap_or("").to_string(),
        email: v["email"].as_str().unwrap_or(email).to_string(),
        refresh: v["refreshToken"].as_str().unwrap_or("").to_string(),
        id_token: v["idToken"].as_str().unwrap_or("").to_string(),
        exp: now() + ttl,
    };
    if sess.uid.is_empty() || sess.refresh.is_empty() {
        return Err("Gagal, coba lagi.".into());
    }
    store.edit(|d| d.session = Some(sess))
}

pub async fn reset(email: &str) -> Result<String, String> {
    auth("sendOobCode", json!({"requestType": "PASSWORD_RESET", "email": email})).await?;
    Ok(format!("Link reset password dikirim ke {email}."))
}

/// Pastikan id token masih berlaku; perbarui lewat refresh token bila hampir habis.
async fn ensure(store: &Arc<Store>) -> Result<Session, String> {
    let s = store.session().ok_or("Belum masuk.")?;
    if !s.id_token.is_empty() && s.exp > now() + 60 {
        return Ok(s);
    }
    let url = format!("https://securetoken.googleapis.com/v1/token?key={KEY}");
    let r = android(client().post(url))
        .form(&[("grant_type", "refresh_token"), ("refresh_token", s.refresh.as_str())])
        .send()
        .await
        .map_err(|_| NET.to_string())?;
    let ok = r.status().is_success();
    let st = r.status().as_u16();
    let v: Value = r.json().await.unwrap_or(Value::Null);
    if !ok {
        if st == 400 {
            // refresh token ditolak (akun dihapus/dinonaktifkan): sesi tidak berlaku lagi
            store.edit(|d| d.session = None)?;
            return Err("Sesi berakhir, silakan masuk lagi.".into());
        }
        return Err(NET.into());
    }
    let ttl = v["expires_in"].as_str().and_then(|x| x.parse::<i64>().ok()).unwrap_or(3600);
    let ns = Session {
        uid: s.uid.clone(),
        email: s.email.clone(),
        refresh: v["refresh_token"].as_str().unwrap_or(&s.refresh).to_string(),
        id_token: v["id_token"].as_str().unwrap_or("").to_string(),
        exp: now() + ttl,
    };
    store.edit(|d| d.session = Some(ns.clone()))?;
    Ok(ns)
}

// ------------------------------------------------------------ Format Firestore

pub fn to_fs(v: &Value) -> Value {
    match v {
        Value::Null => json!({"nullValue": null}),
        Value::Bool(b) => json!({"booleanValue": b}),
        Value::Number(n) => match n.as_i64() {
            Some(i) => json!({"integerValue": i.to_string()}),
            None => json!({"doubleValue": n}),
        },
        Value::String(s) => json!({"stringValue": s}),
        Value::Array(a) => json!({"arrayValue": {"values": a.iter().map(to_fs).collect::<Vec<_>>()}}),
        Value::Object(o) => {
            let f: Map<String, Value> = o.iter().map(|(k, v)| (k.clone(), to_fs(v))).collect();
            json!({"mapValue": {"fields": f}})
        }
    }
}

pub fn from_fs(v: &Value) -> Value {
    if let Some(s) = v.get("integerValue") {
        return s.as_str().and_then(|x| x.parse::<i64>().ok()).map(Value::from).unwrap_or(Value::Null);
    }
    if let Some(x) = v.get("doubleValue") {
        return x.clone();
    }
    if let Some(s) = v.get("stringValue") {
        return s.clone();
    }
    if let Some(b) = v.get("booleanValue") {
        return b.clone();
    }
    if let Some(a) = v.get("arrayValue") {
        let items: Vec<Value> = a.get("values").and_then(Value::as_array).map(|x| x.iter().map(from_fs).collect()).unwrap_or_default();
        return Value::Array(items);
    }
    if let Some(m) = v.get("mapValue") {
        return Value::Object(fields_from(m.get("fields")));
    }
    Value::Null
}

fn fields_from(f: Option<&Value>) -> Map<String, Value> {
    f.and_then(Value::as_object)
        .map(|o| o.iter().map(|(k, v)| (k.clone(), from_fs(v))).collect())
        .unwrap_or_default()
}

/// Bidang dokumen dari entri lokal. `id` jadi nama dokumen; `pays` hutang disimpan sebagai teks JSON seperti di Kotlin.
pub fn item_fields(coll: &str, item: &Value) -> Map<String, Value> {
    let mut m = Map::new();
    if let Some(o) = item.as_object() {
        for (k, v) in o {
            if k == "id" {
                continue;
            }
            let fv = if coll == "debts" && k == "pays" {
                json!({"stringValue": v.as_str().map(String::from).unwrap_or_else(|| v.to_string())})
            } else {
                to_fs(v)
            };
            m.insert(k.clone(), fv);
        }
    }
    m
}

fn dflt(o: &mut Map<String, Value>, k: &str, v: Value) {
    if o.get(k).map_or(true, Value::is_null) {
        o.insert(k.into(), v);
    }
}

/// Entri lokal dari dokumen Firestore, dengan nilai bawaan yang sama seperti parse() di CloudRepo.kt.
pub fn item_from_doc(coll: &str, name: &str, fields: Option<&Value>) -> Option<Value> {
    let id: i64 = name.rsplit('/').next()?.parse().ok()?;
    let mut o = fields_from(fields);
    o.insert("id".into(), json!(id));
    match coll {
        "debts" => {
            let pays = match o.get("pays") {
                Some(Value::String(s)) => serde_json::from_str::<Value>(s).ok().filter(|v| v.is_array()).unwrap_or_else(|| json!([])),
                Some(v) if v.is_array() => v.clone(),
                _ => json!([]),
            };
            o.insert("pays".into(), pays);
            dflt(&mut o, "name", json!(""));
            dflt(&mut o, "amount", json!(0));
            dflt(&mut o, "note", json!(""));
            dflt(&mut o, "createdAt", json!(id));
            dflt(&mut o, "paid", json!(false));
            dflt(&mut o, "iOwe", json!(true));
            dflt(&mut o, "dueAt", json!(0));
            dflt(&mut o, "paidAmt", json!(0));
        }
        "goals" => {
            dflt(&mut o, "name", json!(""));
            dflt(&mut o, "target", json!(0));
            dflt(&mut o, "createdAt", json!(id));
            dflt(&mut o, "daily", json!(0));
            dflt(&mut o, "icon", json!(""));
            dflt(&mut o, "history", json!([]));
        }
        "pkat" => {
            dflt(&mut o, "name", json!(""));
            dflt(&mut o, "createdAt", json!(id));
        }
        "pelanggan" => {
            dflt(&mut o, "cat", json!(0));
            dflt(&mut o, "name", json!(""));
            dflt(&mut o, "value", json!(""));
            dflt(&mut o, "note", json!(""));
        }
        _ => {
            dflt(&mut o, "amount", json!(0));
            dflt(&mut o, "note", json!(""));
            dflt(&mut o, "at", json!(id));
        }
    }
    Some(Value::Object(o))
}

// ------------------------------------------------------------------ Firestore

fn base(uid: &str) -> String {
    format!("https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/users/{uid}")
}

/// Kirim permintaan; 404 jadi Ok(None).
async fn send(sess: &Session, rb: reqwest::RequestBuilder) -> Result<Option<Value>, String> {
    let r = android(rb).bearer_auth(&sess.id_token).send().await.map_err(|_| NET.to_string())?;
    let st = r.status();
    if st.as_u16() == 404 {
        return Ok(None);
    }
    let v: Value = r.json().await.unwrap_or(Value::Null);
    if st.is_success() {
        Ok(Some(v))
    } else {
        Err(v["error"]["message"].as_str().map(String::from).unwrap_or_else(|| format!("Firestore: {st}")))
    }
}

async fn fetch_coll(sess: &Session, coll: &str) -> Result<Vec<Value>, String> {
    let mut out = Vec::new();
    let mut token = String::new();
    loop {
        let mut rb = client().get(format!("{}/{coll}", base(&sess.uid))).query(&[("pageSize", "300")]);
        if !token.is_empty() {
            rb = rb.query(&[("pageToken", token.as_str())]);
        }
        let v = send(sess, rb).await?.unwrap_or(Value::Null);
        for doc in v["documents"].as_array().map(|a| a.as_slice()).unwrap_or(&[]) {
            if let Some(item) = item_from_doc(coll, doc["name"].as_str().unwrap_or(""), doc.get("fields")) {
                out.push(item);
            }
        }
        token = v["nextPageToken"].as_str().unwrap_or("").to_string();
        if token.is_empty() {
            return Ok(out);
        }
    }
}

/// Dokumen wallet/{name} berisi satu field "json" (teks JSON).
async fn fetch_json_doc(sess: &Session, name: &str) -> Result<Option<Value>, String> {
    let rb = client().get(format!("{}/wallet/{name}", base(&sess.uid)));
    let v = match send(sess, rb).await? {
        Some(v) => v,
        None => return Ok(None),
    };
    let text = v["fields"]["json"]["stringValue"].as_str().unwrap_or("");
    Ok(if text.is_empty() { None } else { serde_json::from_str(text).ok() })
}

/// Isi lokal yang harus ada di cloud untuk kunci "koleksi/id". None = harus dihapus dari cloud.
fn snapshot(d: &Data, coll: &str, id: &str) -> Option<Value> {
    let find = |list: &Vec<Value>| list.iter().find(|x| x.get("id").and_then(Value::as_i64).map(|i| i.to_string()).as_deref() == Some(id)).cloned();
    match coll {
        "debts" => find(&d.debts),
        "goals" => find(&d.goals),
        "cash" => find(&d.cash),
        "sedekah" => find(&d.sedekah),
        "pkat" => find(&d.pkat),
        "pelanggan" => find(&d.pelanggan),
        "wallet" if id == "current" => (!d.wallet.is_null()).then(|| d.wallet.clone()),
        "wallet" => Some(Value::Array(d.trips.clone())),
        _ => None,
    }
}

async fn put(sess: &Session, coll: &str, id: &str, snap: &Value) -> Result<(), String> {
    let fields = if coll == "wallet" {
        json!({"json": {"stringValue": snap.to_string()}})
    } else {
        Value::Object(item_fields(coll, snap))
    };
    let rb = client().patch(format!("{}/{coll}/{id}", base(&sess.uid))).json(&json!({"fields": fields}));
    send(sess, rb).await.map(|_| ())
}

async fn delete(sess: &Session, coll: &str, id: &str) -> Result<(), String> {
    send(sess, client().delete(format!("{}/{coll}/{id}", base(&sess.uid)))).await.map(|_| ())
}

/// Kirim semua perubahan yang belum terkirim. Entri dihapus dari `dirty` hanya bila isinya belum berubah lagi.
pub async fn flush(store: &Arc<Store>, sess: &Session) -> Result<(), String> {
    for _ in 0..5 {
        let keys = store.read(|d| d.dirty.clone());
        if keys.is_empty() {
            return Ok(());
        }
        for key in keys {
            let (coll, id) = match key.split_once('/') {
                Some(x) => x,
                None => {
                    store.edit(|d| d.dirty.retain(|k| k != &key))?;
                    continue;
                }
            };
            let snap = store.read(|d| snapshot(d, coll, id));
            match &snap {
                Some(v) => put(sess, coll, id, v).await?,
                None => delete(sess, coll, id).await?,
            }
            store.edit(|d| {
                if snapshot(d, coll, id) == snap {
                    d.dirty.retain(|k| k != &key);
                }
            })?;
        }
    }
    Ok(())
}

/// Kirim di latar belakang (dipanggil setelah tiap perubahan data). Gagal diam-diam; dicoba lagi saat pull berikutnya.
pub fn spawn_flush(store: &Arc<Store>) {
    if store.read(|d| d.session.is_none() || d.dirty.is_empty()) {
        return;
    }
    if store.flushing.swap(true, Ordering::SeqCst) {
        return;
    }
    let s = store.clone();
    tauri::async_runtime::spawn(async move {
        if let Ok(sess) = ensure(&s).await {
            let _ = flush(&s, &sess).await;
        }
        s.flushing.store(false, Ordering::SeqCst);
    });
}

/// Pertama kali sebuah koleksi dicek untuk akun ini: bila server kosong tapi data lokal ada, unggah data lokal
/// (bukan ditimpa). Selain itu isi server menggantikan data lokal. Mengembalikan true bila boleh diganti.
fn may_replace(d: &mut Data, uid: &str, name: &str, server_empty: bool, local_empty: bool) -> bool {
    let flag = format!("{uid}:{name}");
    if !d.migrated.contains(&flag) {
        d.migrated.push(flag);
        if server_empty && !local_empty {
            return false;
        }
    }
    true
}

/// Sinkron penuh: kirim perubahan lokal, ambil data server, ganti data lokal.
pub async fn pull(store: &Arc<Store>) -> Result<(), String> {
    let sess = ensure(store).await?;
    flush(store, &sess).await?;
    let debts = fetch_coll(&sess, "debts").await?;
    let goals = fetch_coll(&sess, "goals").await?;
    let cash = fetch_coll(&sess, "cash").await?;
    let sedekah = fetch_coll(&sess, "sedekah").await?;
    let pkat = fetch_coll(&sess, "pkat").await?;
    let pelanggan = fetch_coll(&sess, "pelanggan").await?;
    let wallet = fetch_json_doc(&sess, "current").await?;
    let trips = fetch_json_doc(&sess, "history").await?;
    let uid = sess.uid.clone();

    store.edit(|d| {
        if !d.dirty.is_empty() {
            return; // ada perubahan lokal baru selama pengambilan: jangan ditimpa
        }
        let (de, ge, ce, we, te) = (d.debts.is_empty(), d.goals.is_empty(), d.cash.is_empty(), d.wallet.is_null(), d.trips.is_empty());
        let se = d.sedekah.is_empty();
        let (pke, pe) = (d.pkat.is_empty(), d.pelanggan.is_empty());
        if may_replace(d, &uid, "debts", debts.is_empty(), de) {
            d.debts = debts;
        } else {
            d.mark_all("debts");
        }
        if may_replace(d, &uid, "goals", goals.is_empty(), ge) {
            d.goals = goals;
        } else {
            d.mark_all("goals");
        }
        if may_replace(d, &uid, "cash", cash.is_empty(), ce) {
            d.cash = cash;
        } else {
            d.mark_all("cash");
        }
        if may_replace(d, &uid, "sedekah", sedekah.is_empty(), se) {
            d.sedekah = sedekah;
        } else {
            d.mark_all("sedekah");
        }
        if may_replace(d, &uid, "pkat", pkat.is_empty(), pke) {
            d.pkat = pkat;
        } else {
            d.mark_all("pkat");
        }
        if may_replace(d, &uid, "pelanggan", pelanggan.is_empty(), pe) {
            d.pelanggan = pelanggan;
        } else {
            d.mark_all("pelanggan");
        }
        if may_replace(d, &uid, "wallet", wallet.is_none(), we) {
            d.wallet = wallet.unwrap_or(Value::Null);
        } else {
            d.mark("wallet/current".into());
        }
        let server_trips = trips.as_ref().and_then(Value::as_array).cloned().unwrap_or_default();
        if may_replace(d, &uid, "trips", server_trips.is_empty(), te) {
            d.trips = server_trips;
        } else {
            d.mark("wallet/history".into());
        }
    })?;
    spawn_flush(store);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fs_roundtrip() {
        let v = json!({"a": 5, "b": "x", "c": true, "d": [{"amount": 10, "note": "n", "at": 3}], "e": null});
        assert_eq!(from_fs(&to_fs(&v)), v);
        assert_eq!(to_fs(&json!(7)), json!({"integerValue": "7"}));
    }

    #[test]
    fn debt_pays_is_text_in_cloud_and_array_locally() {
        let item = json!({"id": 9, "name": "Budi", "amount": 100, "pays": [{"amount": 10, "at": 1}]});
        let f = item_fields("debts", &item);
        assert!(f.get("id").is_none());
        assert_eq!(f["pays"]["stringValue"], "[{\"amount\":10,\"at\":1}]");
        let doc = Value::Object(f);
        let back = item_from_doc("debts", "projects/p/databases/(default)/documents/users/u/debts/9", Some(&doc)).unwrap();
        assert_eq!(back["pays"][0]["amount"], 10);
        assert_eq!(back["id"], 9);
        assert_eq!(back["iOwe"], true);
        assert_eq!(back["createdAt"], 9);
    }

    #[test]
    fn friendly_messages() {
        assert_eq!(friendly("EMAIL_EXISTS"), "Email sudah terdaftar. Coba masuk.");
        assert_eq!(friendly("WEAK_PASSWORD : Password should be at least 6 characters"), "Password terlalu lemah.");
        assert_eq!(friendly("INVALID_LOGIN_CREDENTIALS"), "Email atau password salah.");
    }

    #[test]
    fn migration_uploads_local_when_server_empty() {
        let mut d = Data::default();
        assert!(!may_replace(&mut d, "u", "debts", true, false));
        assert!(may_replace(&mut d, "u", "debts", true, false)); // sudah dicek, selanjutnya server yang menang
        assert!(may_replace(&mut d, "u", "goals", false, false));
    }
}
