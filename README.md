# Keuangan

Aplikasi Android (Kotlin, minSdk 26, targetSdk 34) untuk mencatat hutang, piutang, tabungan, dan uang tunai, dengan empat widget layar utama yang terpisah. Tampilannya dibuat dengan HTML (Tailwind CSS + Font Awesome) di dalam WebView; data, login, dan widget tetap Kotlin. Tema hitam pekat dengan aksen biru. Data disimpan di Firebase (login email + password) dan tetap bisa dipakai saat offline.

## Fitur

**Hutang Piutang**
- Dua jenis catatan: **Hutang** (saya berhutang, nominal merah) dan **Piutang** (orang berhutang ke saya, nominal hijau), dengan nama, jumlah, catatan.
- Catatan **dikelompokkan per nama orang** (huruf besar/kecil dan spasi ekstra diabaikan). Tiap kelompok menampilkan total hutang dan piutang yang belum lunas, bisa dilipat, dan yang paling dekat jatuh tempo ada di atas.
- **Catat otomatis ke uang tunai** (pilihan, bisa dimatikan). Saklar nyala secara bawaan, kecuali saat membuat piutang baru (meminjamkan uang) yang bawaannya mati:
  - Saat **menandai lunas**: hutang lunas mengurangi tunai ("Bayar hutang ke Budi"), piutang lunas menambah tunai ("Terima piutang dari Siti").
  - Saat **membuat catatan baru**: hutang baru menambah tunai ("Pinjam dari Budi"), piutang baru mengurangi tunai ("Pinjamkan ke Siti").
  - Ditolak bila saldo tunai tidak cukup. Membatalkan status lunas atau menghapus catatan tidak membalik catatan tunai yang sudah dibuat.
- **Janji dibayar kapan** (opsional) per catatan, dengan penanda "N hari lagi", "Hari ini", atau "Terlambat N hari".
- Ringkasan total belum lunas, filter Semua / Hutang / Piutang, tandai lunas, ubah, hapus.

**Tabungan**
- Banyak tujuan tabungan sekaligus (mis. Liburan, Dana darurat, Motor), masing-masing dengan target dan logo pilihan sendiri (24 ikon: pesawat, rumah, mobil, motor, HP, cincin, dan lainnya).
- Menu tiap tujuan: **Lihat**, **Ubah**, **Hapus**. Setor dan tarik dilakukan dari kalender di **Lihat** (tombol "Setor / Tarik" untuk hari yang dipilih, termasuk tanggal yang sudah lewat), dan riwayat setoran per tujuan (setiap entri riwayat bisa diubah atau dihapus kalau salah ketik), bilah progres dengan persentase, dan penanda saat target tercapai. Riwayat punya dua tampilan: **Daftar** dan **Kalender** (per bulan, pekan mulai Ahad, hari yang ada catatannya menampilkan total harian, ketuk hari untuk melihat entrinya; blok biru penanda hari bergeser ke tanggal yang diketuk tanpa memutar ulang animasi masuk kalender).
- Saklar **uang tunai** (nyala secara bawaan): setor mengurangi uang tunai, tarik menambahnya, dan setoran awal tujuan baru juga diambil dari tunai. Riwayat tunai dicatat otomatis (mis. "Setor ke tabungan Liburan"). Ditolak bila saldo tunai tidak cukup; matikan saklar bila uangnya bukan dari tunai. Mengubah atau menghapus entri riwayat tabungan tidak membalik catatan tunai.
- Rencana menabung per hari untuk tiap tujuan (Rp per hari). Dari situ aplikasi menghitung estimasi tanggal tercapai dan berapa hari lagi, tampil di kartu tujuan dan di widget.
- Ringkasan total terkumpul dan total target.

**Tunai**
- Satu saldo uang tunai di luar tabungan, dengan riwayat uang masuk dan keluar.
- Tombol **+** di kanan bawah membuka form catat tunai: isi jumlah dan keterangan, lalu pilih **Uang masuk** (dari mana, mis. gaji) atau **Uang keluar** (wajib isi dipakai untuk apa, mis. makan siang). Pengurangan tidak bisa melebihi saldo.
- Setiap catatan di riwayat bisa diubah (jumlah, keterangan, masuk/keluar) atau dihapus kalau salah ketik. Saldo selalu dihitung dari riwayat.
- Ringkasan **Total tunai** dan **Tunai + dompet** (tunai ditambah sisa uang di Dompet yang sedang dibawa).
- Riwayat (Tunai, Dompet, dan daftar riwayat Tabungan) dikelompokkan per hari dengan judul tanggal; tiap catatan tidak mengulang tanggalnya.

