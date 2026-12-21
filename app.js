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
  const MAX_FX_NODES = 16;
  const CONFETTI_COLORS = ['#C96F63', '#E8B4A6', '#2A2421', '#E3B567'];
  const REACTION_TEXTS = ['♥', '✨', 'Happy!', 'Gemes!', 'Yay!'];

  let userMuted = false;

  const state = {
    name: '',
    stage: '1',
    page: 0,
    isTransitioning: false,
    typedCount: 0,
    wishes: { hope: '', want: '', prayer: '' },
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
  const desktopPointerQuery = window.matchMedia('(pointer: fine) and (hover: hover)');

  let pageDots = [];
  let typewriterTimer = 0;
  let cursorDoneTimer = 0;
  let flipCleanupTimer = 0;
  let lastTrailTime = 0;
  let activeTrailCount = 0;
  let dragRafId = 0;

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

  function removeWithFallback(el, timeoutMs = 1800) {
    const clean = () => {
      if (el.isConnected) el.remove();
    };
    el.addEventListener('animationend', clean, { once: true });
    window.setTimeout(clean, timeoutMs);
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

  /* Latar Ringan (6 Titik CSS) + Partikel Terbatas (<= 16 node) */
  function initAmbientParticles() {
    if (!ambientLayer) return;
    const dots = [
      { x: '12%', size: '6px', dur: '11s', delay: '-1s', drift: '14px', op: '0.26', color: '#C96F63' },
      { x: '28%', size: '5px', dur: '13s', delay: '-5s', drift: '-16px', op: '0.24', color: '#E3B567' },
      { x: '46%', size: '7px', dur: '10s', delay: '-3s', drift: '12px', op: '0.22', color: '#E8DFD3' },
      { x: '64%', size: '5px', dur: '12s', delay: '-7s', drift: '-14px', op: '0.26', color: '#C96F63' },
      { x: '78%', size: '6px', dur: '14s', delay: '-9s', drift: '16px', op: '0.22', color: '#E3B567' },
      { x: '90%', size: '5px', dur: '11.5s', delay: '-4s', drift: '-12px', op: '0.24', color: '#C96F63' },
    ];

    const frag = document.createDocumentFragment();
    for (const d of dots) {
      const el = document.createElement('span');
      el.className = 'ambient-particle';
      el.style.setProperty('--x', d.x);
      el.style.setProperty('--size', d.size);
      el.style.setProperty('--dur', d.dur);
      el.style.setProperty('--delay', d.delay);
      el.style.setProperty('--drift', d.drift);
      el.style.setProperty('--op', d.op);
      el.style.setProperty('--p-color', d.color);
      frag.appendChild(el);
    }
    ambientLayer.appendChild(frag);
  }

  function spawnRadialFx(x, y, count = 4, radius = 38) {
    if (!fxLayer || reducedMotionQuery.matches) return;
    const room = MAX_FX_NODES - fxLayer.childElementCount;
    if (room <= 0) return;

    const total = Math.min(count, room);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < total; i += 1) {
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.35;
      const dist = radius * (0.75 + Math.random() * 0.45);
      const el = document.createElement('span');
      el.className = 'fx-particle';
      el.style.setProperty('--fx-x', `${x}px`);
      el.style.setProperty('--fx-y', `${y}px`);
      el.style.setProperty('--fx-tx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      el.style.setProperty('--fx-ty', `${(Math.sin(angle) * dist).toFixed(1)}px`);
      el.style.setProperty('--fx-color', i % 2 === 0 ? '#C96F63' : '#E3B567');
      removeWithFallback(el, 700);
      frag.appendChild(el);
    }
    fxLayer.appendChild(frag);
  }

  function spawnCursorTrail(x, y) {
    if (!fxLayer || reducedMotionQuery.matches || !desktopPointerQuery.matches) return;
    if (activeTrailCount >= 8 || fxLayer.childElementCount >= MAX_FX_NODES) return;

    const now = performance.now();
    if (now - lastTrailTime < 90) return;
    lastTrailTime = now;
    activeTrailCount += 1;

    const dot = document.createElement('span');
    dot.className = 'cursor-trail-dot';
    dot.style.setProperty('--tx-x', `${x}px`);
    dot.style.setProperty('--tx-y', `${y}px`);
    dot.style.setProperty('--tx-color', Math.random() > 0.5 ? '#E3B567' : '#C96F63');

    let done = false;
    const clean = () => {
      if (done) return;
      done = true;
      activeTrailCount = Math.max(0, activeTrailCount - 1);
      if (dot.isConnected) dot.remove();
    };
    dot.addEventListener('animationend', clean, { once: true });
    window.setTimeout(clean, 620);
    fxLayer.appendChild(dot);
  }

  function launchCrossfireConfetti(perSide = 8) {
    if (!confettiLayer || reducedMotionQuery.matches) return;
    const frag = document.createDocumentFragment();
    const sides = [
      { startX: '10%', startY: '88%', dir: 1 },
      { startX: '90%', startY: '88%', dir: -1 },
    ];

    for (const side of sides) {
      for (let i = 0; i < perSide; i += 1) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        piece.style.color = CONFETTI_COLORS[(i + (side.dir > 0 ? 0 : 2)) % CONFETTI_COLORS.length];
        piece.style.setProperty('--start-x', side.startX);
        piece.style.setProperty('--start-y', side.startY);
        piece.style.setProperty('--cx', `${(side.dir * (80 + Math.random() * 200)).toFixed(1)}px`);
        piece.style.setProperty('--cy-peak', `${-(180 + Math.random() * 140).toFixed(1)}px`);
        piece.style.setProperty('--cy', `${(20 + Math.random() * 90).toFixed(1)}px`);
        piece.style.setProperty('--crot', `${(side.dir * (180 + Math.random() * 200)).toFixed(0)}deg`);
        piece.style.setProperty('--cdur', `${(1.5 + Math.random() * 0.45).toFixed(2)}s`);
        piece.style.setProperty('--cdelay', `${(Math.random() * 0.2).toFixed(2)}s`);
        removeWithFallback(piece, 2200);
        frag.appendChild(piece);
      }
    }
    confettiLayer.appendChild(frag);
  }

  function launchLocalConfetti(xPct, yPct, count = 8) {
    if (!confettiLayer || reducedMotionQuery.matches) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.setProperty('--start-x', xPct);
      piece.style.setProperty('--start-y', yPct);
      piece.style.setProperty('--cx', `${((Math.random() - 0.5) * 160).toFixed(1)}px`);
      piece.style.setProperty('--cy-peak', `${-(50 + Math.random() * 60).toFixed(1)}px`);
      piece.style.setProperty('--cy', `${(70 + Math.random() * 100).toFixed(1)}px`);
      piece.style.setProperty('--crot', `${((Math.random() > 0.5 ? 1 : -1) * 180).toFixed(0)}deg`);
      piece.style.setProperty('--cdur', '1.35s');
      piece.style.setProperty('--cdelay', `${(Math.random() * 0.1).toFixed(2)}s`);
      removeWithFallback(piece, 1700);
      frag.appendChild(piece);
    }
    confettiLayer.appendChild(frag);
  }

  function triggerCartoonTap(slot) {
    const tapLayer = slot.querySelector('.cartoon-tap');
    const burstWrap = slot.closest('.cartoon-burst-wrap');

    if (tapLayer) {
      tapLayer.classList.remove('is-turbo-spin');
      void tapLayer.offsetWidth;
      tapLayer.classList.add('is-turbo-spin');
      tapLayer.addEventListener('animationend', () => tapLayer.classList.remove('is-turbo-spin'), { once: true });
    }

    if (!burstWrap || reducedMotionQuery.matches) return;
    const frag = document.createDocumentFragment();
    const bubble = document.createElement('span');
    bubble.className = 'reaction-bubble';
    bubble.textContent = REACTION_TEXTS[Math.floor(Math.random() * REACTION_TEXTS.length)];
    removeWithFallback(bubble, 900);
    frag.appendChild(bubble);

    const dirs = [
      { tx: '-34px', ty: '-30px' },
      { tx: '34px', ty: '-30px' },
      { tx: '-18px', ty: '-48px' },
      { tx: '18px', ty: '-48px' },
    ];
    for (let i = 0; i < dirs.length; i += 1) {
      const el = document.createElement('span');
      el.className = 'tap-burst-item';
      el.style.setProperty('--tx', dirs[i].tx);
      el.style.setProperty('--ty', dirs[i].ty);
      el.style.setProperty('--tb-color', i % 2 === 0 ? '#E3B567' : '#C96F63');
      removeWithFallback(el, 700);
      frag.appendChild(el);
    }
    burstWrap.appendChild(frag);
  }

  function initFinaleRain() {
    if (!finaleRain) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 6; i += 1) {
      const drop = document.createElement('span');
      drop.className = 'finale-drop';
      drop.style.setProperty('--fd-x', `${10 + i * 16}%`);
      drop.style.setProperty('--fd-dur', `${(4.2 + (i % 3) * 0.7).toFixed(2)}s`);
      drop.style.setProperty('--fd-delay', `${-(i * 0.8).toFixed(2)}s`);
      drop.style.setProperty('--fd-drift', `${(i % 2 === 0 ? 1 : -1) * 12}px`);
      drop.style.setProperty('--fd-color', i % 2 === 0 ? '#E3B567' : '#C96F63');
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
    if (wavyUnderline) wavyUnderline.classList.remove('is-drawing');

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
        typewriterTimer = window.setTimeout(step, 48);
      } else {
        typewriterTimer = 0;
        if (wavyUnderline) {
          void wavyUnderline.offsetWidth;
          wavyUnderline.classList.add('is-drawing');
        }
        cursorDoneTimer = window.setTimeout(() => {
          if (typeCursor) typeCursor.classList.add('is-done');
        }, 650);
      }
    }

    typewriterTimer = window.setTimeout(step, 200);
  }

  /* Wishes & WhatsApp Integration */
  function cleanWishInput(str) {
    return String(str || '').replace(/\r\n?/g, '\n').replace(/\n{2,}/g, '\n').trim();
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
    while (wishSummaryList.firstChild) wishSummaryList.removeChild(wishSummaryList.firstChild);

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
    if (waBtn) waBtn.href = buildWhatsAppUrl(state.name, state.wishes);
    renderWishSummary(state.wishes);
    if (stage3WishNote) {
      const hasAny = Boolean(state.wishes.hope || state.wishes.want || state.wishes.prayer);
      stage3WishNote.textContent = hasAny
        ? 'Tiup lilinnya biar semua harapan & doamu diaminkan ✨'
        : 'Tiup lilinnya & buat harapan terbaikmu hari ini ✨';
    }
  }

  function applyUserName(name) {
    state.name = name;
    for (const el of nameTargets) el.textContent = name;
    refreshWishIntegrations();
  }

  function resetEnvelopeVisuals() {
    envelopeWrap.classList.remove('is-popping', 'is-opening', 'is-lifting');
    envelope.classList.remove('is-shaking');
  }

  function resetWishVisuals() {
    if (wishCard) wishCard.classList.remove('is-shaking', 'is-saving');
    if (wishError) {
      wishError.hidden = true;
      wishError.textContent = '';
    }
    if (wishToast) wishToast.hidden = true;
  }

  function resetStage3Visuals() {
    miniBookCover.classList.remove('is-opening');
    if (btnCake) btnCake.classList.remove('is-blown');
    if (cakeHint) cakeHint.textContent = 'Tap kue untuk tiup lilin';
  }

  function showStage(stageId, { persist = true, fromNavigation = true } = {}) {
    const targetId = String(stageId);
    const previousStage = String(state.stage);
    state.stage = targetId;
    state.isTransitioning = false;

    if (previousStage === '2' && targetId !== '2') {
      stopTypewriter();
      if (state.name && typewriterName) typewriterName.textContent = state.name;
      if (typeCursor) typeCursor.classList.add('is-done');
    }

    for (const section of stages) {
      if (!section) continue;
      const active = String(section.dataset.stage) === targetId;
      section.classList.toggle('is-active', active);
      section.setAttribute('aria-hidden', active ? 'false' : 'true');
    }

    // Pause partikel latar saat di dalam Tahap Buku (#stage-4) agar GPU fokus ke flip halaman
    if (ambientLayer) {
      ambientLayer.classList.toggle('is-paused', targetId === '4');
    }

    if (persist) safeStorageSet(STORAGE_KEYS.stage, targetId);

    if (targetId === '1') {
      resetEnvelopeVisuals();
    } else if (targetId === '2') {
      if (state.name) startTypewriterName(state.name);
    } else if (targetId === 'wish') {
      resetWishVisuals();
    } else if (targetId === '3') {
      resetStage3Visuals();
      refreshWishIntegrations();
      if (fromNavigation) launchCrossfireConfetti(8);
    } else if (targetId === '4') {
      applyBookStackState(state.page, {
        direction: 0,
        revealText: true,
        triggerFinale: state.page === TOTAL_PAGES - 1 && fromNavigation,
      });
    }
  }

  function showNameError(message) {
    nameError.textContent = message;
    nameError.hidden = false;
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
    envelope.classList.remove('is-shaking');
  }

  function showWishError(message) {
    if (!wishError || !wishCard) return;
    wishError.textContent = message;
    wishError.hidden = false;
    wishCard.classList.remove('is-shaking');
    void wishCard.offsetWidth;
    wishCard.classList.add('is-shaking');
  }

  function clearWishError() {
    if (wishError && !wishError.hidden) {
      wishError.hidden = true;
      wishError.textContent = '';
    }
    if (wishCard) wishCard.classList.remove('is-shaking');
  }

  function spawnWishSaveEffect() {
    if (wishCard) wishCard.classList.add('is-saving');
    if (wishToast) wishToast.hidden = false;

    if (!reducedMotionQuery.matches && wishCard) {
      const note = document.createElement('div');
      note.className = 'wish-fold-note';
      note.setAttribute('aria-hidden', 'true');
      note.textContent = '♥';
      removeWithFallback(note, 800);
      wishCard.appendChild(note);

      const rect = wishCard.getBoundingClientRect();
      spawnRadialFx(rect.left + rect.width / 2, rect.top + rect.height * 0.45, 5, 54);
    }
  }

  /* Tahap 4: Buku 7 Halaman (Maks 2 Layer GPU Aktif) */
  function buildPageDots() {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < TOTAL_PAGES; i += 1) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'page-dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Ke halaman ${i + 1}`);
      dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      dot.addEventListener('click', () => goToPage(i));
      fragment.appendChild(dot);
      pageDots.push(dot);
    }
    pageDotsWrap.appendChild(fragment);
  }

  function clearFlipClasses() {
    for (const slide of bookSlides) {
      slide.classList.remove('is-flipping', 'is-flipping-in', 'is-dragging');
      slide.style.transform = '';
      slide.style.opacity = '';
    }
  }

  function applyBookStackState(pageIndex, { direction = 0, revealText = true, triggerFinale = false } = {}) {
    if (flipCleanupTimer) {
      window.clearTimeout(flipCleanupTimer);
      flipCleanupTimer = 0;
    }

    const oldIndex = state.page;
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, pageIndex));
    state.page = clamped;
    safeStorageSet(STORAGE_KEYS.page, clamped);

    clearFlipClasses();

    for (let i = 0; i < bookSlides.length; i += 1) {
      const slide = bookSlides[i];
      slide.classList.remove('is-current', 'is-under', 'is-hidden-stack', 'is-revealing');

      if (direction > 0 && i === oldIndex) {
        // Halaman lama membalik keluar ke kiri lalu jadi display: none
        slide.classList.add('is-flipping');
        slide.setAttribute('aria-hidden', 'true');
      } else if (i === clamped) {
        if (direction < 0) {
          slide.classList.add('is-flipping-in');
          void slide.offsetWidth;
          slide.classList.remove('is-flipping-in');
        }
        slide.classList.add('is-current');
        slide.setAttribute('aria-hidden', 'false');
        if (revealText) {
          void slide.offsetWidth;
          slide.classList.add('is-revealing');
        }
      } else if (i === clamped + 1) {
        slide.classList.add('is-under');
        slide.setAttribute('aria-hidden', 'true');
      } else {
        slide.classList.add('is-hidden-stack');
        slide.setAttribute('aria-hidden', 'true');
      }
    }

    if (direction > 0 && bookSlides[oldIndex]) {
      const flippedSlide = bookSlides[oldIndex];
      flipCleanupTimer = window.setTimeout(() => {
        flippedSlide.classList.remove('is-flipping');
        flippedSlide.classList.add('is-hidden-stack');
        flipCleanupTimer = 0;
      }, 440);
    }

    pageCounter.textContent = `${clamped + 1} / ${TOTAL_PAGES}`;
    pageCounter.classList.remove('is-roll-next', 'is-roll-prev');
    if (direction !== 0) {
      void pageCounter.offsetWidth;
      pageCounter.classList.add(direction > 0 ? 'is-roll-next' : 'is-roll-prev');
    }

    progressFill.style.transform = `scaleX(${(clamped + 1) / TOTAL_PAGES})`;
    prevPageBtn.disabled = clamped === 0;
    nextPageBtn.disabled = clamped === TOTAL_PAGES - 1;

    for (let i = 0; i < pageDots.length; i += 1) {
      const active = i === clamped;
      pageDots[i].classList.toggle('is-active', active);
      pageDots[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }

    if (clamped === TOTAL_PAGES - 1) {
      refreshWishIntegrations();
      if (triggerFinale) launchCrossfireConfetti(7);
    }
  }

  function goToPage(targetIndex) {
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, targetIndex));
    if (clamped === state.page) return;
    const direction = clamped > state.page ? 1 : -1;
    const enteringLast = clamped === TOTAL_PAGES - 1 && state.page !== TOTAL_PAGES - 1;
    applyBookStackState(clamped, { direction, revealText: true, triggerFinale: enteringLast });
  }

  function applyDragFrame() {
    dragRafId = 0;
    if (!drag.active || drag.axis !== 'x' || reducedMotionQuery.matches) return;

    const dx = drag.dx;
    const currentSlide = bookSlides[state.page];
    const nextSlide = bookSlides[state.page + 1];
    const prevSlide = bookSlides[state.page - 1];

    if (dx < 0 && currentSlide) {
      if (prevSlide) {
        prevSlide.classList.remove('is-dragging', 'is-flipping-in');
        prevSlide.classList.add('is-hidden-stack');
        prevSlide.style.transform = '';
        prevSlide.style.opacity = '';
      }
      currentSlide.classList.add('is-dragging');
      if (state.page < TOTAL_PAGES - 1) {
        const angle = Math.max(-46, dx * 0.24);
        const progress = Math.min(1, Math.abs(dx) / 170);
        currentSlide.style.transform = `rotateY(${angle.toFixed(1)}deg)`;
        if (nextSlide) {
          nextSlide.classList.add('is-dragging');
          nextSlide.style.transform = `rotateY(0deg) scale(${(0.96 + progress * 0.04).toFixed(3)})`;
          nextSlide.style.opacity = (0.72 + progress * 0.26).toFixed(2);
        }
      } else {
        currentSlide.style.transform = `rotateY(${Math.max(-8, dx * 0.04).toFixed(1)}deg)`;
      }
    } else if (dx > 0) {
      if (nextSlide) {
        nextSlide.classList.remove('is-dragging');
        nextSlide.style.transform = '';
        nextSlide.style.opacity = '';
      }
      if (state.page > 0 && prevSlide) {
        prevSlide.classList.remove('is-hidden-stack');
        prevSlide.classList.add('is-flipping-in', 'is-dragging');
        const angle = Math.min(-22, -108 + dx * 0.36);
        const progress = Math.min(1, dx / 170);
        prevSlide.style.transform = `rotateY(${angle.toFixed(1)}deg)`;
        prevSlide.style.opacity = Math.min(0.95, 0.2 + progress * 0.75).toFixed(2);
      } else if (currentSlide) {
        currentSlide.classList.add('is-dragging');
        currentSlide.style.transform = `rotateY(${Math.min(8, dx * 0.04).toFixed(1)}deg)`;
      }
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

    if (drag.axis === 'x' && !dragRafId && !reducedMotionQuery.matches) {
      dragRafId = requestAnimationFrame(applyDragFrame);
    }
  }

  function handlePointerEnd(event) {
    if (!drag.active || event.pointerId !== drag.pointerId) return;

    if (dragRafId) {
      cancelAnimationFrame(dragRafId);
      dragRafId = 0;
    }

    const wasHorizontal = drag.axis === 'x';
    const finalDx = drag.dx;
    drag.active = false;
    drag.pointerId = null;
    drag.axis = null;

    clearFlipClasses();
    for (let i = 0; i < bookSlides.length; i += 1) {
      if (i !== state.page && i !== state.page + 1) {
        bookSlides[i].classList.add('is-hidden-stack');
      }
    }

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
        if (img.nextElementSibling) img.nextElementSibling.hidden = false;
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
    showStage(validStages.has(savedStage) ? savedStage : '2', { persist: false, fromNavigation: false });
  }

  function bindEvents() {
    if (musicBtn) musicBtn.addEventListener('click', toggleMusic);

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
        if (nameInput.value.trim() && !userMuted) startMusic();
      });
    }

    // Global Tap Sparkle dibatasi 4 node & dinonaktifkan di dalam buku (#stage-4)
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (String(state.stage) === '4') return;
        if (event.target && event.target.closest('input, textarea')) return;
        if (event.clientX || event.clientY) {
          spawnRadialFx(event.clientX, event.clientY, 4, 34);
        }
      },
      { passive: true }
    );

    if (desktopPointerQuery.matches) {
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
        const dot = document.createElement('span');
        dot.className = 'typing-mini-heart';
        dot.style.setProperty('--hx', `${14 + Math.random() * 72}%`);
        dot.style.setProperty('--hd', `${((Math.random() - 0.5) * 24).toFixed(0)}px`);
        removeWithFallback(dot, 800);
        inputWrap.appendChild(dot);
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

      if (!userMuted) startMusic();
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
        spawnRadialFx(sealRect.left + sealRect.width / 2, sealRect.top + sealRect.height / 2, 5, 48);
      }

      window.setTimeout(() => envelopeWrap.classList.add('is-opening'), 160);
      window.setTimeout(() => envelopeWrap.classList.add('is-lifting'), 400);
      window.setTimeout(() => showStage('2', { fromNavigation: true }), 680);
    });

    toStage3Btn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) startMusic();
      if (state.isTransitioning) return;
      showStage('wish', { fromNavigation: true });
    });

    if (wishForm) {
      [wishHopeInput, wishWantInput, wishPrayerInput].forEach((inputEl) => {
        if (inputEl) inputEl.addEventListener('input', clearWishError);
      });

      if (saveWishBtn) {
        saveWishBtn.addEventListener('click', () => {
          if (!userMuted && bgAudio && bgAudio.paused) startMusic();
        });
      }

      wishForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (state.isTransitioning) return;
        if (!userMuted && bgAudio && bgAudio.paused) startMusic();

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
        window.setTimeout(() => showStage('3', { fromNavigation: true }), 720);
      });
    }

    if (skipWishBtn) {
      skipWishBtn.addEventListener('click', () => {
        if (!userMuted && bgAudio && bgAudio.paused) startMusic();
        if (state.isTransitioning) return;
        clearWishError();
        showStage('3', { fromNavigation: true });
      });
    }

    if (btnCake) {
      btnCake.addEventListener('click', () => {
        if (btnCake.classList.contains('is-blown')) return;
        btnCake.classList.add('is-blown');
        if (cakeHint) cakeHint.textContent = 'Yeay, wish terkabul! ✨';
        launchLocalConfetti('50%', '26%', 8);
      });
    }

    openBookBtn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) startMusic();
      if (state.isTransitioning) return;

      if (reducedMotionQuery.matches) {
        showStage('4', { fromNavigation: true });
        return;
      }

      state.isTransitioning = true;
      miniBookCover.classList.add('is-opening');
      window.setTimeout(() => showStage('4', { fromNavigation: true }), 420);
    });

    // Delegasi tunggal untuk tap kartun (tidak aktif saat drag)
    document.addEventListener('click', (event) => {
      const slot = event.target.closest('.cartoon-slot');
      if (slot) triggerCartoonTap(slot);
    });

    prevPageBtn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) startMusic();
      goToPage(state.page - 1);
    });

    nextPageBtn.addEventListener('click', () => {
      if (!userMuted && bgAudio && bgAudio.paused) startMusic();
      goToPage(state.page + 1);
    });

    btnRestart.addEventListener('click', () => goToPage(0));

    bookStack.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerEnd, { passive: true });
    window.addEventListener('pointercancel', handlePointerEnd, { passive: true });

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
