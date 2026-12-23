/*
 * Monster Battle — 전투 무대 그림 (Phaser 3)
 * - 배경(스테이지마다 다름) · 떠다니는 빛/눈/불씨 · 몬스터 숨쉬기/대기/피격/쓰러짐 · 용사 달려가 베기 를 그려요.
 * - monster-battle.html은 window.MBStage 만 불러요. Phaser를 못 불러오면 아무것도 안 하고, 게임은 예전처럼 DOM 그림으로 돌아가요.
 * - 그림 파일: assets/monster-battle/ (출처·라이선스는 assets/CREDITS.md)
 */
(function () {
  'use strict';
  const ME = document.currentScript && document.currentScript.src;
  const ROOT = ME ? new URL('./', ME).href : 'assets/monster-battle/';
  const PHASER_URL = new URL('../vendor/phaser-3.90.0.min.js', ROOT).href;

  // 스테이지별 분위기: 배경 그림 · 안개 색 · 떠다니는 것(particle)
  const THEMES = {
    1: { bg: 'stage1', fog: 0xb98ad0, amb: 'firefly' },
    2: { bg: 'stage2', fog: 0x9fb4f0, amb: 'dust' },
    3: { bg: 'stage3', fog: 0xff8a3a, amb: 'ember' },
    4: { bg: 'stage4', fog: 0xe6f2ff, amb: 'snow' },
    5: { bg: 'stage5', fog: 0x7dffb0, amb: 'wisp' },
    6: { bg: 'stage6', fog: 0xb8ff5a, amb: 'spore' },
    7: { bg: 'stage7', fog: 0xa8c8ff, amb: 'mote' },
    8: { bg: 'stage8', fog: 0xff6a4a, amb: 'ash' },
    raid: { bg: 'stage8', fog: 0xb48cff, amb: 'arcane' },
  };
  const BOSS_ARTS = ['drake', 'giant', 'lich', 'darklord', 'raid-dragon'];
  const FLOATERS = ['wraith', 'lich'];
  const AMB = {
    firefly: { tint: [0xd8ff7a, 0xffe27a], speedY: [-12, 12], speedX: [-14, 14], life: [2600, 4200], scale: [.10, .20], alpha: .9, freq: 260, zone: 'mid', add: true, flicker: true },
    dust:    { tint: [0xcfe0ff], speedY: [-10, -2], speedX: [-6, 6], life: [4000, 6000], scale: [.05, .10], alpha: .55, freq: 240, zone: 'all', add: true },
    ember:   { tint: [0xffd27a, 0xff7a2a, 0xff4a1a], speedY: [-70, -30], speedX: [-14, 14], life: [1800, 3200], scale: [.06, .14], alpha: 1, freq: 110, zone: 'bottom', add: true },
    snow:    { tint: [0xffffff, 0xdfefff], speedY: [26, 60], speedX: [-18, 6], life: [4200, 6200], scale: [.05, .12], alpha: .9, freq: 90, zone: 'top', add: false },
    wisp:    { tint: [0x7dffb0, 0xc8ffe0], speedY: [-26, -10], speedX: [-8, 8], life: [3000, 4800], scale: [.12, .26], alpha: .45, freq: 300, zone: 'bottom', add: true },
    spore:   { tint: [0xb8ff5a, 0xe0ff9a], speedY: [-18, -6], speedX: [-10, 10], life: [3200, 5200], scale: [.06, .12], alpha: .75, freq: 180, zone: 'bottom', add: true },
    mote:    { tint: [0xcfe6ff, 0xffffff], speedY: [4, 14], speedX: [-6, 6], life: [4200, 6400], scale: [.04, .09], alpha: .7, freq: 200, zone: 'all', add: true },
    ash:     { tint: [0xff7a4a, 0x9a8a8a, 0xffb07a], speedY: [18, 46], speedX: [-24, -6], life: [3600, 5400], scale: [.05, .11], alpha: .85, freq: 120, zone: 'top', add: true },
    arcane:  { tint: [0xb48cff, 0x7dfcff, 0xffffff], speedY: [-46, -18], speedX: [-12, 12], life: [2200, 3600], scale: [.06, .15], alpha: .9, freq: 120, zone: 'bottom', add: true },
  };

  let game = null, scene = null, ready = false, loading = null, failed = false;
  let host = null, arenaEl = null, getAnchors = null, onReady = null;
  const want = { stage: 1, mon: null, active: true };   // 아직 준비 안 됐을 때 받은 명령을 기억해 둬요
  let W = 300, H = 300, DPR = 1;
  let loadChain = Promise.resolve();

  function loadScript() {
    if (window.Phaser) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = PHASER_URL; s.async = true;
      s.onload = () => res(); s.onerror = () => { loading = null; rej(new Error('phaser load failed')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  const texSize = key => key.startsWith('bg:') ? [960, 800] : key === 'hero-body' ? [320, 400] : key === 'hero-arm' ? [184, 208]
    : BOSS_ARTS.includes(key.slice(4)) ? [520, 520] : [420, 420];
  const urlOf = key => key.startsWith('bg:') ? `${ROOT}backgrounds/${key.slice(3)}.svg` : key.startsWith('hero') ? `${ROOT}hero/${key}.svg` : `${ROOT}monsters/${key.slice(4)}.svg`;
  // 필요한 그림만 그때그때 불러와요 (휴대폰 메모리 아끼기)
  function ensure(keys) {
    loadChain = loadChain.then(() => new Promise(res => {
      if (!scene) return res();
      const need = keys.filter(k => !scene.textures.exists(k));
      if (!need.length) return res();
      need.forEach(k => { const [w, h] = texSize(k); scene.load.svg(k, urlOf(k), { width: w, height: h }); });
      scene.load.once('complete', () => res());
      scene.load.start();
    })).catch(() => { });
    return loadChain;
  }

  /* ------------------------------------------------------------------ */
  const makeArena = () => class Arena extends Phaser.Scene {
    constructor() { super('arena'); }
    create() {
      scene = this;
      const g = this.textures.createCanvas('soft', 64, 64), c = g.getContext();
      const grd = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(.35, 'rgba(255,255,255,.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = grd; c.fillRect(0, 0, 64, 64); g.refresh();
      const f = this.textures.createCanvas('fog', 256, 64), fc = f.getContext();
      for (let i = 0; i < 14; i++) {
        const x = (i * 37) % 256, y = 20 + (i * 13) % 30, r = 26 + (i * 7) % 22;
        const gg = fc.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, 'rgba(255,255,255,.55)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
        fc.fillStyle = gg; fc.fillRect(x - r, y - r, r * 2, r * 2);
        if (x + r > 256) { fc.save(); fc.translate(-256, 0); fc.fillStyle = gg; fc.fillRect(x - r, y - r, r * 2, r * 2); fc.restore(); }
      }
      f.refresh();
      this.bgLayer = this.add.layer(); this.fogLayer = this.add.layer(); this.actorLayer = this.add.layer(); this.ambLayer = this.add.layer();
      this.cameras.main.setZoom(DPR); this.cameras.main.centerOn(W / 2, H / 2);
      ensure(['hero-body', 'hero-arm', 'bg:' + THEMES[want.stage].bg]).then(() => {
        buildHero(); applyStage(want.stage, true);
        if (want.prefetch) ensure(want.prefetch.map(a => 'mon:' + a));
        if (want.mon) setMonsterNow(want.mon);
        ready = true;
        if (onReady) onReady();   // DOM 애니메이션을 끈 뒤에 자리를 재요
        layout();
      });
    }
  };

  /* ---------- 배경 ---------- */
  let bgImg = null, fogA = null, fogB = null, amb = null, curStage = null, bgTween = null;
  function applyStage(st, instant) {
    const th = THEMES[st] || THEMES[1];
    curStage = st;
    const key = 'bg:' + th.bg;
    ensure([key]).then(() => {
      if (curStage !== st || !scene) return;
      const old = bgImg;
      bgImg = scene.add.image(0, 0, key).setOrigin(.5, .78);
      scene.bgLayer.add(bgImg);
      fitBg();
      if (old && !instant) { bgImg.setAlpha(0); scene.tweens.add({ targets: bgImg, alpha: 1, duration: 500, onComplete: () => old.destroy() }); }
      else if (old) old.destroy();
      buildFog(th.fog); buildAmb(th.amb);
    });
  }
  function fitBg() {
    if (!bgImg) return;
    if (bgTween) { bgTween.remove(); bgTween = null; }
    const s = Math.max(W / 960, H * .92 / 624, H * .08 / 176);
    bgImg.setScale(s).setPosition(W / 2, H * .92);
    if (scene) bgTween = scene.tweens.add({ targets: bgImg, scaleX: s * 1.025, scaleY: s * 1.025, duration: 9000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  function buildFog(tint) {
    [fogA, fogB].forEach(o => o && o.destroy());
    fogA = scene.add.tileSprite(0, H * .62, W, H * .26, 'fog').setOrigin(0, 0).setAlpha(.22).setTint(tint);
    fogB = scene.add.tileSprite(0, H * .74, W, H * .22, 'fog').setOrigin(0, 0).setAlpha(.3).setTint(tint).setBlendMode(Phaser.BlendModes.ADD);
    fogA.tileScaleX = fogA.tileScaleY = Math.max(1, H / 260); fogB.tileScaleX = fogB.tileScaleY = Math.max(1.2, H / 220);
    scene.fogLayer.add([fogA, fogB]);
  }
  function buildAmb(kind) {
    if (amb) amb.destroy();
    const a = AMB[kind] || AMB.dust;
    const zone = a.zone === 'top' ? new Phaser.Geom.Rectangle(-20, -20, W + 40, 30)
      : a.zone === 'bottom' ? new Phaser.Geom.Rectangle(0, H * .7, W, H * .3)
      : a.zone === 'mid' ? new Phaser.Geom.Rectangle(0, H * .3, W, H * .6) : new Phaser.Geom.Rectangle(0, 0, W, H);
    const cfg = {
      lifespan: { min: a.life[0], max: a.life[1] }, speedX: { min: a.speedX[0], max: a.speedX[1] }, speedY: { min: a.speedY[0], max: a.speedY[1] },
      scale: { start: a.scale[1], end: a.scale[0] }, alpha: a.flicker ? { values: [0, a.alpha, .2, a.alpha, 0] } : { start: a.alpha, end: 0 },
      tint: a.tint, frequency: a.freq * Math.max(.6, Math.min(1.4, 360 / W)), quantity: 1, blendMode: a.add ? 'ADD' : 'NORMAL',
      emitZone: { type: 'random', source: zone }, maxAliveParticles: 70,
    };
    amb = scene.add.particles(0, 0, 'soft', cfg);
    scene.ambLayer.add(amb);
    amb.fastForward(2500);
  }

  /* ---------- 용사 ---------- */
  let hero = null, heroBody = null, heroArm = null, heroBreath = null, heroBase = { x: 60, y: 280, k: .3 };
  function buildHero() {
    hero = scene.add.container(0, 0);
    const shadow = scene.add.image(0, 0, 'soft').setTint(0x000000).setAlpha(.55);
    const inner = scene.add.container(0, 0);
    heroBody = scene.add.image(0, 0, 'hero-body').setOrigin(.5, 1);
    heroArm = scene.add.image(0, 0, 'hero-arm').setOrigin((98 - 84) / 92, (80 - 4) / 104);
    inner.add([heroBody, heroArm]);
    hero.add([shadow, inner]);
    hero.inner = inner; hero.shadow = shadow;
    scene.actorLayer.add(hero);
  }
  function layoutHero(box) {
    if (!hero || !box) return;
    const k = box.h / 400;                      // 몸 그림(400px 높이)을 DOM 자리 높이에 맞춰요
    heroBase = { x: box.x + box.w / 2, y: box.y + box.h, k };
    heroBody.setScale(k); heroArm.setScale(k).setPosition((98 - 80) * 2 * k, (80 - 200) * 2 * k);
    hero.shadow.setScale(box.w / 64 * 1.1, box.w / 64 * .22).setPosition(0, -2);
    heroReset();
  }
  function heroReset() {
    if (!hero) return;
    scene.tweens.killTweensOf([hero, hero.inner, heroArm]);
    hero.setPosition(heroBase.x, heroBase.y).setAngle(0); hero.inner.setScale(1).setY(0); heroArm.setAngle(-8); heroBody.clearTint();
    heroBreath = scene.tweens.add({ targets: hero.inner, scaleY: 1.022, scaleX: .99, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    scene.tweens.add({ targets: heroArm, angle: -2, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  const HERO = {
    dash(dist = 120, quick) {
      if (!hero) return; heroReset();
      const t = quick ? 110 : 150, x0 = heroBase.x;
      scene.tweens.killTweensOf(heroArm);
      scene.tweens.add({ targets: hero, x: x0 + dist, duration: t, ease: 'Cubic.in' });
      scene.tweens.chain({ targets: heroArm, tweens: [
        { angle: -80, duration: t * .7, ease: 'Quad.out' },
        { angle: 118, duration: t * .45, ease: 'Cubic.in' },
        { angle: 100, duration: 140 },
        { angle: -8, duration: 260, ease: 'Sine.out' }] });
      scene.tweens.add({ targets: hero, x: x0, delay: t + 150, duration: 280, ease: 'Cubic.out' });
      scene.tweens.add({ targets: hero, angle: 6, duration: t, yoyo: true, hold: 150, ease: 'Sine.inOut' });
    },
    leap(dist = 120) {
      if (!hero) return; heroReset();
      const x0 = heroBase.x, y0 = heroBase.y;
      scene.tweens.killTweensOf(heroArm);
      scene.tweens.add({ targets: hero, x: x0 + dist, duration: 300, ease: 'Sine.inOut' });
      scene.tweens.add({ targets: hero, y: y0 - heroBase.k * 160, duration: 150, yoyo: true, ease: 'Quad.out' });
      scene.tweens.add({ targets: heroArm, angle: { from: -60, to: -60 + 360 * 3 }, duration: 640, delay: 260, ease: 'Linear', onComplete: () => heroArm.setAngle(-8) });
      scene.tweens.add({ targets: hero, x: x0, y: y0, delay: 980, duration: 320, ease: 'Cubic.out' });
    },
    flinch() {
      if (!hero) return;
      scene.tweens.killTweensOf(hero);
      hero.setPosition(heroBase.x, heroBase.y);
      heroBody.setTintFill(0xff5a6a);
      scene.time.delayedCall(90, () => heroBody && heroBody.clearTint());
      scene.tweens.add({ targets: hero, x: heroBase.x - 14, angle: -7, duration: 70, yoyo: true, repeat: 1, ease: 'Sine.inOut', onComplete: () => hero.setAngle(0) });
    },
    cheer() {
      if (!hero) return;
      scene.tweens.add({ targets: hero, y: heroBase.y - heroBase.k * 70, duration: 180, yoyo: true, ease: 'Quad.out' });
      scene.tweens.add({ targets: heroArm, angle: -150, duration: 200, yoyo: true, hold: 220, ease: 'Back.out' });
    },
    reset: heroReset,
  };

  /* ---------- 몬스터 ---------- */
  let mon = null, monSpr = null, monInner = null, monAura = null, monBase = { x: 200, y: 280, w: 160, h: 200 }, monSpec = null, monBreath = null, auraTween = null;
  function setMonsterNow(spec) {
    monSpec = spec;
    const key = 'mon:' + spec.art;
    ensure([key]).then(() => {
      if (monSpec !== spec || !scene) return;
      if (mon) mon.destroy();
      mon = scene.add.container(0, 0);
      const shadow = scene.add.image(0, 0, 'soft').setTint(0x000000).setAlpha(.6);
      monAura = scene.add.image(0, 0, 'soft').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      monInner = scene.add.container(0, 0);
      monSpr = scene.add.image(0, 0, key).setOrigin(.5, 1);
      monInner.add(monSpr);
      mon.add([shadow, monAura, monInner]);
      mon.shadow = shadow;
      scene.actorLayer.addAt(mon, 0);
      layoutMon(getAnchors && getAnchors().mon);
      if (spec.silhouette) MON.silhouette(); else MON.enter();
    });
  }
  function layoutMon(box) {
    if (!mon || !box) return;
    monBase = { x: box.x + box.w / 2, y: box.y + box.h, w: box.w, h: box.h };
    const tex = monSpr.texture.getSourceImage();
    const s = Math.min(box.w / tex.width, box.h / tex.height);
    monSpr.setScale(s);
    mon.shadow.setScale(box.w / 64 * .95, box.w / 64 * .2).setPosition(0, -3);
    const boss = monSpec && monSpec.boss;
    monAura.setScale(box.w / 64 * 1.5, box.h / 64 * 1.15).setPosition(0, -box.h * .45).setTint(boss ? 0xff5a3c : 0x8a6bff);
    monIdle();
  }
  function monIdle() {
    if (!mon) return;
    scene.tweens.killTweensOf([mon, monInner, monAura]);
    mon.setPosition(monBase.x, monBase.y).setAngle(0).setAlpha(1);
    monInner.setScale(1).setPosition(0, 0).setAlpha(1);
    const rage = monSpec && monSpec.rage, float = monSpec && FLOATERS.includes(monSpec.art);
    if (float) monBreath = scene.tweens.add({ targets: monInner, y: -monBase.h * .045, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    else monBreath = scene.tweens.add({ targets: monInner, scaleY: 1.028, scaleX: .99, duration: rage ? 700 : 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (float) scene.tweens.add({ targets: monInner, angle: 2, duration: 2300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const boss = monSpec && monSpec.boss;
    monAura.setAlpha(boss ? (rage ? .55 : .3) : .12);
    if (rage) monAura.setTint(0xff1f5a);
    auraTween = scene.tweens.add({ targets: monAura, alpha: boss ? (rage ? .85 : .45) : .2, duration: rage ? 380 : 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    applyMonTint();
  }
  function applyMonTint() {
    if (!monSpr) return;
    if (monSpec.silhouette) monSpr.setTint(0x000000);
    else if (monSpec.rage) monSpr.setTint(0xffc8c8);
    else if (monSpec.tint) monSpr.setTint(monSpec.tint);
    else monSpr.clearTint();
  }
  const MON = {
    enter() {
      if (!mon) return; monIdle();
      mon.setAlpha(0).setX(monBase.x + monBase.w * .25);
      scene.tweens.add({ targets: mon, alpha: 1, x: monBase.x, duration: 480, ease: 'Back.out' });
    },
    hit(big, flashMs = 80) {
      if (!mon || !monSpr) return;
      scene.tweens.killTweensOf(mon);
      mon.setPosition(monBase.x, monBase.y).setAngle(0);
      monSpr.setTintFill(0xffffff);
      scene.time.delayedCall(flashMs, () => { if (monSpr && monSpr.active) applyMonTint(); });
      const dx = monBase.w * (big ? .24 : .13);
      scene.tweens.add({ targets: mon, x: monBase.x + dx, angle: big ? 8 : 4, duration: big ? 110 : 90, ease: 'Quad.out',
        onComplete: () => scene.tweens.add({ targets: mon, x: monBase.x, angle: 0, duration: big ? 460 : 330, ease: 'Cubic.out' }) });
      scene.tweens.add({ targets: monInner, scaleX: big ? .9 : .95, scaleY: big ? 1.06 : 1.03, duration: 80, yoyo: true, ease: 'Quad.out' });
    },
    lunge() {
      if (!mon) return;
      scene.tweens.killTweensOf(mon);
      mon.setPosition(monBase.x, monBase.y);
      scene.tweens.chain({ targets: mon, tweens: [
        { x: monBase.x + monBase.w * .06, angle: 4, duration: 140, ease: 'Sine.out' },
        { x: monBase.x - monBase.w * .3, angle: -8, duration: 120, ease: 'Cubic.in' },
        { x: monBase.x, angle: 0, duration: 320, ease: 'Cubic.out' }] });
    },
    die(boss) {
      if (!mon) return;
      const m = mon, spr = monSpr;
      scene.tweens.killTweensOf([m, monInner, monAura]);
      spr.setTintFill(0xffffff);
      scene.tweens.add({ targets: monInner, scaleX: 1.08, scaleY: .94, duration: 160, ease: 'Quad.out',
        onComplete: () => scene.tweens.add({ targets: monInner, scaleX: .35, scaleY: 1.6, y: -monBase.h * .08, alpha: 0, duration: boss ? 900 : 650, ease: 'Cubic.in' }) });
      scene.tweens.add({ targets: [monAura, m.shadow], alpha: 0, duration: 700 });
      monSpec = null; mon = null; monSpr = null;
      scene.time.delayedCall(1400, () => m.destroy());
    },
    silhouette() {
      if (!mon) return; monSpec.silhouette = true; monIdle();
      monAura.setTint(0xff2d2d).setAlpha(.7);
      mon.setY(monBase.y + monBase.h * .35).setAlpha(0);
      scene.tweens.add({ targets: mon, y: monBase.y, alpha: 1, duration: 1150, ease: 'Cubic.out' });
    },
    reveal() {
      if (!mon) return; monSpec.silhouette = false;
      monSpr.setTintFill(0xffffff);
      scene.time.delayedCall(140, () => { if (monSpr) monIdle(); });
      scene.tweens.add({ targets: monInner, scaleX: 1.08, scaleY: 1.08, duration: 140, yoyo: true, ease: 'Quad.out' });
    },
    rage() { if (!mon) return; monSpec.rage = true; monIdle(); MON.hit(true, 200); },
    hide() { if (mon) { mon.destroy(); mon = null; monSpr = null; monSpec = null; } },
  };

  /* ---------- 크기 ---------- */
  function measure() {
    const r = arenaEl.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); DPR = Math.min(2, window.devicePixelRatio || 1);
  }
  function layout() {
    if (!game || !scene) return;
    const r = arenaEl.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return;   // 화면이 숨겨져 있을 때는 건드리지 않아요
    const pw = W, ph = H;
    measure();
    if (pw !== W || ph !== H || game.scale.width !== Math.round(W * DPR)) {
      game.scale.resize(Math.round(W * DPR), Math.round(H * DPR));
      game.scale.setZoom(1 / DPR);
      scene.cameras.main.setZoom(DPR).centerOn(W / 2, H / 2);
      if (ready) { fitBg(); const th = THEMES[curStage] || THEMES[1]; buildFog(th.fog); buildAmb(th.amb); }
    }
    if (!ready) return;
    const a = getAnchors ? getAnchors() : {};
    layoutHero(a.hero); layoutMon(a.mon);
  }

  /* ---------- 바깥에서 부르는 것 ---------- */
  window.MBStage = {
    get ready() { return ready; },
    get failed() { return failed; },
    preload() { return loadScript().catch(() => { failed = true; }); },
    init(arena, opts = {}) {
      if (game || failed) return;
      arenaEl = arena; getAnchors = opts.anchors; onReady = opts.onReady;
      loadScript().then(() => {
        measure();
        host = document.createElement('div'); host.className = 'gfx-layer'; arena.insertBefore(host, arena.firstChild);
        game = new Phaser.Game({
          type: Phaser.AUTO, parent: host, transparent: true, banner: false,
          width: Math.round(W * DPR), height: Math.round(H * DPR),
          scale: { mode: Phaser.Scale.NONE, zoom: 1 / DPR },
          render: { antialias: true, powerPreference: 'low-power', batchSize: 1024 },
          audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false },
          fps: { target: 60, smoothStep: true }, disableContextMenu: false,
          scene: [makeArena()],
        });
        if (window.ResizeObserver) new ResizeObserver(() => layout()).observe(arena); else addEventListener('resize', layout);
      }).catch(() => { failed = true; });
    },
    setStage(st) { want.stage = THEMES[st] ? st : 1; if (ready && curStage !== want.stage) applyStage(want.stage); },
    setMonster(art, o = {}) { want.mon = { art, boss: !!o.boss, tint: o.tint || 0, silhouette: !!o.silhouette, rage: false }; if (ready) setMonsterNow(want.mon); },
    // 다음에 나올 몬스터 그림을 미리 그려 둬요 (스테이지 시작 안내가 나오는 동안)
    prefetch(arts) { if (ready) ensure(arts.map(a => 'mon:' + a)); else want.prefetch = arts; },
    clearMonster() { want.mon = null; if (ready) MON.hide(); },
    mon(action, ...args) {
      if (action === 'die' || action === 'hide') want.mon = null;
      if (want.mon && action === 'silhouette') want.mon.silhouette = true;
      if (want.mon && action === 'reveal') want.mon.silhouette = false;
      if (want.mon && action === 'rage') want.mon.rage = true;
      if (ready && MON[action]) MON[action](...args);
    },
    hero(action, ...args) { if (ready && HERO[action]) HERO[action](...args); },
    layout() { layout(); },
    // 히트스톱: Phaser 시간을 잠깐 멈춰요 (마지막 장면이 그대로 남아요)
    freeze(on) { if (!game || !game.loop) return; if (on) game.loop.sleep(); else if (want.active) game.loop.wake(); },
    // 전투 화면이 아닐 때는 그리기를 쉬어요 (배터리)
    active(on) { want.active = on; if (!game || !game.loop) return; if (on) { game.loop.wake(); layout(); } else game.loop.sleep(); },
  };
})();