**Dompet (uang bawaan saat bepergian)**
- **Mulai perjalanan:** isi nama (opsional) dan uang yang dibawa. Uang bawaan selalu diambil dari Tunai: **Total tunai berkurang** selama perjalanan, tanpa menulis baris di riwayat Tunai.
- Tombol **+** mencatat **Tambah uang** atau **Pengeluaran**. Pengeluaran tidak bisa melebihi sisa dompet. Catatan bisa diubah atau dihapus.
- **Uang sendiri dan Titipan terpisah:** tab Dompet punya dua tampilan, **Uang sendiri** (uang bawaan, pengeluaran, tambahan) dan **Titipan**. Tombol **+** mengikuti tampilan yang aktif, jadi form uang sendiri tidak bercampur dengan form titipan.
- **Titipan per orang:** tampilan Titipan berisi satu kartu per orang (nama tidak peka huruf besar/kecil) dengan sisanya. Ketuk kartu untuk melihat **riwayat orang itu saja**, lalu **Tambah** titipan lagi dari orang yang sama, **Kembalikan** (boleh sebagian, kapan saja tanpa menunggu pulang), atau ketuk satu catatan untuk mengubah/menghapusnya. Form titipan memakai *Terima titipan* dan *Dipakai beli*; pemakaian tidak bisa melebihi sisa orang itu. Uang titipan bukan uang sendiri: tidak memengaruhi sisa dompet dan tidak masuk ke Tunai.
- **Mode buru-buru:** saklar saat mulai. Nominal uang bawaan tidak dicatat (sisa dompet "Tidak diketahui"), tanpa batas saldo; yang dicatat hanya pengeluaran dan uang yang didapat di jalan, lalu masuk ke Tunai saat pulang.
- **Ekspor PNG atau PDF:** tombol **Ekspor** di tab Dompet (perjalanan aktif), di sheet riwayat tiap orang, dan di detail riwayat perjalanan. Pilih bagian: semua dalam satu perjalanan, uang sendiri saja, atau satu orang yang menitip. Halaman digambar oleh HTML (canvas, latar putih) lalu disimpan oleh `Exporter.kt`: PNG satu gambar panjang, PDF dibagi ke halaman A4 lewat `PdfDocument`. File disimpan ke `Download/Keuangan` (Android 10 ke atas) dan menu bagikan bawaan HP terbuka (WhatsApp, Drive, dll). Memakai `FileProvider` (`${applicationId}.files`, lihat `res/xml/file_paths.xml`).
- **Selesai pulang:** catatan uang sendiri masuk ke riwayat Tunai (awalan "Dompet <nama>: ", tanggal asli), saldo Tunai akhir = saldo awal + uang tambahan - pengeluaran. Catatan titipan tidak ikut. Perjalanan lalu diarsipkan ke **Riwayat perjalanan** dan dompet dikosongkan.
- **Riwayat perjalanan:** tombol di tab Dompet membuka daftar perjalanan yang sudah selesai; ketuk satu untuk melihat ringkasan (periode, uang dibawa, terpakai, sisa, titipan) dan catatannya per hari, dipisah antara uang sendiri dan tiap orang yang menitip. Bisa dihapus dari riwayat tanpa memengaruhi riwayat Tunai.
- Satu perjalanan aktif pada satu waktu. Disimpan di Firestore pada `users/{uid}/wallet/current` (perjalanan aktif) dan `users/{uid}/wallet/history` (satu dokumen berisi array perjalanan selesai, batas dokumen 1 MB) dan ikut sinkron.

**Tema gelap dan terang**
- Tombol matahari/bulan di header (sebelah Sinkron) mengganti tema. Pilihan tersimpan di HP (`SharedPreferences`, lewat `N.theme()` dan `N.setTheme()`), dan warna status bar serta bilah navigasi ikut berganti.
- Semua warna dibaca dari variabel CSS di `web/input.css` (`:root` untuk gelap, `:root.light` untuk terang) dan dipetakan di `web/tailwind.config.js`. Teks utama memakai `text-fg`; permukaan biru/merah selalu bertulisan putih.
- Tombol header (tema, Sinkron, Keluar) hanya berupa ikon di layar HP dan baru bertulisan di lebar `md` (768 px) ke atas.
- Widget layar utama tetap gelap (RemoteViews tidak mengikuti tema aplikasi).
- Hasil ekspor PNG/PDF punya pilihan tema sendiri (Terang/Gelap) di sheet Ekspor; bawaannya mengikuti tema aplikasi.

