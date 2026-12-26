/* Keuangan — tampilan HTML (Tailwind + Font Awesome). Data dan login ada di Kotlin lewat objek `native`. */
(function () {
  'use strict';

  var N = window.native;
  var state = { email: null, debts: [], goals: [], cash: [], wallet: null, trips: [] };
  var ui = { tab: 0, filter: 0, enter: true, wtab: 0 };
  var wseg = null;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var EASE = 'cubic-bezier(.2,.8,.2,1)';

  // ------------------------------------------------------------ util

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dots(n) { return String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function rp(n) { return (n < 0 ? '-' : '') + 'Rp ' + dots(n); }
  function dateId(ts) {
    var d = new Date(ts);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  /** Jam transaksi, mis. "14.35". */
  function timeId(ts) {
    var d = new Date(ts);
    return (d.getHours() < 10 ? '0' : '') + d.getHours() + '.' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  }
  /** Judul pemisah per hari, mis. "Sabtu, 28 Nov 2026". */
  function dayTitle(ts) {
    return DAYS_FULL[new Date(ts).getDay()] + ', ' + dateId(ts);
  }
  /** Menyusun baris yang sudah terurut turun menurut waktu, dengan judul tanggal tiap ganti hari. */
  function groupedByDay(rows, atOf, rowHtml) {
    var out = '', last = '';
    rows.forEach(function (r, i) {
      var k = dateId(atOf(r));
      if (k !== last) {
        last = k;
        out += '<p class="' + (i ? 'mt-2 ' : '') + 'pl-1 text-[12px] font-bold text-mute">' + dayTitle(atOf(r)) + '</p>';
      }
      out += rowHtml(r, i);
    });
    return out;
  }
  function num(s) { var d = String(s || '').replace(/\D/g, ''); return d ? parseInt(d, 10) : 0; }
  function sum(a, f) { return a.reduce(function (t, x) { return t + f(x); }, 0); }
  function saved(g) { return sum(g.history, function (h) { return h.amount; }); }
  function pct(g) { return g.target <= 0 ? 0 : Math.max(0, Math.min(100, Math.floor(saved(g) * 100 / g.target))); }
  function reached(g) { return g.target > 0 && saved(g) >= g.target; }
  function eta(g) {
    if (reached(g) || g.daily <= 0) return null;
    var days = Math.ceil((g.target - saved(g)) / g.daily);
    return days + ' hari lagi • ' + dateId(Date.now() + days * 86400000);
  }
  function call(fn) {
    try { var r = fn(); if (typeof r === 'string' && r) { state = JSON.parse(r); } return true; }
    catch (e) { toast('Gagal menyimpan: ' + (e && e.message ? e.message : e), 'err'); return false; }
  }

  // ------------------------------------------------------------ toast, sheet, konfeti

  var layer = $('#layer');
  var sheets = [];

  function toast(msg, kind) {
    var t = document.createElement('div');
    t.className = 'animate-toast-in pointer-events-none absolute left-1/2 top-4 z-50 flex max-w-[86%] items-center gap-2 rounded-full border px-4 py-2.5 text-[13px] font-semibold shadow-xl backdrop-blur ' +
      (kind === 'err' ? 'border-neg/40 bg-neg/20 text-neg' : 'border-brand/40 bg-brand/25 text-fg');
    t.innerHTML = '<i class="fa-solid ' + (kind === 'err' ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i><span>' + esc(msg) + '</span>';
    t.style.top = 'calc(16px + var(--sat, 0px))';
    layer.appendChild(t);
    setTimeout(function () {
      t.style.transition = 'opacity .3s, transform .3s';
      t.style.opacity = '0';
      t.style.transform = 'translate(-50%,-10px)';
      setTimeout(function () { t.remove(); }, 320);
    }, 2400);
  }

  function confetti() {
    var colors = ['#2979FF', '#5C9DFF', '#2ECC71', '#FFFFFF', '#FFD166'];
    for (var i = 0; i < 36; i++) {
      var p = document.createElement('div');
      var size = 6 + Math.random() * 6;
      p.className = 'pointer-events-none absolute left-1/2 top-[55%] z-50';
      p.style.cssText = 'width:' + size + 'px;height:' + size * 0.6 + 'px;background:' + colors[i % colors.length] + ';border-radius:2px';
      layer.appendChild(p);
      var ang = (Math.random() * 140 + 20) * Math.PI / 180;
      var dist = 120 + Math.random() * 190;
      var dx = Math.cos(ang) * dist * (Math.random() < 0.5 ? -1 : 1);
      var dy = -Math.sin(ang) * dist;
      var a = p.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (Math.random() * 540) + 'deg)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + dx * 1.15 + 'px,' + (dy + 240) + 'px) rotate(' + (Math.random() * 900) + 'deg)', opacity: 0 }
      ], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' });
      a.onfinish = (function (el) { return function () { el.remove(); }; })(p);
    }
  }

  /**
   * Sheet dari bawah. buttons: [{label, kind: 'primary'|'ghost'|'danger', fn(sheet) -> false untuk tetap terbuka}]
   */
  function openSheet(title, bodyHtml, buttons, onMount) {
    var wrap = document.createElement('div');
    wrap.className = 'pointer-events-auto absolute inset-0 flex items-end';
    wrap.innerHTML =
      '<div class="bd absolute inset-0 animate-fade-in bg-black/65 backdrop-blur-sm"></div>' +
      '<div class="pn animate-sheet-in relative max-h-[88%] w-full overflow-y-auto rounded-t-[28px] border border-b-0 border-line bg-sheet px-5 pb-5 pt-3 shadow-2xl" style="padding-bottom: calc(20px + var(--sab, 0px))">' +
      '<div class="mx-auto mb-3 h-1 w-10 rounded-full bg-line"></div>' +
      (title ? '<h2 class="mb-3 text-[18px] font-bold">' + esc(title) + '</h2>' : '') +
      '<div class="body">' + bodyHtml + '</div>' +
      '<div class="ft mt-4 flex gap-3"></div></div>';
    layer.appendChild(wrap);

    var sh = { el: wrap, pn: $('.pn', wrap), body: $('.body', wrap), closed: false };
    sh.close = function (after) {
      if (sh.closed) return;
      sh.closed = true;
      sheets = sheets.filter(function (s) { return s !== sh; });
      var bd = $('.bd', wrap);
      bd.classList.remove('animate-fade-in'); bd.classList.add('animate-fade-out');
      sh.pn.classList.remove('animate-sheet-in'); sh.pn.classList.add('animate-sheet-out');
      var ae = document.activeElement; if (ae && ae.blur) ae.blur();
      setTimeout(function () { wrap.remove(); if (after) after(); }, 220);
    };
    sh.shake = function () {
      sh.pn.classList.remove('animate-shake'); void sh.pn.offsetWidth; sh.pn.classList.add('animate-shake');
    };
    $('.bd', wrap).addEventListener('click', function () { sh.close(); });

    var ft = $('.ft', wrap);
    (buttons || []).forEach(function (b) {
      var btn = document.createElement('button');
      var cls = b.kind === 'primary' ? 'bg-brand text-white'
        : b.kind === 'danger' ? 'bg-neg text-white shadow-lg shadow-neg/30'
          : 'border border-line text-note';
      btn.className = 'press flex-1 rounded-2xl py-3.5 text-[15px] font-bold ' + cls;
      btn.textContent = b.label;
      btn.addEventListener('click', function () {
        var r = b.fn ? b.fn(sh) : undefined;
        if (r !== false && b.keep !== true) sh.close();
      });
      ft.appendChild(btn);
    });
    if (!buttons || !buttons.length) ft.remove();

    sheets.push(sh);
    if (onMount) onMount(sh);
    return sh;
  }

  /** Daftar pilihan (ubah, hapus, dst.). Pilihan dijalankan setelah sheet menutup. */
  function optionsSheet(title, subtitle, opts) {
    opts = opts.filter(function (o) { return !o.hide; });
    var html = (subtitle ? '<p class="-mt-2 mb-3 text-[13px] text-mute">' + esc(subtitle) + '</p>' : '') +
      '<div class="flex flex-col gap-2">' + opts.map(function (o, i) {
        return '<button data-i="' + i + '" class="press flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 text-left text-[15px] font-semibold ' + (o.danger ? 'text-neg' : 'text-fg') + '">' +
          '<i class="fa-solid ' + o.icon + ' w-5 text-center ' + (o.danger ? 'text-neg' : 'text-brandlt') + '"></i>' + esc(o.label) + '</button>';
      }).join('') + '</div>';
    openSheet(title, html, [], function (sh) {
      $$('button[data-i]', sh.el).forEach(function (b) {
        b.addEventListener('click', function () {
          var o = opts[+b.getAttribute('data-i')];
          sh.close(function () { o.fn(); });
        });
      });
    });
  }

  function confirmSheet(title, msg, okLabel, onOk) {
    openSheet(title, '<p class="text-[14px] leading-relaxed text-note">' + esc(msg) + '</p>', [
      { label: 'Batal', kind: 'ghost' },
      { label: okLabel, kind: 'danger', fn: function () { onOk(); } }
    ]);
  }

  // ------------------------------------------------------------ komponen formulir

  function fieldHtml(id, icon, placeholder, opts) {
    opts = opts || {};
    return '<div class="mb-3"><div class="relative">' +
      '<i class="fa-solid ' + icon + ' pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[14px] text-mute"></i>' +
      '<input id="' + id + '" class="field" placeholder="' + esc(placeholder) + '"' +
      (opts.money ? ' inputmode="numeric" autocomplete="off"' : ' autocomplete="off"') +
      (opts.type ? ' type="' + opts.type + '"' : '') + '>' +
      '</div><p id="' + id + '_e" class="mt-1 hidden pl-1 text-[12px] font-semibold text-neg"></p></div>';
  }

  function segHtml(id, a, b, colorA, colorB) {
    return '<div id="' + id + '" class="relative mb-3 flex rounded-2xl border border-line bg-surface p-1" data-v="0">' +
      '<div class="sg absolute bottom-1 left-1 top-1 w-[calc((100%-8px)/2)] rounded-xl transition-all duration-300" style="background:' + colorA + '"></div>' +
      '<button type="button" data-n="0" class="press relative z-10 flex-1 rounded-xl py-2.5 text-[14px] font-bold text-white">' + a + '</button>' +
      '<button type="button" data-n="1" class="press relative z-10 flex-1 rounded-xl py-2.5 text-[14px] font-bold text-mute transition-colors duration-300">' + b + '</button>' +
      '<span class="hidden" data-ca="' + colorA + '" data-cb="' + colorB + '"></span></div>';
  }

  function segInit(root, id, onChange) {
    var el = $('#' + id, root);
    var meta = $('span', el);
    var pill = $('.sg', el);
    var btns = $$('button', el);
    function set(v) {
      el.setAttribute('data-v', v);
      pill.style.transform = v === 1 ? 'translateX(100%)' : 'translateX(0)';
      pill.style.background = v === 1 ? meta.getAttribute('data-cb') : meta.getAttribute('data-ca');
      btns[0].classList.toggle('text-white', v === 0); btns[0].classList.toggle('text-mute', v !== 0);
      btns[1].classList.toggle('text-white', v === 1); btns[1].classList.toggle('text-mute', v !== 1);
      if (onChange) onChange(v);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(+b.getAttribute('data-n')); }); });
    return { get: function () { return +el.getAttribute('data-v'); }, set: set };
  }

  function moneyBind(inp) {
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, '').slice(0, 13);
      inp.value = d ? dots(parseInt(d, 10)) : '';
    });
  }

  function fieldErr(sh, id, msg) {
    var e = $('#' + id + '_e', sh.el);
    e.textContent = msg; e.classList.remove('hidden');
    sh.shake();
    var i = $('#' + id, sh.el); if (i) i.focus();
    return false;
  }
  function clearErr(sh) { $$('p[id$=_e]', sh.el).forEach(function (p) { p.classList.add('hidden'); }); }
  function val(sh, id) { return $('#' + id, sh.el).value; }

  // ------------------------------------------------------------ angka & bilah yang mengalir

  function countTo(node, to) {
    var from = typeof node._v === 'number' ? node._v : 0;
    node._v = to;
    if (node._raf) cancelAnimationFrame(node._raf);
    if (from === to) { node.textContent = rp(to); return; }
    var t0 = performance.now(), dur = 450;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      node.textContent = rp(Math.round(from + (to - from) * e));
      if (k < 1) node._raf = requestAnimationFrame(step);
    })(t0);
  }

  var lastPct = {};
  function flowBars(root) {
    $$('[data-bar]', root).forEach(function (b) {
      var id = b.getAttribute('data-bar'), to = +b.getAttribute('data-to');
      var from = lastPct[id] == null ? 0 : lastPct[id];
      lastPct[id] = to;
      b.style.width = from + '%';
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          b.style.transition = 'width .9s ' + EASE;
          b.style.width = to + '%';
        });
      });
    });
  }

  /** Kartu muncul berurutan, hanya saat layar baru ditampilkan (bukan tiap data berubah). */
  function stagger(el) {
    if (!ui.enter) return;
    $$(':scope > *', el).forEach(function (c, i) {
      c.classList.add('animate-fade-up');
      c.style.animationDelay = Math.min(i, 6) * 35 + 'ms';
    });
  }

  function summaryCard(label, id, valueCls, icon, i) {
    return '<div class="card flex-1 animate-fade-up px-3.5 py-3" style="animation-delay:' + (i * 40) + 'ms">' +
      '<p class="flex items-center gap-1.5 text-[12px] text-mute"><i class="fa-solid ' + icon + ' text-[11px]"></i>' + label + '</p>' +
      '<p id="' + id + '" class="mt-1 text-[18px] font-bold ' + valueCls + '">Rp 0</p></div>';
  }

  function emptyHtml(icon, text) {
    return '<div class="animate-fade-up flex flex-col items-center gap-3 px-6 py-14 text-center text-mute">' +
      '<div class="flex h-16 w-16 items-center justify-center rounded-full border border-line bg-surface text-[24px] text-brandlt"><i class="fa-solid ' + icon + '"></i></div>' +
      '<p class="text-[14px] leading-relaxed">' + text + '</p></div>';
  }

  // ------------------------------------------------------------ rangka tiap tab

  var S = [$('#s0'), $('#s1'), $('#s2'), $('#s3'), $('#s4'), $('#s5')];

  function buildScreens() {
    S[0].innerHTML =
      '<div class="flex gap-3 pt-1">' + summaryCard('Hutang', 'd_owe', 'text-neg', 'fa-arrow-up-right-from-square', 0) + summaryCard('Piutang', 'd_owed', 'text-pos', 'fa-hand-holding-dollar', 1) + '</div>' +
      '<div id="d_filter" class="relative mt-4 flex rounded-2xl border border-line bg-surface p-1">' +
      '<div id="d_fp" class="absolute bottom-1 left-1 top-1 w-[calc((100%-8px)/3)] rounded-xl bg-brand transition-transform duration-300" style="transition-timing-function:cubic-bezier(.3,1.25,.45,1)"></div>' +
      ['Semua', 'Hutang', 'Piutang'].map(function (t, i) {
        return '<button data-f="' + i + '" class="press relative z-10 flex-1 rounded-xl py-2 text-[13px] font-bold transition-colors duration-300">' + t + '</button>';
      }).join('') + '</div>' +
      '<button id="d_hide" class="press mt-3 flex items-center gap-2 rounded-xl px-1 py-1 text-[13px] font-semibold text-mute"><i class="fa-regular fa-square"></i><span>Sembunyikan yang lunas</span></button>' +
      '<div id="d_list" class="mt-1 flex flex-col gap-2.5"></div>';

    S[1].innerHTML =
      '<div class="flex gap-3 pt-1">' + summaryCard('Terkumpul', 'g_saved', 'text-fg', 'fa-sack-dollar', 0) + summaryCard('Target', 'g_target', 'text-fg', 'fa-bullseye', 1) + '</div>' +
      '<div id="g_list" class="mt-4 flex flex-col gap-2.5"></div>';

    S[2].innerHTML =
      '<div class="flex gap-3 pt-1">' + summaryCard('Total tunai', 'c_total', 'text-fg', 'fa-money-bill-wave', 0) + summaryCard('Tunai + dompet', 'c_all', 'text-fg', 'fa-layer-group', 1) + '</div>' +
      '<p class="mb-2 mt-5 flex items-center gap-2 text-[13px] font-bold text-mute"><i class="fa-solid fa-clock-rotate-left"></i>Riwayat</p>' +
      '<div id="c_list" class="flex flex-col gap-2.5"></div>';

    S[4].innerHTML =
      '<div class=\"flex gap-3 pt-1\">' + summaryCard('Total sedekah', 'sd_total', 'text-fg', 'fa-hand-holding-heart', 0) + summaryCard('Dalam daftar', 'sd_count', 'text-fg', 'fa-list', 1) + '</div>' +
      '<div class=\"mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3\"><p id=\"sd_days_txt\" class=\"text-[13px] text-mute\"></p>' +
      '<button id=\"sd_set\" class=\"press shrink-0 rounded-full border border-brand/50 bg-brand/10 px-3 py-1 text-[12px] font-bold text-brandlt\">Ubah</button></div>' +
      '<div id=\"sd_list\" class=\"mt-4 flex flex-col gap-2.5\"></div>';

    S[5].innerHTML =
      '<div id=\"p_head\" class=\"pt-1\"></div>' + '<div class="mt-4">' + fieldHtml('p_q', 'fa-magnifying-glass', 'Cari nama, nomor, atau catatan') + '</div>' +
      '<div id=\"p_list\" class=\"mt-2 flex flex-col gap-2.5\"></div>';

    S[3].innerHTML =
      '<div class="flex gap-3 pt-1">' + summaryCard('Sisa dompet', 'w_total', 'text-fg', 'fa-suitcase-rolling', 0) + summaryCard('Terpakai', 'w_spent', 'text-neg', 'fa-bag-shopping', 1) + '</div>' +
      '<div id="w_mode_box" class="mt-4 hidden">' + segHtml('w_mode', '<i class="fa-solid fa-wallet mr-1.5"></i>Uang sendiri', '<i class="fa-solid fa-hand-holding-hand mr-1.5"></i>Titipan', '#2979FF', '#2979FF') + '</div>' +
      '<div id="w_head" class="mt-1"></div>' +
      '<div id="w_list" class="mt-3 flex flex-col gap-2.5"></div>';

    $('#d_hide').addEventListener('click', function () {
      ui.hidePaid = !ui.hidePaid;
      try { localStorage.setItem('hidePaid', ui.hidePaid ? '1' : '0'); } catch (e) { /* abaikan */ }
      ui.enter = true; renderDebts(); settle();
    });
    $$('#d_filter button').forEach(function (b) {
      b.addEventListener('click', function () { ui.filter = +b.getAttribute('data-f'); ui.enter = true; renderDebts(); settle(); });
    });
    $('#d_list').addEventListener('click', function (e) {
      var g = e.target.closest('[data-g]'); if (g) { toggleGroup(g); return; }
      var c = e.target.closest('[data-id]'); if (c) debtOptions(+c.getAttribute('data-id'));
    });
    $('#g_list').addEventListener('click', function (e) { var c = e.target.closest('[data-id]'); if (c) goalOptions(+c.getAttribute('data-id')); });
    $('#c_list').addEventListener('click', function (e) { var c = e.target.closest('[data-id]'); if (c) cashOptions(+c.getAttribute('data-id')); });
    $('#sd_set').addEventListener('click', sedekahSettings);
    $('#p_q').addEventListener('input', function (e) { ui.pq = e.target.value; renderPelanggan(); });
    $('#p_head').addEventListener('click', function (e) {
      if (e.target.closest('#p_back')) { ui.pcat = null; ui.pq = ''; $('#p_q').value = ''; pelGo(-1); return; }
      if (e.target.closest('#p_cmenu')) categoryOptions(ui.pcat);
    });
    $('#p_list').addEventListener('click', function (e) {
      var k = e.target.closest('[data-kopt]'); if (k) { categoryOptions(+k.getAttribute('data-kopt')); return; }
      var c = e.target.closest('[data-cat]'); if (c) { ui.pcat = +c.getAttribute('data-cat'); ui.pq = ''; $('#p_q').value = ''; pelGo(1); return; }
      var cp = e.target.closest('[data-copy]'); if (cp) { copyNumber(+cp.getAttribute('data-copy')); return; }
      var p = e.target.closest('[data-pid]'); if (p) pelOptions(+p.getAttribute('data-pid'));
    });
    wseg = segInit(S[3], 'w_mode', function (v) { ui.wtab = v; ui.enter = true; renderWallet(); settle(); });
    $('#w_list').addEventListener('click', function (e) {
      var pc = e.target.closest('[data-p]');
      if (pc) {
        var pp = titMap(wal() ? wal().entries : [])[+pc.getAttribute('data-p')];
        if (pp) personSheet(pp.name);
        return;
      }
      var c = e.target.closest('[data-id]'); if (c) walletOptions(+c.getAttribute('data-id'));
    });
    $('#w_head').addEventListener('click', function (e) {
      if (e.target.closest('[data-export]')) { var at = activeTrip(); if (at) exportSheet(at); return; }
      var rb = e.target.closest('[data-ret]');
      if (rb) {
        var pp = titMap(wal() ? wal().entries : []).filter(function (x) { return x.amt > 0; })[+rb.getAttribute('data-ret')];
        if (pp) returnForm(pp);
      } else if (e.target.closest('[data-trips]')) tripsSheet();
      else if (e.target.closest('[data-start]')) tripForm();
      else if (e.target.closest('[data-finish]')) finishSheet();
    });
  }

  function settle() { setTimeout(function () { ui.enter = false; }, 900); }

  // ------------------------------------------------------------ render: hutang piutang

  function startOfDay(ts) { var d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function dueDays(d) { return Math.round((startOfDay(d.dueAt) - startOfDay(Date.now())) / 86400000); }
  function dueChip(d) {
    if (d.paid || !d.dueAt) return null;
    var n = dueDays(d);
    if (n < 0) return { text: 'Terlambat ' + (-n) + ' hari', cls: 'bg-neg/15 text-neg' };
    if (n === 0) return { text: 'Hari ini', cls: 'bg-neg/15 text-neg' };
    return { text: n + ' hari lagi', cls: 'bg-brand/15 text-brandlt' };
  }
  function toInputDate(ts) {
    var d = new Date(ts), m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function fromInputDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : 0;
  }
  function left(d) { return Math.max(0, d.amount - (d.paidAmt || 0)); }
  function gkey(name) { return String(name).trim().toLowerCase().replace(/\s+/g, ' '); }

  ui.collapsed = {};
  try { ui.hidePaid = localStorage.getItem('hidePaid') === '1'; } catch (e) { ui.hidePaid = false; }

  /** Kelompokkan per nama orang (tanpa membedakan huruf besar/kecil). Yang jatuh tempo paling dekat di atas. */
  function groupDebts(list) {
    var map = {}, order = [];
    list.forEach(function (d) {
      var k = gkey(d.name);
      if (!map[k]) { map[k] = { key: k, name: d.name.trim(), items: [] }; order.push(k); }
      map[k].items.push(d);
    });
    var groups = order.map(function (k) {
      var g = map[k];
      var open = g.items.filter(function (d) { return !d.paid; });
      g.owe = sum(open.filter(function (d) { return d.iOwe; }), left);
      g.owed = sum(open.filter(function (d) { return !d.iOwe; }), left);
      g.allPaid = open.length === 0;
      var dues = open.filter(function (d) { return d.dueAt; }).map(function (d) { return startOfDay(d.dueAt); });
      g.nextDue = dues.length ? Math.min.apply(null, dues) : Infinity;
      g.late = open.some(function (d) { return d.dueAt && dueDays(d) < 0; });
      g.items.sort(function (a, b) {
        if (a.paid !== b.paid) return a.paid ? 1 : -1;
        var da = a.dueAt || Infinity, db = b.dueAt || Infinity;
        return da !== db ? da - db : b.createdAt - a.createdAt;
      });
      return g;
    });
    groups.sort(function (a, b) {
      if (a.allPaid !== b.allPaid) return a.allPaid ? 1 : -1;
      if (a.nextDue !== b.nextDue) return a.nextDue < b.nextDue ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return groups;
  }

  function debtRow(d) {
    var col = d.paid ? 'text-mute' : (d.iOwe ? 'text-neg' : 'text-pos');
    var chip = dueChip(d);
    return '<div data-id="' + d.id + '" class="press flex cursor-pointer items-center gap-3 border-t border-line px-4 py-3" style="' + (d.paid ? 'opacity:.6' : '') + '">' +
      '<div class="min-w-0 flex-1">' +
      '<p class="flex items-center gap-2 text-[12px] text-mute"><span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold ' + (d.iOwe ? 'bg-neg/15 text-neg' : 'bg-pos/15 text-pos') + '">' + (d.iOwe ? 'HUTANG' : 'PIUTANG') + '</span>' + dateId(d.createdAt) + ' • ' + timeId(d.createdAt) + '</p>' +
      (d.note ? '<p class="mt-1 truncate text-[13px] text-note' + (d.paid ? ' line-through' : '') + '">' + esc(d.note) + '</p>' : '') +
      (d.dueAt && !d.paid ? '<p class="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-note"><i class="fa-regular fa-calendar-check text-brandlt"></i>Janji bayar ' + dateId(d.dueAt) +
        ' <span class="rounded-md px-1.5 py-0.5 text-[10px] font-bold ' + chip.cls + '">' + chip.text + '</span></p>' : '') +
      (d.paidAmt && !d.paid ? '<div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-brand" style="width:' + Math.min(100, Math.round(d.paidAmt * 100 / d.amount)) + '%"></div></div><p class="mt-1 text-[11px] text-mute">Dicicil ' + rp(d.paidAmt) + ' dari ' + rp(d.amount) + '</p>' : '') +
      '</div><div class="text-right"><p class="text-[15px] font-bold ' + col + '">' + rp(d.paid ? d.amount : left(d)) + '</p>' +
      '<span class="mt-1 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ' + (d.paid ? 'border border-line text-mute' : 'bg-brand text-white') + '">' + (d.paid ? 'LUNAS' : 'BELUM') + '</span></div></div>';
  }

  function renderDebts() {
    var open = state.debts.filter(function (d) { return !d.paid; });
    countTo($('#d_owe'), sum(open.filter(function (d) { return d.iOwe; }), left));
    countTo($('#d_owed'), sum(open.filter(function (d) { return !d.iOwe; }), left));

    var pill = $('#d_fp');
    pill.style.transform = 'translateX(' + ui.filter * 100 + '%)';
    $$('#d_filter button').forEach(function (b, i) {
      b.classList.toggle('text-white', i === ui.filter); b.classList.toggle('text-mute', i !== ui.filter);
    });

    var hb = $('#d_hide');
    $('i', hb).className = ui.hidePaid ? 'fa-solid fa-square-check text-brandlt' : 'fa-regular fa-square';
    var list = state.debts.filter(function (d) { return (ui.filter === 0 || (ui.filter === 1 ? d.iOwe : !d.iOwe)) && !(ui.hidePaid && d.paid); });
    var el = $('#d_list');
    if (!list.length && ui.hidePaid && state.debts.length) {
      el.innerHTML = emptyHtml('fa-circle-check', 'Semua sudah lunas.<br>Matikan "Sembunyikan yang lunas" untuk melihatnya.');
      return;
    }
    if (!list.length) {
      el.innerHTML = emptyHtml('fa-handshake-angle', 'Belum ada catatan.<br>Ketuk <b class="text-brandlt">+</b> untuk menambah hutang atau piutang.');
      return;
    }
    el.innerHTML = groupDebts(list).map(function (g) {
      var closed = !!ui.collapsed[g.key];
      var totals = g.allPaid ? '<p class="text-[12px] font-bold text-mute">Semua lunas</p>' :
        (g.owe ? '<p class="text-[15px] font-bold text-neg">' + rp(g.owe) + '</p>' : '') +
        (g.owed ? '<p class="text-[15px] font-bold text-pos">' + rp(g.owed) + '</p>' : '');
      return '<div class="card overflow-hidden" data-gk="' + esc(g.key) + '">' +
        '<button data-g="' + esc(g.key) + '" class="press flex w-full items-center gap-3 px-4 py-3.5 text-left">' +
        '<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-branddim text-[17px] font-bold">' + esc(g.name.charAt(0).toUpperCase()) + '</div>' +
        '<div class="min-w-0 flex-1"><p class="truncate text-[16px] font-bold">' + esc(g.name) + '</p>' +
        '<p class="mt-0.5 flex items-center gap-1.5 text-[12px] text-mute">' + g.items.length + ' catatan' +
        (g.late ? '<span class="rounded-md bg-neg/15 px-1.5 py-0.5 text-[10px] font-bold text-neg">Terlambat</span>' : '') + '</p></div>' +
        '<div class="text-right">' + totals + '</div>' +
        '<i class="chev fa-solid fa-chevron-down text-[12px] text-mute transition-transform duration-300" style="transform:rotate(' + (closed ? -90 : 0) + 'deg)"></i></button>' +
        '<div class="gb grid transition-[grid-template-rows] duration-300 ' + (closed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]') + '">' +
        '<div class="overflow-hidden">' + g.items.map(debtRow).join('') + '</div></div></div>';
    }).join('');
    stagger(el);
  }

  function toggleGroup(btn) {
    var k = btn.getAttribute('data-g'), card = btn.parentNode;
    var closed = !ui.collapsed[k];
    ui.collapsed[k] = closed;
    var gb = $('.gb', card);
    gb.classList.toggle('grid-rows-[0fr]', closed); gb.classList.toggle('grid-rows-[1fr]', !closed);
    $('.chev', btn).style.transform = 'rotate(' + (closed ? -90 : 0) + 'deg)';
  }

  function debtOptions(id) {
    var d = state.debts.filter(function (x) { return x.id === id; })[0]; if (!d) return;
    optionsSheet(d.name, (d.iOwe ? 'Hutang ' : 'Piutang ') + rp(d.paid ? d.amount : left(d)) + (d.paidAmt && !d.paid ? ' (sisa dari ' + rp(d.amount) + ')' : '') + (d.dueAt && !d.paid ? ' • janji bayar ' + dateId(d.dueAt) : ''), [
      { icon: 'fa-hand-holding-dollar', label: 'Bayar cicilan', hide: d.paid, fn: function () { installSheet(d); } },
      { icon: 'fa-list-check', label: 'Riwayat cicilan', hide: !(d.pays && d.pays.length), fn: function () { paysSheet(d); } },
      { icon: d.paid ? 'fa-rotate-left' : 'fa-circle-check', label: d.paid ? 'Tandai belum lunas' : 'Lunasi sisa', fn: function () {
        if (!d.paid) { paySheet(d); return; }
        var pays = (d.pays || []).slice(), lastp = pays.pop();
        var n = Object.assign({}, d, { paid: false, pays: pays, paidAmt: Math.max(0, (d.paidAmt || 0) - (lastp ? lastp.amount : 0)) });
        if (call(function () { return N.upsertDebt(JSON.stringify(n)); })) { renderDebts(); toast('Ditandai belum lunas'); }
      } },
      { icon: 'fa-pen', label: 'Ubah', fn: function () { debtForm(d); } },
      { icon: 'fa-trash', label: 'Hapus', danger: true, fn: function () {
        confirmSheet('Hapus catatan?', d.name + ' • ' + rp(d.amount), 'Hapus', function () {
          removeCard('#d_list', id, function () { if (call(function () { return N.deleteDebt(String(id)); })) renderDebts(); });
        });
      } }
    ]);
  }

  // ---- catat otomatis ke uang tunai ----

  function toggleHtml(id, title, sub) {
    return '<button type="button" id="' + id + '" data-on="0" class="press mb-3 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left">' +
      '<i class="fa-solid fa-wallet w-5 text-center text-brandlt"></i>' +
      '<div class="min-w-0 flex-1"><p class="text-[14px] font-bold">' + title + '</p><p id="' + id + '_s" class="mt-0.5 text-[12px] leading-snug text-mute">' + sub + '</p></div>' +
      '<span class="tk relative h-6 w-11 shrink-0 rounded-full bg-line transition-colors duration-300"><span class="kn absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-300"></span></span></button>';
  }

  function toggleInit(sh, id, initial, onChange) {
    var b = $('#' + id, sh.el), tk = $('.tk', b), kn = $('.kn', b);
    function set(on) {
      b.setAttribute('data-on', on ? '1' : '0');
      tk.classList.toggle('bg-brand', on); tk.classList.toggle('bg-line', !on);
      kn.classList.toggle('translate-x-5', on);
      if (onChange) onChange(on);
    }
    b.addEventListener('click', function () { set(b.getAttribute('data-on') !== '1'); });
    set(initial);
    return { get: function () { return b.getAttribute('data-on') === '1'; }, set: set, sub: function (t) { $('#' + id + '_s', sh.el).textContent = t; } };
  }

  /** Pilihan Tunai atau Transfer: Tunai = ikut dicatat di riwayat Tunai, Transfer = tidak. */
  function cashViaHtml(id, sub) {
    return '<p class="mb-2 text-[12px] font-semibold text-mute">Dicatat lewat</p>' +
      segHtml(id, '<i class="fa-solid fa-money-bill-wave mr-1.5"></i>Tunai', '<i class="fa-solid fa-building-columns mr-1.5"></i>Transfer', '#2979FF', '#2979FF') +
      '<p id="' + id + '_s" class="-mt-1 mb-3 text-[12px] leading-snug text-mute">' + sub + '</p>' +
      '<p id="' + id + '_e" class="hidden pl-1 text-[12px] font-semibold text-neg"></p>';
  }
  function cashViaInit(sh, id) {
    var base = '', sg;
    function show() { $('#' + id + '_s', sh.el).textContent = sg.get() === 1 ? 'Transfer tidak dicatat di riwayat Tunai.' : base; }
    sg = segInit(sh.el, id, show);
    sg.set(0);
    return { get: function () { return sg.get() === 0; }, set: function (on) { sg.set(on ? 0 : 1); }, sub: function (t) { base = t; show(); } };
  }

  /** Catatan otomatis di riwayat uang tunai. delta > 0 uang masuk, < 0 uang keluar. */
  function logCash(delta, note, at) {
    var now = Date.now();
    var e = { id: now, amount: delta, note: note, at: at || now };
    var ok = call(function () { return N.upsertCash(JSON.stringify(e)); });
    if (ok) renderCash();
    return ok;
  }
  function withNote(text, d) { return d.note ? text + ' • ' + d.note : text; }

  /** Tandai lunas, dengan pilihan mencatat otomatis ke uang tunai. */
  function paySheet(d) {
    var rest = left(d);
    var out = d.iOwe; // melunasi hutang = uang keluar; piutang dibayar = uang masuk
    var html = '<p class="-mt-2 mb-3 text-[13px] text-mute">' + (d.iOwe ? 'Hutang ke ' : 'Piutang dari ') + esc(d.name) + ' • ' + rp(rest) + '</p>' +
      fieldHtml('f_tip', 'fa-gift', out ? 'Tip untuk dia (Rp, opsional)' : 'Tip dari dia (Rp, opsional)', { money: true }) +
      cashViaHtml('f_cash', out ? 'Uang tunai berkurang ' + rp(rest) + ', riwayat dicatat otomatis.' : 'Uang tunai bertambah ' + rp(rest) + ', riwayat dicatat otomatis.');
    var tg;
    openSheet('Lunasi sisa', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Lunasi sisa', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var useCash = tg.get(), tip = num(val(sh, 'f_tip'));
        if (useCash && out && cashTotal() < rest + tip) return fieldErr(sh, 'f_cash', 'Saldo tunai tidak cukup (' + rp(cashTotal()) + '). Pilih Transfer atau tambah tunai dulu.');
        var n = Object.assign({}, d, { paid: true, paidAmt: d.amount, pays: (d.pays || []).concat(rest > 0 || tip > 0 ? [{ amount: rest, tip: tip, at: Date.now() }] : []) });
        if (!call(function () { return N.upsertDebt(JSON.stringify(n)); })) return false;
        renderDebts();
        if (useCash) {
          logCash(out ? -(rest + tip) : rest + tip, withNote((out ? 'Bayar hutang ke ' : 'Terima piutang dari ') + d.name, d) + (tip > 0 ? ' (termasuk tip ' + rp(tip) + ')' : ''));
          toast('Lunas, uang tunai ikut dicatat');
        } else toast('Ditandai lunas');
      } }
    ], function (sh) { moneyBind($('#f_tip', sh.el)); tg = cashViaInit(sh, 'f_cash'); tg.sub(out ? 'Uang tunai berkurang ' + rp(rest) + ', riwayat dicatat otomatis.' : 'Uang tunai bertambah ' + rp(rest) + ', riwayat dicatat otomatis.'); });
  }

  /** Bayar cicilan: sebagian dari sisa hutang/piutang. */
  function installSheet(d) {
    var rest = left(d), out = d.iOwe;
    var html = '<p class="-mt-2 mb-3 text-[13px] text-mute">' + (out ? 'Hutang ke ' : 'Piutang dari ') + esc(d.name) + ' • Sisa ' + rp(rest) + '</p>' +
      fieldHtml('f_amt', 'fa-coins', 'Jumlah cicilan (Rp)', { money: true }) +
      '<div class="mb-3 flex flex-wrap gap-2">' + [['Setengah', Math.round(rest / 2)], ['Lunasi sisa', rest]].map(function (c) {
        return '<button type="button" data-v="' + c[1] + '" class="qk press rounded-xl border border-line px-3 py-1.5 text-[12px] font-bold text-brandlt">' + c[0] + ' • ' + rp(c[1]) + '</button>';
      }).join('') + '</div>' +
      fieldHtml('f_tip', 'fa-gift', out ? 'Tip untuk dia (Rp, opsional)' : 'Tip dari dia (Rp, opsional)', { money: true }) +
      cashViaHtml('f_cash', '');
    var tg;
    openSheet('Bayar cicilan', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Bayar', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var a = num(val(sh, 'f_amt'));
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        if (a > rest) return fieldErr(sh, 'f_amt', 'Melebihi sisa (' + rp(rest) + ')');
        var useCash = tg.get(), tip = num(val(sh, 'f_tip'));
        if (useCash && out && cashTotal() < a + tip) return fieldErr(sh, 'f_cash', 'Saldo tunai tidak cukup (' + rp(cashTotal()) + '). Pilih Transfer atau tambah tunai dulu.');
        var paidAmt = (d.paidAmt || 0) + a;
        var n = Object.assign({}, d, { paidAmt: paidAmt, paid: paidAmt >= d.amount, pays: (d.pays || []).concat([{ amount: a, tip: tip, at: Date.now() }]) });
        if (!call(function () { return N.upsertDebt(JSON.stringify(n)); })) return false;
        renderDebts();
        if (useCash) logCash(out ? -(a + tip) : a + tip, withNote((out ? 'Cicil hutang ke ' : 'Terima cicilan dari ') + d.name, d) + (tip > 0 ? ' (termasuk tip ' + rp(tip) + ')' : ''));
        toast(n.paid ? 'Lunas' : 'Cicilan dicatat');
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el)); moneyBind($('#f_tip', sh.el));
      tg = cashViaInit(sh, 'f_cash');
      tg.sub(out ? 'Uang tunai berkurang sebesar cicilan, riwayat dicatat otomatis.' : 'Uang tunai bertambah sebesar cicilan, riwayat dicatat otomatis.');
      $$('.qk', sh.el).forEach(function (b) {
        b.addEventListener('click', function () { $('#f_amt', sh.el).value = dots(+b.getAttribute('data-v')); });
      });
    });
  }

  function paysSheet(d) {
    var rows = (d.pays || []).slice().reverse().map(function (p) {
      return '<div class="flex items-center justify-between border-t border-line py-2.5 text-[14px]"><span class="text-mute">' + dayTitle(p.at) + ' • ' + timeId(p.at) + '</span><b class="' + (d.iOwe ? 'text-neg' : 'text-pos') + '">' + rp(p.amount) + (p.tip ? ' <span class="text-[11px] font-semibold text-brandlt">+ tip ' + rp(p.tip) + '</span>' : '') + '</b></div>';
    }).join('');
    openSheet('Riwayat cicilan', '<p class="-mt-2 mb-2 text-[13px] text-mute">' + esc(d.name) + ' • Total ' + rp(d.amount) + ' • Sudah dibayar ' + rp(d.paidAmt || 0) + ' • Sisa ' + rp(left(d)) + '</p>' + rows,
      [{ label: 'Tutup', kind: 'primary' }]);
  }

  function debtForm(d) {
    var html = fieldHtml('f_name', 'fa-user', 'Nama orang') + fieldHtml('f_amt', 'fa-coins', 'Jumlah (Rp)', { money: true }) +
      fieldHtml('f_note', 'fa-note-sticky', 'Catatan (opsional)') +
      '<p class="mb-1 pl-1 text-[12px] font-semibold text-mute">Janji dibayar kapan (opsional)</p>' + fieldHtml('f_due', 'fa-calendar-day', '', { type: 'date' }) +
      segHtml('f_type', '<i class="fa-solid fa-arrow-trend-down mr-1.5"></i>Hutang', '<i class="fa-solid fa-arrow-trend-up mr-1.5"></i>Piutang', '#FF5252', '#2ECC71') +
      (d ? '' : cashViaHtml('f_cash', ''));
    var seg, tg;
    openSheet(d ? 'Ubah catatan' : 'Tambah hutang / piutang', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var name = val(sh, 'f_name').trim(), amt = num(val(sh, 'f_amt'));
        if (!name) return fieldErr(sh, 'f_name', 'Isi nama dulu');
        if (amt <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        var now = Date.now();
        var useCash = !d && tg.get(), owes = seg.get() === 0;
        if (useCash && !owes && cashTotal() < amt) return fieldErr(sh, 'f_amt', 'Saldo tunai tidak cukup (' + rp(cashTotal()) + '). Pilih Transfer atau tambah tunai dulu.');
        var n = { id: d ? d.id : now, name: name, amount: amt, note: val(sh, 'f_note').trim(), createdAt: d ? d.createdAt : now, paid: d ? d.paid : false, iOwe: seg.get() === 0, dueAt: fromInputDate(val(sh, 'f_due')), paidAmt: d ? (d.paidAmt || 0) : 0, pays: d ? (d.pays || []) : [] };
        if (d && amt < (d.paidAmt || 0)) return fieldErr(sh, 'f_amt', 'Jumlah kurang dari yang sudah dicicil (' + rp(d.paidAmt) + ')');
        if (d) n.paid = n.paidAmt >= amt;
        if (!call(function () { return N.upsertDebt(JSON.stringify(n)); })) return false;
        ui.enter = false; renderDebts();
        if (useCash) {
          logCash(owes ? amt : -amt, withNote((owes ? 'Pinjam dari ' : 'Pinjamkan ke ') + name, n));
          toast('Catatan ditambah, uang tunai ikut dicatat');
        } else {
          toast(d ? 'Perubahan disimpan' : 'Catatan ditambah');
        }
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el));
      function cashHint(v) {
        if (tg && !d) tg.set(v === 0); // bawaan: nyala untuk hutang baru, mati untuk piutang baru
        if (tg) tg.sub(v === 0 ? 'Saya menerima pinjaman: uang tunai bertambah, riwayat dicatat otomatis.' : 'Saya meminjamkan uang: uang tunai berkurang, riwayat dicatat otomatis.');
      }
      seg = segInit(sh.el, 'f_type', cashHint);
      if (!d) { tg = cashViaInit(sh, 'f_cash'); cashHint(0); }
      if (d) { $('#f_name', sh.el).value = d.name; $('#f_amt', sh.el).value = dots(d.amount); $('#f_note', sh.el).value = d.note; if (d.dueAt) $('#f_due', sh.el).value = toInputDate(d.dueAt); seg.set(d.iOwe ? 0 : 1); }
      else if (ui.filter === 2) seg.set(1);
    });
  }

  // ------------------------------------------------------------ render: tabungan

  function renderGoals() {
    var t = sum(state.goals, saved), tg = sum(state.goals, function (g) { return g.target; });
    countTo($('#g_saved'), t); countTo($('#g_target'), tg);
    var el = $('#g_list');
    var list = state.goals.slice().sort(function (a, b) { return (reached(a) ? 1 : 0) - (reached(b) ? 1 : 0); });
    if (!list.length) { el.innerHTML = emptyHtml('fa-piggy-bank', 'Belum ada tujuan tabungan.<br>Ketuk <b class="text-brandlt">+</b> untuk menambah.'); return; }
    el.innerHTML = list.map(function (g, i) {
      var done = reached(g), p = pct(g), e = eta(g);
      var plan = done ? '' : (e
        ? '<p class="mt-1.5 flex items-center gap-1.5 text-[12px] text-brandlt"><i class="fa-regular fa-calendar-check"></i>' + rp(g.daily) + ' per hari • ' + e + '</p>'
        : '<p class="mt-1.5 text-[12px] text-mute">Atur nominal per hari untuk melihat estimasi</p>');
      return '<div data-id="' + g.id + '" class="card press cursor-pointer px-4 py-3.5" style="border-color:' + (done ? '#2ECC71' : '#1F4FB8') + '">' +
        '<div class="flex items-center gap-3"><div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[17px] ' + (done ? 'bg-pos/15 text-pos' : 'bg-brand/15 text-brandlt') + '"><i class="fa-solid fa-' + esc(g.icon || 'bullseye') + '"></i></div>' +
        '<p class="min-w-0 flex-1 truncate text-[16px] font-bold">' + esc(g.name) + '</p>' +
        '<p class="text-[15px] font-bold ' + (done ? 'text-pos' : 'text-brandlt') + '">' + p + '%</p></div>' +
        '<div class="mt-2.5 h-2 overflow-hidden rounded-full bg-line"><div data-bar="' + g.id + '" data-to="' + p + '" class="h-full rounded-full ' + (done ? 'bg-pos' : 'bg-gradient-to-r from-brand to-brandlt') + '" style="width:0"></div></div>' +
        '<div class="mt-2 flex items-center text-[12px]"><p class="flex-1 text-mute">' + rp(saved(g)) + ' dari ' + rp(g.target) + '</p>' +
        (done ? '<p class="font-bold text-pos">Tercapai</p>' : '<p class="text-note">Kurang ' + rp(g.target - saved(g)) + '</p>') + '</div>' + plan + '</div>';
    }).join('');
    stagger(el);
    flowBars(el);
  }

  function goalById(id) { return state.goals.filter(function (x) { return x.id === id; })[0]; }

  function saveGoal(n, celebrateFrom) {
    if (!call(function () { return N.upsertGoal(JSON.stringify(n)); })) return false;
    renderGoals(); renderCash();
    if (celebrateFrom === false && reached(n)) { confetti(); toast('Target "' + n.name + '" tercapai!'); }
    return true;
  }

  function goalOptions(id) {
    var g = goalById(id); if (!g) return;
    optionsSheet(g.name, rp(saved(g)) + ' dari ' + rp(g.target), [
      { icon: 'fa-eye', label: 'Lihat', fn: function () { historySheet(g.id); } },
      { icon: 'fa-pen', label: 'Ubah', fn: function () { goalForm(g); } },
      { icon: 'fa-trash', label: 'Hapus', danger: true, fn: function () {
        confirmSheet('Hapus tujuan?', g.name + ' • terkumpul ' + rp(saved(g)) + '. Riwayat setoran ikut terhapus.', 'Hapus', function () {
          removeCard('#g_list', id, function () { if (call(function () { return N.deleteGoal(String(id)); })) { renderGoals(); renderCash(); } });
        });
      } }
    ]);
  }

  /** Setor atau tarik untuk satu tanggal (dibuka dari kalender riwayat). Pilihannya seperti uang masuk/keluar di Tunai. */
  function entryAddForm(gid, ts) {
    var g = goalById(gid); if (!g) return;
    var seg, tg;
    var html = '<p class="-mt-2 mb-3 text-[13px] text-mute">' + DAYS_FULL[new Date(ts).getDay()] + ', ' + dateId(ts) + ' • terkumpul ' + rp(saved(g)) + ' dari ' + rp(g.target) + '</p>' +
      fieldHtml('f_amt', 'fa-coins', 'Jumlah (Rp)', { money: true }) + '<div id="f_sug" class="-mt-1 mb-3 flex flex-wrap gap-2 empty:hidden"></div>' + fieldHtml('f_note', 'fa-note-sticky', 'Catatan (opsional)') +
      segHtml('f_type', '<i class="fa-solid fa-circle-plus mr-1.5"></i>Setor', '<i class="fa-solid fa-circle-minus mr-1.5"></i>Tarik', '#2ECC71', '#FF5252') +
      cashViaHtml('f_cash', '');
    function back() { setTimeout(function () { historySheet(gid); }, 240); }
    openSheet('Setor / tarik • ' + g.name, html, [
      { label: 'Batal', kind: 'ghost', fn: function () { back(); } },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var deposit = seg.get() === 0, a = num(val(sh, 'f_amt'));
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        if (!deposit && a > saved(g)) return fieldErr(sh, 'f_amt', 'Melebihi saldo tujuan ini');
        var useCash = tg.get();
        if (useCash && deposit && cashTotal() < a) return fieldErr(sh, 'f_amt', 'Saldo tunai tidak cukup (' + rp(cashTotal()) + '). Pilih Transfer atau tambah tunai dulu.');
        var was = reached(g);
        var n = Object.assign({}, g, { history: g.history.concat([{ amount: deposit ? a : -a, note: val(sh, 'f_note').trim(), at: ts }]) });
        if (!saveGoal(n, was)) return false;
        if (useCash) logCash(deposit ? -a : a, (deposit ? 'Setor ke tabungan ' : 'Tarik dari tabungan ') + g.name, ts);
        if (!reached(n) || was) toast((deposit ? 'Setoran dicatat' : 'Penarikan dicatat') + (useCash ? ', uang tunai ikut dicatat' : ''));
        back();
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el));
      function suggest(v) {
        var list = [];
        if (v === 0) {
          if (g.daily > 0) list.push(['Per hari', g.daily]);
          var left = g.target - saved(g);
          if (left > 0) list.push(['Sisa target', left]);
        } else if (saved(g) > 0) list.push(['Semua saldo', saved(g)]);
        var box = $('#f_sug', sh.el);
        box.innerHTML = list.map(function (x, i) {
          return '<button type="button" data-s="' + i + '" class="press rounded-full border border-brand/50 bg-brand/10 px-3 py-1.5 text-[12px] font-semibold text-brandlt">' + rp(x[1]) + '</button>';
        }).join('');
        $$('button[data-s]', box).forEach(function (b) {
          b.addEventListener('click', function () { $('#f_amt', sh.el).value = dots(list[+b.getAttribute('data-s')][1]); });
        });
      }
      seg = segInit(sh.el, 'f_type', function (v) {
        suggest(v);
        if (!tg) return;
        tg.sub(v === 0 ? 'Uang tunai berkurang sebesar setoran, riwayat dicatat otomatis.' : 'Uang tunai bertambah sebesar penarikan, riwayat dicatat otomatis.');
      });
      tg = cashViaInit(sh, 'f_cash');
      seg.set(0);
    });
  }

  var GOAL_ICONS = ['bullseye', 'piggy-bank', 'plane', 'umbrella-beach', 'house', 'car', 'motorcycle', 'mobile-screen', 'laptop', 'graduation-cap', 'ring', 'baby',
    'gift', 'shield-halved', 'kaaba', 'bag-shopping', 'camera', 'gamepad', 'bicycle', 'briefcase', 'heart-pulse', 'couch', 'shirt', 'utensils'];

  function iconPickerHtml() {
    return '<p class="mb-2 pl-1 text-[12px] font-semibold text-mute">Logo tujuan</p><div id="f_icons" class="mb-3 grid grid-cols-6 gap-2">' +
      GOAL_ICONS.map(function (n) {
        return '<button type="button" data-ic="' + n + '" class="press flex h-11 items-center justify-center rounded-xl border border-line bg-surface text-[17px] text-note transition-colors duration-200"><i class="fa-solid fa-' + n + '"></i></button>';
      }).join('') + '</div>';
  }

  function goalForm(g) {
    var chosen = (g && g.icon) || 'bullseye';
    var html = fieldHtml('f_name', 'fa-flag', 'Nama tujuan (mis. Liburan)') + iconPickerHtml() + fieldHtml('f_target', 'fa-bullseye', 'Target (Rp)', { money: true }) +
      fieldHtml('f_daily', 'fa-calendar-day', 'Nabung per hari (Rp, opsional)', { money: true }) +
      (g ? '' : fieldHtml('f_init', 'fa-coins', 'Setoran awal (Rp, opsional)', { money: true }) +
        cashViaHtml('f_cash', 'Uang tunai berkurang sebesar setoran awal, riwayat dicatat otomatis.'));
    var tg;
    openSheet(g ? 'Ubah tujuan' : 'Tujuan tabungan baru', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var name = val(sh, 'f_name').trim(), target = num(val(sh, 'f_target')), daily = num(val(sh, 'f_daily'));
        if (!name) return fieldErr(sh, 'f_name', 'Isi nama tujuan');
        if (target <= 0) return fieldErr(sh, 'f_target', 'Masukkan target yang valid');
        var now = Date.now(), n;
        if (g) n = Object.assign({}, g, { name: name, target: target, daily: daily, icon: chosen });
        else {
          var init = num(val(sh, 'f_init'));
          if (init > 0 && tg.get() && cashTotal() < init) return fieldErr(sh, 'f_init', 'Saldo tunai tidak cukup (' + rp(cashTotal()) + '). Pilih Transfer atau tambah tunai dulu.');
          n = { id: now, name: name, target: target, createdAt: now, daily: daily, icon: chosen, history: init > 0 ? [{ amount: init, note: 'Setoran awal', at: now }] : [] };
        }
        if (!saveGoal(n, g ? reached(g) : true)) return false;
        var initCash = !g && tg.get() && n.history.length > 0;
        if (initCash) logCash(-n.history[0].amount, 'Setoran awal tabungan ' + n.name);
        toast(g ? 'Perubahan disimpan' : (initCash ? 'Tujuan ditambah, uang tunai ikut dicatat' : 'Tujuan ditambah'));
      } }
    ], function (sh) {
      $$('input[inputmode=numeric]', sh.el).forEach(moneyBind);
      if (!g) { tg = cashViaInit(sh, 'f_cash'); tg.sub('Uang tunai berkurang sebesar setoran awal, riwayat dicatat otomatis.'); }
      function paint() {
        $$('#f_icons button', sh.el).forEach(function (b) {
          var on = b.getAttribute('data-ic') === chosen;
          b.classList.toggle('bg-brand', on); b.classList.toggle('text-white', on); b.classList.toggle('border-brand', on);
          b.classList.toggle('bg-surface', !on); b.classList.toggle('text-note', !on); b.classList.toggle('border-line', !on);
          if (on) b.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
        });
      }
      $$('#f_icons button', sh.el).forEach(function (b) { b.addEventListener('click', function () { chosen = b.getAttribute('data-ic'); paint(); }); });
      paint();
      if (g) { $('#f_name', sh.el).value = g.name; $('#f_target', sh.el).value = dots(g.target); if (g.daily) $('#f_daily', sh.el).value = dots(g.daily); }
    });
  }

  var MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var DAYS_FULL = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  ui.hist = { mode: 'list', y: null, m: null, day: null };

  /** Nominal singkat untuk sel kalender: +300rb, -1,5jt. */
  function shortRp(n) {
    var a = Math.abs(n), t;
    if (a >= 1e6) t = (a / 1e6).toFixed(a % 1e6 ? 1 : 0).replace('.', ',') + 'jt';
    else if (a >= 1e3) t = Math.round(a / 1e3) + 'rb';
    else t = String(a);
    return (n >= 0 ? '+' : '-') + t;
  }

  function entryRows(rows, byDay) {
    function one(r) {
      var inn = r.h.amount >= 0;
      return '<button data-i="' + r.i + '" class="press flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left">' +
        '<div class="min-w-0 flex-1"><p class="truncate text-[14px] font-bold">' + esc(r.h.note || (inn ? 'Setoran' : 'Penarikan')) + '</p><p class="text-[12px] text-mute">' + timeId(r.h.at) + '</p></div>' +
        '<p class="text-[14px] font-bold ' + (inn ? 'text-pos' : 'text-neg') + '">' + (inn ? '+ ' : '- ') + rp(Math.abs(r.h.amount)) + '</p></button>';
    }
    return '<div class="flex flex-col gap-2">' + (byDay ? groupedByDay(rows, function (r) { return r.h.at; }, one) : rows.map(one).join('')) + '</div>';
  }

  function cellHtml(d, sel) {
    var H = ui.hist, C = H.cal, list = C.byDay[d] || [];
    var dIn = sum(list.filter(function (e) { return e.h.amount > 0; }), function (e) { return e.h.amount; });
    var dOut = sum(list.filter(function (e) { return e.h.amount < 0; }), function (e) { return -e.h.amount; });
    var today = C.today === d;
    var cls = sel ? 'border border-transparent text-white' : (list.length ? 'border border-line' : (today ? 'border border-brand' : 'border border-transparent'));
    // Setor dan tarik di hari yang sama ditampilkan terpisah (+ dan -), bukan dijumlahkan.
    var amt = (dIn > 0 ? '<span class="mt-0.5 text-[9px] font-bold ' + (sel ? 'text-pos' : 'text-pos') + '">' + shortRp(dIn) + '</span>' : '') +
      (dOut > 0 ? '<span class="' + (dIn > 0 ? '' : 'mt-0.5 ') + 'text-[9px] font-bold ' + (sel ? 'text-neg' : 'text-neg') + '">' + shortRp(-dOut) + '</span>' : '');
    return '<button data-d="' + d + '" class="press relative z-10 flex h-[52px] flex-col items-center justify-center rounded-xl text-[13px] font-semibold leading-none ' + cls + '"><span>' + d + '</span>' + amt + '</button>';
  }

  /** Bagian bawah kalender: tanggal terpilih, tombol setor/tarik, dan catatannya. */
  function dayHtml() {
    var H = ui.hist, C = H.cal;
    var dayRows = (C.byDay[H.day] || []).slice().sort(function (a, b) { return b.h.at - a.h.at; });
    return '<div class="mb-2 mt-4 flex items-center"><p class="flex-1 text-[13px] font-bold text-mute">' + DAYS_FULL[new Date(H.y, H.m, H.day).getDay()] + ', ' + H.day + ' ' + MONTHS[H.m] + ' ' + H.y + '</p>' +
      '<button data-add class="press flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-[12px] font-bold text-white"><i class="fa-solid fa-plus"></i>Setor / Tarik</button></div>' +
      (dayRows.length ? entryRows(dayRows) + '<p class="mt-3 text-center text-[12px] text-mute">Ketuk entri untuk mengubah atau menghapus</p>'
        : '<p class="py-4 text-center text-[13px] text-mute">Tidak ada catatan di tanggal ini.</p>');
  }

  function calendarHtml(entries) {
    var H = ui.hist, y = H.y, m = H.m, now = new Date();
    var daysIn = new Date(y, m + 1, 0).getDate();
    var lead = new Date(y, m, 1).getDay(); // pekan mulai Ahad (0 = Ahad)
    var byDay = {}, mIn = 0, mOut = 0;
    entries.forEach(function (e) {
      var d = new Date(e.h.at);
      if (d.getFullYear() === y && d.getMonth() === m) {
        (byDay[d.getDate()] = byDay[d.getDate()] || []).push(e);
        if (e.h.amount >= 0) mIn += e.h.amount; else mOut -= e.h.amount;
      }
    });
    H.cal = { byDay: byDay, today: (now.getFullYear() === y && now.getMonth() === m) ? now.getDate() : 0 };
    if (H.day == null || H.day > daysIn) {
      var withData = Object.keys(byDay).map(Number).sort(function (a, b) { return a - b; });
      H.day = H.cal.today || (withData.length ? withData[withData.length - 1] : 1);
    }
    var html = '<div class="mb-3 flex items-center">' +
      '<button data-nav="-1" aria-label="Bulan sebelumnya" class="press flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-[13px] text-note"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<p class="flex-1 text-center text-[16px] font-bold">' + MONTHS_FULL[m] + ' ' + y + '</p>' +
      '<button data-nav="1" aria-label="Bulan berikutnya" class="press flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-[13px] text-note"><i class="fa-solid fa-chevron-right"></i></button></div>' +
      '<div class="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-mute">' +
      ['Ahd', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div id="cal_grid" class="relative grid grid-cols-7 gap-1">' +
      '<div id="cal_sel" class="pointer-events-none absolute left-0 top-0 z-0 rounded-xl bg-brand" style="width:0;height:0"></div>';
    for (var i = 0; i < lead; i++) html += '<span></span>';
    for (var d = 1; d <= daysIn; d++) html += cellHtml(d, d === H.day);
    html += '</div>' +
      '<p class="mt-3 flex items-center justify-center gap-3 text-[12px] font-semibold"><span class="text-pos">Setor ' + rp(mIn) + '</span><span class="text-mute">•</span><span class="text-neg">Tarik ' + rp(mOut) + '</span></p>' +
      '<div id="cal_day">' + dayHtml() + '</div>';
    return html;
  }

  function historySheet(id) {
    var g = goalById(id); if (!g) return;
    var H = ui.hist;
    var entries = g.history.map(function (h, i) { return { h: h, i: i }; });
    if (H.gid !== id) { H.gid = id; H.y = null; H.day = null; } // tujuan lain: mulai dari bulannya sendiri
    if (H.y == null) {
      var last = entries.length ? Math.max.apply(null, entries.map(function (e) { return e.h.at; })) : Date.now();
      var d0 = new Date(last); H.y = d0.getFullYear(); H.m = d0.getMonth(); H.day = null;
    }
    var html = segHtml('h_mode', '<i class="fa-solid fa-list mr-1.5"></i>Daftar', '<i class="fa-regular fa-calendar mr-1.5"></i>Kalender', '#2979FF', '#2979FF') +
      '<div id="h_body"></div>';
    openSheet('Riwayat • ' + g.name, html, [{ label: 'Tutup', kind: 'ghost' }], function (sh) {
      var body = $('#h_body', sh.el);

      function bindEntries(root) {
        $$('button[data-i]', root).forEach(function (b) {
          b.addEventListener('click', function () {
            var i = +b.getAttribute('data-i');
            sh.close(function () { entryOptions(id, i); });
          });
        });
        $$('button[data-add]', root).forEach(function (b) {
          b.addEventListener('click', function () {
            var t = new Date(), at = new Date(H.y, H.m, H.day, t.getHours(), t.getMinutes(), t.getSeconds()).getTime();
            sh.close(function () { entryAddForm(id, at); });
          });
        });
      }

      /** Menaruh blok biru di tanggal terpilih; animate = geser, bukan lompat. */
      function placeSel(animate) {
        var sel = $('#cal_sel', body), cell = $('[data-d="' + H.day + '"]', body);
        if (!sel || !cell) return;
        sel.style.transition = animate ? 'transform .45s cubic-bezier(.3,1.25,.45,1)' : 'none';
        sel.style.width = cell.offsetWidth + 'px';
        sel.style.height = cell.offsetHeight + 'px';
        sel.style.transform = 'translate(' + cell.offsetLeft + 'px,' + cell.offsetTop + 'px)';
      }

      function pickDay(d) {
        if (d === H.day) return;
        var prev = H.day;
        H.day = d;
        // Hanya dua sel yang berubah gayanya, dan bagian bawah diganti tanpa animasi masuk.
        var pc = $('[data-d="' + prev + '"]', body), nc = $('[data-d="' + d + '"]', body);
        if (pc) pc.outerHTML = cellHtml(prev, false);
        if (nc) nc.outerHTML = cellHtml(d, true);
        placeSel(true);
        var dayBox = $('#cal_day', body);
        dayBox.innerHTML = dayHtml();
        bindEntries(dayBox);
        // Hanya bagian bawah yang masuk dengan animasi; kalender di atasnya diam.
        dayBox.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
        $$('button[data-i]', dayBox).forEach(function (b, k) {
          b.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 40 + k * 45, easing: EASE, fill: 'backwards' });
        });
      }

      function draw(dir) {
        if (H.mode === 'cal') body.innerHTML = calendarHtml(entries);
        else {
          var rows = entries.slice().sort(function (a, b) { return b.h.at - a.h.at; });
          body.innerHTML = rows.length ? entryRows(rows, true) + '<p class="mt-3 text-center text-[12px] text-mute">Ketuk entri untuk mengubah atau menghapus</p>'
            : '<p class="py-6 text-center text-[14px] text-mute">Belum ada riwayat.</p>';
        }
        body.animate([{ opacity: 0, transform: 'translateX(' + (dir || 0) * 28 + 'px) translateY(' + (dir ? 0 : 8) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE });
        bindEntries(body);
        $$('button[data-nav]', body).forEach(function (b) {
          b.addEventListener('click', function () {
            var step = +b.getAttribute('data-nav');
            var nd = new Date(H.y, H.m + step, 1);
            H.y = nd.getFullYear(); H.m = nd.getMonth(); H.day = null;
            draw(step);
          });
        });
        var grid = $('#cal_grid', body);
        if (grid) {
          placeSel(false);
          grid.addEventListener('click', function (e) {
            var c = e.target.closest('[data-d]');
            if (c) pickDay(+c.getAttribute('data-d'));
          });
        }
      }

      var seg = segInit(sh.el, 'h_mode', function (v) { H.mode = v === 1 ? 'cal' : 'list'; draw(0); });
      seg.set(H.mode === 'cal' ? 1 : 0);
    });
  }

  function applyHistory(g, hist) {
    var total = sum(hist, function (h) { return h.amount; });
    if (total < 0) { toast('Gagal: saldo tujuan jadi minus', 'err'); return false; }
    return saveGoal(Object.assign({}, g, { history: hist }), true);
  }

  function entryOptions(gid, i) {
    var g = goalById(gid); if (!g || !g.history[i]) return;
    var h = g.history[i];
    optionsSheet(h.note || (h.amount >= 0 ? 'Setoran' : 'Penarikan'), (h.amount >= 0 ? '+ ' : '- ') + rp(Math.abs(h.amount)) + ' • ' + dateId(h.at) + ' ' + timeId(h.at), [
      { icon: 'fa-pen', label: 'Ubah', fn: function () { entryForm(gid, i); } },
      { icon: 'fa-trash', label: 'Hapus', danger: true, fn: function () {
        confirmSheet('Hapus entri?', 'Saldo tujuan menyesuaikan.', 'Hapus', function () {
          var hist = g.history.filter(function (_, k) { return k !== i; });
          if (applyHistory(g, hist)) { toast('Entri dihapus'); setTimeout(function () { historySheet(gid); }, 240); }
        });
      } }
    ]);
  }

  function entryForm(gid, i) {
    var g = goalById(gid), h = g.history[i], seg;
    var html = fieldHtml('f_amt', 'fa-coins', 'Jumlah (Rp)', { money: true }) + fieldHtml('f_note', 'fa-note-sticky', 'Catatan') +
      segHtml('f_type', '<i class="fa-solid fa-circle-plus mr-1.5"></i>Setor', '<i class="fa-solid fa-circle-minus mr-1.5"></i>Tarik', '#2ECC71', '#FF5252');
    openSheet('Ubah entri', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var a = num(val(sh, 'f_amt'));
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        var hist = g.history.slice();
        hist[i] = { amount: seg.get() === 0 ? a : -a, note: val(sh, 'f_note').trim(), at: h.at };
        if (!applyHistory(g, hist)) return false;
        toast('Entri diperbarui'); setTimeout(function () { historySheet(gid); }, 240);
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el)); seg = segInit(sh.el, 'f_type');
      $('#f_amt', sh.el).value = dots(Math.abs(h.amount)); $('#f_note', sh.el).value = h.note; seg.set(h.amount >= 0 ? 0 : 1);
    });
  }

  // ------------------------------------------------------------ render: uang

  /** Uang yang sedang dibawa di Dompet dan diambil dari Tunai: tidak dihitung sebagai Tunai selama perjalanan. */
  function walletLocked() {
    var w = state.wallet;
    if (!w || w.fromCash !== true) return 0;
    var st = w.entries.filter(function (x) { return x.start; })[0];
    return st ? st.amount : 0;
  }
  function sedekahTotal() { return sum(state.sedekah || [], function (e) { return e.amount; }); }
  function cashTotal() { return sum(state.cash, function (e) { return e.amount; }) - walletLocked() - sedekahTotal(); }

  function renderCash() {
    var total = cashTotal();
    countTo($('#c_total'), total); var wq = wal();
    var wAll = (wq && wq.quick) ? bal(wq.entries).own : wTotal(); // mode buru-buru: pengeluaran & pemasukan dompet ikut mengubah total
    countTo($('#c_all'), total + wAll);
    var el = $('#c_list');
    if (!state.cash.length) { el.innerHTML = emptyHtml('fa-wallet', 'Belum ada riwayat tunai.<br>Ketuk <b class="text-brandlt">+</b> untuk mencatat uang masuk atau keluar.'); return; }
    el.innerHTML = groupedByDay(state.cash, function (e) { return e.at; }, function (e) {
      var inn = e.amount >= 0;
      return '<div data-id="' + e.id + '" class="card press flex cursor-pointer items-center gap-3 px-4 py-3.5">' +
        '<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] ' + (inn ? 'bg-pos/15 text-pos' : 'bg-neg/15 text-neg') + '"><i class="fa-solid ' + (inn ? 'fa-arrow-down' : 'fa-arrow-up') + '"></i></div>' +
        '<div class="min-w-0 flex-1"><p class="truncate text-[15px] font-bold">' + esc(e.note || (inn ? 'Uang masuk' : 'Uang keluar')) + '</p><p class="text-[12px] text-mute">' + timeId(e.at) + '</p></div>' +
        '<p class="text-[15px] font-bold ' + (inn ? 'text-pos' : 'text-neg') + '">' + (inn ? '+ ' : '- ') + rp(Math.abs(e.amount)) + '</p></div>';
    });
    stagger(el);
  }

  function cashForm(e) {
    var seg;
    var html = fieldHtml('f_amt', 'fa-coins', 'Jumlah (Rp)', { money: true }) + fieldHtml('f_note', 'fa-note-sticky', 'Dari mana (mis. gaji, saldo awal)') +
      segHtml('f_type', '<i class="fa-solid fa-arrow-down mr-1.5"></i>Uang masuk', '<i class="fa-solid fa-arrow-up mr-1.5"></i>Uang keluar', '#2ECC71', '#FF5252') +
      '<p class="mb-1 flex items-center gap-2 text-[12px] text-mute"><i class="fa-solid fa-wallet"></i>Saldo tunai: ' + rp(cashTotal()) + '</p>';
    openSheet(e ? 'Ubah catatan' : 'Catat tunai', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var out = seg.get() === 1, a = num(val(sh, 'f_amt')), note = val(sh, 'f_note').trim();
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        if (out && !note) return fieldErr(sh, 'f_note', 'Isi untuk apa uangnya dipakai');
        var now = Date.now();
        var n = e ? Object.assign({}, e, { amount: out ? -a : a, note: note }) : { id: now, amount: out ? -a : a, note: note, at: now };
        var after = e ? cashTotal() - e.amount + n.amount : cashTotal() + n.amount;
        if (after < 0) return fieldErr(sh, 'f_amt', e ? 'Saldo tunai jadi minus' : 'Melebihi saldo tunai');
        if (!call(function () { return N.upsertCash(JSON.stringify(n)); })) return false;
        ui.enter = false; renderCash(); toast(e ? 'Perubahan disimpan' : (out ? 'Uang keluar dicatat' : 'Uang masuk dicatat'));
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el));
      seg = segInit(sh.el, 'f_type', function (v) { $('#f_note', sh.el).placeholder = v === 0 ? 'Dari mana (mis. gaji, saldo awal)' : 'Dipakai untuk apa (mis. makan siang)'; });
      if (e) { $('#f_amt', sh.el).value = dots(Math.abs(e.amount)); $('#f_note', sh.el).value = e.note; seg.set(e.amount >= 0 ? 0 : 1); }
    });
  }

  function cashOptions(id) {
    var e = state.cash.filter(function (x) { return x.id === id; })[0]; if (!e) return;
    optionsSheet(e.note || (e.amount >= 0 ? 'Uang masuk' : 'Uang keluar'), (e.amount >= 0 ? '+ ' : '- ') + rp(Math.abs(e.amount)) + ' • ' + dateId(e.at) + ' ' + timeId(e.at), [
      { icon: 'fa-pen', label: 'Ubah', fn: function () { cashForm(e); } },
      { icon: 'fa-trash', label: 'Hapus', danger: true, fn: function () {
        confirmSheet('Hapus catatan?', 'Saldo tunai ikut menyesuaikan.', 'Hapus', function () {
          if (cashTotal() - e.amount < 0) { toast('Gagal: saldo tunai jadi minus', 'err'); return; }
          removeCard('#c_list', id, function () { if (call(function () { return N.deleteCash(String(id)); })) renderCash(); });
        });
      } }
    ]);
  }

  /** Kartu menciut dan memudar sebelum benar-benar dihapus. */
  function removeCard(listSel, id, done) {
    var c = $(listSel + ' [data-id="' + id + '"]');
    if (!c) { done(); return; }
    var h = c.offsetHeight;
    c.style.overflow = 'hidden';
    var a = c.animate([
      { height: h + 'px', opacity: 1, transform: 'none', marginBottom: '0px' },
      { height: '0px', opacity: 0, transform: 'translateX(40px)', marginBottom: '-10px', paddingTop: '0px', paddingBottom: '0px' }
    ], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = done;
  }


  // ------------------------------------------------------------ sedekah

  function sedekahMin() { return state.sedekahMinutes || 1440; }
  /** Entri yang masih ditampilkan: lebih baru dari jangka waktu yang diatur. */
  function sedekahLive() {
    var now = Date.now(), ms = sedekahMin() * 60000;
    return (state.sedekah || []).filter(function (x) { return x.at + ms > now; });
  }
  function renderSedekah() {
    var list = sedekahLive(), ms = sedekahMin() * 60000, now = Date.now();
    countTo($('#sd_total'), sedekahTotal());
    $('#sd_count').textContent = String(list.length);
    $('#sd_days_txt').textContent = 'Daftar hilang otomatis setelah ' + sedekahText(sedekahMin());
    var el = $('#sd_list');
    if (!list.length) { el.innerHTML = emptyHtml('fa-hand-holding-heart', 'Belum ada sedekah.<br>Ketuk <b class="text-brandlt">+</b> untuk mencatat.'); return; }
    el.innerHTML = list.map(function (e) {
      var left = Math.max(1, Math.ceil((e.at + ms - now) / 60000));
      return '<div data-id="' + e.id + '" class="card flex items-center gap-3 px-4 py-3.5">' +
        '<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brandlt"><i class="fa-solid fa-hand-holding-heart"></i></div>' +
        '<div class="min-w-0 flex-1"><p class="truncate text-[15px] font-bold">' + esc(e.note || 'Sedekah') + '</p>' +
        '<p class="text-[12px] text-mute">' + dateId(e.at) + ' ' + timeId(e.at) + ' • hilang dalam ' + sedekahText(left) + '</p></div>' +
        '<p class="text-[15px] font-bold text-neg">- ' + rp(e.amount) + '</p></div>';
    }).join('');
    stagger(el);
  }

  function sedekahForm() {
    var html = fieldHtml('f_amt', 'fa-coins', 'Jumlah (Rp)', { money: true }) +
      fieldHtml('f_note', 'fa-note-sticky', 'Untuk siapa / untuk apa (opsional)') +
      '<p class="mb-1 flex items-center gap-2 text-[12px] text-mute"><i class="fa-solid fa-wallet"></i>Saldo tunai: ' + rp(cashTotal()) + '</p>';
    openSheet('Catat sedekah', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var a = num(val(sh, 'f_amt')), note = val(sh, 'f_note').trim();
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        if (a > cashTotal()) return fieldErr(sh, 'f_amt', 'Melebihi saldo tunai');
        var now = Date.now();
        if (!call(function () { return N.addSedekah(JSON.stringify({ id: now, amount: a, note: note, at: now })); })) return false;
        renderAll(); popCard('#sd_list [data-id="' + now + '"]'); toast('Sedekah dicatat');
      } }
    ], function (sh) { moneyBind($('#f_amt', sh.el)); });
  }

  var SD_UNITS = [['menit', 1], ['jam', 60], ['hari', 1440], ['minggu', 10080], ['bulan (30 hari)', 43200]];
  /** Lama dalam menit ditulis dengan satuan terbesar yang pas, mis. 1440 -> "1 hari", 90 -> "90 menit". */
  function sedekahText(min) {
    for (var i = SD_UNITS.length - 1; i >= 0; i--) {
      var u = SD_UNITS[i];
      if (min >= u[1] && min % u[1] === 0) return (min / u[1]) + ' ' + u[0].split(' ')[0];
    }
    if (min >= 60) return Math.floor(min / 60) + ' jam ' + (min % 60) + ' menit';
    return min + ' menit';
  }

  function sedekahSettings() {
    var cur = sedekahMin(), unit = 0;
    for (var i = SD_UNITS.length - 1; i >= 0; i--) { if (cur % SD_UNITS[i][1] === 0) { unit = i; break; } }
    var html = '<p class="-mt-2 mb-3 text-[13px] leading-relaxed text-mute">Daftar sedekah disembunyikan setelah jangka waktu ini. Uang yang sudah dikeluarkan tetap berkurang dari tunai, dan catatannya tetap tersimpan.</p>' +
      '<div class="flex gap-2.5">' +
      '<div class="mb-3 flex-1"><input id="f_days" class="field" inputmode="numeric" autocomplete="off" placeholder="Lama"></div>' +
      '<select id="f_unit" class="field mb-3 w-[46%]">' + SD_UNITS.map(function (u, i) { return '<option value="' + i + '">' + u[0] + '</option>'; }).join('') + '</select>' +
      '</div><p id="f_days_e" class="-mt-2 mb-3 hidden pl-1 text-[12px] font-semibold text-neg"></p>';
    openSheet('Daftar sedekah hilang setelah', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var n = parseInt(val(sh, 'f_days'), 10), u = SD_UNITS[+$('#f_unit', sh.el).value];
        var min = (n || 0) * u[1];
        if (!(min >= 1 && min <= 5256000)) return fieldErr(sh, 'f_days', 'Isi lama yang valid (maksimal 3650 hari)');
        if (!call(function () { return N.setSedekahMinutes(min); })) return false;
        renderAll(); toast('Pengaturan disimpan');
      } }
    ], function (sh) {
      var inp = $('#f_days', sh.el), sel = $('#f_unit', sh.el);
      sel.value = String(unit);
      inp.value = String(cur / SD_UNITS[unit][1]);
    });
  }

  // ------------------------------------------------------------ pelanggan (kategori: nomor HP, token listrik, dll)

  function pkatList() { return state.pkat || []; }
  function pelList() { return state.pelanggan || []; }
  function pkatById(id) { return pkatList().filter(function (x) { return x.id === id; })[0]; }
  function pelCount(catId) { return pelList().filter(function (x) { return x.cat === catId; }).length; }
  function byName(a, b) { return String(a.name).localeCompare(String(b.name), 'id'); }

  /** Tanpa kategori dipilih dan tanpa pencarian: daftar kategori. Dengan pencarian: cari di semua data (atau di kategori yang dibuka). */
  function renderPelanggan() {
    var cat = ui.pcat ? pkatById(ui.pcat) : null;
    if (ui.pcat && !cat) ui.pcat = null;
    var q = (ui.pq || '').trim().toLowerCase();
    $('#p_head').innerHTML = cat
      ? '<div class="flex items-center gap-2"><button id="p_back" aria-label="Kembali" class="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-note"><i class="fa-solid fa-arrow-left"></i></button>' +
        '<p class="min-w-0 flex-1 truncate text-[18px] font-bold">' + esc(cat.name) + '</p>' +
        '<button id="p_cmenu" aria-label="Menu kategori" class="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-note"><i class="fa-solid fa-ellipsis"></i></button></div>'
      : '<p class="text-[18px] font-bold">Pelanggan</p>';
    var el = $('#p_list');
    if (!cat && !q) {
      if (!pkatList().length) { el.innerHTML = emptyHtml('fa-address-book', 'Belum ada kategori.<br>Ketuk <b class="text-brandlt">+</b> untuk membuat, misalnya Nomor HP atau Token Listrik.'); return; }
      el.innerHTML = pkatList().slice().sort(byName).map(function (c) {
        return '<div data-id="' + c.id + '" data-cat="' + c.id + '" class="card press flex cursor-pointer items-center gap-3 px-4 py-3.5">' +
          '<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brandlt"><i class="fa-solid fa-' + pkatIcon(c) + '"></i></div>' +
          '<div class="min-w-0 flex-1"><p class="truncate text-[15px] font-bold">' + esc(c.name) + '</p><p class="text-[12px] text-mute">' + pelCount(c.id) + ' data</p></div>' +
          '<button data-kopt="' + c.id + '" aria-label="Menu" class="press flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-note"><i class="fa-solid fa-ellipsis"></i></button></div>';
      }).join('');
      stagger(el); return;
    }
    var rows = pelList().filter(function (x) {
      return (!cat || x.cat === cat.id) && (!q || (x.name + ' ' + x.value + ' ' + x.note).toLowerCase().indexOf(q) >= 0);
    }).sort(byName);
    if (!rows.length) {
      el.innerHTML = q ? emptyHtml('fa-magnifying-glass', 'Tidak ada yang cocok.') : emptyHtml('fa-user-plus', 'Belum ada data di kategori ini.<br>Ketuk <b class="text-brandlt">+</b> untuk menambah.');
      return;
    }
    el.innerHTML = rows.map(function (x) {
      var c = pkatById(x.cat);
      return '<div data-id="' + x.id + '" data-pid="' + x.id + '" class="card press flex cursor-pointer items-center gap-3 px-4 py-3.5">' +
        '<div class="min-w-0 flex-1"><p class="truncate text-[15px] font-bold">' + esc(x.name) + '</p>' +
        '<p class="truncate text-[13px] text-note">' + esc(x.value) + '</p>' +
        (x.note ? '<p class="truncate text-[12px] text-mute">' + esc(x.note) + '</p>' : '') +
        (!cat && c ? '<p class="mt-0.5 text-[11px] font-semibold text-brandlt">' + esc(c.name) + '</p>' : '') + '</div>' +
        '<button data-copy="' + x.id + '" aria-label="Salin nomor" class="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand/50 bg-brand/10 text-brandlt"><i class="fa-solid fa-copy"></i></button></div>';
    }).join('');
    stagger(el);
  }

  /** Masuk / keluar kategori: isi bergeser dari samping (dir 1 = masuk, -1 = kembali) dan kartu muncul berurutan. */
  function pelGo(dir) {
    ui.enter = true; renderPelanggan(); settle();
    [$('#p_head'), $('#p_list')].forEach(function (el) {
      el.animate([{ opacity: 0, transform: 'translateX(' + (dir * 34) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE });
    });
  }
  /** Kartu yang baru ditambahkan atau diubah muncul dengan sedikit pantulan. */
  function popCard(sel) {
    var c = $(sel);
    if (c) c.animate([{ opacity: 0, transform: 'translateY(16px) scale(.94)' }, { opacity: 1, transform: 'scale(1.02)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
  }

  /** Tombol + di tab Pelanggan: di dalam kategori = data baru; di daftar kategori = kategori baru. */
  function pelangganAdd() { if (ui.pcat) pelForm(null, ui.pcat); else categoryForm(null); }

  var PKAT_ICONS = ['folder', 'mobile-screen', 'phone', 'bolt', 'wifi', 'droplet', 'tv', 'fire-flame-simple', 'gamepad', 'wallet', 'building-columns', 'heart-pulse',
    'car', 'motorcycle', 'house', 'graduation-cap', 'shield-halved', 'bag-shopping'];
  /** Hanya ikon dari daftar di atas yang digambar (data bisa datang dari cloud). */
  function pkatIcon(c) { return PKAT_ICONS.indexOf(c.icon) >= 0 ? c.icon : 'folder'; }

  function categoryForm(c) {
    var chosen = c ? pkatIcon(c) : 'folder';
    var picker = '<p class="mb-2 pl-1 text-[12px] font-semibold text-mute">Ikon kategori</p><div id="f_cicons" class="mb-3 grid grid-cols-6 gap-2">' +
      PKAT_ICONS.map(function (n) {
        return '<button type="button" data-ic="' + n + '" class="press flex h-11 items-center justify-center rounded-xl border border-line bg-surface text-[17px] text-note"><i class="fa-solid fa-' + n + '"></i></button>';
      }).join('') + '</div>';
    openSheet(c ? 'Ubah kategori' : 'Kategori baru', fieldHtml('f_cname', 'fa-folder', 'Nama kategori (mis. Nomor HP)') + picker, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var name = val(sh, 'f_cname').trim();
        if (!name) return fieldErr(sh, 'f_cname', 'Isi nama kategori');
        var dup = pkatList().some(function (x) { return (!c || x.id !== c.id) && x.name.toLowerCase() === name.toLowerCase(); });
        if (dup) return fieldErr(sh, 'f_cname', 'Kategori itu sudah ada');
        var o = { id: c ? c.id : Date.now(), name: name, icon: chosen };
        if (!call(function () { return N.upsertKategori(JSON.stringify(o)); })) return false;
        renderAll(); popCard('#p_list [data-id="' + o.id + '"]'); toast(c ? 'Perubahan disimpan' : 'Kategori dibuat');
      } }
    ], function (sh) {
      var btns = $$('#f_cicons button', sh.el);
      function paint() {
        btns.forEach(function (b) {
          var on = b.getAttribute('data-ic') === chosen;
          b.classList.toggle('bg-brand', on); b.classList.toggle('text-white', on); b.classList.toggle('border-brand', on);
          b.classList.toggle('bg-surface', !on); b.classList.toggle('text-note', !on); b.classList.toggle('border-line', !on);
          if (on) b.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
        });
      }
      btns.forEach(function (b) { b.addEventListener('click', function () { chosen = b.getAttribute('data-ic'); paint(); }); });
      paint();
      if (c) $('#f_cname', sh.el).value = c.name;
    });
  }

  function categoryOptions(id) {
    var c = pkatById(id); if (!c) return;
    optionsSheet(c.name, pelCount(c.id) + ' data', [
      { icon: 'fa-pen', label: 'Ubah', fn: function () { categoryForm(c); } },
      { icon: 'fa-trash', label: 'Hapus kategori', danger: true, fn: function () {
        confirmSheet('Hapus kategori?', 'Semua data di dalam "' + c.name + '" ikut terhapus.', 'Hapus', function () {
          var inside = ui.pcat === c.id;
          function hapus() {
            if (!call(function () { return N.deleteKategori(String(c.id)); })) return;
            if (inside) { ui.pcat = null; ui.pq = ''; $('#p_q').value = ''; }
            renderAll(); if (inside) pelGo(-1);
            toast('Kategori dihapus');
          }
          if (inside) hapus(); else removeCard('#p_list', c.id, hapus);
        });
      } }
    ]);
  }

  function pelForm(e, catId) {
    var html = fieldHtml('f_pname', 'fa-user', 'Nama (mis. Mama, Kantor)') + fieldHtml('f_pvalue', 'fa-hashtag', 'Nomor atau ID pelanggan') +
      fieldHtml('f_pnote', 'fa-note-sticky', 'Catatan (opsional)');
    openSheet(e ? 'Ubah data' : 'Tambah data', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var name = val(sh, 'f_pname').trim(), value = val(sh, 'f_pvalue').trim(), note = val(sh, 'f_pnote').trim();
        if (!name) return fieldErr(sh, 'f_pname', 'Isi nama');
        if (!value) return fieldErr(sh, 'f_pvalue', 'Isi nomor atau ID pelanggan');
        var o = { id: e ? e.id : Date.now(), cat: e ? e.cat : catId, name: name, value: value, note: note, copies: e ? (e.copies || 0) : 0 };
        if (!call(function () { return N.upsertPelanggan(JSON.stringify(o)); })) return false;
        renderAll(); popCard('#p_list [data-id="' + o.id + '"]'); toast(e ? 'Perubahan disimpan' : 'Data ditambahkan');
      } }
    ], function (sh) {
      if (e) { $('#f_pname', sh.el).value = e.name; $('#f_pvalue', sh.el).value = e.value; $('#f_pnote', sh.el).value = e.note || ''; }
    });
  }

  /** Salin nomor / ID ke clipboard; kalau Clipboard API ditolak WebView, pakai cara lama lewat textarea. */
  function copyNumber(id) {
    var e = pelList().filter(function (x) { return x.id === id; })[0]; if (!e) return;
    function done() {
      toast('Nomor disalin');
      var ic = $('#p_list [data-copy="' + id + '"] i');
      if (ic) {
        ic.className = 'fa-solid fa-check';
        ic.parentNode.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
        setTimeout(function () { ic.className = 'fa-solid fa-copy'; }, 1200);
      }
      // hitung pemakaian supaya widget menaruh yang paling sering disalin di atas
      var cur = pelList().filter(function (x) { return x.id === id; })[0]; if (!cur) return;
      var o = Object.assign({}, cur, { copies: (cur.copies || 0) + 1 });
      call(function () { return N.upsertPelanggan(JSON.stringify(o)); });
    }
    function fallback() {
      var t = document.createElement('textarea'), ok = false;
      t.value = e.value; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
      t.remove();
      if (ok) done(); else toast('Gagal menyalin', 'err');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(e.value).then(done, fallback);
    else fallback();
  }

  function pelOptions(id) {
    var e = pelList().filter(function (x) { return x.id === id; })[0]; if (!e) return;
    optionsSheet(e.name, e.value, [
      { icon: 'fa-pen', label: 'Ubah', fn: function () { pelForm(e); } },
      { icon: 'fa-trash', label: 'Hapus', danger: true, fn: function () {
        confirmSheet('Hapus data?', 'Data pelanggan ini akan dihapus.', 'Hapus', function () {
          removeCard('#p_list', e.id, function () {
            if (!call(function () { return N.deletePelanggan(String(e.id)); })) return;
            renderAll(); toast('Data dihapus');
          });
        });
      } }
    ]);
  }

  // ------------------------------------------------------------ dompet (uang bawaan saat bepergian)

  function wal() { return state.wallet || null; }
  function tripList() { return state.trips || []; }
  /** own = uang sendiri (termasuk uang bawaan), tit = uang titipan orang lain. */
  function bal(entries) {
    var o = 0, t = 0;
    entries.forEach(function (x) { if (x.titip) t += x.amount; else if (!x.tf) o += x.amount; }); // tf = diterima lewat transfer, bukan uang tunai
    return { own: o, tit: t };
  }
  /** Saldo titipan per orang (nama tidak peka huruf besar/kecil), urutan sesuai kemunculan. */
  function titMap(entries) {
    var m = {}, order = [];
    entries.forEach(function (x) {
      if (!x.titip && !x.loan) return;
      var nm = (x.who || '').trim(), k = nm.toLowerCase();
      if (!m[k]) { m[k] = { name: nm || 'Tanpa nama', amt: 0, owed: 0 }; order.push(k); }
      // loan = uang sendiri yang dipakai lebih dulu untuk penitip: amount minus = dia berutang, plus = dia mengganti
      if (x.loan) m[k].owed -= x.amount; else m[k].amt += x.amount;
    });
    return order.map(function (k) { return m[k]; });
  }
  function titLines(list, withBtn) {
    return list.map(function (x, i) {
      return '<div class="flex items-center gap-2 py-1 text-[13px]"><span class="min-w-0 flex-1 truncate text-note">' + esc(x.name) + '</span><b>' + rp(x.amt) + '</b>' +
        (withBtn ? '<button data-ret="' + i + '" class="press rounded-full border border-brand/50 bg-brand/10 px-3 py-1 text-[11px] font-bold text-brandlt">Kembalikan</button>' : '') + '</div>';
    }).join('');
  }
  function wTotal() { var w = wal(); return (w && !w.quick) ? bal(w.entries).own : 0; }
  function wTit() { var w = wal(); return w ? bal(w.entries).tit : 0; }
  function spentOf(entries) { return sum(entries.filter(function (e) { return e.amount < 0 && !e.start && !e.titip; }), function (e) { return -e.amount; }); }
  function wSpent() { var w = wal(); return w ? spentOf(w.entries) : 0; }
  function hasTitip(entries) { return entries.some(function (e) { return e.titip; }); }
  /** Catatan milik satu penitip: uang titipannya dan talangan dari uang sendiri. */
  function isFor(e, name) { return (e.titip || e.loan || e.tip) && (e.who || '').trim().toLowerCase() === (name === 'Tanpa nama' ? '' : name).toLowerCase(); }

  function saveWallet(w) {
    var ok = call(function () { return N.saveWallet(JSON.stringify(w)); });
    if (ok) { ui.enter = false; renderWallet(); renderCash(); }
    return ok;
  }

  /** Satu baris catatan dompet; ro = hanya lihat (riwayat perjalanan). */
  function wRow(e, ro, nopill) {
    var inn = e.amount >= 0;
    var icon = e.start ? 'fa-suitcase-rolling' : (e.tip ? 'fa-gift' : e.loan ? 'fa-hand-holding-dollar' : e.titip ? 'fa-hand-holding-hand' : (inn ? 'fa-arrow-down' : 'fa-arrow-up'));
    var tap = !ro && !e.start;
    return '<div ' + (tap ? 'data-id="' + e.id + '" ' : '') + 'class="card ' + (tap ? 'press cursor-pointer ' : '') + 'flex items-center gap-3 px-4 py-3.5">' +
      '<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] ' + (inn ? 'bg-pos/15 text-pos' : 'bg-neg/15 text-neg') + '"><i class="fa-solid ' + icon + '"></i></div>' +
      '<div class="min-w-0 flex-1"><div class="flex min-w-0 items-center gap-2"><p class="truncate text-[15px] font-bold">' + esc(e.note || (e.tip ? 'Tip' : e.loan ? (inn ? 'Ganti uang' : 'Pakai uang sendiri') : (inn ? 'Uang masuk' : 'Uang keluar'))) + '</p>' +
      (e.tf ? '<span class="shrink-0 rounded-full border border-brand/40 px-2 py-0.5 text-[10px] font-semibold text-brandlt">TF</span>' : '') +
      (e.tip && !nopill ? '<span class="max-w-[110px] shrink-0 truncate rounded-full border border-brand/40 px-2 py-0.5 text-[10px] font-semibold text-brandlt">Tip' + (e.who ? ' • ' + esc(e.who) : '') + '</span>' : '') +
      (e.loan && !nopill ? '<span class="max-w-[110px] shrink-0 truncate rounded-full border border-brand/40 px-2 py-0.5 text-[10px] font-semibold text-brandlt">' + (e.amount < 0 ? 'Talangan' : 'Ganti') + (e.who ? ' • ' + esc(e.who) : '') + '</span>' : '') +
      (e.titip && !nopill ? '<span class="max-w-[110px] shrink-0 truncate rounded-full border border-brand/40 px-2 py-0.5 text-[10px] font-semibold text-brandlt">Titipan' + (e.who ? ' • ' + esc(e.who) : '') + '</span>' : '') + '</div><p class="text-[12px] text-mute">' + timeId(e.at) + '</p></div>' +
      '<p class="text-[15px] font-bold ' + (inn ? 'text-pos' : 'text-neg') + '">' + (inn ? '+ ' : '- ') + rp(Math.abs(e.amount)) + '</p></div>';
  }

  function tripsBtnHtml(active) {
    var btn = '<button data-trips class="press flex ' + (active ? 'flex-1 ' : 'w-full ') + 'items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left">' +
      '<i class="fa-solid fa-clock-rotate-left w-5 text-center text-brandlt"></i><span class="flex-1 text-[14px] font-bold">Riwayat perjalanan</span>' +
      '<span class="text-[13px] text-mute">' + tripList().length + '</span><i class="fa-solid fa-chevron-right text-[11px] text-mute"></i></button>';
    if (!active) return '<div class="mt-3">' + btn + '</div>';
    return '<div class="mt-3 flex gap-2">' + btn + '<button data-export class="press flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[14px] font-bold"><i class="fa-solid fa-file-export text-brandlt"></i>Ekspor</button></div>';
  }

  function renderWallet() {
    var w = wal();
    countTo($('#w_total'), wTotal()); countTo($('#w_spent'), wSpent());
    if (w && w.quick) { var tv = $('#w_total'); tv.textContent = 'Tidak diketahui'; tv.style.fontSize = '14px'; tv.style.lineHeight = '27px'; }
    else { var tv2 = $('#w_total'); tv2.style.fontSize = ''; tv2.style.lineHeight = ''; }
    var head = $('#w_head'), el = $('#w_list');
    $('#w_mode_box').classList.toggle('hidden', !w);
    if (!w && ui.wtab !== 0 && wseg) wseg.set(0);
    if (!w) {
      head.innerHTML = emptyHtml('fa-suitcase-rolling', 'Tidak ada perjalanan.<br>Mulai saat kamu bepergian, catat uang yang dibawa dan semua pengeluarannya.') +
        '<button data-start class="press mx-auto flex items-center gap-2 rounded-2xl bg-brand px-6 py-3.5 text-[15px] font-bold"><i class="fa-solid fa-plane-departure"></i>Mulai perjalanan</button>' + tripsBtnHtml(false);
      el.innerHTML = '';
      return;
    }
    head.innerHTML = '<div class="card flex items-center gap-3 px-4 py-3.5">' +
      '<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-branddim text-[17px]"><i class="fa-solid fa-suitcase-rolling"></i></div>' +
      '<div class="min-w-0 flex-1"><p class="truncate text-[16px] font-bold">' + esc(w.name) + '</p><p class="mt-0.5 text-[12px] text-mute">' + (w.quick ? 'Mode buru-buru • ' : '') + 'Sejak ' + dateId(w.startAt) + '</p></div>' +
      '<button data-finish class="press flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-[12px] font-bold text-white"><i class="fa-solid fa-house"></i>Selesai pulang</button></div>' +
      tripsBtnHtml(true);
    if (ui.wtab === 1) {
      var ppl = titMap(w.entries);
      el.innerHTML = ppl.length ? '<div class="flex items-center px-1 text-[13px] text-mute"><span class="flex-1 font-semibold">Total titipan belum terpakai</span><b class="text-fg">' + rp(wTit()) + '</b></div>' +
        ppl.map(function (x, i) {
          var cnt = w.entries.filter(function (e) { return isFor(e, x.name); }).length;
          return '<div data-p="' + i + '" class="card press flex cursor-pointer items-center gap-3 px-4 py-3.5">' +
            '<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-[15px] font-bold text-brandlt">' + esc(x.name.charAt(0).toUpperCase()) + '</div>' +
            '<div class="min-w-0 flex-1"><p class="truncate text-[15px] font-bold">' + esc(x.name) + '</p><p class="mt-0.5 text-[12px] text-mute">' + cnt + ' catatan' + (x.owed > 0 ? ' • <span class="font-semibold text-brandlt">Berutang ' + rp(x.owed) + '</span>' : '') + '</p></div>' +
            '<div class="text-right"><p class="text-[11px] text-mute">Sisa</p><p class="text-[14px] font-bold ' + (x.amt > 0 ? 'text-fg' : 'text-mute') + '">' + rp(x.amt) + '</p></div></div>';
        }).join('') : emptyHtml('fa-hand-holding-hand', 'Belum ada uang titipan.<br>Ketuk + untuk mencatat uang dari yang menitip.');
    } else {
      var rows = w.entries.filter(function (e) { return !e.titip; }).sort(function (a, b) { return b.at - a.at || b.id - a.id; });
      el.innerHTML = groupedByDay(rows, function (e) { return e.at; }, function (e) { return wRow(e, false); });
    }
    if (ui.enter) stagger(el);
  }

  /** Mulai perjalanan: nama dan uang yang dibawa (selalu diambil dari uang tunai), atau mode buru-buru. */
  function tripForm() {
    var html = fieldHtml('f_name', 'fa-location-dot', 'Nama perjalanan (opsional, mis. Ke Jayapura)') +
      '<div id="f_amt_box">' + fieldHtml('f_amt', 'fa-coins', 'Uang yang dibawa (Rp)', { money: true }) +
      '<p class="mb-3 flex items-start gap-2 text-[12px] leading-snug text-mute"><i class="fa-solid fa-wallet mt-0.5"></i><span>Diambil dari uang tunai, jadi total tunai berkurang selama perjalanan. Saldo tunai: ' + rp(cashTotal()) + '</span></p></div>' +
      toggleHtml('f_quick', 'Mode buru-buru', 'Nominal uang bawaan tidak dicatat. Hanya pengeluaran dan uang yang kamu dapat di jalan yang dicatat, lalu masuk ke Tunai saat pulang.');
    var tq;
    openSheet('Mulai perjalanan', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Mulai', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var a = num(val(sh, 'f_amt')), name = val(sh, 'f_name').trim() || 'Perjalanan';
        if (tq.get()) {
          if (!saveWallet({ name: name, startAt: Date.now(), quick: true, entries: [] })) return false;
          toast('Perjalanan dimulai, catat pengeluaranmu saja');
          return;
        }
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan uang yang dibawa');
        if (cashTotal() < a) return fieldErr(sh, 'f_amt', 'Saldo tunai tidak cukup (' + rp(cashTotal()) + ')');
        var now = Date.now();
        var w = { name: name, startAt: now, fromCash: true, entries: [{ id: now, amount: a, note: 'Uang dibawa', at: now, start: true }] };
        if (!saveWallet(w)) return false;
        toast('Perjalanan dimulai, total tunai berkurang');
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el));
      tq = toggleInit(sh, 'f_quick', false, function (on) {
        $('#f_amt_box', sh.el).classList.toggle('hidden', on);
      });
    });
  }

  /**
   * Catatan dompet. Uang sendiri dan uang titipan punya form dan riwayat terpisah:
   * forceTitip = true untuk titipan, who0 = nama yang sudah dipilih (menambah titipan orang yang sama).
   */
  function walletForm(e, forceTitip, who0, mode) {
    // mode (catatan baru): 'in' terima titipan, 'out' dipakai dari uang titipan, 'loan' pakai uang sendiri dulu, 'repay' penitip mengganti.
    if (e) mode = e.loan ? (e.amount < 0 ? 'loan' : 'repay') : '';
    var seg, titip = e ? !!e.titip : !!forceTitip, quick = !!(wal() && wal().quick);
    var loanM = mode === 'loan' || mode === 'repay';
    var canLoan = !e && mode === 'in' && !who0, loanTg = null, srcSeg = null, kind = 'in';
    var owedNow = mode === 'person' ? (titMap(wal() ? wal().entries : []).filter(function (x) { return x.name === (who0 || 'Tanpa nama'); })[0] || { owed: 0 }).owed : 0;
    var kinds = [['in', 'fa-arrow-down', 'Terima titipan'], ['buy', 'fa-cart-shopping', 'Beli'], ['tip', 'fa-gift', 'Tip']].concat(owedNow > 0 ? [['repay', 'fa-rotate-left', 'Dia ganti uang']] : []);
    var kindMk = mode === 'person' ? '<div id="f_kind" class="mb-3 grid grid-cols-2 gap-2 md:flex">' + kinds.map(function (k, i) { return '<button type="button" data-k="' + k[0] + '" class="kd press ' + (kinds.length % 2 === 1 && i === kinds.length - 1 ? 'col-span-2 md:col-span-1 ' : '') + 'flex-1 rounded-2xl border border-line bg-surface px-1 py-2.5 text-[12px] font-bold"><i class="fa-solid ' + k[1] + ' mr-1"></i>' + k[2] + '</button>'; }).join('') + '</div>' : '';
    if (loanM) titip = false;
    var fixed = !!mode && (mode !== 'in' || !!who0); // nama sudah ditentukan (dibuka dari nama penitip)
    var forceSeg = mode === 'in' ? 0 : (mode === 'out' || mode === 'loan' ? 1 : (mode === 'repay' ? 0 : -1));
    var info = loanM ? 'Sisa dompet: ' + rp(wTotal()) : (titip ? 'Total titipan: ' + rp(wTit()) : (quick ? 'Terpakai: ' + rp(wSpent()) : 'Sisa dompet: ' + rp(wTotal())));
    var segMk = segHtml('f_type', '<i class="fa-solid fa-arrow-down mr-1.5"></i>' + (titip ? 'Terima titipan' : 'Tambah uang'), '<i class="fa-solid fa-arrow-up mr-1.5"></i>' + (titip ? 'Dipakai beli' : 'Pengeluaran'), '#2ECC71', '#FF5252');
    var whoMk = (titip || loanM) ? fieldHtml('f_who', 'fa-user', 'Nama yang menitip (mis. Budi)') + (mode === 'in' || (e && titip) ? '<div id="f_who_sug" class="-mt-1 mb-3 flex flex-wrap gap-2 empty:hidden"></div>' : '') : '';
    var canVia = mode === 'person' || (mode === 'in' && !who0) || !!(e && e.amount > 0 && (e.titip || e.tip || e.loan));
    var viaMk = canVia ? '<div id="f_via_box"><p class="mb-2 text-[12px] font-semibold text-mute">Diterima lewat</p>' + segHtml('f_via', '<i class="fa-solid fa-money-bill-wave mr-1.5"></i>Tunai', '<i class="fa-solid fa-building-columns mr-1.5"></i>Transfer', '#2979FF', '#2979FF') + '</div>' : '';
    var srcMk = mode === 'person' ? '<div id="f_src_box" class="hidden"><p class="-mt-1 mb-2 text-[12px] font-semibold text-mute">Beli pakai</p>' + segHtml('f_src', '<i class="fa-solid fa-hand-holding-hand mr-1.5"></i>Uang dia', '<i class="fa-solid fa-wallet mr-1.5"></i>Uangku dulu', '#2979FF', '#2979FF') + '</div>' : '';
    var html = fieldHtml('f_amt', 'fa-coins', 'Jumlah (Rp)', { money: true }) +
      (fixed ? '<div class="hidden">' + whoMk + '</div>' : whoMk) +
      fieldHtml('f_note', 'fa-note-sticky', 'Dari mana (mis. transfer, ATM)') +
      (canLoan ? toggleHtml('f_loan', 'Pakai uangku dulu', 'Uang sendiri dipakai lebih dulu, penitip berutang ke kamu.') : '') +
      (forceSeg >= 0 || mode === 'person' ? '<div class="hidden">' + segMk + '</div>' : segMk) + kindMk + srcMk + viaMk +
      '<p class="mb-1 flex items-center gap-2 text-[12px] text-mute"><i class="fa-solid ' + (loanM ? 'fa-hand-holding-dollar' : (titip ? 'fa-hand-holding-hand' : 'fa-suitcase-rolling')) + '"></i>' + info + '</p>';
    var viaSeg = null;
    var who1 = who0 || (e && e.who) || '';
    var title = e ? (loanM ? 'Ubah talangan' : (titip ? 'Ubah titipan' : 'Ubah catatan')) :
      (mode === 'person' ? 'Catat • ' + who1 : mode === 'in' ? 'Terima titipan' : mode === 'out' ? 'Dipakai beli • ' + who1 : mode === 'loan' ? 'Pakai uangku dulu • ' + who1 : mode === 'repay' ? 'Dia ganti uang • ' + who1 : (titip ? 'Uang titipan' : 'Catat dompet'));
    function ln0() { return loanTg ? !!loanTg.get() : !!(srcSeg && seg && seg.get() === 1 && srcSeg.get() === 1); }
    openSheet(title, html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var w = wal(); if (!w) return;
        var rp0 = kind === 'repay', tp0 = kind === 'tip';
        var tt = (ln0() || rp0 || tp0) ? false : titip, lm = ln0() || rp0 || loanM, mode2 = rp0 ? 'repay' : (ln0() ? 'loan' : mode);
        var ln = ln0(), out = ln || (!rp0 && seg.get() === 1), a = num(val(sh, 'f_amt')), note = val(sh, 'f_note').trim();
        var who = (tt || lm || tp0) ? val(sh, 'f_who').trim() : '';
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        if ((tt || lm) && !who) return fieldErr(sh, 'f_who', 'Isi nama yang menitip');
        if (tt && !out && !note) return fieldErr(sh, 'f_note', 'Isi titip apa (mis. beli rokok)');
        if (out && !note) return fieldErr(sh, 'f_note', 'Isi beli apa atau untuk apa uangnya');
        var now = Date.now();
        var n = e ? Object.assign({}, e, { amount: out ? -a : a, note: note }) : { id: now, amount: out ? -a : a, note: note, at: now };
        if (tt) { n.titip = true; n.who = who; }
        if (viaSeg) { if (!out && !ln && viaSeg.get() === 1) n.tf = true; else delete n.tf; }
        if (tp0) { n.tip = true; n.who = who; if (!note) n.note = 'Tip dari ' + who; }
        if (lm) { n.loan = true; n.who = who; if (!note && !out) n.note = 'Ganti uang'; }
        var list = e ? w.entries.map(function (x) { return x.id === e.id ? n : x; }) : w.entries.concat([n]);
        var b = bal(list);
        var neg = titMap(list).filter(function (x) { return x.amt < 0; })[0];
        if (neg) return fieldErr(sh, 'f_amt', 'Melebihi titipan ' + neg.name + (n.titip && n.amount < 0 ? ' (sisa ' + rp(Math.max(0, neg.amt - n.amount)) + ')' : ''));
        var over = titMap(list).filter(function (x) { return x.owed < 0; })[0];
        if (over) return fieldErr(sh, 'f_amt', 'Melebihi utang ' + over.name + ' (' + rp(Math.max(0, over.owed + a)) + ')');
        if (!quick && b.own < 0) return fieldErr(sh, 'f_amt', e ? 'Sisa dompet jadi minus' : 'Melebihi sisa dompet');
        if (!saveWallet(Object.assign({}, w, { entries: list }))) return false;
        toast(e ? 'Perubahan disimpan' : (tp0 ? 'Tip dicatat' : mode2 === 'loan' ? 'Talangan dicatat' : mode2 === 'repay' ? 'Penggantian dicatat' : (tt ? (out ? 'Pemakaian titipan dicatat' : 'Uang titipan dicatat') : (out ? 'Pengeluaran dicatat' : 'Uang ditambahkan'))));
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el));
      function refresh() {
        var out = seg && seg.get() === 1;
        $('#f_note', sh.el).placeholder = loanM ? (out ? 'Beli apa (mis. makan siang)' : 'Keterangan (opsional)') : titip ? (out ? 'Dibelikan apa (mis. rokok)' : 'Titip apa (mis. beli rokok)') : (out ? 'Beli apa (mis. makan siang)' : 'Dari mana (mis. transfer, ATM)');
        var sug = $('#f_who_sug', sh.el);
        if (!sug) return;
        var names = titMap(wal() ? wal().entries : []);
        sug.innerHTML = names.map(function (x, i) { return '<button type="button" data-w="' + i + '" class="press rounded-full border border-brand/50 bg-brand/10 px-3 py-1.5 text-[12px] font-semibold text-brandlt">' + esc(x.name) + '</button>'; }).join('');
        $$('button[data-w]', sug).forEach(function (bt) {
          bt.addEventListener('click', function () { $('#f_who', sh.el).value = names[+bt.getAttribute('data-w')].name; });
        });
      }
      function syncVia() {
        var bx = $('#f_via_box', sh.el);
        if (bx) bx.classList.toggle('hidden', !!(seg && seg.get() === 1) || ln0());
      }
      if (canLoan) loanTg = toggleInit(sh, 'f_loan', false, function (on) { syncVia(); $('#f_note', sh.el).placeholder = on ? 'Beli apa (mis. makan siang)' : 'Titip apa (mis. beli rokok)'; });
      seg = segInit(sh.el, 'f_type', function (v) { var bx = $('#f_src_box', sh.el); if (bx) bx.classList.toggle('hidden', v !== 1); refresh(); syncVia(); });
      if (canVia) viaSeg = segInit(sh.el, 'f_via');
      if (mode === 'person') {
        var kb = $$('#f_kind .kd', sh.el);
        var markK = function () { kb.forEach(function (b) { var on = b.getAttribute('data-k') === kind; b.style.borderColor = on ? '#2979FF' : ''; b.style.background = on ? '#2979FF' : ''; b.style.color = on ? '#fff' : ''; }); };
        kb.forEach(function (b) {
          b.addEventListener('click', function () {
            kind = b.getAttribute('data-k'); markK();
            seg.set(kind === 'buy' ? 1 : 0);
            $('#f_note', sh.el).placeholder = kind === 'repay' || kind === 'tip' ? 'Keterangan (opsional)' : (kind === 'buy' ? 'Dibelikan apa (mis. rokok)' : 'Titip apa (mis. beli rokok)');
          });
        });
        markK();
      }
      if (mode === 'person') srcSeg = segInit(sh.el, 'f_src', function (v) { $('#f_note', sh.el).placeholder = v === 1 ? 'Beli apa (mis. makan siang)' : 'Dibelikan apa (mis. rokok)'; });
      if (e) { $('#f_amt', sh.el).value = dots(Math.abs(e.amount)); $('#f_note', sh.el).value = e.note; if (titip || loanM) $('#f_who', sh.el).value = e.who || ''; seg.set(e.amount >= 0 ? 0 : 1); }
      else { if (srcSeg) srcSeg.set(0); if (forceSeg >= 0) seg.set(forceSeg); if (who1 && (titip || loanM)) $('#f_who', sh.el).value = who1; }
      if (viaSeg) viaSeg.set(e && e.tf ? 1 : 0);
      syncVia();
      refresh();
    });
  }

  /** Ubah nama penitip: semua catatannya (titipan dan talangan) ikut berganti. Nama yang sama dengan penitip lain akan digabung. */
  function renameForm(name) {
    var html = fieldHtml('f_name', 'fa-user', 'Nama baru');
    openSheet('Ubah nama penitip', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Simpan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var w = wal(); if (!w) return;
        var nn = val(sh, 'f_name').trim();
        if (!nn) return fieldErr(sh, 'f_name', 'Isi nama dulu');
        var list = w.entries.map(function (x) { return isFor(x, name) ? Object.assign({}, x, { who: nn }) : x; });
        if (!saveWallet(Object.assign({}, w, { entries: list }))) return false;
        toast('Nama diubah');
        setTimeout(function () { personSheet(nn); }, 250);
      } }
    ], function (sh) {
      $('#f_name', sh.el).value = name === 'Tanpa nama' ? '' : name;
    });
  }

  /** Riwayat satu penitip: sisa titipan, utang talangan, semua catatannya, dan semua aksinya. */
  function personSheet(name) {
    var w = wal(); if (!w) return;
    var rows = w.entries.filter(function (e) { return isFor(e, name); }).sort(function (a, b) { return b.at - a.at || b.id - a.id; });
    var me = titMap(w.entries).filter(function (x) { return x.name === name; })[0] || { amt: 0, owed: 0 };
    var left = me.amt, owed = me.owed;
    function act(k, icon, label, wide) { return '<button data-a="' + k + '" class="press ' + (wide ? 'col-span-2 ' : '') + 'flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2.5 text-[12px] font-bold"><i class="fa-solid ' + icon + ' text-brandlt"></i>' + label + '</button>'; }
    var html = '<div class="mb-3 flex items-center rounded-2xl border border-line bg-surface px-4 py-3"><div class="flex-1"><p class="text-[12px] text-mute">Sisa titipan belum terpakai</p><p class="mt-0.5 text-[20px] font-bold text-fg">' + rp(left) + '</p>' +
      (owed > 0 ? '<p class="mt-1 text-[12px] font-semibold text-brandlt">Berutang ke kamu ' + rp(owed) + ' (pakai uangmu dulu)</p>' : '') + '</div>' +
      '<button data-exp class="press flex items-center gap-1.5 rounded-full border border-brand/50 bg-brand/10 px-3.5 py-2 text-[12px] font-bold text-brandlt"><i class="fa-solid fa-file-export"></i>Ekspor</button></div>' +
      '<div class="mb-3 grid grid-cols-2 gap-2">' +
      (left > 0 ? act('ret', 'fa-hand-holding-hand', 'Kembalikan') : '') + act('ren', 'fa-pen', 'Ubah nama', !(left > 0)) + '</div>' +
      '<div class="flex flex-col gap-2">' + groupedByDay(rows, function (e) { return e.at; }, function (e) { return wRow(e, false, true); }) + '</div>';
    var who = name === 'Tanpa nama' ? '' : name;
    openSheet('Titipan • ' + name, html, [
      { label: 'Tutup', kind: 'ghost' },
      { label: 'Catat', kind: 'primary', fn: function () { walletForm(null, true, who, 'person'); } }
    ], function (sh) {
      $('[data-exp]', sh.el).addEventListener('click', function () {
        var at = activeTrip();
        sh.close(function () { if (at) exportSheet(at, 'p:' + name); });
      });
      $$('[data-a]', sh.el).forEach(function (bt) {
        bt.addEventListener('click', function () {
          var k = bt.getAttribute('data-a');
          sh.close(function () {
            if (k === 'ret') returnForm({ name: name, amt: left });
            else renameForm(name);
          });
        });
      });
      $$('[data-id]', sh.el).forEach(function (c) {
        c.addEventListener('click', function () {
          var id = +c.getAttribute('data-id');
          sh.close(function () { walletOptions(id); });
        });
      });
    });
  }

  /** Mengembalikan uang titipan ke pemiliknya kapan saja, tanpa menunggu pulang. */
  function returnForm(p) {
    var html = '<p class="-mt-2 mb-3 text-[13px] text-mute">Titipan ' + esc(p.name) + ' yang belum terpakai: <b class="text-fg">' + rp(p.amt) + '</b></p>' +
      fieldHtml('f_amt', 'fa-coins', 'Jumlah dikembalikan (Rp)', { money: true });
    openSheet('Kembalikan titipan', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Kembalikan', kind: 'primary', fn: function (sh) {
        clearErr(sh);
        var w = wal(); if (!w) return;
        var a = num(val(sh, 'f_amt'));
        if (a <= 0) return fieldErr(sh, 'f_amt', 'Masukkan jumlah yang valid');
        if (a > p.amt) return fieldErr(sh, 'f_amt', 'Melebihi sisa titipan (' + rp(p.amt) + ')');
        var now = Date.now();
        var n = { id: now, amount: -a, note: 'Dikembalikan', at: now, titip: true, who: p.name };
        if (!saveWallet(Object.assign({}, w, { entries: w.entries.concat([n]) }))) return false;
        toast('Titipan ' + p.name + ' dikembalikan');
      } }
    ], function (sh) {
      moneyBind($('#f_amt', sh.el));
      $('#f_amt', sh.el).value = dots(p.amt);
    });
  }

  function walletOptions(id) {
    var w = wal(); if (!w) return;
    var e = w.entries.filter(function (x) { return x.id === id; })[0]; if (!e) return;
    optionsSheet(e.note || (e.amount >= 0 ? 'Uang masuk' : 'Uang keluar'), (e.amount >= 0 ? '+ ' : '- ') + rp(Math.abs(e.amount)) + ' • ' + dateId(e.at) + ' ' + timeId(e.at), [
      { icon: 'fa-pen', label: 'Ubah', fn: function () { walletForm(e); } },
      { icon: 'fa-trash', label: 'Hapus', danger: true, fn: function () {
        confirmSheet('Hapus catatan?', 'Sisa dompet ikut menyesuaikan.', 'Hapus', function () {
          var rest = w.entries.filter(function (x) { return x.id !== id; }), b = bal(rest);
          if (titMap(rest).some(function (x) { return x.amt < 0 || x.owed < 0; }) || (!w.quick && b.own < 0)) { toast('Gagal: saldo jadi minus', 'err'); return; }
          removeCard('#w_list', id, function () { saveWallet(Object.assign({}, w, { entries: rest })); });
        });
      } }
    ]);
  }

  /** Pulang: catatan uang sendiri masuk ke riwayat Tunai, perjalanan disimpan ke riwayat, dompet dikosongkan. */
  function finishSheet() {
    var w = wal(); if (!w) return;
    var start = w.entries.filter(function (x) { return x.start; })[0];
    // Uang titipan bukan uang sendiri, jadi tidak ikut masuk ke Tunai.
    var rest = w.entries.filter(function (x) { return !x.start && !x.titip && !x.tf; }).sort(function (a, b) { return a.at - b.at || a.id - b.id; });
    // Uang bawaan hanya masuk ke Tunai bila bukan diambil dari Tunai (uang dari luar), atau perjalanan versi lama yang sudah mencatat pengurangannya.
    var giveBack = !!start && w.fromCash !== true;
    var b = bal(w.entries);
    var left = titMap(w.entries).filter(function (x) { return x.amt > 0; });
    var owedBy = titMap(w.entries).filter(function (x) { return x.owed > 0; });
    var net = w.quick ? b.own : b.own;
    var html = '<p class="-mt-2 mb-3 text-[13px] text-mute">' + esc(w.name) + ' • sejak ' + dateId(w.startAt) + '</p>' +
      '<div class="mb-3 rounded-2xl border border-line bg-surface px-4 py-3"><p class="text-[12px] text-mute">' + (w.quick ? 'Selisih yang masuk ke Tunai (pemasukan - pengeluaran)' : 'Sisa uang yang masuk ke Tunai') + '</p><p class="mt-0.5 text-[20px] font-bold text-fg">' + (net < 0 ? '- ' : '') + rp(Math.abs(net)) + '</p></div>' +
      (left.length ? '<div class="mb-3 rounded-2xl border border-brand/40 bg-surface px-4 py-3"><p class="mb-1 flex items-center gap-2 text-[12px] font-semibold text-mute"><i class="fa-solid fa-hand-holding-hand text-brandlt"></i>Titipan yang belum terpakai, kembalikan ke:</p>' + titLines(left) + '<p class="mt-1 text-[12px] text-mute">Uang ini tidak masuk ke Tunai.</p></div>' : '') +
      (owedBy.length ? '<div class="mb-3 rounded-2xl border border-line bg-surface px-4 py-3"><p class="mb-1 flex items-center gap-2 text-[12px] font-semibold text-mute"><i class="fa-solid fa-hand-holding-dollar text-brandlt"></i>Belum mengganti uangmu:</p>' + owedBy.map(function (x) { return '<div class="flex items-center py-1 text-[13px]"><span class="flex-1 text-note">' + esc(x.name) + '</span><b>' + rp(x.owed) + '</b></div>'; }).join('') + '</div>' : '') +
      '<p class="text-[13px] leading-relaxed text-note">' + (rest.length + (giveBack ? 1 : 0)) + ' catatan perjalanan ikut masuk ke riwayat Tunai. Perjalanan ini disimpan di riwayat perjalanan, lalu dompet dikosongkan.</p>';
    openSheet('Selesai pulang?', html, [
      { label: 'Batal', kind: 'ghost' },
      { label: 'Selesai', kind: 'primary', fn: function () {
        var base = Date.now(), k = 0, pre = 'Dompet ' + w.name + ': ', jobs = [];
        rest.forEach(function (x) { jobs.push({ amount: x.amount, note: pre + (x.note || (x.amount >= 0 ? 'Uang masuk' : 'Uang keluar')), at: x.at }); });
        if (giveBack) jobs.push({ amount: start.amount, note: pre + 'uang bawaan' + (w.fromCash === false ? '' : ' kembali'), at: base });
        for (var i = 0; i < jobs.length; i++) {
          var j = jobs[i], e = { id: base + (k++), amount: j.amount, note: j.note, at: j.at };
          if (!call(function () { return N.upsertCash(JSON.stringify(e)); })) return false;
        }
        var trip = { id: base, name: w.name, startAt: w.startAt, endAt: base, quick: !!w.quick, entries: w.entries, ownLeft: w.quick ? null : b.own, titipLeft: b.tit, titipBy: left };
        if (!call(function () { return N.saveTrips(JSON.stringify(tripList().concat([trip]))); })) return false;
        if (!call(function () { return N.clearWallet(); })) return false;
        ui.enter = true; renderAll(); settle();
        showTab(2, true);
        toast('Selamat datang kembali, riwayat dan sisa sudah masuk ke Tunai');
      } }
    ]);
  }

  /** Daftar semua perjalanan yang sudah selesai, terbaru di atas. */
  function tripsSheet() {
    var list = tripList().slice().sort(function (a, b) { return b.endAt - a.endAt; });
    var html = list.length ? '<div class="flex flex-col gap-2.5">' + list.map(function (t) {
      return '<button data-t="' + t.id + '" class="press card flex items-center gap-3 px-4 py-3.5 text-left">' +
        '<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-[15px] text-brandlt"><i class="fa-solid fa-suitcase-rolling"></i></div>' +
        '<div class="min-w-0 flex-1"><p class="truncate text-[15px] font-bold">' + esc(t.name) + '</p><p class="mt-0.5 text-[12px] text-mute">' + tripRange(t) + '</p></div>' +
        '<div class="text-right"><p class="text-[11px] text-mute">Terpakai</p><p class="text-[14px] font-bold text-neg">' + rp(spentOf(t.entries)) + '</p></div></button>';
    }).join('') + '</div>' : '<p class="py-6 text-center text-[14px] text-mute">Belum ada perjalanan yang selesai.</p>';
    openSheet('Riwayat perjalanan', html, [{ label: 'Tutup', kind: 'ghost' }], function (sh) {
      $$('button[data-t]', sh.el).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = +b.getAttribute('data-t');
          sh.close(function () { tripDetail(id); });
        });
      });
    });
  }

  function tripRange(t) {
    var a = dateId(t.startAt), z = dateId(t.endAt);
    return a === z ? a : a + ' - ' + z;
  }

  function tripDetail(id) {
    var t = tripList().filter(function (x) { return x.id === id; })[0]; if (!t) return;
    function line(k, v, cls) { return '<div class="flex items-center py-1.5 text-[13px]"><span class="flex-1 text-mute">' + k + '</span><span class="font-bold ' + (cls || '') + '">' + v + '</span></div>'; }
    var start = t.entries.filter(function (x) { return x.start; })[0];
    var sum1 = '<div class="mb-3 rounded-2xl border border-line bg-surface px-4 py-2.5">' +
      line('Periode', tripRange(t)) +
      (start ? line('Uang dibawa', rp(start.amount)) : '') +
      line('Terpakai', rp(spentOf(t.entries)), 'text-neg') +
      (t.ownLeft != null ? line('Sisa saat pulang', rp(t.ownLeft)) : line('Mode', 'Buru-buru')) +
      (t.titipBy && t.titipBy.length ? t.titipBy.map(function (x) { return line('Titipan ' + esc(x.name) + ' dikembalikan', rp(x.amt)); }).join('') : (hasTitip(t.entries) ? line('Titipan dikembalikan', rp(t.titipLeft || 0)) : '')) + '</div>';
    var byAt = function (a, b) { return b.at - a.at || b.id - a.id; };
    var ownRows = t.entries.filter(function (e) { return !e.titip; }).sort(byAt);
    var list = '<p class="mb-1 pl-1 text-[13px] font-bold text-fg">Uang sendiri</p>' +
      (ownRows.length ? '<div class="flex flex-col gap-2">' + groupedByDay(ownRows, function (e) { return e.at; }, function (e) { return wRow(e, true, true); }) + '</div>' : '<p class="py-3 text-center text-[13px] text-mute">Tidak ada catatan.</p>');
    titMap(t.entries).forEach(function (x) {
      var key = (x.name === 'Tanpa nama' ? '' : x.name).toLowerCase();
      var pr = t.entries.filter(function (e) { return isFor(e, x.name); }).sort(byAt);
      list += '<p class="mb-1 mt-4 pl-1 text-[13px] font-bold text-brandlt">Titipan • ' + esc(x.name) + '</p><div class="flex flex-col gap-2">' + groupedByDay(pr, function (e) { return e.at; }, function (e) { return wRow(e, true, true); }) + '</div>';
    });
    var expBtn = '<button data-exp class="press mb-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-brand/50 bg-brand/10 py-3 text-[14px] font-bold text-brandlt"><i class="fa-solid fa-file-export"></i>Ekspor PNG atau PDF</button>';
    openSheet(t.name, sum1 + expBtn + list, [
      { label: 'Tutup', kind: 'ghost' },
      { label: 'Hapus', kind: 'danger', fn: function () {
        confirmSheet('Hapus riwayat perjalanan?', 'Catatan di riwayat Tunai tidak ikut terhapus.', 'Hapus', function () {
          call(function () { return N.saveTrips(JSON.stringify(tripList().filter(function (x) { return x.id !== id; }))); });
          renderWallet();
          toast('Riwayat perjalanan dihapus');
        });
      } }
    ], function (sh) {
      $('[data-exp]', sh.el).addEventListener('click', function () { sh.close(function () { exportSheet(t); }); });
    });
  }


  // ------------------------------------------------------------ ekspor riwayat (PNG / PDF)

  var EXP_W = 720, EXP_PAGE_H = Math.round(720 * 842 / 595); // rasio A4

  function activeTrip() {
    var w = wal(); if (!w) return null;
    return { id: 0, name: w.name, startAt: w.startAt, endAt: null, quick: !!w.quick, entries: w.entries, ownLeft: w.quick ? null : bal(w.entries).own };
  }

  function periodText(t) { return t.endAt ? tripRange(t) : 'Sejak ' + dateId(t.startAt) + ' (masih berjalan)'; }

  function personRows(t, name) {
    var key = (name === 'Tanpa nama' ? '' : name).toLowerCase();
    return t.entries.filter(function (e) { return (e.titip || e.loan || e.tip) && (e.who || '').trim().toLowerCase() === key; });
  }

  /** Salinan catatan dengan keterangan jenisnya (talangan, ganti, tip, TF) supaya jelas di hasil ekspor. */
  function labelled(e) {
    var base = e.note || (e.tip ? 'Tip' : e.loan ? (e.amount < 0 ? 'Pakai uang sendiri' : 'Ganti uang') : (e.amount > 0 ? 'Uang masuk' : 'Uang keluar'));
    var pre = e.tip ? 'Tip' : e.loan ? (e.amount < 0 ? 'Talangan' : 'Ganti') : '';
    if (pre && e.who && !e.titip) pre += ' ' + e.who;
    var txt = (pre ? pre + ' • ' : '') + base + (e.tf ? ' (TF)' : '');
    return Object.assign({}, e, { note: txt });
  }

  /** Bahan dokumen: judul, ringkasan, dan bagian-bagian catatan (urut dari yang terlama). */
  function exportModel(t, scope) {
    var asc = function (a, b) { return a.at - b.at || a.id - b.id; };
    var own = t.entries.filter(function (e) { return !e.titip; }).sort(asc).map(labelled);
    var start = t.entries.filter(function (e) { return e.start; })[0];
    var m = { title: '', sub: t.name, summary: [], sections: [] };
    function ownSummary() {
      m.summary.push(['Periode', periodText(t)]);
      if (start) m.summary.push(['Uang dibawa', rp(start.amount)]);
      m.summary.push(['Terpakai', rp(spentOf(t.entries))]);
      m.summary.push(t.ownLeft != null ? ['Sisa saat ini', rp(t.ownLeft)] : ['Mode', 'Buru-buru (nominal bawaan tidak dicatat)']);
    }
    if (scope.indexOf('p:') === 0) {
      var nm = scope.slice(2), rows = personRows(t, nm).sort(asc);
      var tr = rows.filter(function (e) { return e.titip; });
      var inn = sum(tr.filter(function (e) { return e.amount > 0; }), function (e) { return e.amount; });
      var outt = sum(tr.filter(function (e) { return e.amount < 0; }), function (e) { return -e.amount; });
      var lo = rows.filter(function (e) { return e.loan; });
      var lent = sum(lo.filter(function (e) { return e.amount < 0; }), function (e) { return -e.amount; });
      var back = sum(lo.filter(function (e) { return e.amount > 0; }), function (e) { return e.amount; });
      var tips = sum(rows.filter(function (e) { return e.tip; }), function (e) { return e.amount; });
      m.title = 'Riwayat Titipan • ' + nm;
      m.summary.push(['Periode', periodText(t)], ['Total diterima', rp(inn)], ['Dipakai atau dikembalikan', rp(outt)], ['Sisa titipan', rp(inn - outt)]);
      if (lent > 0) m.summary.push(['Pakai uang sendiri', rp(lent)], ['Sudah diganti', rp(back)], ['Masih berutang', rp(Math.max(0, lent - back))]);
      if (tips > 0) m.summary.push(['Tip', rp(tips)]);
      m.sections.push({ title: 'Titipan • ' + nm, rows: rows.map(labelled) });
    } else if (scope === 'own') {
      m.title = 'Riwayat Uang Sendiri';
      ownSummary();
      m.sections.push({ title: 'Uang sendiri', rows: own });
    } else {
      m.title = 'Riwayat Perjalanan';
      ownSummary();
      var ppl = titMap(t.entries);
      ppl.forEach(function (x) { m.summary.push(['Sisa titipan ' + x.name, rp(x.amt)]); if (x.owed > 0) m.summary.push(['Berutang ' + x.name, rp(x.owed)]); });
      m.sections.push({ title: 'Uang sendiri', rows: own });
      ppl.forEach(function (x) { m.sections.push({ title: 'Titipan • ' + x.name, rows: personRows(t, x.name).sort(asc).map(labelled) }); });
    }
    return m;
  }

  /** Menggambar dokumen ke satu atau beberapa canvas. pageH = 0 untuk satu gambar panjang (PNG). */
  var EXP_PAL = {
    light: { bg: '#FFFFFF', ink: '#111827', mute: '#6B7280', faint: '#9CA3AF', line: '#E5E7EB', row: '#F1F2F4', accent: '#2979FF', pos: '#1E9E55', neg: '#E03E3E' },
    dark: { bg: '#0B0B10', ink: '#F3F4F6', mute: '#9CA3AF', faint: '#6B7280', line: '#1F2937', row: '#161B26', accent: '#5C9DFF', pos: '#2ECC71', neg: '#FF5252' }
  };

  function drawDoc(m, pageH, dark) {
    var W = EXP_W, P = 40, items = [], K = dark ? EXP_PAL.dark : EXP_PAL.light;
    var meas = document.createElement('canvas').getContext('2d');
    function F(sz, b) { return (b ? 'bold ' : '') + sz + 'px sans-serif'; }
    function fit(ctx, txt, maxW) {
      if (ctx.measureText(txt).width <= maxW) return txt;
      while (txt.length > 1 && ctx.measureText(txt + '…').width > maxW) txt = txt.slice(0, -1);
      return txt + '…';
    }
    items.push({ h: 30, draw: function (c, y) { c.fillStyle = K.accent; c.font = F(12, true); c.fillText('KEUANGAN • DOMPET', P, y + 12); } });
    items.push({ h: 38, draw: function (c, y) { c.fillStyle = K.ink; c.font = F(26, true); c.fillText(fit(c, m.title, W - 2 * P), P, y + 26); } });
    items.push({ h: 30, draw: function (c, y) { c.fillStyle = K.mute; c.font = F(15, false); c.fillText(fit(c, m.sub, W - 2 * P), P, y + 16); } });
    m.summary.forEach(function (r) {
      items.push({ h: 28, draw: function (c, y) {
        c.font = F(14, false); c.fillStyle = K.mute; c.textAlign = 'left'; c.fillText(r[0], P, y + 18);
        c.font = F(14, true); c.fillStyle = K.ink; c.textAlign = 'right'; c.fillText(fit(c, r[1], W - 2 * P - 200), W - P, y + 18); c.textAlign = 'left';
        c.strokeStyle = K.line; c.lineWidth = 1; c.beginPath(); c.moveTo(P, y + 27.5); c.lineTo(W - P, y + 27.5); c.stroke();
      } });
    });
    m.sections.forEach(function (sec) {
      items.push({ h: 46, keep: true, draw: function (c, y) { c.fillStyle = K.accent; c.font = F(17, true); c.fillText(fit(c, sec.title, W - 2 * P), P, y + 34); } });
      if (!sec.rows.length) items.push({ h: 30, draw: function (c, y) { c.fillStyle = K.faint; c.font = F(14, false); c.fillText('Tidak ada catatan.', P, y + 18); } });
      var last = '';
      sec.rows.forEach(function (e) {
        var k = dateId(e.at);
        if (k !== last) {
          last = k;
          items.push({ h: 30, keep: true, draw: function (c, y) { c.fillStyle = K.mute; c.font = F(12, true); c.fillText(dayTitle(e.at), P, y + 22); } });
        }
        items.push({ h: 34, draw: function (c, y) {
          var inn = e.amount >= 0;
          c.font = F(15, false); c.fillStyle = K.ink; c.textAlign = 'left';
          c.font = F(13, false); c.fillStyle = K.mute; c.fillText(timeId(e.at), P, y + 21);
          c.font = F(15, false); c.fillStyle = K.ink;
          c.fillText(fit(c, e.note || (inn ? 'Uang masuk' : 'Uang keluar'), W - 2 * P - 170 - 50), P + 50, y + 21);
          c.font = F(15, true); c.fillStyle = inn ? K.pos : K.neg; c.textAlign = 'right';
          c.fillText((inn ? '+ ' : '- ') + rp(Math.abs(e.amount)), W - P, y + 21); c.textAlign = 'left';
          c.strokeStyle = K.row; c.lineWidth = 1; c.beginPath(); c.moveTo(P, y + 33.5); c.lineTo(W - P, y + 33.5); c.stroke();
        } });
      });
    });

    // Bagi ke halaman.
    var FOOT = 48, limit = pageH ? pageH - FOOT : Infinity, pages = [{ items: [], y: P }];
    items.forEach(function (it, i) {
      var cur = pages[pages.length - 1];
      var need = it.h + (it.keep && items[i + 1] ? items[i + 1].h : 0);
      if (cur.items.length && cur.y + need > limit) { cur = { items: [], y: P }; pages.push(cur); }
      cur.items.push({ it: it, y: cur.y });
      cur.y += it.h;
    });
    var totalH = pageH || Math.ceil(pages[0].y + FOOT);
    var S = totalH > 7000 ? 1 : 2; // gambar panjang sekali dibatasi supaya tidak terlalu besar
    var stamp = new Date();
    return pages.map(function (pg, idx) {
      var cv = document.createElement('canvas');
      cv.width = W * S; cv.height = totalH * S;
      var c = cv.getContext('2d');
      c.scale(S, S);
      c.fillStyle = K.bg; c.fillRect(0, 0, W, totalH);
      c.textBaseline = 'alphabetic';
      pg.items.forEach(function (x) { x.it.draw(c, x.y); });
      c.font = F(11, false); c.fillStyle = K.faint; c.textAlign = 'left';
      c.fillText('Dibuat dengan Keuangan • ' + dateId(stamp.getTime()) + (pages.length > 1 ? ' • Hal ' + (idx + 1) + '/' + pages.length : ''), P, totalH - 22);
      return cv;
    });
  }

  function scopeLabel(scope) { return scope === 'own' ? 'UangSendiri' : (scope === 'all' ? 'Semua' : 'Titipan_' + scope.slice(2)); }

  function exportRun(t, scope, fmt, dark, share) {
    var pages;
    try { pages = drawDoc(exportModel(t, scope), fmt === 'pdf' ? EXP_PAGE_H : 0, !!dark); }
    catch (e) { toast('Gagal membuat gambar: ' + (e && e.message ? e.message : e), 'err'); return; }
    var b64 = pages.map(function (c) { return c.toDataURL('image/png').split(',')[1]; });
    var d = new Date();
    var stamp = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
    var name = 'Dompet_' + t.name + '_' + scopeLabel(scope) + '_' + stamp + (fmt === 'pdf' ? '.pdf' : '.png');
    function fin(r) {
      r = String(r);
      if (r.indexOf('ok:') === 0) toast(r.slice(3));
      else toast('Gagal ekspor: ' + r.replace(/^err:/, ''), 'err');
    }
    try {
      var r0 = N.exportFile(JSON.stringify(b64), name, fmt === 'pdf' ? 'application/pdf' : 'image/png', share ? 'share' : 'save');
      if (r0 && typeof r0.then === 'function') r0.then(fin, function (e) { fin('err:' + e); });
      else fin(r0);
    } catch (e) { fin('err:' + (e && e.message ? e.message : e)); }
  }

  /** Pilih bagian yang diekspor (uang sendiri, tiap orang, atau semuanya) lalu formatnya. */
  function exportSheet(t, only) {
    var scopes = [];
    if (only) scopes.push({ key: only, label: only.indexOf('p:') === 0 ? 'Titipan • ' + only.slice(2) : 'Uang sendiri' });
    else {
      scopes.push({ key: 'all', label: 'Semua dalam satu perjalanan' }, { key: 'own', label: 'Uang sendiri' });
      titMap(t.entries).forEach(function (x) { scopes.push({ key: 'p:' + x.name, label: 'Titipan • ' + x.name }); });
    }
    var html = '<p class="-mt-1 mb-2 text-[12px] font-semibold text-mute">Tema hasil ekspor</p>' +
      segHtml('x_theme', '<i class="fa-solid fa-sun mr-1.5"></i>Terang', '<i class="fa-solid fa-moon mr-1.5"></i>Gelap', '#2979FF', '#2979FF') +
      '<p class="-mt-1 mb-2 text-[12px] font-semibold text-mute">Setelah dibuat</p>' +
      segHtml('x_mode', '<i class="fa-solid fa-download mr-1.5"></i>Simpan ke Download', '<i class="fa-solid fa-share-nodes mr-1.5"></i>Bagikan', '#2979FF', '#2979FF') +
      '<div class="flex flex-col gap-2.5">' + scopes.map(function (sc, i) {
      return '<div class="card flex items-center gap-2 px-4 py-3"><p class="min-w-0 flex-1 truncate text-[14px] font-bold">' + esc(sc.label) + '</p>' +
        '<button data-x="' + i + '" data-f="png" class="press rounded-full border border-brand/50 bg-brand/10 px-3.5 py-1.5 text-[12px] font-bold text-brandlt">PNG</button>' +
        '<button data-x="' + i + '" data-f="pdf" class="press rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white">PDF</button></div>';
    }).join('') + '</div>';
    openSheet('Ekspor riwayat', html, [{ label: 'Tutup', kind: 'ghost' }], function (sh) {
      var tseg = segInit(sh.el, 'x_theme');
      tseg.set(theme === 'light' ? 0 : 1); // bawaannya mengikuti tema aplikasi
      var mseg = segInit(sh.el, 'x_mode');
      mseg.set(0); // bawaannya simpan
      $$('button[data-x]', sh.el).forEach(function (b) {
        b.addEventListener('click', function () {
          var sc = scopes[+b.getAttribute('data-x')], f = b.getAttribute('data-f'), dk = tseg.get() === 1;
          var shr = mseg.get() === 1;
          sh.close(function () { exportRun(t, sc.key, f, dk, shr); });
        });
      });
    });
  }

  // ------------------------------------------------------------ navigasi

  var navBtns = $$('.nav');
  var pill = $('#pill');

  function moveNav(animate) {
    var b = navBtns[ui.tab];
    if (!b.offsetWidth) { requestAnimationFrame(function () { moveNav(false); }); return; }
    if (animate) pill.classList.add('pill-anim'); else pill.classList.remove('pill-anim');
    pill.style.width = b.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + (b.offsetLeft + $('#navrow').offsetLeft) + 'px)';
    navBtns.forEach(function (x, i) {
      x.classList.toggle('text-white', i === ui.tab); x.classList.toggle('text-note', i !== ui.tab);
    });
  }

  function showTab(i, animate) {
    var old = ui.tab;
    ui.tab = i;
    S.forEach(function (s) { s.getAnimations().forEach(function (a) { a.cancel(); }); });
    S.forEach(function (s, n) {
      if (n === i) {
        s.classList.remove('off');
        if (animate && old !== i) {
          s.animate([{ opacity: 0, transform: 'translateX(' + (i > old ? 30 : -30) + 'px)' }, { opacity: 1, transform: 'none' }],
            { duration: 260, easing: EASE, fill: 'backwards' });
        }
      } else if (animate && n === old) {
        var a = s.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (i > old ? -26 : 26) + 'px)' }],
          { duration: 170, easing: 'ease-in', fill: 'forwards' });
        a.onfinish = function () { if (ui.tab !== n) s.classList.add('off'); a.cancel(); };
      } else s.classList.add('off');
    });
    S[i].scrollTop = 0;
    ui.enter = true;
    var sig = renderSig();
    if (sig !== lastSig) { renderAll(); lastSig = sig; } // data sama seperti render terakhir: tak perlu menggambar ulang empat tab
    settle();
    moveNav(animate);
    var fi = $('#fabicon');
    fi.style.transform = 'rotate(' + (i * 90) + 'deg) scale(1)';
    var f = $('#fab');
    f.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  }

  function addCurrent() {
    if (ui.tab === 0) debtForm(null); else if (ui.tab === 1) goalForm(null); else if (ui.tab === 2) cashForm(null); else if (ui.tab === 4) sedekahForm(); else if (ui.tab === 5) pelangganAdd(); else if (wal()) walletForm(null, ui.wtab === 1, '', ui.wtab === 1 ? 'in' : ''); else tripForm();
  }

  function renderAll() { renderDebts(); renderGoals(); renderCash(); renderWallet(); renderSedekah(); renderPelanggan(); }
  var lastSig = '';
  function renderSig() {
    var cfgSig = ''; try { cfgSig = N.settings(); } catch (e) { /* pratinjau */ }
    return new Date().toDateString() + '|' + cfgSig + '|' + ui.filter + '|' + ui.wtab + '|' + JSON.stringify(state);
  }

  window.openTab = function (t, add) {
    sheets.slice().forEach(function (s) { s.close(); });
    showTab(t, true);
    if (add) setTimeout(addCurrent, 250);
  };

  window.handleBack = function () {
    if (sheets.length) { sheets[sheets.length - 1].close(); return true; }
    if (ui.tab === 5 && ui.pcat) { ui.pcat = null; ui.pq = ''; $('#p_q').value = ''; pelGo(-1); return true; }
    if (ui.tab !== 0 && !$('#main').classList.contains('hidden')) { showTab(0, true); return true; }
    return false;
  };

  window.onState = function (s) {
    state = s;
    if (!state.email) return;
    if (!$('#main').classList.contains('hidden')) renderAll();
  };

  // ------------------------------------------------------------ layar masuk

  function showAuth() {
    $('#main').classList.add('hidden');
    var a = $('#auth');
    a.classList.remove('hidden');
    a.innerHTML =
      '<div class="flex min-h-full flex-col justify-center py-8">' +
      '<div class="animate-pop mb-6 flex h-16 w-16 items-center justify-center rounded-[20px] bg-brand text-[28px]"><i class="fa-solid fa-wallet"></i></div>' +
      '<h1 class="animate-fade-up text-[34px] font-bold tracking-tight" style="animation-delay:80ms">' + esc(N.appName()) + '</h1>' +
      '<p class="animate-fade-up mb-7 mt-1.5 text-[14px] text-mute" style="animation-delay:140ms">Masuk agar datamu tersimpan aman di cloud, bukan hanya di HP.</p>' +
      '<div class="animate-fade-up" style="animation-delay:200ms">' + fieldHtml('a_email', 'fa-envelope', 'Email', { type: 'email' }) + '</div>' +
      '<div class="animate-fade-up" style="animation-delay:260ms">' + fieldHtml('a_pass', 'fa-lock', 'Password (min. 6 karakter)', { type: 'password' }) + '</div>' +
      '<p id="a_msg" class="mb-2 min-h-[18px] text-[13px] font-semibold text-neg"></p>' +
      '<button id="a_login" class="press animate-fade-up flex items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-[16px] font-bold" style="animation-delay:320ms">Masuk</button>' +
      '<button id="a_reg" class="press animate-fade-up mt-3 rounded-2xl border border-brand py-4 text-[16px] font-bold" style="animation-delay:380ms">Daftar akun baru</button>' +
      '<button id="a_forgot" class="press animate-fade-up mt-3 py-3 text-[14px] font-bold text-brandlt" style="animation-delay:440ms">Lupa password?</button></div>';
    var busy = false;
    function msg(t, ok) { var m = $('#a_msg'); m.textContent = t; m.className = 'mb-2 min-h-[18px] text-[13px] font-semibold ' + (ok ? 'text-brandlt' : 'text-neg'); }
    function setBusy(b) {
      busy = b;
      $('#a_login').style.opacity = $('#a_reg').style.opacity = b ? '.5' : '1';
      $('#a_login').innerHTML = b ? '<i class="fa-solid fa-spinner fa-spin"></i>' : 'Masuk';
    }
    function check(needPass) {
      var em = $('#a_email').value.trim(), pw = $('#a_pass').value;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { msg(needPass ? 'Email tidak valid.' : 'Isi email dulu, lalu ketuk "Lupa password?".'); a.firstChild.classList.remove('animate-shake'); return null; }
      if (needPass && pw.length < 6) { msg('Password minimal 6 karakter.'); return null; }
      return { em: em, pw: pw };
    }
    $('#a_login').addEventListener('click', function () { if (busy) return; var c = check(true); if (!c) return; msg(''); setBusy(true); N.login(c.em, c.pw); });
    $('#a_reg').addEventListener('click', function () { if (busy) return; var c = check(true); if (!c) return; msg(''); setBusy(true); N.register(c.em, c.pw); });
    $('#a_forgot').addEventListener('click', function () { if (busy) return; var c = check(false); if (!c) return; msg(''); setBusy(true); N.reset(c.em); });
    window.onAuth = function (kind, ok, m) {
      setBusy(false);
      if (kind === 'reset') { msg(m, ok); return; }
      if (!ok) { msg(m); return; }
      state = JSON.parse(N.state());
      a.classList.add('hidden');
      showMain();
    };
  }

  // ------------------------------------------------------------ mulai

  var mainBuilt = false;
  function showMain() {
    $('#appname').textContent = N.appName();
    $('#email').textContent = state.email || '';
    $('#auth').classList.add('hidden');
    $('#main').classList.remove('hidden');
    if (!mainBuilt) { buildScreens(); mainBuilt = true; }
    lastPct = {};
    ui.tab = 0; ui.filter = 0;
    S.forEach(function (s, n) { s.classList.toggle('off', n !== 0); });
    ui.enter = true;
    renderAll();
    settle();
    moveNav(false);
    $('#fabicon').style.transform = 'rotate(0deg)';
    var p = N.takePending();
    if (p) { var parts = p.split(','); setTimeout(function () { window.openTab(+parts[0], parts[1] === 'true'); }, 350); }
  }

  $('#fab').addEventListener('click', addCurrent);
  navBtns.forEach(function (b, i) { b.addEventListener('click', function () { if (i !== ui.tab) showTab(i, true); }); });

  // Tahan salah satu ikon lalu geser tanpa dilepas: halaman ikut berganti, nama menu muncul di atas jari.
  (function () {
    var nav = $('#nav'), drag = null;
    var tip = document.createElement('div');
    tip.className = 'bg-brand text-white';
    tip.style.cssText = 'position:absolute;z-index:30;display:none;pointer-events:none;white-space:nowrap;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;transform:translate(-50%,-100%)';
    nav.parentElement.appendChild(tip);
    nav.style.touchAction = 'none';
    nav.style.userSelect = 'none';
    nav.style.webkitUserSelect = 'none';
    nav.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function showTip(i) {
      var b = navBtns[i], box = nav.parentElement.getBoundingClientRect(), r = b.getBoundingClientRect();
      tip.textContent = b.getAttribute('aria-label');
      tip.style.display = 'block';
      var half = tip.offsetWidth / 2;
      tip.style.left = Math.min(Math.max(r.left + r.width / 2 - box.left, half + 6), box.width - half - 6) + 'px';
      tip.style.top = (nav.getBoundingClientRect().top - box.top - 8) + 'px';
      tip.animate([{ opacity: 0, transform: 'translate(-50%,-70%) scale(.85)' }, { opacity: 1, transform: 'translate(-50%,-100%) scale(1)' }], { duration: 180, easing: 'ease-out' });
    }
    /** Ikon di bawah jari; jari di luar ujung bar dianggap ikon paling tepi. */
    function indexAt(x) {
      for (var i = 0; i < navBtns.length - 1; i++) if (x < navBtns[i].getBoundingClientRect().right) return i;
      return navBtns.length - 1;
    }
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; tip.style.display = 'none';
    }
    nav.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.nav');
      if (!b || drag) return; // geser bisa dimulai dari ikon mana saja
      var i = navBtns.indexOf(b);
      drag = { id: e.pointerId };
      nav.setPointerCapture(e.pointerId);
      if (i !== ui.tab) showTab(i, true);
      showTip(i);
    });
    nav.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var i = indexAt(e.clientX);
      if (i !== ui.tab) { showTab(i, true); showTip(i); }
    });
    nav.addEventListener('pointerup', end);
    nav.addEventListener('pointercancel', end);
    nav.addEventListener('lostpointercapture', end);
  })();
  var syncTimer = null;
  function syncDone(ok) {
    clearTimeout(syncTimer);
    var ic = $('#syncicon'); ic.classList.remove('fa-spin');
    $('#sync').style.opacity = '1';
    toast(ok ? 'Tersinkron dari database' : 'Gagal sinkron. Cek koneksi internet.', ok ? undefined : 'err');
  }
  window.onSync = syncDone;
  $('#sync').addEventListener('click', function () {
    var ic = $('#syncicon');
    if (ic.classList.contains('fa-spin')) return;
    ic.classList.add('fa-spin');
    $('#sync').style.opacity = '.7';
    syncTimer = setTimeout(function () { syncDone(false); }, 30000);
    try { N.sync(); } catch (e) { syncDone(false); }
  });
  // Tema gelap/terang: tersimpan di Kotlin (SharedPreferences) supaya awet dan ikut mengatur warna status bar.
  var theme = 'dark', themeChoice = 'system';
  try { theme = N.theme() === 'light' ? 'light' : 'dark'; } catch (e) { /* mode pratinjau tanpa jembatan */ }
  function applyTheme() {
    document.documentElement.classList.toggle('light', theme === 'light');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#F3F5F9' : '#000000');
  }
  applyTheme();
  // Pengaturan: tema aplikasi, tema widget, bahasa (semuanya tersimpan di Kotlin).
  var cfg = { wtheme: 'system', lang: 'system', eff: 'id' };
  try { var c0 = JSON.parse(N.settings()); cfg.wtheme = c0.wtheme || 'system'; cfg.lang = c0.lang || 'system'; cfg.eff = c0.langEff || 'id'; themeChoice = c0.theme || 'system'; } catch (e) { /* pratinjau */ }
  if (window.setLang) window.setLang(cfg.eff);
  var LANGS = [['system', 'Sistem', '<i class="fa-solid fa-globe"></i>'], ['id', 'Indonesia', 'ID'], ['en', 'English (US)', 'US'], ['jv', 'Basa Jawa', 'JV'], ['su', 'Basa Sunda', 'SU']];
  function sysTheme() { return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; }
  var TRI = [['system', 'fa-circle-half-stroke', 'Sistem'], ['light', 'fa-sun', 'Terang'], ['dark', 'fa-moon', 'Gelap']];
  function tri(id) {
    return '<div id="' + id + '" class="mb-3 flex gap-2">' + TRI.map(function (t) {
      return '<button type="button" data-v="' + t[0] + '" class="tr press flex-1 rounded-2xl border border-line bg-surface py-2.5 text-[13px] font-bold"><i class="fa-solid ' + t[1] + ' mr-1.5"></i>' + t[2] + '</button>';
    }).join('') + '</div>';
  }
  function triInit(root, id, cur, onChange) {
    var btns = $$('button', $('#' + id, root));
    function mark(v) {
      btns.forEach(function (b) {
        var on = b.getAttribute('data-v') === v;
        b.style.borderColor = on ? '#2979FF' : ''; b.style.background = on ? '#2979FF' : ''; b.style.color = on ? '#fff' : '';
      });
    }
    mark(cur);
    btns.forEach(function (b) { b.addEventListener('click', function () { var v = b.getAttribute('data-v'); mark(v); onChange(v); }); });
  }
  function settingsSheet() {
    var langRows = LANGS.map(function (l) {
      return '<button type="button" data-l="' + l[0] + '" class="lg press mb-2 flex w-full items-center rounded-2xl border border-line bg-surface px-4 py-3 text-left text-[14px] font-semibold">' +
        '<span class="mr-3 w-7 text-[11px] font-bold text-mute">' + l[2] + '</span><span class="flex-1">' + l[1] + '</span><i class="ck fa-solid fa-check text-brandlt"></i></button>';
    }).join('');
    var sh = openSheet('Pengaturan',
      '<p class="mb-2 text-[13px] font-bold text-mute">Tema aplikasi</p>' +
      tri('st_app') +
      '<p class="mb-2 mt-1 text-[13px] font-bold text-mute">Tema widget</p>' +
      tri('st_wid') +
      '<p class="-mt-1 mb-3 text-[12px] text-mute">Widget di layar utama mengikuti pilihan ini.</p>' +
      '<p class="mb-2 text-[13px] font-bold text-mute">Bahasa</p>' + langRows,
      [{ label: 'Tutup', kind: 'primary' }],
      function (sh) {
        triInit(sh.el, 'st_app', themeChoice, function (v) {
          themeChoice = v;
          try { N.setTheme(v); } catch (e) { /* abaikan */ }
          theme = v === 'system' ? sysTheme() : v;
          applyTheme();
        });
        triInit(sh.el, 'st_wid', cfg.wtheme, function (v) {
          cfg.wtheme = v;
          try { N.setWidgetTheme(v); } catch (e) { /* abaikan */ }
        });
        function marks() {
          $$('.lg', sh.el).forEach(function (b) {
            var on = b.getAttribute('data-l') === cfg.lang;
            b.style.borderColor = on ? '#2979FF' : '';
            $('.ck', b).style.opacity = on ? '1' : '0';
          });
        }
        marks();
        $$('.lg', sh.el).forEach(function (b) {
          b.addEventListener('click', function () {
            cfg.lang = b.getAttribute('data-l');
            try { N.setLang(cfg.lang); } catch (e) { /* abaikan */ }
            if (cfg.lang === 'system') {
              try { cfg.eff = JSON.parse(N.settings()).langEff || 'id'; } catch (e) { cfg.eff = 'id'; }
            } else cfg.eff = cfg.lang;
            window.setLang(cfg.eff);
            marks();
          });
        });
      });
  }
  $('#settings').addEventListener('click', settingsSheet);
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    var onSys = function () { if (themeChoice === 'system') { theme = sysTheme(); try { N.setTheme('system'); } catch (e) { /* abaikan */ } applyTheme(); } };
    if (mq.addEventListener) mq.addEventListener('change', onSys);
  }

  $('#logout').addEventListener('click', function () {
    confirmSheet('Keluar akun?', 'Data tetap aman di cloud dan muncul lagi saat kamu masuk.', 'Keluar', function () {
      N.logout();
      state = { email: null, debts: [], goals: [], cash: [] };
      showAuth();
    });
  });
  window.addEventListener('resize', function () { moveNav(false); });

  try {
    var s0 = JSON.parse(N.state());
    state = s0;
    if (s0.email) showMain(); else showAuth();
  } catch (err) {
    document.body.insertAdjacentHTML('beforeend', '<p style="color:#FF5252;padding:20px">Gagal memuat: ' + esc(err.message) + '</p>');
  }
})();
