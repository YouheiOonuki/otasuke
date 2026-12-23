// ===========================
// 季語カレンダー — 今日の季語・季節の期間・印刷する紙（A4 縦）の HTML。DOM に触らない（tests/kigo.test.js）
// sekki.js のあとに読む。ブラウザでは window.KigoSheet、Node では module.exports
// ===========================
(function (root) {
  'use strict';
  var Sekki = (typeof module !== 'undefined' && module.exports) ? require('./sekki.js') : root.Sekki;
  var Calc = (typeof module !== 'undefined' && module.exports) ? require('../calc.js') : root.Calc;

  var SEASONS = ['春', '夏', '秋', '冬', '新年'];
  var START = { 春: '立春', 夏: '立夏', 秋: '立秋', 冬: '立冬' };
  var NEXT = { 春: '立夏', 夏: '立秋', 秋: '立冬', 冬: '立春' };
  var WEEK = ['日', '月', '火', '水', '木', '金', '土'];

  var esc = Calc.esc;
  function md(iso) { return Number(iso.slice(5, 7)) + '月' + Number(iso.slice(8, 10)) + '日'; }
  function ymd(iso) { return Number(iso.slice(0, 4)) + '年' + md(iso); }
  function prevDay(iso) {
    var d = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) - 1));
    return d.toISOString().slice(0, 10);
  }
  function termDate(year, name, known) {
    var t = Sekki.termsOfYear(year, known).filter(function (x) { return x.name === name; })[0];
    return t;
  }

  /**
   * 季節の期間。today（YYYY-MM-DD）を含む「立春からの 1 年」の中の、その季節の期間
   * 返り値: { season, from, to（前日）, fromName, toName, calc: 計算の値を使ったか }。新年は null
   */
  function period(season, today, known) {
    if (season === '新年') return null;
    var y = Number(today.slice(0, 4));
    var spring = termDate(y, '立春', known);
    if (today < spring.date) y -= 1;                   // 立春より前（1 月など）は、前の年の立春からの 1 年
    var a = termDate(y, START[season], known);
    var b = termDate(season === '冬' ? y + 1 : y, NEXT[season], known);
    return { season: season, from: a.date, to: prevDay(b.date), fromName: START[season], toName: NEXT[season], calc: a.from === 'calc' || b.from === 'calc' };
  }

  // 今日の季語に出してよい日。[はじめ, 終わり]（MM-DD か節気の名。'' は季節の端まで）。1 つだけなら、その日だけ
  // ここに無い語は、その季節のどの日にも出る。日の決まった行事はその日だけ、咲く・渡る・降るなど時期のある語は、その時期の目安
  var DAYS = {
    春一番: ['', '春分'], 梅: ['', '03-20'], 菜の花: ['02-10', '04-30'], 桜: ['03-20', '04-30'], 花見: ['03-20', '04-25'], 蒲公英: ['03-01', ''], 土筆: ['03-01', '04-15'],
    よもぎ: ['03-01', ''], 蝶: ['03-01', ''], 燕: ['03-10', ''], 雲雀: ['03-01', ''], 蛙: ['03-01', ''], 陽炎: ['03-01', ''], 雪解: ['', '04-10'], 山笑う: ['03-10', ''],
    雛祭: ['03-03'], 卒業: ['03-01', '03-31'], 入学: ['04-01', '04-15'], 遠足: ['04-10', ''], 潮干狩: ['03-20', ''], チューリップ: ['03-25', ''], 桃の花: ['03-01', '04-10'],
    衣替え: ['05-20', '06-15'], 鯉幟: ['05-05'], 柏餅: ['05-05'], 若葉: ['', '06-10'], 新緑: ['', '06-10'], 母の日: ['母の日'], 田植: ['', '06-25'], 梅雨: ['06-05', '07-20'], 五月雨: ['06-05', '07-15'],
    紫陽花: ['06-01', '07-15'], 蛍: ['05-25', '07-15'], 蝉: ['07-01', ''], 風鈴: ['06-01', ''], 団扇: ['06-01', ''], 夕立: ['06-15', ''], 雲の峰: ['07-01', ''], 向日葵: ['07-01', ''], 花火: ['07-01', ''],
    浴衣: ['06-15', ''], 夏休み: ['07-20', ''], 海水浴: ['07-01', ''], 扇風機: ['06-01', ''],
    七夕: ['七夕'], 天の川: ['', '09-30'], 朝顔: ['', '09-20'], 西瓜: ['', '09-10'], 盆踊: ['08-13', '08-16'], 稲妻: ['', '10-10'], 台風: ['', '10-31'], 名月: ['十五夜'], 月見: ['十五夜'],
    鰯雲: ['09-01', ''], 秋晴: ['09-10', ''], 夜長: ['09-10', ''], 鈴虫: ['', '10-20'], 蟋蟀: ['08-20', ''], 案山子: ['08-25', '10-25'], 稲刈: ['09-01', '10-25'], 新米: ['09-01', ''], 柿: ['09-20', ''], 栗: ['09-10', ''],
    梨: ['', '10-31'], 葡萄: ['', '10-31'], 秋刀魚: ['09-01', ''], 薄: ['09-01', ''], 萩: ['09-01', '10-15'], 菊: ['09-20', ''], 曼珠沙華: ['09-15', '10-05'], 紅葉: ['10-10', ''], 運動会: ['09-10', '10-31'], 渡り鳥: ['09-10', ''],
    小春: ['', '12-10'], 木枯らし: ['', '12-20'], 時雨: ['', '12-20'], 落葉: ['', '12-31'], 霜: ['11-15', ''], 初雪: ['11-20', '01-20'], 雪: ['12-01', ''], 氷: ['12-01', ''], 雪達磨: ['12-10', ''], 水仙: ['12-10', ''], 山茶花: ['', '01-15'],
    冬至: ['冬至'], 柚子湯: ['冬至'], クリスマス: ['12-25'], 餅搗き: ['12-20', '12-30'], 大晦日: ['12-31'], 年越: ['12-31'], 除夜の鐘: ['12-31'],
    元日: ['01-01'], 初日: ['01-01'], 初夢: ['01-01', '01-03'], 書初: ['01-02', ''], 七草: ['01-07'],
  };
  // 旧暦で動く日（2026〜2050 年）。国立天文台 暦計算室 暦Wiki「七夕」（伝統的七夕）と「名月必ずしも満月ならず」の表（2026-12-23 確認）。表に無い年は出さない
  // https://eco.mtk.nao.ac.jp/koyomi/wiki/BCB7CDBC.html
  // https://eco.mtk.nao.ac.jp/koyomi/wiki/C3E6BDA9A4CECCBEB7EEA4C8A4CF2FCCBEB7EEC9ACA4BAA4B7A4E2CBFEB7EEA4CAA4E9A4BA.html
  var KYUREKI = {
    七夕: '0819 0808 0826 0816 0805 0824 0812 0801 0820 0810 0828 0817 0807 0826 0814 0803 0822 0811 0731 0819 0808 0827 0816 0805 0823'.split(' '),
    十五夜: '0925 0915 1003 0922 0912 1001 0919 0908 0927 0916 1004 0924 0913 1002 0921 0910 0928 0917 1005 0925 0915 1004 0922 0911 0930'.split(' '),
  };
  /** DAYS の端 → 'MM-DD'。年で動く日は、節気・5 月の第 2 日曜・旧暦の表から。出せない年は null */
  function dayOf(name, year, known) {
    if (/^\d/.test(name)) return name;
    if (name === '母の日') return '05-' + ('0' + (14 - (new Date(Date.UTC(year, 4, 1)).getUTCDay() + 6) % 7)).slice(-2);
    if (KYUREKI[name]) { var k = KYUREKI[name][year - 2026]; return k ? k.slice(0, 2) + '-' + k.slice(2) : null; }
    return termDate(year, name, known).date.slice(5);
  }
  /** 語 → その年度の季節の中で出してよい日 { from, to }（YYYY-MM-DD）。start・end は季節の最初と最後の日。出せない年は null */
  function windowOf(word, start, end, known) {
    var w = DAYS[word];
    if (!w) return { from: start, to: end };
    var y = Number(start.slice(0, 4));
    function at(name) {
      var d = dayOf(name, y, known);
      if (d && y + '-' + d < start) d = dayOf(name, y + 1, known), d = d && (y + 1) + '-' + d;   // 冬の、年が明けた後
      else if (d) d = y + '-' + d;
      return d;
    }
    var from = w[0] ? at(w[0]) : start, to = w.length < 2 ? from : w[1] ? at(w[1]) : end;
    return from && to ? { from: from, to: to } : null;
  }
  function nextDay(iso) { return new Date(Date.parse(iso) + 86400000).toISOString().slice(0, 10); }

  /**
   * 今日の季節と、今日の季語（1/1〜1/7 は新年の季語から）。
   * 季節の最初の日から順に、出してよい語のうち、いちばん長く出ていない語を 1 つずつ選ぶ。その日だけの語が在る日は、それを先に出す
   */
  function today(iso, data, known) {
    var s = Sekki.seasonOf(iso, known), y = iso.slice(0, 4);
    var season = s.newYear ? '新年' : s.season;
    var start = s.newYear ? y + '-01-01' : s.start, end = s.newYear ? y + '-01-07' : prevDay(s.next);
    var list = data.filter(function (r) { return r[0] === season; }), n = list.length, salt = Number(start.slice(0, 4)) * 11;
    var items = list.map(function (r, i) { return { r: r, w: windowOf(r[1], start, end, known), last: '', order: ((i + salt) * 7) % n * n + i }; });   // 7 とびの順（似た語が続かない）。年ごとに始まりを変える
    var only = function (x) { return x.w.from === x.w.to; };
    for (var d = start, rank; ; d = nextDay(d)) {
      if (season === '新年' || d.slice(5) > '01-07' || d.slice(5) < '01-01') {
        rank = items.filter(function (x) { return x.w && x.w.from <= d && d <= x.w.to; })
          .sort(function (a, b) { return only(b) - only(a) || (a.last < b.last ? -1 : a.last > b.last ? 1 : a.order - b.order); });
        if (d < iso) rank[0].last = d;
      }
      if (d === iso) break;
    }
    // ほかの 3 つ: 同じ日だけの語、残りは順番の離れた所から（あすの語を並べない）
    var pick = rank.filter(function (x, i) { return i === 0 || only(x); }), rest = rank.slice(pick.length);
    for (var k = 1, m = 4 - pick.length; k <= m; k++) pick.push(rest[Math.floor(k * rest.length / (m + 1))]);
    return { season: season, base: s.season, pick: pick.slice(0, 4).map(function (x) { return x.r; }), period: period(s.season, iso, known), next: s.next, nextName: s.nextName, nextSeason: s.nextSeason };
  }

  // 1 枚に入る数（形と大きさ）
  var PER = { table: { normal: 18, large: 12 }, words: { normal: 39, large: 24 } };
  var COLS = { normal: 3, large: 2 };

  /**
   * 印刷する紙。d = normKigo の形（season は 'now' を解決したもの）。
   * 返り値: { html, sheets }
   */
  function buildSheets(d, data, todayISO, known, credit) {
    var seasons = d.season === 'all' ? SEASONS : [d.season];
    var html = '', n = 0;
    seasons.forEach(function (season) {
      var list = data.filter(function (r) { return r[0] === season; });
      var per = PER[d.form][d.size];
      var pages = Math.ceil(list.length / per);
      per = Math.ceil(list.length / pages);   // 枚ごとの数をならす（最後の 1 枚だけ少なくならないように）
      var p = period(season, todayISO, known);
      var sub = p ? START[season] + '（' + ymd(p.from) + '）から、' + NEXT[season] + 'の前日（' + md(p.to) + '）まで' : '正月に使う季語';
      for (var pg = 0; pg < pages; pg++) {
        var part = list.slice(pg * per, (pg + 1) * per);
        var body = '';
        if (d.form === 'table') {
          body = '<table class="kg-table"><tbody>' + part.map(function (r) {
            return '<tr><th><span class="kg-w">' + esc(r[1]) + '</span>' + (d.yomi && r[2] ? '<span class="kg-y">' + esc(r[2]) + '</span>' : '') + '</th><td>' + esc(r[3]) + '</td></tr>';
          }).join('') + '</tbody></table>';
        } else {
          body = '<ul class="kg-grid cols' + COLS[d.size] + '">' + part.map(function (r) {
            return '<li><span class="kg-w">' + esc(r[1]) + '</span>' + (d.yomi && r[2] ? '<span class="kg-y">' + esc(r[2]) + '</span>' : '') + '</li>';
          }).join('') + '</ul>';
        }
        html += '<div class="sheet kg-sheet kg-' + d.size + (n > 0 ? ' kg-more' : '') + '"><div class="kg-in">' +
          '<div class="kg-head"><div class="kg-title">' + esc(season) + 'の季語' + (pages > 1 ? '（' + (pg + 1) + '/' + pages + '）' : '') + '</div>' +
          '<div class="kg-sub">' + esc(sub) + '</div></div>' + body +
          '<div class="kg-foot">季節の区切りは歳時記の一般的な分け方（立春・立夏・立秋・立冬）。季語の季節は国語辞典（デジタル大辞泉・精選版 日本国語大辞典）で確かめました。</div>' +
          '</div>' + (d.credit ? credit : '') + '</div>';
        n++;
      }
    });
    return { html: html, sheets: n };
  }

  /** 日付の見出し（2026年9月25日（金）） */
  function dateLabel(iso) {
    var w = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))).getUTCDay();
    return ymd(iso) + '（' + WEEK[w] + '）';
  }

  var API = { SEASONS: SEASONS, PER: PER, period: period, today: today, DAYS: DAYS, dayOf: dayOf, buildSheets: buildSheets, dateLabel: dateLabel, md: md, ymd: ymd, prevDay: prevDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.KigoSheet = API;
})(this);