**Widget (empat widget terpisah, ukuran awal 4x3, pilih sendiri di daftar widget)**
- **Hutang Piutang:** total Hutang (merah) dan Piutang (hijau) berdampingan di atas, lalu 3 orang untuk masing-masing, dipisah sekat. Catatan orang yang sama digabung jadi satu baris, dengan janji bayar terdekat di bawah namanya (merah bila hari ini atau terlambat, biru bila masih ada waktu). Orang dengan jatuh tempo terdekat ada di atas.
- **Tabungan:** total terkumpul dan target, lalu progres 3 tujuan (belum tercapai lebih dulu).
- **Tunai:** saldo tunai dan tunai + dompet berdampingan, lalu 4 catatan terakhir (hijau uang masuk, merah uang keluar).
- **Dompet:** sisa dompet dan terpakai berdampingan, nama perjalanan di judul, lalu 4 catatan terakhir. Tombol + membuka Dompet (mulai perjalanan, atau catat bila sudah berjalan). Kosong bila tidak ada perjalanan.
- Tombol **+** di tiap widget membuka formulir tambah pada tab yang sesuai.

**Tampilan**
- Navigasi bawah berbentuk kapsul (ikon di atas, teks di bawah) yang melayang di atas isi layar, berlatar zinc (Tailwind `zinc-900`, `#18181B`) dengan opasitas 20% dan blur sungguhan (`backdrop-filter`).
- Animasi halus: pil biru di kapsul bergeser antar tab, layar bergeser dan memudar saat pindah tab, kartu daftar muncul berurutan, bilah progres mengalir, angka ringkasan menghitung naik/turun, dan tombol mengecil sedikit saat ditekan.

**Data**
- Tombol **Sinkron** di header (di sebelah Keluar) mengambil data langsung dari server Firestore dan mengganti data di HP. Bila gagal (mis. tidak ada internet) muncul pemberitahuan dan data di HP tidak berubah.
- Tersimpan di Firestore (`users/{uid}/debts`, `users/{uid}/goals`, dan `users/{uid}/cash`), jadi aman walau HP rusak. Cache lokal dipakai untuk widget dan mode offline.

## Tampilan HTML

- Sumber tampilan: `app/src/main/assets/www/index.html` dan `app.js`. Gaya memakai kelas Tailwind dan ikon Font Awesome.
- `tailwind.css` dan folder `fa/` **tidak ada di repo**. Workflow membuatnya saat build (`npm install` Tailwind 3.4 dan Font Awesome 6 Free, lalu menyalin hasilnya ke assets), jadi di APK semuanya sudah terbundel dan jalan tanpa internet.
- Konfigurasi Tailwind (warna, animasi) ada di `web/tailwind.config.js`, CSS tambahan di `web/input.css`. Tulis nama kelas utuh di `app.js` (jangan disambung-sambung) supaya terbaca saat build.
- Build lokal di Android Studio: jalankan dulu perintah yang sama dengan langkah "Siapkan Tailwind dan Font Awesome" di `.github/workflows/build.yml`.
- Kotlin dan HTML bicara lewat objek `native` (`MainActivity.kt`, kelas `Bridge`).

## Setup Firebase (sekali saja)

1. Buka https://console.firebase.google.com lalu **Add project**.
2. Di proyek itu, **Add app > Android**.
   - Package name: sama persis dengan `APPLICATION_ID` di `build.env` (saat ini `id.dstech.keuangan`).
   - SHA-1 tidak perlu diisi.
   - Unduh `google-services.json`.
3. **Build > Authentication > Get started > Sign-in method**, aktifkan **Email/Password**.
4. **Build > Firestore Database > Create database**.
   - Pilih production mode, lokasi `asia-southeast2` (Jakarta).
   - Buka tab **Rules**, tempel isi `firestore.rules`, lalu **Publish**.
5. Di repo GitHub: **Settings > Secrets and variables > Actions > New repository secret**.
   - Name: `GOOGLE_SERVICES_JSON`
   - Secret: tempel seluruh isi file `google-services.json`.

`google-services.json` sengaja tidak ikut di repo (ada di `.gitignore`). Workflow membuatnya dari secret saat build.

## Build lewat GitHub Actions

1. Push seluruh isi proyek ini ke repo GitHub (branch `main`).
2. Buka tab **Actions**, workflow **Build APK** jalan otomatis. Bisa juga dijalankan manual lewat **Run workflow**.
3. Unduh APK dari bagian **Artifacts** pada halaman run.
4. Push tag berawalan `v` (contoh `v1.0`) untuk membuat **Release** otomatis berisi APK.

APK yang dihasilkan adalah versi debug (bisa langsung dipasang di HP). Untuk rilis yang ditandatangani, tambahkan keystore lewat GitHub Secrets.

