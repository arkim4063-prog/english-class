/*
 * 가족 단어장 공통 코드 — word-a.html, word-b.html, admin.html이 함께 써요
 *  - Firebase 위치: family/{a|b}/lessons/{레슨}/words/{단어}
 *  - 아이 화면: 익명 로그인으로 읽기만 해요. 고치기는 교사(엄마) 계정만 돼요 (database.rules.json).
 *  - 단어를 가져오는 순서: Firebase 최신 단어 → 이 기기에 저장해 둔 마지막 단어 → data-a.js / data-b.js 기본 단어
 */
(() => {
  const TEACHER_UID = 'VtpuyjXbMoUugDeyzkoxSY1EQQr2';
  const firebaseConfig = {
    apiKey: "AIzaSyA5us-bXgBYPfdvv6_KDtueA_adeK0FqpA",
    authDomain: "english-class-5d5ce.firebaseapp.com",
    databaseURL: "https://english-class-5d5ce-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "english-class-5d5ce",
    storageBucket: "english-class-5d5ce.firebasestorage.app",
    messagingSenderId: "219595267403",
    appId: "1:219595267403:web:36b7174ba5bdca4bb19cce"
  };
  const KIDS = {
    a: { label: 'A', books: 'Voca 11000·12000' },
    b: { label: 'B', books: 'Voca 10000' }
  };

  /* ---------- Firebase ---------- */
  // app · auth · database · ai는 모두 같은 버전이어야 해요 (firebase-ai는 v11 이후에만 있어요)
  const FB_URL = 'https://www.gstatic.com/firebasejs/13.4.0/';
  let fbP = null;
  function firebase() {
    if (!fbP) {
      const U = FB_URL;
      fbP = Promise.all([import(U + 'firebase-app.js'), import(U + 'firebase-auth.js'), import(U + 'firebase-database.js')])
        .then(([app, auth, db]) => {
          const a = app.initializeApp(firebaseConfig);
          return { app: a, api: { ...auth, ...db }, auth: auth.getAuth(a), db: db.getDatabase(a) };
        });
      fbP.catch(() => { fbP = null; });
    }
    return fbP;
  }
  // 로그인한 사람을 기다려요. anon이면 아무도 없을 때 익명으로 로그인해요.
  function currentUser(fb, anon) {
    return new Promise((resolve, reject) => {
      let done = false;
      fb.api.onAuthStateChanged(fb.auth, user => {
        if (done) return;
        if (user) { done = true; resolve(user); }
        else if (anon) fb.api.signInAnonymously(fb.auth).catch(e => { done = true; reject(e); });
        else { done = true; resolve(null); }
      });
    });
  }
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

  /* ---------- 데이터 모양 ---------- */
  const byOrder = (x, y) => (x.order || 0) - (y.order || 0);
  function toLessons(val) {
    return Object.entries(val || {}).map(([id, l]) => ({
      id, book: l.book || '', title: l.title || id, order: +l.order || 0,
      words: Object.entries(l.words || {})
        .map(([wid, w]) => ({ id: wid, word: String(w.word || ''), kor: String(w.kor || ''), pos: w.pos || '', def: w.def || '', order: +w.order || 0 }))
        .filter(w => w.word)
        .sort((x, y) => byOrder(x, y) || x.word.localeCompare(y.word))
    })).sort((x, y) => byOrder(x, y) || x.title.localeCompare(y.title));
  }
  const cacheKey = kid => 'family-words-' + kid;

  // 아이 화면에서: 단어 불러오기
  async function loadLessons(kid, defaults) {
    try {
      const val = await withTimeout((async () => {
        const fb = await firebase();
        await currentUser(fb, true);
        return (await fb.api.get(fb.api.ref(fb.db, `family/${kid}/lessons`))).val();
      })(), 9000);
      const lessons = toLessons(val).filter(l => l.words.length);
      if (lessons.length) {
        try { localStorage.setItem(cacheKey(kid), JSON.stringify({ at: Date.now(), lessons })); } catch (e) {}
        return { lessons, source: 'firebase' };
      }
      return { lessons: defaults.lessons, source: 'builtin' };      // 아직 Firebase에 단어를 올리지 않았어요
    } catch (e) {
      console.warn('Firebase 단어를 불러오지 못했어요', e);
      try {
        const saved = JSON.parse(localStorage.getItem(cacheKey(kid)) || 'null');
        if (saved && saved.lessons && saved.lessons.length) return { lessons: saved.lessons, source: 'saved', at: saved.at };
      } catch (e2) {}
      return { lessons: defaults.lessons, source: 'offline' };
    }
  }

  /* ---------- 레슨 고르기 ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function books(lessons) {
    const out = [];
    lessons.forEach(l => { let b = out.find(x => x.book === l.book); if (!b) out.push(b = { book: l.book, lessons: [] }); b.lessons.push(l); });
    return out;
  }
  const prefix = book => book ? book + ' - ' : '';
  function optionsHTML(lessons) {
    return books(lessons).map(b => {
      const opts = b.lessons.map(l => `<option value="${esc(l.id)}">${esc(prefix(b.book) + l.title)} (${l.words.length}단어)</option>`);
      if (b.lessons.length > 1) {
        const n = b.lessons.reduce((s, l) => s + l.words.length, 0);
        opts.push(`<option value="${esc('all:' + b.book)}">${esc((b.book || '모든 레슨') + ' 전체 종합')} (${n}단어)</option>`);
      }
      return `<optgroup label="${esc(b.book || '레슨')}">${opts.join('')}</optgroup>`;
    }).join('');
  }
  function wordsFor(lessons, key) {
    if (String(key).startsWith('all:')) {
      const book = key.slice(4);
      return lessons.filter(l => l.book === book).flatMap(l => l.words.map(w => ({ ...w })));
    }
    const l = lessons.find(x => x.id === key);
    return l ? l.words.map(w => ({ ...w })) : [];
  }
  function labelFor(lessons, key) {
    if (String(key).startsWith('all:')) return (key.slice(4) || '모든 레슨') + ' 전체 종합';
    const l = lessons.find(x => x.id === key);
    return l ? prefix(l.book) + l.title : '';
  }
  // 듣기 시험은 영영풀이를 읽어 줘요 → 풀이가 있는 단어만 내요 (하나도 없으면 단어 자체를 읽어 줘요)
  function examPool(words) {
    const withDef = words.filter(w => w.def);
    return withDef.length ? withDef : words.map(w => ({ ...w, def: w.word }));
  }

  // 아이 화면 시작: 단어를 불러와 레슨 목록을 채우고 고른 레슨을 열어요
  async function start({ kid, defaults, select, onLesson }) {
    const status = document.getElementById('fwStatus');
    if (status) status.textContent = '단어를 불러오는 중…';
    const res = await loadLessons(kid, defaults);
    const lessons = res.lessons;
    select.innerHTML = optionsHTML(lessons);
    const keys = [...select.options].map(o => o.value);
    let key = null;
    try { key = localStorage.getItem('family-lesson-' + kid); } catch (e) {}
    if (!keys.includes(key)) key = keys.includes(defaults.defaultKey) ? defaults.defaultKey : (lessons[lessons.length - 1] || {}).id;
    select.value = key;
    select.addEventListener('change', () => { try { localStorage.setItem('family-lesson-' + kid, select.value); } catch (e) {} });
    if (status) {
      const n = lessons.reduce((s, l) => s + l.words.length, 0);
      status.textContent = {
        firebase: `단어 ${n}개 · 최신`,
        saved: `단어 ${n}개 · 인터넷이 안 돼서 이 기기에 저장된 단어`,
        builtin: `단어 ${n}개`,
        offline: `단어 ${n}개 · 인터넷이 안 돼서 기본 단어`
      }[res.source];
    }
    onLesson(key, lessons);
    return res;
  }

  window.FamilyWords = { FB_URL, TEACHER_UID, KIDS, firebase, currentUser, toLessons, loadLessons, optionsHTML, wordsFor, labelFor, examPool, start, esc };
})();
