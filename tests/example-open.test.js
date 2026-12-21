// 開いた時点で例の出来上がりが見える（honmono・kenshin・tejun。Q-2236）。
// app.js を小さな偽の画面で動かし、例が「自分で入れた時」と同じ出来上がりであること、保存・紙・書き出し・共有に入らないことを見る
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../constants.js');
const Calc = require('../calc.js');
const H = require('../honmono/check.js');
const PslData = require('../honmono/psl-data.js');
const K = require('../kenshin/kenshin-calc.js');
const V = require('../kenshin/kenshin-values.js');

/** app.js を動かす。saved: 端末の保存、share: 共有リンクの中身。返りの writes が保存への書き込みの全部 */
function open(app, { saved = null, share = null } = {}) {
  const els = {}, writes = [], blobs = [], radios = {};
  let store = saved, shareOpt, backupOpt;
  const el = () => {
    const cls = new Set(), on = {};
    return {
      value: '', textContent: '', innerHTML: '', hidden: false, checked: false, options: [], attrs: {}, on,
      classList: { toggle: (c, f) => { if (f) cls.add(c); else cls.delete(c); }, contains: (c) => cls.has(c) },
      addEventListener: (t, f) => { (on[t] ||= []).push(f); },
      setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; },
      insertAdjacentHTML() {}, focus() {}, scrollIntoView() {}, appendChild() {}, click() {}, remove() {},
      querySelectorAll: () => [],
      querySelector: (s) => {
        const m = /name="(\w+)"\](?:\[value="(\w*)"\]|:checked)/.exec(s);
        if (!m) return null;
        if (m[2] === undefined) return { value: radios[m[1]] || '' };
        return { set checked(x) { if (x) radios[m[1]] = m[2]; } };
      },
    };
  };
  const $ = (id) => (els[id] ||= el());
  const document = { getElementById: $, createElement: el, body: el(), querySelector: () => null, querySelectorAll: () => [] };
  const window = {
    Constants: C, Calc, Honmono: H, PslData, KenshinCalc: K, KenshinValues: V, YorozuScreen: { detailsSummary() {} }, confirm: () => true, addEventListener() {},
    Otasuke: {
      $, esc: Calc.esc, fitPreview() {}, watchPreview() {}, printSetup() {}, registerSW() {}, credit: () => '', readShare: () => share,
      shareSetup: (o) => { shareOpt = o; }, backupSetup: (o) => { backupOpt = o; },
      store: { get: () => store, set: (k, v) => { store = JSON.parse(JSON.stringify(v)); writes.push(store); return true; } },
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', app), 'utf8'), {
    window, document, navigator: {}, location: { protocol: 'http:', hostname: 'x' }, console,
    setTimeout: (f) => { f(); return 0; }, clearTimeout() {}, URL: { createObjectURL: () => '', revokeObjectURL() {} },
    Blob: function (parts) { blobs.push(parts.join('')); },
  });
  const fire = (id, type, e = {}) => { for (const f of $(id).on[type] || []) f.call($(id), { target: $(id), ...e }); };
  return { $, fire, writes, blobs, share: () => shareOpt, backup: () => backupOpt };
}

test('honmono: 開いた時点の例 ＝「例を入れる」を押した時の出来上がり。欄は空のまま。自分の文を入れたら替わり、消したら例に戻る', () => {
  const p = open('honmono/app.js');
  const first = p.$('out').innerHTML;
  assert.equal(p.$('text').value, '');
  assert.equal(p.$('result').attrs['aria-live'], 'off');
  assert.match(first, /この画面は「安全」とは判定しません。/);
  assert.match(first, /<span class="ex-tag">例<\/span>【ヤマト運輸】/);
  p.fire('sample', 'click');
  const pressed = p.$('out').innerHTML;
  assert.match(pressed, /確認すべき点 <strong>7<\/strong> つ/);
  assert.doesNotMatch(pressed, /ex-tag/);
  assert.equal(first.slice(first.indexOf('<p class="summary">')), pressed);
  assert.equal(p.$('result').attrs['aria-live'], 'polite');
  p.$('text').value = 'https://www.example.org/';
  p.fire('text', 'input');
  assert.doesNotMatch(p.$('out').innerHTML, /ex-tag|ヤマト/);
  p.fire('clear', 'click');
  assert.equal(p.$('out').innerHTML, first);
});