## Konfigurasi (`build.env`)

```
APP_NAME=Keuangan
APPLICATION_ID=id.dstech.keuangan
VERSION_NAME=1.0
VERSION_CODE=1
LOGO_FOREGROUND=logo/logo_foreground.png
ICON_BACKGROUND=#000000
MIN_SDK=26
TARGET_SDK=34
JAVA_VERSION=17
GRADLE_VERSION=8.7
ANDROID_PLATFORM=34
BUILD_TOOLS_VERSION=34.0.0
```

`APP_NAME` dipakai sebagai nama aplikasi di launcher, judul layar, dan nama file APK (`<APP_NAME>-<versi>.apk`, spasi otomatis jadi `_`). File ini dibaca oleh workflow (JDK, Gradle, SDK) dan Gradle (ID aplikasi, versi). Untuk rilis baru, naikkan `VERSION_CODE` dan `VERSION_NAME`.

## Tanda tangan rilis (keystore)

Tanpa keystore, workflow membuat APK **debug**. Dengan keystore, workflow membuat APK **rilis** yang ditandatangani kuncimu sendiri.

Pengaturannya ada di `build.env`:

```
KEYSTORE_PASSWORD=keuangan26
KEY_ALIAS=keuangan26
KEY_PASSWORD=keuangan26
```

File keystore selalu bernama `keystore.jks` di root proyek (tidak perlu diatur di `build.env`) dan **tidak ikut di repo** (sudah ada di `.gitignore`). Isinya disimpan di satu GitHub Secret:

| Secret | Isi |
|---|---|
| `KEYSTORE_BASE64` | isi file `keystore.jks` yang di-base64-kan (satu baris) |

Pasang lewat Settings > Secrets and variables > Actions > New repository secret. Saat build, workflow membuat kembali `keystore.jks` dari secret itu.

Karena `build.env` ikut di repo (dan bisa dibaca siapa saja bila repo public), keamanan tanda tanganmu bergantung pada file `.jks` yang tetap rahasia. Selama file itu tidak bocor, kata sandi di `build.env` tidak cukup untuk menandatangani APK atas namamu. Kalau file `.jks` pernah ikut ter-commit, anggap kuncinya bocor dan buat yang baru.

Membuat keystore sendiri (alias dan kata sandi harus sama dengan isi `build.env`):

```
keytool -genkeypair -v -storetype JKS -keystore keystore.jks -alias keuangan26 \
  -keyalg RSA -keysize 2048 -validity 10000 -storepass keuangan26 -keypass keuangan26
base64 -w 0 keystore.jks > keystore.jks.base64.txt
```

Isi secret `KEYSTORE_BASE64` dengan isi `keystore.jks.base64.txt`.

Alternatif (hanya untuk repo PRIVATE): simpan isi base64 itu di file `keystore.b64` (root proyek). Secret tetap didahulukan; `keystore.b64` dipakai kalau Secret kosong. Ini membuat kunci tanda tangan ikut di repo.

Catatan:
- **Simpan cadangan `keystore.jks`**: kalau hilang, APK baru tidak bisa memperbarui aplikasi yang sudah terpasang.
- APK debug dan APK rilis memakai tanda tangan berbeda, jadi saat pindah dari salah satunya ke yang lain, aplikasi lama harus dihapus dulu (data di cloud tetap aman).
- Build lokal: taruh `keystore.jks` di root proyek, lalu jalankan Gradle. Nilai di `build.env` terbaca otomatis.

## Logo

Logo berupa dompet biru dengan kancing putih, disimpan sebagai PNG transparan 432x432 di `logo/logo_foreground.png`. Aplikasi memakai satu ikon adaptif (minimal Android 8): lapisan depan dari file itu, latar dari `ICON_BACKGROUND` di `build.env` (default hitam `#000000`). Ganti logo dengan menimpa file PNG tersebut (logo di tengah) atau ubah path-nya di `build.env`.

## Catatan

- Jika build gagal karena pustaka AndroidX meminta `compileSdk` 35, ubah `ANDROID_PLATFORM` menjadi `35` di `build.env`.
- Jika `APPLICATION_ID` diganti, daftarkan ulang app Android di Firebase dan perbarui secret `GOOGLE_SERVICES_JSON`.
- Tombol kembali menutup sheet yang terbuka, lalu kembali ke tab Hutang Piutang, baru keluar aplikasi.
- Widget membaca cache lokal. Perubahan dari perangkat lain muncul di widget setelah aplikasi dibuka.
- Saldo tabungan dihitung dari seluruh riwayat setoran dan penarikan, jadi tidak pernah selisih dengan riwayatnya.

