// 「このメール・SMS は本物？」のテスト: punycode・Public Suffix List・似せた綴り・名乗りとリンク先のずれ・「安全」と言わないこと・送信しないこと
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');
const H = require('../honmono/check.js');
const PSL_DATA = require('../honmono/psl-data.js');
const C = require('../constants.js');
const psl = new H.Psl(PSL_DATA);
const BRANDS = C.honmono.brands;
const ROOT = path.join(__dirname, '..');
const run = (t) => H.analyze(t, BRANDS, psl);
const codes = (l) => l.points.map((p) => p.code);

test('punycode の復号は Node（WHATWG URL）と同じ結果', () => {
  for (const d of ['xn--mazon-3ve.com', 'xn--cckwcxetd.com', 'xn--pple-43d.com', 'xn--wgv71a119e.jp', 'xn--eckwd4c7c.xn--zckzah', 'www.example.com', 'xn--80ak6aa92e.com']) {
    assert.equal(H.toUnicode(d), url.domainToUnicode(d), d);
  }
  assert.equal(H.toAscii('アマゾン.com'), 'xn--cckwcxetd.com');
  assert.equal(H.toAscii('ＡＭＡＺＯＮ.co.jp'), 'amazon.co.jp');   // 全角はブラウザと同じく英数字に直る
});

test('Public Suffix List: 持ち主の単位（登録ドメイン）', () => {
  const cases = [
    ['www.amazon.co.jp', 'amazon.co.jp', 'co.jp'],
    ['kuronekoyamato.co.jp.redelivery.example.com', 'example.com', 'com'],
    ['www.nta.go.jp', 'nta.go.jp', 'go.jp'],
    ['my-shop.pages.dev', 'my-shop.pages.dev', 'pages.dev'],          // PRIVATE の部
    ['foo.bar.city.kawasaki.jp', 'city.kawasaki.jp', 'kawasaki.jp'],  // 例外の規則（!city.kawasaki.jp）
    ['a.b.kawasaki.jp', 'a.b.kawasaki.jp', 'b.kawasaki.jp'],          // ワイルドカード（*.kawasaki.jp）
    ['www.pref.tokyo.lg.jp', 'tokyo.lg.jp', 'lg.jp'],
    ['foo.example.unknowntld', 'example.unknowntld', 'unknowntld'],   // 一覧に無い終わり方は最後のラベル
  ];
  for (const [host, reg, suf] of cases) {
    const s = psl.split(host);
    assert.equal(s.registrable, reg, host);
    assert.equal(s.suffix, suf, host);
  }
  assert.equal(psl.split('co.jp').registrable, null);
  assert.equal(psl.split('my-shop.pages.dev').isPrivate, true);
  assert.equal(psl.split('www.amazon.co.jp').isPrivate, false);
  assert.match(PSL_DATA.version, /^\d{4}-\d{2}-\d{2}_/);
  assert.match(fs.readFileSync(path.join(ROOT, 'honmono/psl-data.js'), 'utf8'), /Mozilla Public\n\/\/ License, v\. 2\.0/);
});