// 前の「例を入れて見る」のボタンが入れていた 6 回分
const ROWS = [
  ['2019-06', 154.2, 52.1, 78.0, 124, 76, 92, 5.5, 128, 66, 98, 21, 17, 24, 72.4, 4.6],
  ['2020-06', 154.0, 53.0, 79.5, 128, 78, 95, 5.6, 134, 64, 112, 22, 19, 26, 70.8, 4.8],
  ['2021-07', 153.8, 54.2, 81.0, 131, 80, 98, 5.7, 141, 61, 126, 24, 22, 29, 69.5, 5.0],
  ['2022-06', 153.7, 54.8, 82.5, 136, 83, 101, 5.8, 146, 60, 138, 25, 24, 31, 67.9, 5.1],
  ['2023-06', 153.5, 55.6, 83.0, 138, 84, 104, 5.9, 139, 62, 131, 23, 21, 30, 66.2, 5.2],
  ['2024-06', 153.4, 55.1, 82.0, 133, 82, 99, 5.8, 132, 63, 120, 22, 20, 28, 65.0, 5.0],
];
const INPUT = V.ITEMS.filter((i) => !i.calc).map((i) => i.key);
const EX = { people: [{ name: '例（架空の数字）', sex: 'f', records: ROWS.map((r, i) => ({ when: r[0], random: i === 2, v: Object.fromEntries(INPUT.map((k, j) => [k, r[j + 1]])) })) }], cur: 0 };

test('kenshin: 開いた時点の例のグラフ ＝ 前のボタンで同じ 6 回分を入れた時のグラフ', () => {
  const a = open('kenshin/app.js'), b = open('kenshin/app.js', { saved: EX });
  assert.equal((a.$('charts').innerHTML.match(/<figure /g) || []).length, V.ITEMS.length);
  for (const id of ['charts', 'result-sum', 'legend', 'pick-when', 'empty-items']) assert.equal(a.$(id).innerHTML + a.$(id).textContent, b.$(id).innerHTML + b.$(id).textContent, id);
  assert.equal(a.$('result-sum').textContent, '例（架空の数字）: 6 回分（2019〜2024年）');
  assert.equal(a.$('charts').classList.contains('is-example'), true);
  assert.equal(b.$('charts').classList.contains('is-example'), false);
});

test('kenshin: 例は保存・印刷する紙・記録の一覧・CSV・バックアップに入らない', () => {
  const p = open('kenshin/app.js');
  assert.deepEqual(p.writes, [], '開いただけでは保存しない');
  assert.equal(p.$('sheets').innerHTML, '');
  assert.equal(p.$('print-host').hidden, true);
  assert.equal(p.$('print').hidden, true);
  assert.equal(p.$('open-entry').hidden, false);
  assert.match(p.$('rec-table').innerHTML, /まだありません/);
  assert.match(p.$('person').innerHTML, /1人目（0 回）/);
  p.fire('csv-export', 'click');
  assert.deepEqual(p.blobs, []);
  assert.equal(p.$('csv-msg').textContent, 'まだ記録がありません。');
  assert.equal(p.backup().beforeExport, undefined, 'バックアップは端末の保存だけを書き出す（common.js）');
  // 名前を入れても、保存に入るのは名前だけ
  p.$('pname').value = '母';
  p.fire('pname', 'input');
  assert.deepEqual(p.writes.at(-1).people, [{ name: '母', sex: '', records: [] }]);
  assert.match(p.$('result-sum').textContent, /^例（架空の数字）/);
  // 自分の 1 回を保存したら、例は消えて、自分の 1 回だけになる
  p.$('e-year').value = '2025'; p.$('e-month').value = ''; p.$('e-sbp').value = '120';
  p.fire('e-save', 'click');
  assert.deepEqual(p.writes.at(-1).people, [{ name: '母', sex: '', records: [{ when: '2025', random: false, v: { sbp: 120 } }] }]);
  assert.equal(p.$('charts').classList.contains('is-example'), false);
  assert.equal(p.$('result-sum').textContent, '母: 1 回分（2025〜2025年）');
  assert.equal(p.$('print').hidden, false);
  assert.match(p.$('sheets').innerHTML, /母 さんの健診結果の推移/);
  assert.doesNotMatch(p.$('sheets').innerHTML + p.$('charts').innerHTML, /例（架空|2019|2024/);
  p.fire('csv-export', 'click');
  assert.equal(p.blobs.length, 1);
  assert.equal(p.blobs[0].trim().split('\r\n').length, 2);
  assert.doesNotMatch(p.blobs[0], /例|2019/);
});

