(() => {
  'use strict';

  const STORAGE_KEYS = {
    name: 'ulangTahun_nama',
    stage: 'ulangTahun_tahap',
    page: 'ulangTahun_halaman',
    soundMuted: 'ulangTahun_sound_muted',
    wishes: 'hbd_wishes',
  };

  const WA_NUMBER = '6283150107550';
  const TOTAL_PAGES = 7;
  const SWIPE_THRESHOLD = 60;
  const CONFETTI_COLORS = ['#C96F63', '#E8B4A6', '#2A2421', '#E3B567'];
  const REACTION_TEXTS = ['♥', '✨', 'Happy!', 'Gemes!', 'Yay!'];

  let userMuted = false;

  const state = {
    name: '',
    stage: '1',
    page: 0,
    isTransitioning: false,
    typedCount: 0,
    wishes: {
      hope: '',
      want: '',
      prayer: '',
    },
  };

  const bgAudio = document.getElementById('bg-audio');
  const musicBtn = document.getElementById('music-btn');
  const soundLabel = document.getElementById('sound-label');

  const ambientLayer = document.getElementById('ambient-layer');
  const confettiLayer = document.getElementById('confetti-layer');
  const fxLayer = document.getElementById('fx-layer');
  const stages = [
    document.getElementById('stage-1'),
    document.getElementById('stage-2'),
    document.getElementById('stage-wish'),
    document.getElementById('stage-3'),
    document.getElementById('stage-4'),
  ];

  const envelopeWrap = document.getElementById('envelope-wrap');
  const envelope = document.getElementById('envelope');
  const envelopeSeal = document.getElementById('envelope-seal');
  const inputWrap = document.getElementById('input-wrap');
  const nameForm = document.getElementById('name-form');
  const nameInput = document.getElementById('name-input');
  const nameError = document.getElementById('name-error');
  const submitBtn = document.getElementById('submit-btn');
  const nameTargets = Array.from(document.querySelectorAll('[data-user-name]'));

  const typewriterName = document.getElementById('typewriter-name');
  const typeCursor = document.getElementById('type-cursor');
  const wavyUnderline = document.getElementById('wavy-underline');
  const toStage3Btn = document.getElementById('to-stage-3-btn');

  const wishCard = document.getElementById('wish-card');
  const wishForm = document.getElementById('wish-form');
  const wishHopeInput = document.getElementById('wish-hope');
  const wishWantInput = document.getElementById('wish-want');
  const wishPrayerInput = document.getElementById('wish-prayer');
  const wishError = document.getElementById('wish-error');
  const saveWishBtn = document.getElementById('save-wish-btn');
  const skipWishBtn = document.getElementById('skip-wish-btn');
  const wishToast = document.getElementById('wish-toast');

  const miniBookCover = document.getElementById('mini-book-cover');
  const btnCake = document.getElementById('btn-cake');
  const cakeHint = document.getElementById('cake-hint');
  const stage3WishNote = document.getElementById('stage-3-wish-note');
  const openBookBtn = document.getElementById('open-book-btn');

  const bookStack = document.getElementById('book-stack');
  const bookSlides = Array.from(document.querySelectorAll('.book-slide'));
  const pageCounter = document.getElementById('page-counter');
  const progressFill = document.getElementById('book-progress-fill');
  const pageDotsWrap = document.getElementById('page-dots');
  const finaleRain = document.getElementById('finale-rain');
  const wishSummaryCard = document.getElementById('wish-summary-card');
  const wishSummaryList = document.getElementById('wish-summary-list');
  const prevPageBtn = document.getElementById('prev-page-btn');
  const nextPageBtn = document.getElementById('next-page-btn');
  const btnRestart = document.getElementById('btn-restart-book');
  const waBtn = document.getElementById('wa-btn');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(pointer: fine)');

  let pageDots = [];
  let typewriterTimer = 0;
  let cursorDoneTimer = 0;
  let lastTrailTime = 0;
  let activeTrailCount = 0;

  const drag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    dx: 0,
    axis: null,
  };

  function safeStorageGet(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.sessionStorage.setItem(key, String(value));
    } catch {
      // Abaikan bila storage dibatasi browser
    }
  }

  function removeWithFallback(el, timeoutMs = 2400) {
    el.addEventListener(
      'animationend',
      () => {
        el.remove();
      },
      { once: true }
    );
    window.setTimeout(() => {
      if (el.isConnected) el.remove();
    }, timeoutMs);
  }

  function createMiniHeartSvg(size = 12, outline = false) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M10 17C10 17 3 12.4 3 7.5C3 5.2 4.8 3.5 7 3.5C8.3 3.5 9.4 4.2 10 5.3C10.6 4.2 11.7 3.5 13 3.5C15.2 3.5 17 5.2 17 7.5C17 12.4 10 17 10 17Z'
    );
    if (outline) {
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '1.6');
    } else {
      path.setAttribute('fill', 'currentColor');
    }
    svg.appendChild(path);
    return svg;
  }

  function createStarSvg(size = 12) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M10 2L11.9 8.1L18 10L11.9 11.9L10 18L8.1 11.9L2 10L8.1 8.1L10 2Z');
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

  /* Audio Sinkron Mobile-Friendly */
  function syncMusicButton() {
    if (!musicBtn || !soundLabel || !bgAudio) return;
    const isPlaying = !bgAudio.paused && !bgAudio.ended;
    musicBtn.classList.toggle('is-playing', isPlaying);
    musicBtn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    soundLabel.textContent = isPlaying ? 'Musik' : 'Pause';
  }

  function startMusic() {
    if (!bgAudio || bgAudio.dataset.broken === '1') return;
    bgAudio.muted = false;
    if (!bgAudio.paused) return;

    try {
      const playPromise = bgAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          console.warn('Audio play blocked:', err && err.name, err && err.message);
        });
      }
    } catch (err) {
      console.warn('Audio play error:', err && err.name, err && err.message);
    }
  }

  function toggleMusic() {
    if (!bgAudio || bgAudio.dataset.broken === '1') return;

    if (bgAudio.paused) {
      userMuted = false;
      safeStorageSet(STORAGE_KEYS.soundMuted, '0');
      startMusic();
    } else {
      userMuted = true;
      safeStorageSet(STORAGE_KEYS.soundMuted, '1');
      bgAudio.pause();
    }
  }

  /* Partikel Ambien & Global Tap Sparkle */
  function initAmbientParticles() {
    if (!ambientLayer) return;

    const types = ['star', 'heart-line', 'dot', 'ribbon', 'star', 'dot'];
    const colors = ['#C96F63', '#E3B567', '#E8DFD3', '#C96F63', '#E3B567', '#2A2421'];
    const frag = document.createDocumentFragment();

    for (let i = 0; i < 18; i += 1) {
      const item = document.createElement('span');
      item.className = 'ambient-particle';

      const xPct = (4 + ((i * 5.3 + Math.random() * 3) % 92)).toFixed(1);
      const dur = (6 + Math.random() * 7).toFixed(2);
      const delay = -(Math.random() * 12).toFixed(2);
      const drift = ((Math.random() - 0.5) * 44).toFixed(1);
      const rot = ((Math.random() > 0.5 ? 1 : -1) * (15 + Math.random() * 35)).toFixed(0);
      const op = (0.2 + Math.random() * 0.24).toFixed(2);

      item.style.setProperty('--x', `${xPct}%`);
      item.style.setProperty('--dur', `${dur}s`);
      item.style.setProperty('--delay', `${delay}s`);
      item.style.setProperty('--drift', `${drift}px`);
      item.style.setProperty('--rot', `${rot}deg`);
      item.style.setProperty('--op', op);
      item.style.setProperty('--p-color', colors[i % colors.length]);

      const kind = types[i % types.length];
      if (kind === 'star') {
        item.appendChild(createStarSvg(10 + (i % 4) * 2));
      } else if (kind === 'heart-line') {
        item.appendChild(createMiniHeartSvg(11 + (i % 3) * 2, true));
      } else if (kind === 'ribbon') {
        const rib = document.createElement('span');
        rib.className = 'ambient-ribbon';
        item.appendChild(rib);
      } else {
        const dot = document.createElement('span');
        dot.className = 'ambient-dot';
        dot.style.setProperty('--size', `${5 + (i % 4)}px`);
        item.appendChild(dot);
      }

      frag.appendChild(item);
    }

    ambientLayer.appendChild(frag);
  }

  function spawnRadialFx(x, y, count = 6, radius = 44, onlyHearts = false) {
    if (!fxLayer || reducedMotionQuery.matches) return;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = radius * (0.72 + Math.random() * 0.55);
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist;
      const rot = (Math.random() - 0.5) * 80;

      const el = document.createElement('span');
      el.className = 'fx-particle';
      el.style.setProperty('--fx-x', `${x}px`);
      el.style.setProperty('--fx-y', `${y}px`);
      el.style.setProperty('--fx-tx', `${tx.toFixed(1)}px`);
      el.style.setProperty('--fx-ty', `${ty.toFixed(1)}px`);
      el.style.setProperty('--fx-rot', `${rot.toFixed(0)}deg`);
      el.style.setProperty('--fx-dur', `${580 + Math.round(Math.random() * 180)}ms`);
      el.style.setProperty('--fx-color', onlyHearts || i % 2 === 0 ? '#C96F63' : '#E3B567');

      el.appendChild(onlyHearts || i % 2 === 0 ? createMiniHeartSvg(12) : createStarSvg(11));
      removeWithFallback(el, 900);
      frag.appendChild(el);
    }

    fxLayer.appendChild(frag);
  }

  function spawnCursorTrail(x, y) {
    if (!fxLayer || reducedMotionQuery.matches || !finePointerQuery.matches) return;
    if (activeTrailCount >= 10) return;

    const now = performance.now();
    if (now - lastTrailTime < 90) return;
    lastTrailTime = now;
    activeTrailCount += 1;

    const dot = document.createElement('span');
    dot.className = 'cursor-trail-dot';
    dot.style.setProperty('--tx-x', `${x}px`);
    dot.style.setProperty('--tx-y', `${y}px`);
    dot.style.setProperty('--tx-color', Math.random() > 0.45 ? '#E3B567' : '#C96F63');

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      activeTrailCount = Math.max(0, activeTrailCount - 1);
      if (dot.isConnected) dot.remove();
    };

    dot.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, 760);
    fxLayer.appendChild(dot);
  }

  function launchCrossfireConfetti(perSide = 18) {
    if (!confettiLayer || reducedMotionQuery.matches) return;

    const frag = document.createDocumentFragment();
    const sides = [
      { startX: '8%', startY: '88%', dir: 1 },
      { startX: '92%', startY: '88%', dir: -1 },
    ];

    for (const side of sides) {
      for (let i = 0; i < perSide; i += 1) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        piece.style.color = CONFETTI_COLORS[(i + (side.dir > 0 ? 0 : 2)) % CONFETTI_COLORS.length];
        piece.style.setProperty('--start-x', side.startX);
        piece.style.setProperty('--start-y', side.startY);

        const cx = side.dir * (90 + Math.random() * 240);
        const peakY = -(240 + Math.random() * 200);
        const dropY = 30 + Math.random() * 110;
        const rot = side.dir * (220 + Math.random() * 260);
        const dur = 1.7 + Math.random() * 0.55;
        const delay = Math.random() * 0.25;

        piece.style.setProperty('--cx', `${cx.toFixed(1)}px`);
        piece.style.setProperty('--cy-peak', `${peakY.toFixed(1)}px`);
        piece.style.setProperty('--cy', `${dropY.toFixed(1)}px`);
        piece.style.setProperty('--crot', `${rot.toFixed(0)}deg`);
        piece.style.setProperty('--cdur', `${dur.toFixed(2)}s`);
        piece.style.setProperty('--cdelay', `${delay.toFixed(2)}s`);

        if (i % 4 === 0) {
          piece.appendChild(createMiniHeartSvg(11));
        } else {
          const shape = document.createElement('span');
          shape.className = i % 3 === 0 ? 'confetti-shape confetti-shape--dot' : 'confetti-shape';
          piece.appendChild(shape);
        }

        removeWithFallback(piece, 2500);
        frag.appendChild(piece);
      }
    }

    confettiLayer.appendChild(frag);
  }

  function launchLocalConfetti(xPct, yPct, count = 12) {
    if (!confettiLayer || reducedMotionQuery.matches) return;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.setProperty('--start-x', xPct);
      piece.style.setProperty('--start-y', yPct);

      const cx = (Math.random() - 0.5) * 200;
      const peakY = -(55 + Math.random() * 75);
      const dropY = 90 + Math.random() * 140;
      const rot = (Math.random() > 0.5 ? 1 : -1) * (160 + Math.random() * 220);

      piece.style.setProperty('--cx', `${cx.toFixed(1)}px`);
      piece.style.setProperty('--cy-peak', `${peakY.toFixed(1)}px`);
      piece.style.setProperty('--cy', `${dropY.toFixed(1)}px`);
      piece.style.setProperty('--crot', `${rot.toFixed(0)}deg`);
      piece.style.setProperty('--cdur', `${(1.25 + Math.random() * 0.45).toFixed(2)}s`);
      piece.style.setProperty('--cdelay', `${(Math.random() * 0.12).toFixed(2)}s`);

      piece.appendChild(i % 3 === 0 ? createStarSvg(10) : createMiniHeartSvg(10));
      removeWithFallback(piece, 2000);
      frag.appendChild(piece);
    }

    confettiLayer.appendChild(frag);
  }

  function spawnCartoonBurst(burstWrap) {
    if (!burstWrap || reducedMotionQuery.matches) return;

    const frag = document.createDocumentFragment();
    const bubble = document.createElement('span');
    bubble.className = 'reaction-bubble';
    bubble.textContent = REACTION_TEXTS[Math.floor(Math.random() * REACTION_TEXTS.length)];
    removeWithFallback(bubble, 1050);
    frag.appendChild(bubble);

    const dirs = [
      { tx: '-38px', ty: '-36px', rot: '-26deg' },
      { tx: '38px', ty: '-34px', rot: '26deg' },
      { tx: '-22px', ty: '-54px', rot: '-14deg' },
      { tx: '22px', ty: '-52px', rot: '18deg' },
      { tx: '0px', ty: '-60px', rot: '8deg' },
    ];

    for (let i = 0; i < dirs.length; i += 1) {
      const el = document.createElement('span');
      el.className = 'tap-burst-item';
      el.style.setProperty('--tx', dirs[i].tx);
      el.style.setProperty('--ty', dirs[i].ty);
      el.style.setProperty('--rot', dirs[i].rot);
      el.style.setProperty('--tb-color', i % 2 === 0 ? '#E3B567' : '#C96F63');
      el.appendChild(i % 2 === 0 ? createStarSvg(12) : createMiniHeartSvg(12));
      removeWithFallback(el, 820);
      frag.appendChild(el);
    }

    burstWrap.appendChild(frag);
  }

  function triggerCartoonTap(slot) {
    const tapLayer = slot.querySelector('.cartoon-tap');
    const burstWrap = slot.closest('.cartoon-burst-wrap');

    if (tapLayer) {
      tapLayer.classList.remove('is-turbo-spin');
      void tapLayer.offsetWidth;
      tapLayer.classList.add('is-turbo-spin');
      tapLayer.addEventListener(
        'animationend',
        () => {
          tapLayer.classList.remove('is-turbo-spin');
        },
        { once: true }
      );
    }

    spawnCartoonBurst(burstWrap);
  }

  function initFinaleRain() {
    if (!finaleRain) return;
    const frag = document.createDocumentFragment();

    for (let i = 0; i < 10; i += 1) {
      const drop = document.createElement('span');
      drop.className = 'finale-drop';
      drop.style.setProperty('--fd-x', `${6 + i * 9.5}%`);
      drop.style.setProperty('--fd-dur', `${(3.8 + (i % 4) * 0.65).toFixed(2)}s`);
      drop.style.setProperty('--fd-delay', `${-((i * 0.52) % 3.6).toFixed(2)}s`);
      drop.style.setProperty('--fd-drift', `${(i % 2 === 0 ? 1 : -1) * (12 + (i % 3) * 6)}px`);
      drop.style.setProperty('--fd-rot', `${(i % 2 === 0 ? 1 : -1) * 180}deg`);
      drop.style.setProperty('--fd-color', i % 2 === 0 ? '#E3B567' : '#C96F63');
      drop.appendChild(i % 2 === 0 ? createStarSvg(11) : createMiniHeartSvg(11));
      frag.appendChild(drop);
    }

    finaleRain.appendChild(frag);
  }

  function stopTypewriter() {
    if (typewriterTimer) {
      window.clearTimeout(typewriterTimer);
      typewriterTimer = 0;
    }
    if (cursorDoneTimer) {
      window.clearTimeout(cursorDoneTimer);
      cursorDoneTimer = 0;
    }
  }

  function startTypewriterName(name) {
    stopTypewriter();
    if (!typewriterName) return;

    if (wavyUnderline) {
      wavyUnderline.classList.remove('is-drawing');
    }

    if (reducedMotionQuery.matches) {
      typewriterName.textContent = name;
      if (typeCursor) typeCursor.classList.add('is-done');
      return;
    }

    let index = 0;
    typewriterName.textContent = '';
    if (typeCursor) typeCursor.classList.remove('is-done');

    function step() {
      index += 1;
      typewriterName.textContent = name.slice(0, index);

      if (index < name.length) {
        typewriterTimer = window.setTimeout(step, 52);
      } else {
        typewriterTimer = 0;
        if (wavyUnderline) {
          void wavyUnderline.offsetWidth;
          wavyUnderline.classList.add('is-drawing');
        }
        cursorDoneTimer = window.setTimeout(() => {
          if (typeCursor) typeCursor.classList.add('is-done');
        }, 700);
      }
    }

    typewriterTimer = window.setTimeout(step, 260);
  }

  function cleanWishInput(str) {
    return String(str || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\n{2,}/g, '\n')
      .trim();
  }

  function loadSavedWishes() {
    const raw = safeStorageGet(STORAGE_KEYS.wishes);
    if (!raw) return { hope: '', want: '', prayer: '' };

    try {
      const parsed = JSON.parse(raw);
      return {
        hope: cleanWishInput(parsed && parsed.hope),
        want: cleanWishInput(parsed && parsed.want),
        prayer: cleanWishInput(parsed && parsed.prayer),
      };
    } catch {
      return { hope: '', want: '', prayer: '' };
    }
  }

  function buildWhatsAppUrl(name, wishes) {
    const safeName = name || 'Aku';
    const lines = [
      `Terima kasih banyak atas ucapan ulang tahunnya! Aku (${safeName}) udah baca sampai halaman terakhir :)`,
    ];
    if (wishes.hope) lines.push(`Harapanku: ${wishes.hope}`);
    if (wishes.want) lines.push(`Yang lagi aku pengenin: ${wishes.want}`);
    if (wishes.prayer) lines.push(`Doaku: ${wishes.prayer}`);

    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function renderWishSummary(wishes) {
    if (!wishSummaryCard || !wishSummaryList) return;
    while (wishSummaryList.firstChild) {
      wishSummaryList.removeChild(wishSummaryList.firstChild);
    }

    const entries = [];
    if (wishes.hope) entries.push(`Harapanku: ${wishes.hope}`);
    if (wishes.want) entries.push(`Yang lagi aku pengenin: ${wishes.want}`);
    if (wishes.prayer) entries.push(`Doaku: ${wishes.prayer}`);

    if (entries.length === 0) {
      wishSummaryCard.hidden = true;
      return;
    }

    const frag = document.createDocumentFragment();
    for (const line of entries) {
      const li = document.createElement('li');
      li.textContent = line;
      frag.appendChild(li);
    }
    wishSummaryList.appendChild(frag);
    wishSummaryCard.hidden = false;
  }

  function refreshWishIntegrations() {
    if (waBtn) {
      waBtn.href = buildWhatsAppUrl(state.name, state.wishes);
    }
    renderWishSummary(state.wishes);

    if (stage3WishNote) {
      const hasAnyWish = Boolean(state.wishes.hope || state.wishes.want || state.wishes.prayer);
      stage3WishNote.textContent = hasAnyWish
        ? 'Tiup lilinnya biar semua harapan & doamu diaminkan ✨'
        : 'Tiup lilinnya & buat harapan terbaikmu hari ini ✨';
    }
  }

  function applyUserName(name) {
    state.name = name;
    for (const el of nameTargets) {
      el.textContent = name;
    }
    refreshWishIntegrations();
  }

  function resetEnvelopeVisuals() {
    envelopeWrap.classList.remove('is-popping', 'is-opening', 'is-lifting');
    envelope.classList.remove('is-shaking');
  }

  function resetWishVisuals() {
    if (wishCard) {
      wishCard.classList.remove('is-shaking', 'is-saving');
    }
    if (wishError) {
      wishError.hidden = true;
      wishError.textContent = '';
    }
    if (wishToast) {
      wishToast.hidden = true;
    }
  }

  function resetStage3Visuals() {
    miniBookCover.classList.remove('is-opening');
    if (btnCake) {
      btnCake.classList.remove('is-blown');
    }
    if (cakeHint) {
      cakeHint.textContent = 'Tap kue untuk tiup lilin';
    }
  }

  function showStage(stageId, { persist = true, fromNavigation = true } = {}) {
    const targetId = String(stageId);
    const previousStage = String(state.stage);
    state.stage = targetId;
    state.isTransitioning = false;

    if (previousStage === '2' && targetId !== '2') {
      stopTypewriter();
      if (state.name && typewriterName) {
        typewriterName.textContent = state.name;
      }
      if (typeCursor) typeCursor.classList.add('is-done');
    }

    for (const section of stages) {
      if (!section) continue;
      const active = String(section.dataset.stage) === targetId;
      section.classList.toggle('is-active', active);
      section.setAttribute('aria-hidden', active ? 'false' : 'true');
    }

    if (persist) {
      safeStorageSet(STORAGE_KEYS.stage, targetId);
    }

    if (targetId === '1') {
      resetEnvelopeVisuals();
    } else if (targetId === '2') {
      if (state.name) {
        startTypewriterName(state.name);
      }
    } else if (targetId === 'wish') {
      resetWishVisuals();
    } else if (targetId === '3') {
      resetStage3Visuals();
      refreshWishIntegrations();
      if (fromNavigation) {
        launchCrossfireConfetti(18);
      }
    } else if (targetId === '4') {
      applyBookStackState(state.page, {
        direction: 0,
        revealText: true,
        triggerFinale: state.page === TOTAL_PAGES - 1 && fromNavigation,
      });
    }
  }

  function showWishError(message) {
    if (!wishError || !wishCard) return;
    wishError.textContent = message;
    wishError.hidden = false;
    wishError.classList.remove('is-bouncing');
    void wishError.offsetWidth;
    wishError.classList.add('is-bouncing');

    wishCard.classList.remove('is-shaking');
    void wishCard.offsetWidth;
    wishCard.classList.add('is-shaking');
  }

  function clearWishError() {
    if (wishError && !wishError.hidden) {
      wishError.hidden = true;
      wishError.textContent = '';
    }
    if (wishCard) {
      wishCard.classList.remove('is-shaking');
    }
  }

  function spawnWishSaveEffect() {
    if (wishCard) {
      wishCard.classList.add('is-saving');
    }
    if (wishToast) {
      wishToast.hidden = false;
    }

    if (!reducedMotionQuery.matches && wishCard) {
      const note = document.createElement('div');
      note.className = 'wish-fold-note';
      note.setAttribute('aria-hidden', 'true');
      note.appendChild(createMiniHeartSvg(20));
      removeWithFallback(note, 900);
      wishCard.appendChild(note);

      const rect = wishCard.getBoundingClientRect();
      spawnRadialFx(rect.left + rect.width / 2, rect.top + rect.height * 0.45, 12, 68, false);
    }
  }

  function showNameError(message) {
    nameError.textContent = message;
    nameError.hidden = false;
    nameError.classList.remove('is-bouncing');
    void nameError.offsetWidth;
    nameError.classList.add('is-bouncing');

    nameInput.classList.add('is-invalid');
    envelope.classList.remove('is-shaking');
    void envelope.offsetWidth;
    envelope.classList.add('is-shaking');
    nameInput.focus();
  }

  function clearNameError() {
    if (!nameError.hidden) {
      nameError.hidden = true;
      nameError.textContent = '';
    }
    nameInput.classList.remove('is-invalid');
    envelope.classList.remove('is-shaking');
  }

  function buildPageDots() {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < TOTAL_PAGES; i += 1) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'page-dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Ke halaman ${i + 1}`);
      dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      dot.addEventListener('click', () => {
        goToPage(i);
      });
      fragment.appendChild(dot);
      pageDots.push(dot);
    }
    pageDotsWrap.appendChild(fragment);
  }

  function triggerPageReveal(slide) {
    if (!slide) return;
    slide.classList.remove('is-revealing');
    void slide.offsetWidth;
    slide.classList.add('is-revealing');
  }

  function spawnFoldSparkles() {
    if (!bookStack || reducedMotionQuery.matches) return;
    const rect = bookStack.getBoundingClientRect();
    spawnRadialFx(rect.left + 16, rect.top + rect.height * 0.48, 6, 46, false);
  }

  function applyBookStackState(pageIndex, { direction = 0, revealText = true, triggerFinale = false } = {}) {
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, pageIndex));
    state.page = clamped;
    safeStorageSet(STORAGE_KEYS.page, clamped);

    for (let i = 0; i < bookSlides.length; i += 1) {
      const slide = bookSlides[i];
      slide.classList.remove('is-flipped', 'is-current', 'is-under', 'is-hidden-stack', 'is-dragging');
      slide.style.transform = '';
      slide.style.opacity = '';

      if (i < clamped) {
        slide.classList.add('is-flipped');
        slide.setAttribute('aria-hidden', 'true');
      } else if (i === clamped) {
        slide.classList.add('is-current');
        slide.setAttribute('aria-hidden', 'false');
        if (revealText) {
          triggerPageReveal(slide);
        }
      } else if (i === clamped + 1) {
        slide.classList.add('is-under');
        slide.setAttribute('aria-hidden', 'true');
      } else {
        slide.classList.add('is-hidden-stack');
        slide.setAttribute('aria-hidden', 'true');
      }
    }

    pageCounter.textContent = `${clamped + 1} / ${TOTAL_PAGES}`;
    pageCounter.classList.remove('is-roll-next', 'is-roll-prev');
    if (direction !== 0) {
      void pageCounter.offsetWidth;
      pageCounter.classList.add(direction > 0 ? 'is-roll-next' : 'is-roll-prev');
      spawnFoldSparkles();
    }

    progressFill.style.transform = `scaleX(${(clamped + 1) / TOTAL_PAGES})`;

    prevPageBtn.disabled = clamped === 0;
    nextPageBtn.disabled = clamped === TOTAL_PAGES - 1;

    for (let i = 0; i < pageDots.length; i += 1) {
      const isActive = i === clamped;
      pageDots[i].classList.toggle('is-active', isActive);
      pageDots[i].setAttribute('aria-selected', isActive ? 'true' : 'false');
    }

    if (clamped === TOTAL_PAGES - 1) {
      refreshWishIntegrations();
      if (triggerFinale) {
        launchCrossfireConfetti(18);
      }
    }
  }

  function goToPage(targetIndex) {
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, targetIndex));
    if (clamped === state.page) return;
    const direction = clamped > state.page ? 1 : -1;
    const enteringLast = clamped === TOTAL_PAGES - 1 && state.page !== TOTAL_PAGES - 1;
    applyBookStackState(clamped, {
      direction,
      revealText: true,
      triggerFinale: enteringLast,
    });
  }

  function clearDragStyles() {
    for (const slide of bookSlides) {
      slide.classList.remove('is-dragging');
      slide.style.transform = '';
      slide.style.opacity = '';
      const shadow = slide.querySelector('.page-flip-shadow');
      if (shadow) shadow.style.opacity = '';
    }
  }

  function handlePointerDown(event) {
    if (String(state.stage) !== '4') return;
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target.closest('button, a, input, textarea')) return;

    drag.active = true;
    drag.pointerId = event.pointerId;
    drag.startX = event.clientX;
    drag.startY = event.clientY;
    drag.dx = 0;
    drag.axis = null;
  }

  function handlePointerMove(event) {
    if (!drag.active || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    drag.dx = dx;

    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        drag.axis = 'y';
        drag.active = false;
        return;
      }
      drag.axis = 'x';
    }

    if (drag.axis !== 'x' || reducedMotionQuery.matches) return;

    const currentSlide = bookSlides[state.page];
    const nextSlide = bookSlides[state.page + 1];
    const prevSlide = bookSlides[state.page - 1];

    if (dx < 0) {
      if (prevSlide) {
        prevSlide.classList.remove('is-dragging');
        prevSlide.style.transform = '';
        prevSlide.style.opacity = '';
      }

      if (currentSlide) {
        currentSlide.classList.add('is-dragging');
        const shadow = currentSlide.querySelector('.page-flip-shadow');
        if (state.page < TOTAL_PAGES - 1) {
          const angle = Math.max(-52, dx * 0.25);
          const progress = Math.min(1, Math.abs(dx) / 180);
          currentSlide.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
          if (shadow) shadow.style.opacity = (progress * 0.18).toFixed(2);
          if (nextSlide) {
            nextSlide.classList.add('is-dragging');
            nextSlide.style.transform = `rotateY(0deg) scale(${(0.95 + progress * 0.04).toFixed(3)})`;
            nextSlide.style.opacity = (0.7 + progress * 0.28).toFixed(2);
          }
        } else {
          const resist = Math.max(-10, dx * 0.05);
          currentSlide.style.transform = `rotateY(${resist.toFixed(2)}deg)`;
        }
      }
    } else if (dx > 0) {
      if (nextSlide) {
        nextSlide.classList.remove('is-dragging');
        nextSlide.style.transform = '';
        nextSlide.style.opacity = '';
      }

      if (state.page > 0 && prevSlide) {
        prevSlide.classList.add('is-dragging');
        const angle = Math.min(-24, -115 + dx * 0.36);
        const progress = Math.min(1, dx / 180);
        prevSlide.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
        prevSlide.style.opacity = Math.min(0.95, 0.15 + progress * 0.78).toFixed(2);
      } else if (currentSlide) {
        const resist = Math.min(10, dx * 0.05);
        currentSlide.classList.add('is-dragging');
        currentSlide.style.transform = `rotateY(${resist.toFixed(2)}deg)`;
      }
    }
  }

  function handlePointerEnd(event) {
    if (!drag.active || event.pointerId !== drag.pointerId) return;

    const wasHorizontal = drag.axis === 'x';
    const finalDx = drag.dx;
    drag.active = false;
    drag.pointerId = null;
    drag.axis = null;

    clearDragStyles();

    if (!wasHorizontal) return;

    if (finalDx <= -SWIPE_THRESHOLD && state.page < TOTAL_PAGES - 1) {
      goToPage(state.page + 1);
    } else if (finalDx >= SWIPE_THRESHOLD && state.page > 0) {
      goToPage(state.page - 1);
    }
  }

  function verifyCartoonFallbacks() {
    const imgs = document.querySelectorAll('.cartoon-img');
    for (const img of imgs) {
      if (img.complete && img.naturalWidth === 0 && !img.hidden) {
        img.hidden = true;
        if (img.nextElementSibling) {
          img.nextElementSibling.hidden = false;
        }
      }
    }
  }

  function restoreSession() {
    userMuted = safeStorageGet(STORAGE_KEYS.soundMuted) === '1';
    if (musicBtn && soundLabel) {
      musicBtn.classList.remove('is-playing');
      musicBtn.setAttribute('aria-pressed', 'false');
      soundLabel.textContent = userMuted ? 'Pause' : 'Musik';
    }

    state.wishes = loadSavedWishes();
    if (wishHopeInput) wishHopeInput.value = state.wishes.hope;
    if (wishWantInput) wishWantInput.value = state.wishes.want;
    if (wishPrayerInput) wishPrayerInput.value = state.wishes.prayer;

    const savedName = safeStorageGet(STORAGE_KEYS.name);
    if (!savedName || !savedName.trim()) {
      refreshWishIntegrations();
      showStage('1', { persist: false, fromNavigation: false });
      return;
    }

    const cleanName = savedName.trim();
    applyUserName(cleanName);
    nameInput.value = cleanName;

    const savedPage = Number(safeStorageGet(STORAGE_KEYS.page));
    if (Number.isInteger(savedPage) && savedPage >= 0 && savedPage < TOTAL_PAGES) {
      state.page = savedPage;
    }

    const validStages = new Set(['2', 'wish', '3', '4']);
    const savedStage = safeStorageGet(STORAGE_KEYS.stage);
    const targetStage = validStages.has(savedStage) ? savedStage : '2';
    showStage(targetStage, { persist: false, fromNavigation: false });
  }

  function bindEvents() {
    if (musicBtn) {
      musicBtn.addEventListener('click', toggleMusic);
    }

    if (bgAudio) {
      bgAudio.addEventListener('play', syncMusicButton);
      bgAudio.addEventListener('pause', syncMusicButton);
      bgAudio.addEventListener('ended', syncMusicButton);
      bgAudio.addEventListener('error', () => {
        const mediaErr = bgAudio.error;
        console.warn('Audio error:', mediaErr && mediaErr.code, mediaErr && mediaErr.message);
        bgAudio.dataset.broken = '1';
        if (musicBtn) {
          musicBtn.classList.remove('is-playing');
          musicBtn.setAttribute('aria-pressed', 'false');
          musicBtn.hidden = true;
        }
      });
    }

    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        if (nameInput.value.trim() && !userMuted) {
          startMusic();
        }
      });
    }

    document.addEventListener(
      'pointerdown',
      (event) => {
        if (event.target && event.target.closest('input, textarea')) return;
        if (event.clientX || event.clientY) {
          spawnRadialFx(event.clientX, event.clientY, 6, 42, false);
        }
      },
      { passive: true }
    );

    if (finePointerQuery.matches) {
      window.addEventListener(
        'pointermove',
        (event) => {
          spawnCursorTrail(event.clientX, event.clientY);
        },
        { passive: true }
      );
    }

    nameInput.addEventListener('input', () => {
      clearNameError();
      state.typedCount += 1;
      if (state.typedCount % 3 === 1 && inputWrap && !reducedMotionQuery.matches) {
        const count = 1 + (Math.random() > 0.55 ? 1 : 0);
        for (let i = 0; i < count; i += 1) {
          const heart = document.createElement('span');
          heart.className = 'typing-mini-heart';
          heart.style.setProperty('--hx', `${14 + Math.random() * 72}%`);
          heart.style.setProperty('--hd', `${((Math.random() - 0.5) * 26).toFixed(0)}px`);
          heart.appendChild(createMiniHeartSvg(11));
          removeWithFallback(heart, 950);
          inputWrap.appendChild(heart);
        }
      }
    });

    nameForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.isTransitioning) return;

      const trimmed = nameInput.value.trim();
      if (!trimmed) {
        showNameError('Isi dulu namamu ya, supaya bukunya tahu menyapa siapa.');
        return;
      }

      if (!userMuted) {
        startMusic();
      }

      clearNameError();
      nameInput.value = trimmed;
      applyUserName(trimmed);
      safeStorageSet(STORAGE_KEYS.name, trimmed);
      state.page = 0;
      safeStorageSet(STORAGE_KEYS.page, 0);

      if (reducedMotionQuery.matches) {
        showStage('2', { fromNavigation: true });
        return;
      }

      state.isTransitioning = true;
      envelopeWrap.classList.add('is-popping');

      if (envelopeSeal) {
        const sealRect = envelopeSeal.getBoundingClientRect();
        spawnRadialFx(sealRect.left + sealRect.width / 2, sealRect.top + sealRect.height / 2, 8, 58, true);
      }

      window.setTimeout(() => {
        envelopeWrap.classList.add('is-opening');
      }, 200);

      window.setTimeout(() => {
        envelopeWrap.classList.add('is-lifting');
      }, 480);

      window.setTimeout(() => {
        showStage('2', { fromNavigation: true });
      }, 820);
    });

    toStage3Btn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) {
        startMusic();
      }
      if (state.isTransitioning) return;
      showStage('wish', { fromNavigation: true });
    });

    if (wishForm) {
      [wishHopeInput, wishWantInput, wishPrayerInput].forEach((inputEl) => {
        if (inputEl) {
          inputEl.addEventListener('input', clearWishError);
        }
      });

      if (saveWishBtn) {
        saveWishBtn.addEventListener('click', () => {
          if (!userMuted && bgAudio && bgAudio.paused) {
            startMusic();
          }
        });
      }

      wishForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (state.isTransitioning) return;

        if (!userMuted && bgAudio && bgAudio.paused) {
          startMusic();
        }

        const hope = cleanWishInput(wishHopeInput && wishHopeInput.value);
        const want = cleanWishInput(wishWantInput && wishWantInput.value);
        const prayer = cleanWishInput(wishPrayerInput && wishPrayerInput.value);

        if (!hope && !want && !prayer) {
          showWishError('Isi minimal satu dulu ya, biar doanya bisa ikut diaminkan ✨');
          return;
        }

        clearWishError();
        state.wishes = { hope, want, prayer };
        safeStorageSet(STORAGE_KEYS.wishes, JSON.stringify(state.wishes));
        refreshWishIntegrations();

        if (reducedMotionQuery.matches) {
          showStage('3', { fromNavigation: true });
          return;
        }

        state.isTransitioning = true;
        spawnWishSaveEffect();
        window.setTimeout(() => {
          showStage('3', { fromNavigation: true });
        }, 750);
      });
    }

    if (skipWishBtn) {
      skipWishBtn.addEventListener('click', () => {
        if (!userMuted && bgAudio && bgAudio.paused) {
          startMusic();
        }
        if (state.isTransitioning) return;
        clearWishError();
        showStage('3', { fromNavigation: true });
      });
    }

    if (btnCake) {
      btnCake.addEventListener('click', () => {
        if (btnCake.classList.contains('is-blown')) return;
        btnCake.classList.add('is-blown');
        if (cakeHint) {
          cakeHint.textContent = 'Yeay, wish terkabul! ✨';
        }
        launchLocalConfetti('50%', '26%', 12);
      });
    }

    openBookBtn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) {
        startMusic();
      }
      if (state.isTransitioning) return;

      if (reducedMotionQuery.matches) {
        showStage('4', { fromNavigation: true });
        return;
      }

      state.isTransitioning = true;
      miniBookCover.classList.add('is-opening');

      window.setTimeout(() => {
        showStage('4', { fromNavigation: true });
      }, 460);
    });

    document.addEventListener('click', (event) => {
      const slot = event.target.closest('.cartoon-slot');
      if (slot) {
        triggerCartoonTap(slot);
      }
    });

    prevPageBtn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) {
        startMusic();
      }
      goToPage(state.page - 1);
    });

    nextPageBtn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) {
        startMusic();
      }
      goToPage(state.page + 1);
    });

    btnRestart.addEventListener('click', () => {
      goToPage(0);
    });

    bookStack.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    document.addEventListener('keydown', (event) => {
      if (String(state.stage) !== '4') return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goToPage(state.page + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goToPage(state.page - 1);
      }
    });
  }

  function init() {
    initAmbientParticles();
    initFinaleRain();
    buildPageDots();
    verifyCartoonFallbacks();
    bindEvents();
    restoreSession();
  }

  init();
})();
