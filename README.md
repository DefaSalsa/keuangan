# Keuangan (Rust + Tauri)

Versi Rust dari aplikasi Keuangan. Tampilan **sama persis**: `frontend/index.html`, `app.js`, `i18n.js`, dan Tailwind dipakai apa adanya (hanya `index.html` yang memuat `native.js` lebih dulu). Lapisan di bawahnya diganti Rust lewat Tauri v2.

## Struktur
- `frontend/` UI web. `native.js` menggantikan objek `native` dari Kotlin: state dipegang di JS (app.js memanggilnya sinkron) dan disimpan ke Rust di latar belakang.
- `src-tauri/src/store.rs` penyimpanan lokal (`data.json`, tulis atomik) + tes unit. `lib.rs` berisi command Tauri.
- `web/` konfigurasi Tailwind (dibuild di CI). `build.env` identitas, versi, keystore.

## Status per tahap
- Tahap 1-2: kerangka Tauri, command Rust, penyimpanan lokal, pengaturan tema dan bahasa.
- Tahap 3 (ini): login, daftar, reset password, dan sinkron Firestore lewat REST (`src-tauri/src/cloud.rs`), struktur dokumen sama dengan versi Kotlin. Data ditulis ke lokal dulu; perubahan yang belum terkirim dicatat dan dikirim saat online. Pull otomatis tiap 30 detik saat aplikasi terbuka, saat kembali ke aplikasi, dan lewat tombol Sinkron (pengganti listener real-time).
- Tahap 4: ekspor PNG/PDF (`pdf.rs`, `native.rs`); berkas disimpan ke Download/Keuangan atau dibagikan lewat plugin Kotlin.
- Tahap 5 (ini): 4 widget layar utama (Hutang Piutang, Tabungan, Tunai, Dompet) dengan tampilan dan kode Kotlin yang sama seperti sebelumnya (`android/kotlin`, `android/res`). Karena widget tidak bisa memanggil Rust, Rust mengirim salinan data ke `NativePlugin` (`widgets`) setiap data berubah (digabung per 300 ms), lalu widget membacanya dari `Stores.kt`. Ketuk widget membuka tab terkait atau formulir tambah; warna status bar/bilah navigasi dan tombol kembali Android juga ditangani plugin ini.
- Belum teruji: semua kode Android/Kotlin dan jembatan plugin; `onNewIntent` diteruskan Tauri ke plugin (bila tidak, ketuk widget saat aplikasi sudah terbuka hanya membawa aplikasi ke depan).

## Struktur Android
- `android/kotlin/*.kt` dan `android/res/**` disalin CI ke proyek hasil `tauri android init` (`__PKG__` diganti identitas aplikasi). `android/patch_manifest.py` menambah widget, FileProvider, dan izin tulis ke manifest. Warna widget berawalan `kw_` agar tidak bentrok dengan resource bawaan Tauri.

## Firebase
Pakai Secret `GOOGLE_SERVICES_JSON` yang sama dengan proyek lama (isi file google-services.json). Project ID dan kunci API ditanam saat build. Bila kunci API dibatasi ke aplikasi Android, build rilis mengirim package dan SHA-1 keystore otomatis; build debug tidak punya SHA-1 yang terdaftar sehingga bisa ditolak.

## Build
Push ke GitHub; workflow `Build APK (Rust + Tauri)` membuat APK (rilis bertanda tangan bila ada keystore). Tes Rust lokal: `cd src-tauri && cargo test`.
