/**
 * くらしのおたすけ（親・シニア向け） - sw.js（Service Worker。オフライン対応にするツールだけ使う）
 * hoshizora-sanpo の sw.js と同じ方針:
 * - ネットワーク優先。オンラインなら常に最新を取得してキャッシュも更新し、オフライン（または応答が遅い）ときだけキャッシュを返す
 * - yorozu-craft.com の各ツールは同じオリジンでキャッシュ領域を共有するため、
 *   キャッシュ名には必ず "otasuke-" を付け、ほかのツールのキャッシュには触れない
 * - 自分のパス配下だけを扱う。広告・アクセス解析など別オリジンや、ほかのツールのファイルは横取りしない
 */

'use strict';

const CACHE_PREFIX = 'otasuke-';
const CACHE_NAME   = `${CACHE_PREFIX}v8`; // キャッシュする中身の構成を変えたら上げる

/** 初回インストール時に取得しておくファイル */
const PRECACHE_URLS = [
  './',
  './index.html',
  './style.css',
  './constants.js',
  './calc.js',
  './screen.js',
  './common.js',
  './reset-storage.js',
  './manifest.webmanifest',
  './favicon.svg',
  './apple-touch-icon.png',
  './tokei/',
  './tokei/tokei.css',
  './tokei/clock.js',
  './tokei/guide.html',
  './shakyo/',
  './shakyo/shakyo.css',
  './shakyo/app.js',
  './reizoko/',
  './reizoko/reizoko.css',
  './reizoko/app.js',
  './daicho/',
  './daicho/daicho.css',
  './daicho/app.js',
  './tejun/',
  './tejun/tejun.css',
  './tejun/app.js',
  './notore/',
  './notore/notore.css',
  './notore/gen.js',
  './notore/kanji-data.js',
  './notore/kana-data.js',
  './notore/app.js',
  './kigo/',
  './kigo/kigo.css',
  './kigo/kigo-data.js',
  './kigo/sekki.js',
  './kigo/sheet.js',
  './kigo/app.js',
  './honmono/',
  './honmono/honmono.css',
  './honmono/psl-data.js',
  './honmono/check.js',
  './honmono/app.js',
  './kenshin/',
  './kenshin/kenshin.css',
  './kenshin/kenshin-values.js',
  './kenshin/kenshin-calc.js',
  './kenshin/app.js',
];

/* yorozu-common:begin sw — Service Worker の取り方。正本は youheioonuki.github.io の tools/common/sw-frame.js。この begin〜end の間は手で直さない（tools/sync-common.mjs で配る。名前と一覧は枠の外） */
/** この時間ネットワークが応答しなければ、キャッシュがあればそちらを返す */
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)   // 自分のキャッシュだけ掃除する
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // 同じオリジンでも、ほかのツールのファイルには手を出さない
  if (!url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;

  const fromNetwork = fetch(request);
  event.waitUntil(
    fromNetwork
      .then((response) => {
        if (!response.ok || response.redirected) return undefined;
        const copy = response.clone();
        return caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      })
      .catch(() => undefined),
  );
  event.respondWith(networkFirst(request, fromNetwork));
});

async function networkFirst(request, fromNetwork) {
  try {
    const response = await Promise.race([fromNetwork, delay(NETWORK_TIMEOUT_MS)]);
    if (response) return response;
  } catch {
    // オフライン: 下でキャッシュを探す
  }
  const cache = await caches.open(CACHE_NAME);
  if (request.mode !== 'navigate') return (await cache.match(request)) || fromNetwork;
  // ページ遷移はクエリを無視して探し、無ければ本体を返す。英語のページ（./en/ の下）は、英語の本体を取ってあればそちら
  const inEn = new URL(request.url).pathname.startsWith(new URL('./en/', self.registration.scope).pathname);
  const cached = (await cache.match(request, { ignoreSearch: true }))
    || (inEn && await cache.match('./en/'))
    || await cache.match('./');
  return cached || fromNetwork;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms, null));
}
/* yorozu-common:end */
