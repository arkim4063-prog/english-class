/*
 * English Class 공통 스크립트 — 모든 페이지가 함께 써요
 *  1) 사이트 정보(학교명·제작자·버전) + 개인정보 안내 → 페이지 아래 <footer data-site-footer>
 *  2) 인터넷이 끊기면 위쪽에 안내 띠
 *  3) 휴대폰 홈 화면에 추가(PWA) 버튼 → <button data-install>
 *  4) 서비스 워커 등록 (sw.js)
 *  ✏️ 학교명·제작자·버전은 아래 SITE만 고치면 모든 페이지에 반영돼요.
 */
(() => {
  const SITE = {
    school: '천안성성중학교',
    maker: '김아름',
    version: '1.7.0',
    updated: '2026-12-07'
  };
  window.SITE = SITE;

  const me = document.currentScript;
  const ROOT = new URL('../', me ? me.src : location.href);     // assets/site.js → 사이트 맨 위
  const link = p => new URL(p, ROOT).href;

  /* ---------- 스타일 (각 페이지의 4선 공책 색을 그대로 써요) ---------- */
  const css = `
  .site-foot { margin: 40px auto 0; max-width: 760px; padding: 0 4px 24px; color: var(--ink-soft, #56658c);
    font-family: var(--ko, "Jua", sans-serif); font-size: 1rem; line-height: 1.6; text-align: left; }
  .site-foot .sf-card { background: var(--paper, #fff); border: 2px solid var(--rule-soft, #dde9f8); border-radius: 14px; padding: 14px 18px; }
  .site-foot h2 { font-family: var(--ko, "Jua", sans-serif); font-weight: 400; font-size: 1.08rem; color: var(--ink, #22305e); margin: 0 0 4px; }
  .site-foot p { margin: 0; }
  .site-foot b { color: var(--ink, #22305e); font-weight: 400; }
  .site-foot details { margin-top: 8px; }
  .site-foot summary { cursor: pointer; color: var(--ink, #22305e); text-decoration: underline; text-underline-offset: 3px; width: fit-content; }
  .site-foot summary:focus-visible, .site-foot a:focus-visible { outline: 3px solid var(--ink, #22305e); outline-offset: 2px; border-radius: 4px; }
  .site-foot ul { margin: 8px 0 0; padding-left: 1.2em; }
  .site-foot li + li { margin-top: 4px; }
  .site-foot .sf-info { margin-top: 14px; text-align: center; }
  .site-foot nav { text-align: center; margin-top: 4px; }
  .site-foot a { color: var(--ink, #22305e); text-underline-offset: 3px; }
  .net-banner { position: fixed; z-index: 90; left: 50%; top: calc(10px + env(safe-area-inset-top, 0px)); transform: translateX(-50%);
    width: min(560px, calc(100% - 24px)); padding: 10px 16px 10px 46px; border-radius: 12px;
    font-family: var(--ko, "Jua", sans-serif); font-size: 1rem; line-height: 1.45; color: #5c1f24;
    background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23c0303a' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M2 8.8a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M3 3l18 18'/%3E%3C/svg%3E") 14px 50% / 22px no-repeat;
    border: 2px solid #f3a3a8; border-left: 6px solid #e23d48; box-shadow: 0 8px 24px rgba(34,48,94,.18); }
  .net-banner.ok { color: #0d5c3d; border-color: #9ad8bd; border-left-color: #16a06a;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2316a06a' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 12.5l5 5L20 6.5'/%3E%3C/svg%3E"); }
  .net-banner[hidden] { display: none; }
  [data-install][hidden] { display: none !important; }`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- 1) 아래쪽: 개인정보 안내 + 사이트 정보 ---------- */
  const d = new Date(SITE.updated + 'T00:00:00');
  const date = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
  const footerHTML = `
    <div class="site-foot">
      <section class="sf-card" aria-labelledby="sfPrivacy">
        <h2 id="sfPrivacy">개인정보 안내</h2>
        <p>이 사이트에는 <b>실명·전화번호·주소를 쓰지 마세요.</b> 영어 타자 게임은 <b>반·번호·별명</b>과 게임 기록만 저장해요.</p>
        <details>
          <summary>무엇을 어디에 저장하나요?</summary>
          <ul>
            <li><b>저장하는 것</b> — 반, 번호, 별명, 최고 점수·WPM·정확도·플레이 횟수, 평균을 내기 위한 합계, 자주 틀린 영어 단어, 캐릭터·배지·레벨·미션 기록, 모둠과 모둠 점수</li>
            <li><b>저장하는 곳</b> — 선생님이 관리하는 Google Firebase 데이터베이스예요. 로그인은 익명 방식이라 이메일이나 이름을 받지 않아요.</li>
            <li><b>이 기기에만 남는 것</b> — 마지막으로 고른 반·번호·별명과 소리 설정. 여러 사람이 쓰는 컴퓨터라면 다음 사람이 별명을 볼 수 있어요.</li>
            <li><b>쓰는 곳</b> — 수업 활동(랭킹·도감·팀 점수)에만 써요. 지우고 싶으면 선생님께 말해 주세요. 선생님은 반별로 또는 전체를 지울 수 있어요.</li>
            <li><b>Frindle 퀴즈</b> — 고른 답을 저장하지 않아요.</li>
            <li><b>바깥 서비스</b> — 글꼴(Google Fonts)과 QR 코드 프로그램(cdnjs)을 불러와요.</li>
          </ul>
        </details>
      </section>
      <p class="sf-info">${SITE.school} · 제작 ${SITE.maker} · 버전 ${SITE.version} (${date})</p>
      <nav aria-label="사이트 안내"><a href="${link('guide/student.html')}">게임 방법</a> · <a href="${link('guide/teacher.html')}">교사용 운영 안내</a></nav>
    </div>`;
  const fill = () => document.querySelectorAll('[data-site-footer]').forEach(el => { el.innerHTML = footerHTML; });

  /* ---------- 2) 인터넷 끊김 안내 ---------- */
  let banner, hideT;
  function netBanner(online) {
    if (!banner) {
      banner = document.createElement('div');
      banner.className = 'net-banner'; banner.setAttribute('role', 'status'); banner.hidden = true;
      document.body.appendChild(banner);
    }
    clearTimeout(hideT);
    banner.classList.toggle('ok', online);
    banner.textContent = online
      ? '인터넷에 다시 연결됐어요.'
      : '인터넷 연결이 끊겼어요. 다시 연결되면 자동으로 이어져요. 게임 기록은 연결된 뒤에 저장돼요.';
    banner.hidden = false;
    if (online) hideT = setTimeout(() => { banner.hidden = true; }, 3000);
  }
  addEventListener('offline', () => netBanner(false));
  addEventListener('online', () => netBanner(true));

  /* ---------- 3) 홈 화면에 추가 ---------- */
  let deferred = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function setupInstall() {
    document.querySelectorAll('[data-install]').forEach(btn => {
      if (standalone) { btn.hidden = true; return; }
      if (ios) { btn.hidden = false; btn.onclick = () => { location.href = link('guide/student.html#install'); }; return; }
      btn.hidden = !deferred;
      btn.onclick = async () => {
        if (!deferred) { location.href = link('guide/student.html#install'); return; }
        deferred.prompt();
        await deferred.userChoice.catch(() => {});
        deferred = null; btn.hidden = true;
      };
    });
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; setupInstall(); });
  addEventListener('appinstalled', () => { deferred = null; document.querySelectorAll('[data-install]').forEach(b => { b.hidden = true; }); });

  /* ---------- 4) 서비스 워커 ---------- */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    addEventListener('load', () => navigator.serviceWorker.register(link('sw.js'), { scope: ROOT.pathname }).catch(() => {}));
  }

  const start = () => { fill(); setupInstall(); if (!navigator.onLine) netBanner(false); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
