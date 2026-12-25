/* Pengganti objek `native` (dulu Kotlin @JavascriptInterface). app.js memanggilnya secara sinkron,
   jadi state dipegang di sini (diperbarui seketika) dan disimpan ke Rust di latar belakang lewat invoke.
   Rust (src-tauri) adalah penyimpan data di disk. */
(function () {
  var T = window.__TAURI__ && window.__TAURI__.core;
  var S = { email: null, debts: [], goals: [], cash: [], wallet: null, trips: [], sedekah: [], sedekahMinutes: 1440, pkat: [], pelanggan: [] };
  var cfg = { theme: 'system', wtheme: 'system', lang: 'system' };
  var appName = 'Keuangan';
  var pendingStr = '';

  function inv(cmd, args) { return T ? T.invoke(cmd, args || {}) : Promise.resolve(null); }
  var seq = 0, pending = 0; // seq naik tiap perubahan; pending = perintah simpan yang belum selesai
  function bg(p) {
    seq++; pending++;
    p.catch(function (e) { console.error('Gagal menyimpan ke Rust:', e); }).then(function () { pending--; });
  }
  function desc(k) { return function (a, b) { return (b[k] || 0) - (a[k] || 0); }; }
  function sortAll() {
    S.debts.sort(desc('createdAt'));
    S.goals.sort(desc('createdAt'));
    S.cash.sort(function (a, b) { return (b.at - a.at) || (b.id - a.id); });
    S.sedekah.sort(function (a, b) { return (b.at - a.at) || (b.id - a.id); });
  }
  function out() { return JSON.stringify(S); }
  function put(list, o) {
    for (var i = 0; i < list.length; i++) if (list[i].id === o.id) { list[i] = o; return; }
    list.push(o);
  }
  function del(list, id) { return list.filter(function (x) { return String(x.id) !== String(id); }); }
  function sysTheme() { return window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; }
  function sysLang() {
    var l = (navigator.language || 'en').split('-')[0].toLowerCase();
    return l === 'in' || l === 'id' ? 'id' : (l === 'jv' || l === 'su' || l === 'en' ? l : 'en');
  }
  function themeEff() { return cfg.theme === 'system' ? sysTheme() : cfg.theme; }
  function langEff() { return cfg.lang === 'system' ? sysLang() : cfg.lang; }
  function setCfg(key, v) { cfg[key] = v; bg(inv('set_setting', { key: key, value: v })); if (key === 'theme') applySystemTheme(); }
  /* Status bar dan bilah navigasi Android mengikuti tema (dikerjakan plugin Kotlin). */
  function applySystemTheme() { inv('system_theme', { light: themeEff() === 'light' }).catch(function () {}); }
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: light)');
    var onMq = function () { if (cfg.theme === 'system') applySystemTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
  }

  window.native = {
    appName: function () { return appName; },
    theme: themeEff,
    setTheme: function (t) { setCfg('theme', t === 'light' || t === 'dark' ? t : 'system'); },
    setWidgetTheme: function (t) { setCfg('wtheme', t === 'light' || t === 'dark' ? t : 'system'); },
    setLang: function (l) { setCfg('lang', ['id', 'en', 'jv', 'su'].indexOf(l) >= 0 ? l : 'system'); },
    settings: function () {
      return JSON.stringify({ theme: cfg.theme, themeEff: themeEff(), wtheme: cfg.wtheme, lang: cfg.lang, langEff: langEff() });
    },
    state: out,
    /* Intent dari widget ("tab,add"): dibaca dari Android saat start, diberikan sekali ke app.js. */
    takePending: function () { var p = pendingStr; pendingStr = ''; return p; },

    upsertDebt: function (json) {
      var o = JSON.parse(json);
      o.note = o.note || ''; o.paid = !!o.paid; o.iOwe = o.iOwe !== false;
      o.dueAt = o.dueAt || 0; o.paidAmt = o.paidAmt || 0; o.pays = o.pays || [];
      put(S.debts, o); sortAll(); bg(inv('upsert_debt', { json: o })); return out();
    },
    deleteDebt: function (id) { S.debts = del(S.debts, id); bg(inv('delete_debt', { id: Number(id) })); return out(); },
    upsertGoal: function (json) {
      var o = JSON.parse(json);
      o.history = o.history || []; o.daily = o.daily || 0; o.icon = o.icon || '';
      put(S.goals, o); sortAll(); bg(inv('upsert_goal', { json: o })); return out();
    },
    deleteGoal: function (id) { S.goals = del(S.goals, id); bg(inv('delete_goal', { id: Number(id) })); return out(); },
    upsertCash: function (json) {
      var o = JSON.parse(json); o.note = o.note || '';
      put(S.cash, o); sortAll(); bg(inv('upsert_cash', { json: o })); return out();
    },
    deleteCash: function (id) { S.cash = del(S.cash, id); bg(inv('delete_cash', { id: Number(id) })); return out(); },
    saveWallet: function (json) { S.wallet = JSON.parse(json); bg(inv('save_wallet', { json: S.wallet })); return out(); },
    clearWallet: function () { S.wallet = null; bg(inv('clear_wallet')); return out(); },
    saveTrips: function (json) { S.trips = JSON.parse(json); bg(inv('save_trips', { json: S.trips })); return out(); },

    /* Sedekah: saldo tunai berkurang, tapi tidak masuk riwayat Tunai. Semua catatan dikirim ke cloud; yang lewat jangka waktu hanya disembunyikan. */
    addSedekah: function (json) {
      var o = JSON.parse(json); o.note = o.note || '';
      put(S.sedekah, o); sortAll();
      bg(inv('add_sedekah', { json: o })); return out();
    },
    /* Pelanggan: kategori (pkat) dan datanya (pelanggan, cat = id kategori). Hapus kategori ikut menghapus datanya. */
    upsertKategori: function (json) {
      var o = JSON.parse(json); o.name = (o.name || '').trim();
      put(S.pkat, o); bg(inv('upsert_kategori', { json: o })); return out();
    },
    deleteKategori: function (id) {
      S.pkat = del(S.pkat, id);
      S.pelanggan = S.pelanggan.filter(function (x) { return String(x.cat) !== String(id); });
      bg(inv('delete_kategori', { id: Number(id) })); return out();
    },
    upsertPelanggan: function (json) {
      var o = JSON.parse(json); o.name = o.name || ''; o.value = o.value || ''; o.note = o.note || '';
      put(S.pelanggan, o); bg(inv('upsert_pelanggan', { json: o })); return out();
    },
    deletePelanggan: function (id) { S.pelanggan = del(S.pelanggan, id); bg(inv('delete_pelanggan', { id: Number(id) })); return out(); },
    setSedekahMinutes: function (n) { S.sedekahMinutes = n; bg(inv('set_sedekah_minutes', { minutes: n })); return out(); },

    /* PNG/PDF dibuat Rust (exporter.rs); hasilnya berupa Promise "ok:..." (app.js menangani keduanya). */
    exportFile: function (pagesJson, name, mime, mode) {
      if (!T) return 'err:Ekspor hanya tersedia di aplikasi.';
      return inv('export_file', { pages: JSON.parse(pagesJson), name: name, mime: mime, share: mode === 'share' });
    },

    /* Akun dan sinkron Firebase dikerjakan Rust (src-tauri/src/cloud.rs). Tanpa Tauri (pratinjau di browser) masuk dianggap berhasil. */
    login: function (email, pass) { account('login', email, pass); },
    register: function (email, pass) { account('register', email, pass); },
    reset: function (email) {
      inv('reset', { email: email }).then(function (m) {
        window.onAuth && window.onAuth('reset', true, m || 'Link reset password dikirim ke ' + email + '.');
      }).catch(function (e) { window.onAuth && window.onAuth('reset', false, String(e)); });
    },
    sync: function () { doPull(true); },
    logout: function () {
      S = { email: null, debts: [], goals: [], cash: [], wallet: null, trips: [], sedekah: [], sedekahMinutes: S.sedekahMinutes, pkat: [], pelanggan: [] };
      bg(inv('logout'));
    }
  };

  function account(kind, email, pass) {
    inv(kind, { email: email, pass: pass }).then(function () {
      S.email = email;
      window.onAuth && window.onAuth(kind, true, '');
      doPull(false);
    }).catch(function (e) {
      window.onAuth && window.onAuth(kind, false, String(e));
    });
  }

  /* Ambil data terbaru dari cloud. Hasilnya dibuang bila sementara itu ada perubahan lokal yang belum selesai disimpan. */
  function doPull(manual) {
    if (!T) { if (manual && window.onSync) window.onSync(true); return Promise.resolve(); }
    var s0 = seq;
    return inv('pull').then(function (st) {
      if (st && S.email && s0 === seq && pending === 0) {
        st.email = st.email || S.email;
        var before = out();
        S = st; sortAll();
        if (out() !== before && window.onState) window.onState(S);
      }
      if (manual && window.onSync) window.onSync(true);
    }).catch(function (e) {
      console.error('Sinkron gagal:', e);
      if (manual && window.onSync) window.onSync(false);
    });
  }
  setInterval(function () { if (S.email && !document.hidden) doPull(false); }, 30000);
  document.addEventListener('visibilitychange', function () { if (S.email && !document.hidden) doPull(false); });

  /* Tombol kembali Android ditangani NativePlugin.kt (memanggil window.handleBack). */

  /* Jarak aman status bar / bilah gestur: layout memakai --sat dan --sab (lihat index.html). */
  function applyInsets() {
    inv('insets').then(function (r) {
      if (!r || typeof r.top !== 'number') return;
      var st = document.documentElement.style;
      st.setProperty('--sat', r.top + 'px');
      st.setProperty('--sab', r.bottom + 'px');
    }).catch(function () {});
  }
  window.addEventListener('resize', applyInsets);
  window.addEventListener('orientationchange', applyInsets);

  window.nativeReady = Promise.all([inv('state'), inv('settings'), inv('app_name'), inv('take_pending').catch(function () { return ''; })]).then(function (r) {
    if (r[0]) S = r[0];
    S.sedekah = S.sedekah || []; S.sedekahMinutes = S.sedekahMinutes || 1440;
    S.pkat = S.pkat || []; S.pelanggan = S.pelanggan || [];
    if (r[1]) cfg = { theme: r[1].theme || 'system', wtheme: r[1].wtheme || 'system', lang: r[1].lang || 'system' };
    if (r[2]) appName = r[2];
    if (typeof r[3] === 'string') pendingStr = r[3];
    sortAll();
    applySystemTheme();
    applyInsets();
    setTimeout(applyInsets, 500); // setelah tata letak awal selesai
    if (S.email) setTimeout(function () { doPull(false); }, 800);
  }).catch(function (e) { console.error('Gagal memuat data awal:', e); });
})();
