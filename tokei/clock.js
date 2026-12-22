// ===========================
// 日めくり大時計 — 画面の制御。古いタブレットでも動くよう ES5 で書く（Promise・アロー関数・let を使わない）
// 文字は calc.js の clockParts。画面を消さない機能（Screen Wake Lock API）は、使えない端末では設定の案内を出す
// ===========================
(function () {
  'use strict';
  var C = window.Constants, Calc = window.Calc;
  var KEY = 'otasuke_tokei';   // README 12: 接頭辞は otasuke_
  function $(id) { return document.getElementById(id); }

  function load() {
    try { var v = localStorage.getItem(KEY); return Calc.normTokei(v ? JSON.parse(v) : {}); } catch (e) { return Calc.normTokei({}); }
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 保存できなくても動く */ } }

  var opt = load();
  // 画面を消さない設定は、一度「時計をスタート」か「画面いっぱいにする」を押した（設定が保存された）端末でだけ、開いた時に取りにいく
  var keepAwake = false;
  try { keepAwake = localStorage.getItem(KEY) !== null; } catch (e) { /* 保存が無い扱い */ }

  // --- 設定の画面 ---
  function toForm() {
    $('h24').checked = opt.h24; $('wareki').checked = opt.wareki; $('seconds').checked = opt.seconds;
    var r = document.querySelector('input[name="theme"][value="' + opt.theme + '"]'); if (r) r.checked = true;
  }
  function fromForm() {
    var r = document.querySelector('input[name="theme"]:checked');
    opt = Calc.normTokei({ h24: $('h24').checked, wareki: $('wareki').checked, seconds: $('seconds').checked, theme: r ? r.value : 'dark' });
    save(opt);
    document.body.className = opt.theme;
    last = '';
    tick();
  }
  var inputs = document.querySelectorAll('#setup input');
  for (var i = 0; i < inputs.length; i++) inputs[i].addEventListener('change', fromForm);
  $('wl-note').textContent = C.wakeLock.note;

  function showSetup(show) {
    $('setup').hidden = !show;
    $('open-setup').hidden = show;
  }
  $('open-setup').addEventListener('click', function () { showSetup(true); });
  // 「時計をスタート」: 設定の箱を閉じて時計に戻り、画面を消さない設定を取る（時計は開いた時から動いている）
  $('start').addEventListener('click', function () { save(opt); keepAwake = true; showSetup(false); requestWakeLock(); fit(); });

  // --- 全画面 ---
  $('fs').addEventListener('click', function () {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { try { var p = req.call(el); if (p && p.catch) p.catch(function () {}); } catch (e) { /* 使えない端末 */ } }
    else $('wl-status').textContent = 'この端末は画面いっぱいにできません。「ホーム画面に追加」すると、上下の枠が消えることがあります。';
    keepAwake = true; showSetup(false); requestWakeLock(); setTimeout(fit, 300);
  });

  // --- 画面を消さない（Screen Wake Lock API）。ページが隠れると外れるので、見えたときに取り直す ---
  var lock = null;
  function status(t) { $('wl-status').textContent = t; }
  function requestWakeLock() {
    if (!('wakeLock' in navigator) || !navigator.wakeLock.request) {
      status('この端末では、画面を消さない設定をページから使えません。端末の設定で自動ロックを「なし」にしてください。');
      return;
    }
    try {
      navigator.wakeLock.request('screen').then(function (l) {
        lock = l;
        status('このページを開いている間は、画面を消さないようにしました。');
        l.addEventListener('release', function () { lock = null; });
      }, function () {
        status('画面を消さない設定ができませんでした（電池の節約モードなど）。端末の設定で自動ロックを「なし」にしてください。');
      });
    } catch (e) { status('画面を消さない設定ができませんでした。端末の設定で自動ロックを「なし」にしてください。'); }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { last = ''; tick(); if (!lock && keepAwake && $('setup').hidden) requestWakeLock(); }
  });

  // --- 時計 ---
  var last = '';
  function fit() {
    var W = window.innerWidth, H = window.innerHeight;
    var p = Calc.clockParts(new Date(), { h24: opt.h24, wareki: opt.wareki, reiwaStart: C.reiwa.start });
    // 1 文字の幅を、全角 ≒ 1.0em・数字 ≒ 0.6em で見積もる
    function em(s) { var n = 0; for (var i = 0; i < s.length; i++) n += /[0-9: ]/.test(s.charAt(i)) ? 0.6 : 1.0; return n; }
    // 縦長の画面では「午前・午後」を時刻の上の行に分け、時刻を大きくする
    var narrow = W < H * 0.9;
    $('clock').className = narrow ? 'clock narrow' : 'clock';
    var timeEm = em(p.time) + (p.ampm && !narrow ? 0.42 * 2 + 0.2 : 0) + (opt.seconds ? 0.3 * 2 + 0.2 : 0);
    // 月日は曜日と同じ高さまで。年は小さく、横長では月日の左、縦長では月日の上の行。縦長は「月」「日」を小さくして数字を大きくする
    // （YEAR・UNIT の比は tokei.css の .c-year・.narrow .c-unit と同じ）
    var YEAR = 0.4, UNIT = 0.6;
    var dateEm = narrow ? em(p.date) - 2 * (1 - UNIT) : em(p.date) + (em(p.year) + 0.5) * YEAR;
    var tSize = Math.min(H * (narrow ? 0.30 : 0.40), W * 0.92 / timeEm);
    var dSize = Math.min(H * 0.20, W * 0.92 / dateEm);
    var wSize = Math.min(H * 0.20, W * 0.92 / em(p.week));
    // 縦に入る大きさまで、3 つを同じ割合で縮める。時刻が右下の「設定」に横で届く時は、その上で終わらせる
    // 高さの内訳は tokei.css の行の高さ 1.1 と下の余白（日付 0.15・曜日 0.1）、縦長の年の行と午前・午後の行（0.4）
    var total = dSize * (1.25 + (narrow ? YEAR * 1.1 : 0)) + wSize * 1.2 + tSize * (1.1 + (narrow && p.ampm ? 0.48 : 0));
    var GEAR_W = 90, GEAR_H = 62;   // 「設定」のボタンと画面の端までの幅・高さ（px）
    var above = (H - 2 * GEAR_H) / (total - 0.2 * tSize);          // 数字の下端が「設定」の上に来る割合（行の下の空きは字の約 0.1）
    var beside = (W - 2 * GEAR_W) / (tSize * timeEm);              // 時刻が「設定」の左で終わる割合
    var k = Math.min(1, H * 0.94 / total, Math.max(above, beside));
    $('c-time').parentNode.style.fontSize = Math.floor(tSize * k) + 'px';
    $('c-date').style.fontSize = Math.floor(dSize * k) + 'px';
    $('c-week').style.fontSize = Math.floor(wSize * k) + 'px';
  }
  function tick() {
    var d = new Date();
    var p = Calc.clockParts(d, { h24: opt.h24, wareki: opt.wareki, reiwaStart: C.reiwa.start });
    var key = p.year + p.date + p.week + p.ampm + p.time + (opt.seconds ? p.sec : '');
    if (key !== last) {
      last = key;
      $('c-date').innerHTML = '<span class="c-year">' + p.year + ' </span>' + p.date.replace(/[月日]/g, '<span class="c-unit">$&</span>');
      $('c-week').textContent = p.week;
      $('c-ampm').textContent = p.ampm;
      $('c-time').textContent = p.time;
      $('c-sec').textContent = opt.seconds ? p.sec : '';
      fit();
    }
    window.yzUsed?.();
  }
  // 次の秒のはじめに合わせて呼ぶ（呼び出しの列は 1 本だけ）
  function loop() { tick(); setTimeout(loop, 1000 - (Date.now() % 1000) + 20); }
  window.addEventListener('resize', function () { fit(); });
  window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });

  toForm();
  document.body.className = opt.theme;
  showSetup(false);   // 開いた時から時計を出す（Q-415）。設定の箱は右下の「設定」で開く
  loop();
  if (keepAwake) requestWakeLock();

  // オフラインで開けるように（README 13: 登録は sw.js の場所だけ。scope を指定しない）
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('../sw.js').catch(function () {}); });
  }
})();
