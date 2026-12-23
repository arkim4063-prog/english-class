/*
 * 서비스 워커 — 휴대폰 홈 화면 앱(PWA)과 오프라인 안내
 * - 페이지(HTML)는 항상 인터넷에서 새로 받아요. 끊겼을 때만 저장해 둔 것을 보여 줘요.
 *   → 선생님이 GitHub에 올린 새 버전이 바로 보여요.
 * - 그림·아이콘·글꼴은 저장해 두고 쓰면서 뒤에서 새로 받아 와요.
 * - Firebase(랭킹), GitHub API, QR 라이브러리 같은 바깥 서비스는 건드리지 않아요.
 * 파일을 바꿨는데 휴대폰에 옛 그림이 보이면 아래 VERSION 숫자를 올려 주세요.
 */
const VERSION = 'v1.17.0';
const CACHE = 'english-class-' + VERSION;
const CORE = [
  './', 'index.html', 'offline.html', 'manifest.webmanifest',
  'apps/typing-game.html', 'apps/frindle-quiz.html', 'apps/goldenbell.html', 'apps/word-rain.html', 'apps/whack-a-mole.html', 'apps/monster-battle.html', 'apps/monster-questions.js',
  // Monster Battle 그림·엔진 (출처: apps/assets/CREDITS.md)
  'apps/assets/vendor/phaser-3.90.0.min.js', 'apps/assets/monster-battle/stage.js', 'apps/assets/monster-battle/monsters/goblin.svg', 'apps/assets/monster-battle/monsters/wolf.svg', 'apps/assets/monster-battle/monsters/golem.svg', 'apps/assets/monster-battle/monsters/skeleton.svg', 'apps/assets/monster-battle/monsters/spider.svg', 'apps/assets/monster-battle/monsters/wraith.svg', 'apps/assets/monster-battle/monsters/drake.svg', 'apps/assets/monster-battle/monsters/giant.svg', 'apps/assets/monster-battle/monsters/lich.svg', 'apps/assets/monster-battle/monsters/darklord.svg', 'apps/assets/monster-battle/monsters/raid-dragon.svg', 'apps/assets/monster-battle/hero/hero-body.svg', 'apps/assets/monster-battle/hero/hero-arm.svg', 'apps/assets/monster-battle/backgrounds/stage1.svg', 'apps/assets/monster-battle/backgrounds/stage2.svg', 'apps/assets/monster-battle/backgrounds/stage3.svg', 'apps/assets/monster-battle/backgrounds/stage4.svg', 'apps/assets/monster-battle/backgrounds/stage5.svg', 'apps/assets/monster-battle/backgrounds/stage6.svg', 'apps/assets/monster-battle/backgrounds/stage7.svg', 'apps/assets/monster-battle/backgrounds/stage8.svg',
  'guide/student.html', 'guide/teacher.html',
  'assets/site.js', 'assets/icons/site.svg', 'assets/icons/typing.svg', 'assets/icons/quiz.svg',
  'assets/icons/icon-192.png', 'assets/icons/favicon-32.png'
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('english-class-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same && !FONT_HOSTS.includes(url.hostname)) return;     // 랭킹·API 등은 그대로 인터넷으로

  // 페이지: 인터넷 먼저 → 안 되면 저장본 → 그것도 없으면 오프라인 안내
  if (req.mode === 'navigate' || (same && /\.html?$|\/$/.test(url.pathname))) {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(async () =>
        (await caches.match(req, { ignoreSearch: true })) || (await caches.match('offline.html')) || Response.error())
    );
    return;
  }
  // 그림·글꼴 등: 저장본 먼저 보여 주고 뒤에서 새로 받기
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit || Response.error());
      return hit || net;
    })
  );
});
