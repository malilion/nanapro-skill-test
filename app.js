const SCENES = [
  { id: 1, el: document.getElementById('scene-1'), enter: 0.00, exit: 0.21 },
  { id: 2, el: document.getElementById('scene-2'), enter: 0.15, exit: 0.43 },
  { id: 3, el: document.getElementById('scene-3'), enter: 0.37, exit: 0.65 },
  { id: 4, el: document.getElementById('scene-4'), enter: 0.59, exit: 0.87 },
  { id: 5, el: document.getElementById('scene-5'), enter: 0.81, exit: 1.00 },
];

const BEATS = [
  { el: document.getElementById('beat-1'), inStart: 0.045, peakStart: 0.065, peakEnd: 0.125, outEnd: 0.150, interactive: false },
  { el: document.getElementById('beat-2'), inStart: 0.215, peakStart: 0.240, peakEnd: 0.335, outEnd: 0.365, interactive: false },
  { el: document.getElementById('beat-3'), inStart: 0.435, peakStart: 0.460, peakEnd: 0.555, outEnd: 0.585, interactive: false },
  { el: document.getElementById('beat-4'), inStart: 0.655, peakStart: 0.680, peakEnd: 0.775, outEnd: 0.805, interactive: false },
  { el: document.getElementById('beat-5'), inStart: 0.875, peakStart: 0.900, peakEnd: 1.000, outEnd: 1.001, interactive: true },
];

const WIPES = [
  { el: document.getElementById('wipe-t1'), start: 0.15, end: 0.21, dir: 'rtl' },
  { el: document.getElementById('wipe-t2'), start: 0.37, end: 0.43, dir: 'btt' },
  { el: document.getElementById('wipe-t3'), start: 0.59, end: 0.65, dir: 'ltr' },
  { el: document.getElementById('wipe-t4'), start: 0.81, end: 0.87, dir: 'ttb' },
];

const topHeader = document.getElementById('top-header');
const stageLoader = document.getElementById('stage-loader');
const coverTitle = document.querySelector('.cover-title');
const scrollTrack = document.getElementById('scroll-track');

const params = new URLSearchParams(window.location.search);
const isScreenshot = params.get('screenshot') === '1';
const isReducedParam = params.get('reducedMotion') === '1';
const pOverride = params.has('p') ? Math.max(0, Math.min(1, Number(params.get('p')) || 0)) : null;

const reducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
const coarsePointer = window.matchMedia('(pointer: coarse)');