## Struktur

```
build.env                     konfigurasi build
web/                          konfigurasi Tailwind (dipakai saat build)
app/src/main/assets/www/      tampilan HTML (index.html, app.js)
logo/                         logo aplikasi
firestore.rules               aturan keamanan Firestore
.github/workflows/build.yml   workflow build APK
app/src/main/java/id/dstech/keuangan/
  MainActivity.kt             WebView + jembatan Kotlin ke HTML (data, login, sinkron)
  DebtStore.kt, GoalStore.kt, CashStore.kt  cache lokal
  CloudRepo.kt                sinkron Firestore
  DebtWidget.kt, SavingsWidget.kt, MoneyWidget.kt, WalletWidget.kt   empat widget (WalletStore.kt: cache perjalanan Dompet)
```

## Pengaturan (tombol gear di header)
- **Tema aplikasi** dan **Tema widget** (Sistem / Terang / Gelap, bawaan Sistem), dan **Bahasa**: Indonesia, English (US), Basa Jawa, Basa Sunda.
- Bahasa punya pilihan "Sistem" (bawaan; bahasa HP selain id/en/jv/su jatuh ke English).
- Tersimpan di SharedPreferences "ui" (`theme`, `wtheme`, `lang`). Mengubah tema widget atau bahasa langsung menyegarkan 4 widget.
- Terjemahan aplikasi ada di `assets/www/i18n.js` (kamus Indonesia -> en/jv/su, dipakai juga untuk teks ekspor PNG/PDF); teks widget di `Tr.kt`.
- Terjemahan Jawa dan Sunda dibuat dengan bantuan AI, sebaiknya dicek penutur asli. Teks yang tidak ada di kamus tampil dalam bahasa Indonesia.

## Cicilan hutang/piutang
- Menu catatan: **Bayar cicilan** (sebagian, bisa dicatat ke Tunai), **Lunasi sisa**, **Riwayat cicilan**. Catatan memakai `paidAmt` dan `pays` (disimpan di cache, Firestore, dan state); sisa = `amount - paidAmt`, dan ringkasan serta widget menghitung sisa.
- Filter **Sembunyikan yang lunas** di tab Hutang (tersimpan per perangkat).

## Titipan (Dompet)
- Tombol + di tab Titipan hanya untuk menerima titipan (nama, jumlah, catatan). Tombol Catat di kartu penitip dipakai untuk menerima titipan atau membeli (pakai uang dia atau uangku dulu). Dia ganti uang juga ada di form Catat (muncul kalau dia berutang). Kembalikan dan Ubah nama ada di kartu itu.
- **Pakai uangku dulu**: catatan uang sendiri (`loan: true`, `who`) yang mengurangi sisa dompet dan mencatat utang penitip. **Dia ganti uang** mengembalikan uang itu. Sisa utang tampil di kartu penitip dan di layar Selesai pulang.
- **Ubah nama** mengganti nama di semua catatan penitip itu di perjalanan aktif (nama yang sama dengan penitip lain akan digabung).
- Ekspor: simpan ke Download/Keuangan atau bagikan. Android 8-9 meminta izin penyimpanan sekali.
- **Tip** (di form Catat penitip): uang tambahan dari penitip untuk kamu. Tercatat sebagai uang masuk sendiri (`tip: true`), tidak mengurangi titipannya, dan ikut masuk Tunai saat pulang.
- **Tip di Hutang Piutang**: kolom opsional di Bayar cicilan dan Lunasi sisa. Tip tidak mengurangi hutang, tersimpan di riwayat cicilan (`pays[].tip`), dan ditambahkan ke catatan Tunai (hutang: keluar, piutang: masuk).
- **Diterima lewat Tunai/Transfer** (Terima titipan, Tip, Dia ganti uang): entri lewat transfer diberi `tf: true` dan label TF. Entri uang sendiri dengan `tf` tidak menambah sisa dompet dan tidak ikut masuk Tunai saat pulang (bukan uang tunai).
- Di Hutang Piutang, saklar "Catat ke uang tunai" diganti pilihan **Dicatat lewat: Tunai | Transfer** (tambah catatan, bayar cicilan, lunasi sisa). Transfer tidak masuk riwayat Tunai.
- Di Tabungan, saklar uang tunai (tujuan baru dan setor/tarik) juga diganti **Dicatat lewat: Tunai | Transfer**.
- Ekspor per penitip dan satu perjalanan memuat talangan (Pakai uangku dulu), penggantian, dan tip, dengan label di keterangan dan ringkasan "Pakai uang sendiri / Sudah diganti / Masih berutang". Entri transfer diberi "(TF)".
