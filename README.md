# くらしのおたすけ（親・シニア向け）

公開 URL: **https://yorozu-craft.com/otasuke/**

離れて暮らす親のために、子（40〜50 代）が作って印刷・設置する道具。企画は yorozu-plans の `docs/29_くらしのおたすけ.md`（ROADMAP K109・K113・K114・K116・K121）と `docs/36_脳トレプリント.md`（K107）、`docs/42_本物チェックと季語.md`（K117・K118）、`docs/52_健診結果の経年グラフ.md`（K19）、`docs/57_脳トレの本の原稿.md`（K127）。
yorozu-craft のツールの 1 つです（共通ルールは [youheioonuki.github.io の README](https://github.com/YouheiOonuki/youheioonuki.github.io) を参照）。

## このリポジトリだけの決まり

- **広告のスクリプトを読み込まない**（ROADMAP D118。高齢者向けのページ）。全ページとも AdSense は所有確認の `<meta name="google-adsense-account">` だけ（404 は無し）。`tests/pages.test.js` が、`adsbygoogle`・`pagead2` がどのページにも無いことと、meta がちょうど 1 個であることを確かめる。サイト横断チェック（check-site）では `/otasuke/` 以下を meta だけの扱いにする
- 各ページの `<main>` の最初の段落は定型文「このページは広告なし・登録なし・入力は端末の外に出ません。」（WRITING 2 章。テストあり）
- 字は 18px 基準、ボタンは高さ 48px 以上。印刷物は白黒・A4 縦（横長の用紙は、印刷のときに縦の紙へ 90 度回す）
- 保存のキーは `otasuke_`（`shakyo`・`reizoko`・`daicho`・`tejun`・`tokei`・`notore`・`kigo`・`kenshin`）。`honmono/` は貼った文を保存しない（テストあり）。書き出しはすべてをまとめて 1 ファイル（`otasuke-backup-YYYYMMDD.json`）
- `honmono/`・`kenshin/`・`tejun/` は、入力が空のとき例の出来上がりを「例」の印つきで見せる。例は欄・保存・共有・書き出しに入れない（`tests/example-open.test.js`）。`kenshin/` は印刷する紙にも出さない
- 共有リンク（`#s=`）に名前・病気・薬・電話・写真・ID は入れない

## 機能

| ページ | できること |
|---|---|
| `/otasuke/` | 道具への入口 |
| `reizoko/` 救急情報シート・服薬カレンダー・血圧記録表 | 救急情報シート（自治体の救急医療情報キットの用紙の項目から。「冷蔵庫にあります」の貼り紙つき）・服薬カレンダー（1/2/4 週・1 か月・飲む時）・血圧記録表（朝晩・1 回/2 回）・スマホでかざす QR の紙。名前だけでも、空欄は手書きの線 |
| `tokei/` 日めくり大時計 | 日付・曜日・午前午後・時刻を画面いっぱいに。12/24 時間・令和・秒・配色。Screen Wake Lock API で画面を消さない（使えない端末は設定の案内）。オフライン可。ES5 で書いてある（古いタブレット向け） |
| `tejun/` 親のスマホ手順カード | 1 行 1 手順（6 行まで）・手順ごとの写真（端末内で長辺 640px に縮める）・「困ったら電話」。LINE で写真を送る・iPhone で QR コードを読むのひな形 |
| `daicho/` 紙のアカウント台帳 | 種類・サービス名・ID・支払い・解約先・パスワードの控えの場所（パスワードの欄は無い）。ロック解除の番号を隠す名刺大のカード |
| `shakyo/` 写経用紙（般若心経） | なぞり書き（濃さ 3 段階）・お手本・清書用、標準（A4 横 1 枚・17 字）・大きい（A4 縦 2 枚）・特大（1 行 14 字・3 枚）、行間、題の「仏説」、願文・名前・日付 |
| `notore/` 脳トレプリント（大人向け） | 計算・漢字の読み（常用漢字表から）・間違い探し（図形を生成）・かなクロスワード（語とカギは自作）・塗り絵カレンダー（模様を生成）。3 段階・1〜10 枚・答えのページ・問題番号（seed）で同じプリントを刷り直せる。字は 14pt 以上・白黒 |
| `honmono/` 詐欺メール・SMS の確認 | 貼った文から URL・メールアドレス・電話番号を拾い、登録ドメイン（Public Suffix List）、似せた綴り（数字・キリル文字・1〜2 字ちがい・名前を含む）、punycode、短縮 URL、「@」の飾りを端末の中で読み解く。送信しない・開かない・保存しない。「安全」とは言わず「確認すべき点」だけ出す（テストあり）。公式のドメインは 40 社・機関（`constants.js` の `honmono.brands`） |
| `kigo/` 季語カレンダー | 今日の季語・季節ごとの季語 139 語（読みと自作の 1 行の説明）・A4 の一覧（説明つきの表／季語だけ）。季節は立春・立夏・立秋・立冬で区切る（国立天文台 暦要項。表の無い年は `kigo/sekki.js` で計算）。川柳のお題は web-roulette の `/odai/` へ |
| `kenshin/` 健診結果の経年グラフ | 15 項目（身長・体重・BMI・腹囲・収縮期／拡張期血圧・空腹時血糖・HbA1c・LDL・HDL・中性脂肪・AST・ALT・γ-GT・eGFR・尿酸）を年ごとの折れ線に（SVG を自前で描く。ライブラリなし）。線は厚生労働省「標準的な健診・保健指導プログラム（令和6年度版）」の保健指導判定値・受診勧奨判定値と、腹囲・BMI は同資料の階層化ステップ1（内臓脂肪蓄積のリスク判定）。名前は資料のまま、「異常」「正常」と言わない・判定の文を出さない（テストあり）。家族 10 人まで、1 人 60 回まで。CSV の書き出し・読み込み（UTF-8 の BOM つき。読むときは Shift_JIS も）。A4 縦 1 枚に 16 のグラフ |
| `yasashii/` やさしい日本語に言い換え | 役所やお知らせの文（2,000 字まで）を、AI（yorozu-ai の `/v1/yasashii`、Workers AI）が 1 文 40 字・ふりがな・用語の説明つきに言い換え、原文と並べる。40 字を超えた文・原文に無い数の文に ⚠。**このページだけ入力をサーバーに送る**ので、先頭の定型文は例外の文（`tests/pages.test.js` の `NOAD_EXCEPT`）。保存しない（yorozu-plans K147、企画書 80） |
| `print/` | 印刷物のクレジットの着地ページ（noindex・sitemap に載せない） |
| `notore/book.html` | 脳トレの本の原稿（KDP のペーパーバック、B5・100 日分・目次・ページ番号・答え）。オーナーの作業用で、noindex・sitemap に載せない・どこからもリンクしない（テストあり）。下の「脳トレの本の PDF を作る」 |

## 値と出典

`constants.js` に出典・URL・確認日（`CHECKED`）をまとめてある。健診の線の値だけは `kenshin/kenshin-values.js`（別の `CHECKED`）に置き、PDF の表と 1 つずつ照らした期待値を `tests/kenshin.test.js` に持つ。般若心経の本文 262 字は、文化デジタルライブラリー（天台宗・真言宗豊山派の経文）と Wikisource（真言宗聖典）の写しを `tests/shakyo.test.js` に置いて照合している。

## 脳トレプリントの漢字の語を作り直す

`notore/kanji-data.js` は手で直さない。常用漢字表が改定されたとき（または語の選び方を変えたとき）に作り直す。

```sh
mkdir -p tools/notore/work
curl -o tools/notore/work/joyo.pdf https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/pdf/joyokanjihyo_20101130.pdf
python3 tools/notore/parse-joyo.py tools/notore/work/joyo.pdf tools/notore/work/joyo.json   # PyMuPDF が要る。本表 2,136 字・音訓 4,388 を確かめる
npm i --no-save lindera-wasm-nodejs-ipadic@2.0.0                                          # 読みの照合だけに使う（公開物には入れない）
node tools/notore/build-kanji.cjs tools/notore/work/joyo.json
node --test tests/*.test.js
```

`tools/notore/grades.json` は学年別漢字配当表（小学校学習指導要領 平成29年告示の別表、1,026 字。gakushu-print の `constants.js` と同じもの）。

## 脳トレの本の PDF を作る（K127）

`notore/book.html` が、脳トレプリントの生成器（`notore/gen.js`）の関数で 100 日分の問題を作り、B5 の本の体裁に組む（扉・この本の使い方・目次 2 ページ・1 日 1 ページ・答えは 1 ページに 2 日分。154 ページ）。同じ問題番号からは同じ本になる。判型・裁ち落とし・余白・ページ数の値は `notore/book-values.js`（KDP のヘルプ、`CHECKED` つき）。表紙は作らない（オーナーが別に作る）。

（Playwright は repo に入れない。NODE_PATH が在ればそこから、無ければ %USERPROFILE%\.yorozu\pw\node_modules から読む。yorozu-plans D1182）

```sh
node tools/notore/book-pdf.mjs --seed 12345-67890            # 裁ち落としなし（7.17×10.12 インチ）
node tools/notore/book-pdf.mjs --seed 12345-67890 --bleed    # 裁ち落としあり（7.295×10.37 インチ）
NODE_PATH="$USERPROFILE/.yorozu/pw/node_modules" node --test tests/book-pdf.test.js                            # PDF のページ数・大きさ・はみ出し・書体
```

- Playwright（Chromium）で開いて PDF に保存し、ページ数・各ページの大きさ・はみ出し（枠より大きい中身）・埋め込みの書体を確かめる。合わなければ止まる
- Chromium はページの大きさを 1/75 インチ刻みに切り上げる（7.17 → 7.18 インチ）。保存の後に MediaBox を判型ちょうどに直す（右と下の 1 mm 未満の余りを切る。`tools/notore/pdf-info.cjs`）
- 書体は埋め込みの許される BIZ UD（Windows 10 以降に入っている）・Noto・IPA だけを並べる。ほかの書体に代わったら止まる
- Chrome の印刷（「PDF に保存」）でも作れるが、大きさは 1/75 インチ刻みのままになる

## Public Suffix List を新しくする（honmono）

`honmono/psl-data.js` は手で直さない。年に 1 回（または新しい gTLD で登録ドメインがおかしいと報告があったら）作り直す。リストは Mozilla Public License 2.0（出力の先頭に告知と版を残す）。

```sh
mkdir -p tools/honmono/work
curl -o tools/honmono/work/public_suffix_list.dat https://publicsuffix.org/list/public_suffix_list.dat
node tools/honmono/build-psl.cjs tools/honmono/work/public_suffix_list.dat
```

版を上げたら `honmono/guide.html` の版の表示も直す（テストが照合する）。

## 季語の一覧を直す（kigo）

`kigo/kigo-data.js` は手で直さない。`tools/kigo/kigo.tsv`（季節|季語|読み|自作の説明|コトバンクで引く見出し）を直して、`python3 tools/kigo/build-kigo.py` を走らせる。語ごとにコトバンクの「デジタル大辞泉」「精選版 日本国語大辞典」の季語の印を読み、どちらかの最初の印が季節と同じでなければ止まる。確認の記録は `tools/kigo/verified.json`。説明は自分で書く（辞書・歳時記の文と例句は写さない）。

日の決まった語（冬至・クリスマスなど）と、時期のある語（桜・梅雨など）は、`kigo/sheet.js` の `DAYS` に「今日の季語に出してよい日」を持つ。語を足したら、ここにも要るかを見る。旧暦で動く日（七夕・十五夜）は同じファイルの表（国立天文台 暦Wiki、2050 年まで）。

## 保守

| 時期 | 確認すること | 直す場所 |
|------|------------|---------|
| 確認日から 12 か月まで（check-site のメモが出たら） | 救急医療情報キットの用紙（多摩市・西東京市）の項目、LINE・Apple の手順の画面、Wake Lock の対応（MDN）、Apple・Google の死後の設定の名前、本物チェックの公式のドメインと各社の注意喚起の文（`honmono.brands`）、Public Suffix List の版、健診の判定値（厚生労働省「標準的な健診・保健指導プログラム」の新しい版が出ていないか） | `constants.js`（`CHECKED`）、`kenshin/kenshin-values.js`（`CHECKED`）、`tejun/` のひな形、`honmono/psl-data.js`、各 `guide.html` の確認日と更新履歴 |
| 確認日から 12 か月まで、または出版の前 | KDP のヘルプの判型・裁ち落とし・余白の表・ページ数の範囲 | `notore/book-values.js`（`CHECKED`）、`tests/book.test.js` |
| 毎年 2 月（国立天文台が翌年の暦要項を出したら） | 翌年の二十四節気を `constants.js` の `sekki.table` に足す（無くても計算で出るが、表の値を優先する） | `constants.js`（`sekki`） |

直したら、そのページの `guide.html` の「更新履歴」に日付と内容を 1 行足す。

## ファイル

| ファイル | 役割 |
|---------|------|
| `index.html` | 入口（ハブ） |
| `*/index.html`・`*/guide.html` | 各道具の画面と使い方 |
| `*/app.js`・`tokei/clock.js` | 各画面の制御 |
| `calc.js` | 画面から切り離した関数（日付・時計・写経の並び・正規化・共有・バックアップ） |
| `kenshin/kenshin-values.js`・`kenshin/kenshin-calc.js` | 健診の線の値と出典・グラフの SVG・CSV |
| `notore/gen.js` | 脳トレプリントの問題の生成（seed つきの乱数）と用紙の HTML |
| `notore/book.js`・`notore/book-values.js`・`notore/book.css`・`notore/book-app.js` | 脳トレの本の組み立て（gen.js の関数を使う）・KDP の値と出典・本の見た目・作業用の画面 |
| `tools/notore/book-pdf.mjs`・`tools/notore/pdf-info.cjs` | 本の PDF を作って確かめるスクリプト（Playwright）・PDF の大きさとページ数を読む |
| `notore/kanji-data.js`・`notore/kana-data.js` | 漢字の読みの語（作ったもの）・クロスワードの語とカギ（自作） |
| `tools/notore/` | 漢字の語を常用漢字表から作るスクリプト、本の PDF のスクリプト |
| `honmono/check.js`・`honmono/psl-data.js` | 本物チェックの読み解き（punycode・PSL・似せた綴り）と Public Suffix List |
| `kigo/sekki.js`・`kigo/sheet.js`・`kigo/kigo-data.js` | 二十四節気の計算・今日の季語と印刷する紙・季語の一覧 |
| `tools/honmono/`・`tools/kigo/` | PSL と季語の一覧を作り直すスクリプト（季語は辞書での確認の記録 `verified.json` つき） |
| `constants.js` | 出典のある値（経文・ひな形・出典と確認日） |
| `common.js` | 各ページ共通（保存・見本の縮小・印刷・共有・書き出し） |
| `screen.js` | 折りたたみの状態表示（yorozu-template） |
| `style.css` | 見た目（大きな字・ダークモード・印刷） |
| `sw.js` / `manifest.webmanifest` | オフライン対応。manifest は大時計だけが読み、ホーム画面に置くと大時計が開く（`id` は `/otasuke/`） |
| `404.html` | ツール配下の存在しない URL で出るページ（サイト共通のもの） |
| `tests/*.test.js` | テスト（`node --test tests/*.test.js`） |

## ライセンス

MIT License（`LICENSE`）。般若心経の経文は古典で著作権の対象外。`honmono/psl-data.js` は Public Suffix List（Mozilla Public License 2.0。https://publicsuffix.org/）から作ったもので、MPL 2.0 に従う。