function isReducedMotion() {
  return isReducedParam || reducedMedia.matches;
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Pointer parallax state (subtly opposes near vs mid planes; disabled in screenshot / reducedMotion / coarse)
let ptrX = 0;
let ptrY = 0;
let targetPtrX = 0;
let targetPtrY = 0;
let currentP = 0;
let targetP = 0;

function readScrollP() {
  if (pOverride !== null) return pOverride;
  const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
  return clamp(window.scrollY / maxScroll, 0, 1);
}

function setLayerVisible(img, visible) {
  if (!img) return;
  const want = visible ? 'visible' : 'hidden';
  if (img.style.visibility !== want) {
    img.style.visibility = want;
  }
  if (!visible) {
    img.style.willChange = 'auto';
  }
}

function renderAt(p) {
  const reduced = isReducedMotion();
  const px = reduced || isScreenshot || coarsePointer.matches ? 0 : ptrX;
  const py = reduced || isScreenshot || coarsePointer.matches ? 0 : ptrY;

  // Header chrome hidden at p = 0, revealed once scroll progresses past cover
  const showHeader = p >= 0.03;
  topHeader.classList.toggle('is-visible', showHeader);
  topHeader.inert = !showHeader;

  // Monumental Z-sandwiched cover title (Scene 1)
  if (coverTitle) {
    if (p < 0.048) {
      const fade = 1 - smoothstep(0.015, 0.045, p);
      const liftY = reduced ? 0 : -p * 420;
      const scale = reduced ? 1 : 1 + p * 0.8;
      coverTitle.style.visibility = fade > 0.01 ? 'visible' : 'hidden';
      coverTitle.style.opacity = fade.toFixed(3);
      coverTitle.style.transform = `translate3d(calc(-50% + ${(px * -10).toFixed(2)}px), ${(liftY + py * -6).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    } else {
      coverTitle.style.visibility = 'hidden';
      coverTitle.style.opacity = '0';
    }
  }

  // Transition progress calculations
  const t1 = p >= 0.15 && p <= 0.21 ? (p - 0.15) / 0.06 : p > 0.21 ? 1 : 0;
  const t2 = p >= 0.37 && p <= 0.43 ? (p - 0.37) / 0.06 : p > 0.43 ? 1 : 0;
  const t3 = p >= 0.59 && p <= 0.65 ? (p - 0.59) / 0.06 : p > 0.65 ? 1 : 0;
  const t4 = p >= 0.81 && p <= 0.87 ? (p - 0.81) / 0.06 : p > 0.87 ? 1 : 0;

  // Scene activations & strict clip-path wipe masks (zero pre-activation before start)
  for (const s of SCENES) {
    const active = p >= s.enter && p <= s.exit;
    s.el.classList.toggle('is-active', active);
    if (!active) {
      s.el.style.clipPath = 'none';
      const imgs = s.el.querySelectorAll('.layer-img');
      imgs.forEach((img) => setLayerVisible(img, false));
      continue;
    }

    const zScene = s.el.querySelector('.z-scene');
    const zMid = s.el.querySelector('.z-mid');
    const zNear = s.el.querySelector('.z-near');

    // Compute normalized local progress inside scene window
    const localP = clamp((p - s.enter) / Math.max(0.001, s.exit - s.enter), 0, 1);
    const drift = reduced ? 0 : (localP - 0.5);

    // Clip-path strictly tied to active transition window
    if (s.id === 1) {
      s.el.style.clipPath = 'none';
      const scScale = reduced ? 1.0 : 1.04 + localP * 0.04;
      const scTx = reduced ? 0 : -drift * 2.2;
      zScene.style.transform = `translate3d(${(scTx + px * 6).toFixed(2)}%, ${(py * 4).toFixed(2)}px, 0) scale(${scScale.toFixed(4)})`;

      // Right+bottom anchored lantern: clamp inward <= 0, allow outward +tuck
      const midTx = clamp(reduced ? 0 : drift * 7.5 + t1 * 18, 0, 28);
      const midTy = clamp(reduced ? 0 : localP * 6.0 + t1 * 14, 0, 24);
      zMid.style.transform = `translate3d(${(midTx + px * -12).toFixed(2)}px, ${(midTy + py * -8).toFixed(2)}px, 0)`;

      // Right+top+bottom anchored cedar boughs
      const nearTx = clamp(reduced ? 0 : localP * 14 + t1 * 28, 0, 42);
      zNear.style.transform = `translate3d(${(nearTx + px * -24).toFixed(2)}px, ${(py * -14).toFixed(2)}px, 0)`;

      setLayerVisible(zScene, true);
      setLayerVisible(zMid, true);
      setLayerVisible(zNear, p < 0.18); // culled once occluded behind T1 wipe
    } else if (s.id === 2) {
      if (p < 0.21) {
        const seam = clamp(50 + 68 * (1 - 2 * t1), 0, 100);
        s.el.style.clipPath = `inset(0 0 0 ${seam.toFixed(3)}%)`;
      } else {
        s.el.style.clipPath = 'none';
      }

      const scScale = reduced ? 1.0 : 1.02 + localP * 0.05;
      const scTx = reduced ? 0 : drift * 2.0;
      zScene.style.transform = `translate3d(${(scTx + px * 5).toFixed(2)}%, ${(py * 4).toFixed(2)}px, 0) scale(${scScale.toFixed(4)})`;

      // Left+bottom anchored hinoki table: outward tuck is -X, +Y
      const midTx = clamp(reduced ? 0 : -localP * 4.5, -18, 0);
      const midTy = clamp(reduced ? 0 : localP * 6.5 + t2 * 38, 0, 42);
      zMid.style.transform = `translate3d(${(midTx + px * -12).toFixed(2)}px, ${(midTy + py * -8).toFixed(2)}px, 0)`;

      // Left+top+bottom anchored charred-timber beam & iron hook
      const nearTx = clamp(reduced ? 0 : -localP * 7.0, -24, 0);
      const nearTy = clamp(reduced ? 0 : -localP * 3.5, -16, 0);
      zNear.style.transform = `translate3d(${(nearTx + px * -22).toFixed(2)}px, ${(nearTy + py * -14).toFixed(2)}px, 0)`;

      setLayerVisible(zScene, true);
      setLayerVisible(zMid, p < 0.385); // exits downward cleanly into T2 wipe
      setLayerVisible(zNear, p >= 0.18 && p < 0.415);
    } else if (s.id === 3) {
      if (p < 0.43) {
        const seam = clamp(50 + 68 * (1 - 2 * t2), 0, 100);
        s.el.style.clipPath = `inset(${seam.toFixed(3)}% 0 0 0)`;
      } else {
        s.el.style.clipPath = 'none';
      }

      const scScale = reduced ? 1.0 : 1.03 + localP * 0.04;
      const scTy = reduced ? 0 : -drift * 2.0;
      zScene.style.transform = `translate3d(${(px * 5).toFixed(2)}px, ${(scTy + py * 4).toFixed(2)}%, 0) scale(${scScale.toFixed(4)})`;

      // Right+bottom anchored basalt water basin
      const midTx = clamp(reduced ? 0 : localP * 6.0 + t3 * 22, 0, 32);
      const midTy = clamp(reduced ? 0 : localP * 5.0 + t3 * 16, 0, 26);
      zMid.style.transform = `translate3d(${(midTx + px * -12).toFixed(2)}px, ${(midTy + py * -8).toFixed(2)}px, 0)`;

      // Right+top+bottom anchored veranda eaves & rain chain
      const nearTx = clamp(reduced ? 0 : localP * 10.0 + t3 * 54, 0, 62);
      zNear.style.transform = `translate3d(${(nearTx + px * -22).toFixed(2)}px, ${(py * -14).toFixed(2)}px, 0)`;

      setLayerVisible(zScene, true);
      setLayerVisible(zMid, true);
      setLayerVisible(zNear, p >= 0.385 && p < 0.625);
    } else if (s.id === 4) {
      if (p < 0.65) {
        const seam = clamp(50 - 68 * (1 - 2 * t3), 0, 100);
        s.el.style.clipPath = `inset(0 ${(100 - seam).toFixed(3)}% 0 0)`;
      } else {
        s.el.style.clipPath = 'none';
      }

      const scScale = reduced ? 1.0 : 1.02 + localP * 0.04;
      const scTx = reduced ? 0 : -drift * 1.8;
      zScene.style.transform = `translate3d(${(scTx + px * 5).toFixed(2)}%, ${(py * 4).toFixed(2)}px, 0) scale(${scScale.toFixed(4)})`;

      // Left+bottom anchored warm hinoki table
      const midTx = clamp(reduced ? 0 : -localP * 4.5, -20, 0);
      const midTy = clamp(reduced ? 0 : localP * 5.5, 0, 20);
      zMid.style.transform = `translate3d(${(midTx + px * -12).toFixed(2)}px, ${(midTy + py * -8).toFixed(2)}px, 0)`;

      // Right+top+bottom anchored cedar post + bronze lamp
      const nearTx = clamp(reduced ? 0 : localP * 6.0 + t4 * 36, 0, 44);
      zNear.style.transform = `translate3d(${(nearTx + px * -22).toFixed(2)}px, ${(py * -14).toFixed(2)}px, 0)`;

      setLayerVisible(zScene, true);
      setLayerVisible(zMid, true);
      setLayerVisible(zNear, p >= 0.628 && p < 0.84);
    } else if (s.id === 5) {
      if (p < 0.87) {
        const seam = clamp(50 - 68 * (1 - 2 * t4), 0, 100);
        s.el.style.clipPath = `inset(0 0 ${(100 - seam).toFixed(3)}% 0)`;
      } else {
        s.el.style.clipPath = 'none';
      }

      const scScale = reduced ? 1.0 : 1.03 + localP * 0.04;
      const scTy = reduced ? 0 : drift * 1.6;
      zScene.style.transform = `translate3d(${(px * 5).toFixed(2)}px, ${(scTy + py * 4).toFixed(2)}%, 0) scale(${scScale.toFixed(4)})`;

      // Right+bottom anchored dusk stone lantern
      const midTx = clamp(reduced ? 0 : (1 - localP) * 5.5, 0, 12);
      const midTy = clamp(reduced ? 0 : (1 - localP) * 4.5, 0, 12);
      zMid.style.transform = `translate3d(${(midTx + px * -12).toFixed(2)}px, ${(midTy + py * -8).toFixed(2)}px, 0)`;

      // Left+top+bottom anchored twilight cedar boughs (tucked cleanly outward left so beat-5 sky pocket stays open)
      const nearTx = clamp(reduced ? -26 : -24 - localP * 6, -34, 0);
      zNear.style.transform = `translate3d(${(nearTx + px * -20).toFixed(2)}%, ${(py * -12).toFixed(2)}px, 0)`;

      setLayerVisible(zScene, true);
      setLayerVisible(zMid, p >= 0.842);
      setLayerVisible(zNear, true);
    }
  }

  // Physical transition wipe overlays
  for (const w of WIPES) {
    const active = p >= w.start && p <= w.end;
    w.el.classList.toggle('is-active', active);
    if (!active) {
      w.el.style.transform = 'none';
      continue;
    }
    const t = clamp((p - w.start) / (w.end - w.start), 0, 1);
    if (w.dir === 'rtl') {
      const tx = 68 * (1 - 2 * t);
      w.el.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scaleX(1.12)`;
    } else if (w.dir === 'ltr') {
      const tx = -68 * (1 - 2 * t);
      w.el.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scaleX(-1.12)`;
    } else if (w.dir === 'btt') {
      const ty = 68 * (1 - 2 * t);
      w.el.style.transform = `translate3d(0, ${ty.toFixed(3)}%, 0) scaleY(1.12)`;
    } else if (w.dir === 'ttb') {
      const ty = -68 * (1 - 2 * t);
      w.el.style.transform = `translate3d(0, ${ty.toFixed(3)}%, 0) scaleY(-1.12)`;
    }
  }

  // Copy beat opacity & motion
  for (const b of BEATS) {
    let op = 0;
    if (p >= b.inStart && p <= b.outEnd) {
      if (p < b.peakStart) op = smoothstep(b.inStart, b.peakStart, p);
      else if (p > b.peakEnd) op = 1 - smoothstep(b.peakEnd, b.outEnd, p);
      else op = 1;
    }
    const vis = op > 0.02;
    b.el.classList.toggle('is-visible', vis);
    b.el.classList.toggle('is-interactive', Boolean(b.interactive && op > 0.45));
    b.el.style.opacity = op.toFixed(3);

    if (vis && !reduced) {
      const mid = (b.peakStart + b.peakEnd) * 0.5;
      const dy = (p - mid) * -120;
      b.el.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0)`;
    } else {
      b.el.style.transform = 'none';
    }
  }
}

// Smooth RAF scroll & pointer loop
let rafId = null;
function tick() {
  const ease = isReducedMotion() || isScreenshot ? 1 : 0.14;
  currentP = lerp(currentP, targetP, ease);
  ptrX = lerp(ptrX, targetPtrX, 0.12);
  ptrY = lerp(ptrY, targetPtrY, 0.12);
  renderAt(currentP);

  const settled =
    Math.abs(currentP - targetP) < 0.0002 &&
    Math.abs(ptrX - targetPtrX) < 0.001 &&
    Math.abs(ptrY - targetPtrY) < 0.001;
  if (!settled) {
    rafId = requestAnimationFrame(tick);
  } else {
    currentP = targetP;
    renderAt(currentP);
    rafId = null;
  }
}

function scheduleTick() {
  if (!rafId) rafId = requestAnimationFrame(tick);
}

window.addEventListener(
  'scroll',
  () => {
    if (pOverride !== null) return;
    targetP = readScrollP();
    scheduleTick();
  },
  { passive: true }
);

window.addEventListener(
  'pointermove',
  (ev) => {
    if (isReducedMotion() || isScreenshot || coarsePointer.matches) return;
    targetPtrX = (ev.clientX / window.innerWidth - 0.5) * 2;
    targetPtrY = (ev.clientY / window.innerHeight - 0.5) * 2;
    scheduleTick();
  },
  { passive: true }
);

// Interactive controls & dialogs
const menuDialog = document.getElementById('menu-dialog');
const reserveDialog = document.getElementById('reserve-dialog');
const reserveForm = document.getElementById('reserve-form');
const reserveStatus = document.getElementById('reserve-status');

document.getElementById('brand-home-btn')?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: isReducedMotion() ? 'auto' : 'smooth' });
});