test('kenshin: 端末の本人の記録はそのまま。ほかの人に記録があれば、空の人にも例を出さない', () => {
  const saved = { people: [{ name: '父', sex: 'm', records: [{ when: '2025-05', random: false, v: { sbp: 150 } }] }, { name: '母', sex: 'f', records: [] }], cur: 1 };
  const before = JSON.stringify(saved), p = open('kenshin/app.js', { saved });
  assert.deepEqual(p.writes, []);
  assert.equal(JSON.stringify(saved), before);
  assert.equal(p.$('charts').innerHTML, '');
  assert.match(p.$('result-sum').textContent, /^まだ記録がありません/);
});

const LINE = C.steps.templates.line;
test('tejun: 開いた時点の例のカード ＝ ひな形「LINE で写真を送る」を選んだ時のカード（A4・2 枚どり）', () => {
  for (const layout of ['a4', 'a5']) {
    const p = open('tejun/app.js', { saved: { layout } });
    const first = p.$('sheets').innerHTML;
    assert.equal(first.split(Calc.esc(LINE.steps[4])).length - 1, layout === 'a5' ? 2 : 1);
    assert.equal(p.$('sheets').classList.contains('is-example'), true);
    assert.equal(p.$('pages-note').textContent, '例・A4 縦 1 枚');
    assert.equal(p.$('title').value + p.$('steps').value, '');
    assert.deepEqual(p.writes, []);
    assert.deepEqual([p.share().get().title, p.share().get().steps.length, p.share().note], ['', 0, '例は入っていません。']);
    p.backup().beforeExport();
    assert.deepEqual([p.writes.at(-1).title, p.writes.at(-1).steps], ['', []]);
    p.$('tpl').value = 'line';
    p.fire('tpl', 'change');
    assert.equal(p.$('sheets').innerHTML, first);
    assert.equal(p.$('sheets').classList.contains('is-example'), false);
    assert.equal(p.$('pages-note').textContent, 'A4 縦 1 枚');
  }
});

test('tejun: 本人のカード・電話だけの入力・白紙・共有リンクでは例を出さない', () => {
  const none = (p) => { assert.equal(p.$('sheets').classList.contains('is-example'), false); assert.doesNotMatch(p.$('sheets').innerHTML, /LINE/); };
  const own = { title: '電話に出る', steps: [{ text: '緑を押す', photo: '' }] }, before = JSON.stringify(own);
  const a = open('tejun/app.js', { saved: own });
  none(a);
  assert.match(a.$('sheets').innerHTML, /緑を押す/);
  assert.equal(JSON.stringify(own), before);
  assert.deepEqual(a.writes, []);
  none(open('tejun/app.js', { saved: { helpTel: '090-0000-0000' } }));
  none(open('tejun/app.js', { share: { t: 'tejun', title: '', steps: [] } }));
  const b = open('tejun/app.js');
  b.$('tpl').value = 'blank';
  b.fire('tpl', 'change');
  none(b);
  assert.equal((b.$('sheets').innerHTML.match(/class="tx empty"/g) || []).length, 5, '手で書く空のカード');
});