test('公式のドメイン: 各社の値は Public Suffix List で見て登録ドメインそのもの', () => {
  assert.equal(BRANDS.length, 40);
  const seen = new Set();
  for (const b of BRANDS) {
    assert.ok(b.id && b.name && (b.domains.length || b.hosts.length), b.id);
    for (const p of b.parents || []) assert.ok(BRANDS.some((o) => o.id === p), b.id + ' の parents ' + p);
    if (b.parents) { assert.match(b.url, /^https:\/\//, b.id); assert.ok(b.src, b.id); assert.match(b.checked, /^\d{4}-\d{2}-\d{2}$/, b.id); }
    // 登録ドメインを分け合うホスト名は、その登録ドメインを持つ parents がある
    for (const h of b.hosts || []) assert.ok(BRANDS.some((o) => b.parents.includes(o.id) && o.domains.includes(psl.split(h).registrable)), h);
    for (const d of b.domains) {
      assert.equal(psl.split(d).registrable, d, b.id + ' ' + d);
      assert.ok(!seen.has(d), d); seen.add(d);
    }
    if (b.note) { assert.match(b.url, /^https:\/\//, b.id); assert.ok(b.src, b.id); }
  }
  // 使い方ページの一覧と数がそろっている
  const guide = fs.readFileSync(path.join(ROOT, 'honmono/guide.html'), 'utf8');
  assert.match(guide, new RegExp('確かめた ' + BRANDS.length + ' 社・機関'));
  for (const b of BRANDS) for (const d of b.domains.concat(b.hosts || [])) assert.ok(guide.includes(d), 'guide に ' + d + ' が無い');
  assert.ok(guide.includes(PSL_DATA.version), 'guide の PSL の版');
});

test('公式と同じドメインは「確かめたドメインと同じ」とだけ言い、確認すべき点は 0', () => {
  const r = run('Amazon のご注文 https://www.amazon.co.jp/gp/css/order-history');
  assert.equal(r.links.length, 1);
  assert.deepEqual(codes(r.links[0]), []);
  assert.equal(r.links[0].official.id, 'amazon');
  assert.match(r.links[0].infos[0].msg, /本物かどうかは、これでは分かりません/);
});

test('三井住友カードと三井住友銀行を取り違えない（Q-2235）', () => {
  const msgs = (r) => r.links.concat(r.emails).flatMap((l) => l.points.concat(l.infos)).map((p) => p.msg).join('\n');
  const ids = (r) => r.mentioned.map((b) => b.id);
  // カードを名乗る文: 銀行の名前はどこにも出ない
  const a = run('【三井住友カード】ご利用確認のお願い https://smbc-card.com.security-check.xyz/login 本日中に確認してください');
  assert.equal(a.links[0].registrable, 'security-check.xyz');
  assert.deepEqual(codes(a.links[0]), ['brand-in-sub', 'mention']);
  assert.match(msgs(a), /文は 三井住友カード を名乗っていますが/);
  assert.doesNotMatch(msgs(a), /三井住友銀行/);
  for (const t of ['三井住友カード（SMBCグループ） https://example.com/', 'SMBCカード https://example.com/', '三井住友カード https://smbc-card-login.xyz/',
    'https://smbc-card.com.smbc-card-login.xyz/', 'https://smbc-cord.com/']) {
    const r = run(t);
    assert.ok(r.links[0].points.length, t);
    assert.match(msgs(r), /三井住友カード/, t);
    assert.doesNotMatch(msgs(r), /三井住友銀行/, t);
  }
  // 公式のドメインだけ
  const b = run('https://www.smbc-card.com/mem/index.jsp');
  assert.deepEqual(codes(b.links[0]), []);
  assert.equal(b.links[0].official.id, 'smbccard');
  // 公式の案内に載っているメールの送信元。リンクのときは公式サイトとは言わない
  const m = run('三井住友カード <info@contact.vpass.ne.jp>');
  assert.deepEqual(codes(m.emails[0]), []);
  assert.equal(m.emails[0].official.id, 'smbccard');
  assert.equal(run('https://vpass.ne.jp/').links[0].official, null);
  // 銀行は今までどおり
  for (const t of ['三井住友銀行 https://example.com/', 'SMBC https://example.com/', '【SMBCダイレクト】 https://smbc-card.xyz/']) assert.ok(ids(run(t)).includes('smbc'), t);
  assert.deepEqual(ids(run('三井住友銀行と三井住友カードから https://example.com/')), ['smbc', 'smbccard']);
  assert.deepEqual(run('https://smbc-login.xyz/').links[0].lookalike.map((x) => x.id), ['smbc']);
  assert.match(msgs(run('https://smbc.co.jp.example.com/')), /三井住友銀行 の名前がありますが/);
});

// [id, 文の名前, 本物の URL, 似せたドメイン（登録ドメインの側に名前）]。どれも parents の会社の名前は出ない
const SIBLINGS = [
  ['mufgbank', '三菱UFJ銀行', 'https://www.bk.mufg.jp/', null],
  ['nicos', '三菱UFJニコス', 'https://www.cr.mufg.jp/', null],
  ['mufgtrust', '三菱UFJ信託銀行', 'https://www.tr.mufg.jp/', null],
  ['mufgsc', '三菱UFJモルガン・スタンレー証券', 'https://www.sc.mufg.jp/', null],
  ['esmart', '三菱UFJ eスマート証券', 'https://kabu.com/', ['kabu.top']],
  ['smbcnikko', 'SMBC日興証券', 'https://www.smbcnikko.co.jp/', ['smbcnikko.top', 'smbcnikko-login.xyz', 'smbcnlkko.com']],
  ['smbctrust', 'SMBC信託銀行', 'https://www.smbctb.co.jp/', ['smbctb.top', 'smbctb-login.xyz']],
  ['smbccf', 'SMBCコンシューマーファイナンス', 'https://www.smbc-cf.com/', ['smbc-cf.top', 'smbc-cf-login.xyz']],
  ['rakutencard', '楽天カード', 'https://www.rakuten-card.co.jp/', ['rakuten-card.top', 'rakuten-card-login.xyz', 'rakuten-cord.com', 'rakutencard.xyz']],
  ['rakutenbank', '楽天銀行', 'https://www.rakuten-bank.co.jp/', ['rakuten-bank.top', 'rakuten-bank-login.xyz', 'rakuten-bamk.com']],
  ['rakutensec', '楽天証券', 'https://www.rakuten-sec.co.jp/', ['rakuten-sec.top', 'rakuten-sec-login.xyz', 'rakuten-sec1.com']],
  ['rakutenlife', '楽天生命', 'https://www.rakuten-life.co.jp/', ['rakuten-life.top', 'rakuten-life-login.xyz', 'rakuten-1ife.com']],
  ['paypaycard', 'PayPayカード', 'https://www.paypay-card.co.jp/', ['paypay-card.top', 'paypay-card-login.xyz', 'paypay-cord.com']],
  ['paypaybank', 'PayPay銀行', 'https://www.paypay-bank.co.jp/', ['paypay-bank.top', 'paypay-bank-login.xyz']],
  ['paypaysec', 'PayPay証券', 'https://www.paypay-sec.co.jp/', ['paypay-sec.top', 'paypay-sec-login.xyz']],
  ['jibunbank', 'auじぶん銀行', 'https://www.jibunbank.co.jp/', ['jibunbank.top', 'jibunbank-login.xyz', 'jibunbamk.com']],
  ['aupaycard', 'au PAY カード', 'https://www.kddi-fs.com/', ['kddi-fs.top', 'kddi-fs-login.xyz']],
  ['saisonam', 'セゾン投信', 'https://www.saison-am.co.jp/', ['saison-am.top', 'saison-am-login.xyz']],
  ['applehikkoshi', 'アップル引越センター', 'https://www.apple-hikkoshi.co.jp/', ['apple-hikkoshi.top', 'apple-hikkoshi-login.xyz', 'apple-hikoshi.com']],
];
test('名前の一部が同じ会社: 本物は自分の名前で出て、似せた綴りは会社ごとに知らせる（Q-2235）', () => {
  assert.deepEqual(BRANDS.filter((b) => b.parents && b.id !== 'smbccard').map((b) => b.id).sort(), SIBLINGS.map((s) => s[0]).sort());
  for (const [id, word, real, fakes] of SIBLINGS) {
    const b = BRANDS.find((o) => o.id === id);
    // 本物のドメイン
    const own = run(word + ' ' + real);
    assert.deepEqual(codes(own.links[0]), [], real);
    assert.equal(own.links[0].official.id, id, real);
    assert.ok(own.links[0].infos[0].msg.startsWith(b.name + ' の公式サイト'), real);
    for (const d of b.domains) assert.equal(run('https://www.' + d + '/').links[0].official.id, id, d);
    // 名指しした文
    const m = run('【' + word + '】ご確認ください https://example.com/');
    assert.deepEqual(m.mentioned.map((x) => x.id), [id], word);
    assert.deepEqual(codes(m.links[0]), ['mention'], word);
    // 似せた綴り
    for (const f of fakes || []) {
      const l = run('https://' + f + '/').links[0];
      assert.ok(codes(l).includes('lookalike'), f);
      assert.deepEqual(l.lookalike.map((x) => x.id), [id], f);
      assert.equal(l.official, null, f);
    }
    // 左側に本物のドメインを入れたもの
    const host = new URL(real).host;
    for (const f of [host + '.example.com', host + '.security-check.xyz']) {
      const l = run('https://' + f + '/').links[0];
      assert.ok(codes(l).includes('brand-in-sub'), f);
      assert.ok(l.points[0].msg.includes('に ' + b.name + ' の名前があります'), f + ' ' + l.points[0].msg);
    }
  }
});

test('名前の一部が同じ会社: もとの会社の知らせは減らない（Q-2235）', () => {
  const look = (h) => run('https://' + h + '/').links[0].lookalike.map((x) => x.id);
  for (const [h, id] of [['rakuten-login.xyz', 'rakuten'], ['rakuten-security.xyz', 'rakuten'], ['rakuten-sms.top', 'rakuten'], ['paypay-login.top', 'paypay'], ['paypay-security.top', 'paypay'],
    ['mufg-login.xyz', 'mufg'], ['mufg-card.top', 'mufg'], ['smbc-id.top', 'smbc'], ['saison-id.com', 'saison'], ['kddi-login.xyz', 'au'], ['apple-login.xyz', 'apple']]) {
    assert.deepEqual(look(h), [id], h);
  }
  for (const [t, id] of [['楽天', 'rakuten'], ['PayPay', 'paypay'], ['三菱UFJ', 'mufg'], ['セゾン', 'saison'], ['Apple ID', 'apple'], ['アップル', 'apple'], ['au', 'au'], ['KDDI', 'au'], ['SMBC', 'smbc']]) {
    const r = run(t + ' からのお知らせ https://example.com/');
    assert.deepEqual(r.mentioned.map((b) => b.id), [id], t);
    assert.deepEqual(codes(r.links[0]), ['mention'], t);
  }
  // 似せた綴りが別の会社のものでも、文で名乗っている会社とのずれは知らせる
  assert.deepEqual(codes(run('楽天 https://rakuten-card.top/').links[0]), ['lookalike', 'mention']);
  // mufg.jp の下でも、確かめたホスト名でなければグループの名前で出す
  assert.equal(run('https://www.mufg.jp/').links[0].official.id, 'mufg');
  assert.equal(run('https://xbk.mufg.jp/').links[0].official.id, 'mufg');
  // 楽天グループの案内は、楽天カードなどの文にも出す
  assert.deepEqual(run('楽天カード https://example.com/').notes.map((b) => b.id), ['rakuten']);
});

test('左側に公式の名前を入れたドメイン・名乗りとのずれ', () => {
  const r = run('【ヤマト運輸】お荷物のお届けにあがりました https://kuronekoyamato.co.jp.redelivery.example.com/check');
  const l = r.links[0];
  assert.equal(l.registrable, 'example.com');
  assert.equal(l.sub, 'kuronekoyamato.co.jp.redelivery');
  assert.deepEqual(codes(l), ['brand-in-sub', 'mention']);
  assert.deepEqual(r.notes.map((b) => b.id), ['yamato']);
});

test('似せた綴り: 数字の 0・キリル文字・終わりだけちがう・1 字ちがい・名前を含む', () => {
  const cases = [
    ['https://amaz0n.co.jp/', 'lookalike', 'amazon'],
    ['https://xn--mazon-3ve.com/', 'mixed-script', 'amazon'],
    ['https://rakuten.xyz/', 'lookalike', 'rakuten'],
    ['https://kuronekoyamoto.co.jp/', 'lookalike', 'yamato'],
    ['https://sagawa-exp.co.jp.example.net/ https://sagawa-delivery.com/', 'lookalike', 'sagawa'],
    ['https://japanpost-redelivery.top/', 'lookalike', 'japanpost'],
    ['https://www.smbc-co-jp.com/', 'lookalike', 'smbc'],
    ['https://paypal-paypay.info/', 'lookalike', 'paypay'],
  ];
  for (const [t, code, id] of cases) {
    const r = run(t);
    const l = r.links[r.links.length - 1];
    assert.ok(codes(l).includes(code), t + ' → ' + JSON.stringify(codes(l)));
    if (code === 'lookalike') assert.ok(l.lookalike.some((b) => b.id === id), t);
  }
  // キリル文字だけでラテン文字に見えるもの
  const cy = run('https://' + H.toAscii('аррӏе.com') + '/');
  assert.ok(codes(cy.links[0]).includes('lookalike-script'), JSON.stringify(codes(cy.links[0])));
});

test('日本郵便を名乗り .top・.net のリンク → 日本郵便の案内（URL に .net・.top を使っていない）を示す', () => {
  const r = run('日本郵便です。再配達はこちら https://redelivery-center.net/');
  assert.ok(codes(r.links[0]).includes('jp-tld'));
  assert.equal(r.notes[0].id, 'japanpost');
});

test('「@」の飾り・IP アドレス・短縮 URL・http・だれでも作れる所', () => {
  const r = run('https://www.amazon.co.jp@evil.example.net/x http://192.0.2.1/login bit.ly/3xYz0 http://example.org/ https://shop.pages.dev/');
  const by = Object.fromEntries(r.links.map((l) => [l.host, l]));
  assert.ok(codes(by['evil.example.net']).includes('userinfo'));
  assert.deepEqual(codes(by['192.0.2.1']), ['ip']);
  assert.ok(codes(by['bit.ly']).includes('shortener'));
  assert.ok(by['example.org'].infos.some((i) => i.code === 'http'));
  assert.ok(by['shop.pages.dev'].infos.some((i) => i.code === 'private'));
});

test('メールアドレスは「偽装できる」を必ず添える。電話番号を拾う', () => {
  const r = run('送信元: e-Tax <info@e-tax.nta.go.jp> 未払いの税金 お問い合わせ 0120-23-28-86 または 03-1234-5678');
  assert.equal(r.emails.length, 1);
  assert.ok(r.emails[0].infos.some((i) => i.code === 'spoof'));
  assert.deepEqual(r.phones, ['0120-23-28-86', '03-1234-5678']);
  assert.equal(r.notes[0].id, 'nta');
});

test('文の中のドメインらしくない語（版番号・小数・日本語の文）は拾わない', () => {
  const r = run('ver.2.1 を 3.5 倍に。お荷物は明日届きます。ご確認ください。');
  assert.equal(r.links.length, 0);
  const r2 = run('詳しくは https://example.comへ');
  assert.equal(r2.links[0].host, 'example.com');
});

test('どの結果の文にも「安全」「本物です」「問題ありません」と書かない', () => {
  const samples = ['https://www.amazon.co.jp/', 'https://example.com/', 'Amazon https://amaz0n.co.jp/', 'info@e-tax.nta.go.jp', 'bit.ly/abc',
    'https://xn--mazon-3ve.com/', 'https://アマゾン.com/', 'http://192.0.2.1/', 'https://shop.pages.dev/', '日本郵便 https://a.top/'];
  const all = [];
  for (const t of samples) {
    const r = run(t);
    for (const l of r.links.concat(r.emails)) for (const m of l.points.concat(l.infos)) all.push(m.msg);
    for (const b of r.notes) all.push(b.note);
  }
  for (const b of BRANDS) if (b.note) all.push(b.note);
  for (const m of all) assert.doesNotMatch(m, /安全です|安全な|本物です|問題ありません|問題なさそう/, m);
  const html = fs.readFileSync(path.join(ROOT, 'honmono/index.html'), 'utf8') + fs.readFileSync(path.join(ROOT, 'honmono/app.js'), 'utf8');
  assert.doesNotMatch(html, /安全です|本物です|問題ありません/);
});

test('送信しない・開かない・保存しない（通信の API と localStorage を使わない）', () => {
  for (const f of ['honmono/check.js', 'honmono/app.js']) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.doesNotMatch(s, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|window\.open|location\.href\s*=/, f);
  }
  const page = fs.readFileSync(path.join(ROOT, 'honmono/index.html'), 'utf8');
  assert.doesNotMatch(page, /<form[^>]*action=/);
  // 共通の保存（otasuke_ のキー）にも入れない
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'common.js'), 'utf8'), /'honmono'/);
});