for (const id of ['open-menu-btn', 'finale-menu-btn']) {
  document.getElementById(id)?.addEventListener('click', () => menuDialog?.showModal());
}
for (const id of ['open-reserve-btn', 'finale-reserve-btn']) {
  document.getElementById(id)?.addEventListener('click', () => reserveDialog?.showModal());
}

document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => btn.closest('dialog')?.close());
});

document.querySelectorAll('dialog.pavilion-dialog').forEach((dlg) => {
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
});

reserveForm?.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const fd = new FormData(reserveForm);
  const name = String(fd.get('guestName') || 'Guest').trim();
  const guests = String(fd.get('guests') || '2');
  const session = String(fd.get('session') || '09:30');
  const date = String(fd.get('date') || '');
  reserveStatus.textContent = `Request held for ${name} (${guests} guests, ${date} at ${session}). Confirmation sent from the pavilion desk.`;
});

// Wait for Beat 0 / visible images cleanly
function waitForImages(imgs, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const start = Date.now();
    const check = () => {
      const done = imgs.every((img) => img.complete && img.naturalWidth > 0);
      if (done || Date.now() - start > timeoutMs) {
        resolve();
        return;
      }
      setTimeout(check, 40);
    };
    imgs.forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', check, { once: true });
        img.addEventListener('error', check, { once: true });
      }
    });
    check();
  });
}

async function boot() {
  targetP = readScrollP();
  currentP = targetP;
  renderAt(currentP);

  if (isScreenshot) {
    stageLoader.style.display = 'none';
    const visibleImgs = Array.from(document.querySelectorAll('img')).filter((img) => {
      const scene = img.closest('.scene');
      if (scene && !scene.classList.contains('is-active')) return false;
      if (img.classList.contains('wipe-img') && !img.classList.contains('is-active')) return false;
      return img.style.visibility !== 'hidden';
    });
    await Promise.all([waitForImages(visibleImgs), document.fonts.ready]);
    renderAt(currentP);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.id = 'screenshot-ready';
      });
    });
    return;
  }

  const beat0Imgs = Array.from(document.querySelectorAll('#scene-1 img'));
  await Promise.all([waitForImages(beat0Imgs, 8000), document.fonts.ready]);
  stageLoader.classList.add('is-hidden');

  // Warm-decode offscreen 4K layers asynchronously after Beat 0 boots
  const restImgs = Array.from(document.querySelectorAll('img')).filter(
    (img) => !img.closest('#scene-1')
  );
  for (const img of restImgs) {
    img.decode?.().catch(() => {});
  }
}

boot();
