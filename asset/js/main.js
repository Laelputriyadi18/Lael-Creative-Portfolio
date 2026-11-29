/**
* Portfolio Master Script
* - Header & Navigation (mobile menu toggle, scroll highlight)
* - Home Hero Section: High-Fidelity Physics-Based Scrapbook Engine
*/

// Disable browser automatic scroll restoration so root loads/reloads always start cleanly at Home
if (typeof history !== 'undefined' && 'scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

// Explicit default active page state (Home is ALWAYS the default destination after intro)
window.activePage = 'home';

function isExplicitSubpageDeepLink() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('skipintro') || urlParams.has('section')) return true;

  // On page reload, never let a stale #hash (e.g. #contact) bypass Intro -> Pantun -> Home
  try {
    const navEntries = performance.getEntriesByType && performance.getEntriesByType('navigation');
    if (navEntries && navEntries.length > 0 && navEntries[0].type === 'reload') {
      return false;
    }
  } catch (e) {}

  const hashId = window.location.hash ? window.location.hash.replace('#', '').trim() : '';
  if (!hashId) return false;

  // Honor #section deep-links ONLY when arriving directly from an internal subpage (e.g. derby.html, /projects/...)
  if (document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      const curUrl = new URL(window.location.href);
      if (refUrl.origin === curUrl.origin && refUrl.pathname !== curUrl.pathname) {
        return true;
      }
    } catch (e) {}
  }

  return false;
}

function isIntroOrWelcomeActive() {
  const overlay = document.getElementById('mascot-intro');
  const welcomeModal = document.getElementById('welcomeCardModal');
  const introRunning = overlay && !overlay.classList.contains('is-finished') && overlay.style.display !== 'none';
  const welcomeRunning = welcomeModal && (welcomeModal.classList.contains('is-active') || welcomeModal.style.display === 'flex');
  return !!(introRunning || welcomeRunning);
}

function setActivePage(pageId) {
  const validId = pageId || 'home';
  window.activePage = validId;
  document.querySelectorAll('.nav-link').forEach((link) => {
    const href = link.getAttribute('href') || '';
    link.classList.toggle('active', href === `#${validId}`);
  });
}

function scrollToHomeTop(smooth = false) {
  window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' });
  setActivePage('home');
}

window.setActivePage = setActivePage;

/* ==========================================================================
CONFIGURABLE SETTINGS: Mascot Entrance Animation (Cursor-Driven Engine)
Adjust these settings to customize the sensitivity and zoom feel:
========================================================================== */
const MASCOT_INTRO_CONFIG = {
travelRangeMultiplier: 0.62, // 62% of viewport height of downward cursor movement to reach 100% zoom
wheelSensitivity: 0.0016,    // Scroll wheel / trackpad progress multiplier
touchSensitivityMultiplier: 0.55, // Touch drag travel distance multiplier
lerpFactor: 0.12,            // Smooth interpolation speed (0.08 = floaty, 0.15 = snappy)
maxScale: 38.0,              // Final scale through the mouth cavity
enableReplayOnLogo: false,   // Nav brand logogram acts strictly as Home button
};

/* ==========================================================================
CONFIGURABLE SETTINGS: Scrapbook Hero Physics Engine
Adjust these parameters to customize the movement distance, spin, and glide:
========================================================================== */
const HERO_PHYSICS_CONFIG = {
// Proximity & Repulsion Force
interactionRadius: 360,     // Proximity radius (px) within which cursor repels elements
repulsionStrength: 28.0,    // Force pushing elements away (higher = pushes farther, hundreds of px)
cursorSpeedBoost: 0.15,     // Extra impulse multiplier when mouse is flicked/swiped quickly
maxVelocity: 45.0,          // Maximum linear speed cap (px/frame) to prevent uncontrolled jumps

// Expressive Multi-Turn Rotation
angularImpulse: 3.5,        // Rotational force on repulsion (supports continuous 360°+ spins)
maxAngularVelocity: 30.0,   // Maximum spin speed cap (degrees/frame)

// Momentum & Friction Damping
linearDamping: 0.94,        // Momentum retention (higher e.g. 0.96 = glides longer; lower = stops sooner)
angularDamping: 0.95,       // Spin momentum retention (higher = spins longer)

// Spring Return (Restoring force pulling back to resting position)
returnStrength: 0.022,      // Linear spring pull back to origin (lower = settles slower, higher = returns faster)
returnStrengthRot: 0.018,   // Rotational spring pull back to resting orientation
springDampingRatio: 0.92,   // Damping ratio to smoothly settle at resting spot without infinite sloshing

// Canvas Boundaries & Safety
boundaryElasticity: 0.5,    // Bounce-back damping if an element reaches the hero section boundaries
maxDisplacement: 600,       // Generous safety clamp (px) so elements never get lost off-screen

// Mobile / Touch Interaction
touchImpulse: 32.0,         // Kick velocity when an element is tapped on touch devices
touchAngularImpulse: 22.0,  // Spin velocity when tapped on touch devices
};

/* ==========================================================================
   CENTRALIZED SOUND EFFECTS SYSTEM (AUDIO UX & ACCESSIBILITY)
   ========================================================================== */
class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    try {
      this.enabled = localStorage.getItem('lael_sound_enabled') !== '0'; // Defaults to ON
    } catch (_) {
      this.enabled = true;
    }
    this.hasInteracted = false;
    this.lastTypeTime = 0;
    this.initUserInteractionUnlock();
  }

  initUserInteractionUnlock() {
    const unlock = () => {
      this.hasInteracted = true;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    };
    ['click', 'touchstart', 'keydown', 'wheel'].forEach(evt => {
      window.addEventListener(evt, unlock, { once: true, passive: true });
    });
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem('lael_sound_enabled', this.enabled ? '1' : '0');
    } catch (_) {
      // Ignore storage errors in restricted browsing modes
    }
    this.updateToggleUI();
    if (this.enabled) {
      this.play('pop');
    }
    return this.enabled;
  }

  setEnabled(state) {
    this.enabled = !!state;
    try {
      localStorage.setItem('lael_sound_enabled', this.enabled ? '1' : '0');
    } catch (_) {
      // Ignore storage errors in restricted browsing modes
    }
    this.updateToggleUI();
  }

  updateToggleUI() {
    const btn = document.getElementById('globalSoundToggle');
    if (btn) {
      btn.classList.toggle('is-muted', !this.enabled);
      const label = btn.querySelector('.sound-toggle-label');
      if (label) {
        label.textContent = this.enabled ? 'SOUND: ON' : 'SOUND: OFF';
      }
      btn.title = this.enabled ? 'Suara: Nyala' : 'Suara: Mati';
    }
    const derbyBtn = document.getElementById('derbyAudioToggle');
    if (derbyBtn) {
      const derbyIcon = document.getElementById('derbyAudioIcon');
      const derbyText = document.getElementById('derbyAudioText');
      if (derbyIcon) derbyIcon.textContent = this.enabled ? 'AUDIO: ON' : 'AUDIO: OFF';
      if (derbyText) derbyText.textContent = this.enabled ? 'SUARA: NYALA' : 'SUARA: MATI';
    }
  }

  play(type) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    switch (type) {
      case 'pop': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.04);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.045);
        break;
      }
      case 'tap': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.025);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.03);
        break;
      }
      case 'hoof':
      case 'clop': {
        [0, 0.055].forEach(delay => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(380 + (delay === 0 ? 0 : 40), now + delay);
          osc.frequency.exponentialRampToValueAtTime(140, now + delay + 0.035);
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(500, now + delay);
          filter.Q.setValueAtTime(3.0, now + delay);
          gain.gain.setValueAtTime(0.13, now + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.035);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + delay);
          osc.stop(now + delay + 0.04);
        });
        break;
      }
      case 'type': {
        if (performance.now() - this.lastTypeTime < 55) return;
        this.lastTypeTime = performance.now();
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1800 + Math.random() * 200, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.015);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1600, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.02);
        break;
      }
      case 'success': {
        [1046.5, 1567.98].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.06);
          gain.gain.setValueAtTime(0.09, now + idx * 0.06);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.06 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.06);
          osc.stop(now + idx * 0.06 + 0.38);
        });
        break;
      }
      case 'modalOpen': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(460, now + 0.045);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
      }
      case 'modalClose': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.04);
        break;
      }
    }
  }
}
const soundManager = new SoundManager();
window.soundManager = soundManager;

function initGlobalSoundSystem() {
  soundManager.updateToggleUI();
  const toggleBtn = document.getElementById('globalSoundToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      soundManager.toggle();
    });
  }

  // Bind subtle pop sound to generic clickable elements across the site
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, a, .opt-btn, .about-flip-card, .film-strip-item, .exp-polaroid-item, .cv-item-thumb-wrap');
    if (!target) return;

    if (target.closest('#expMapBoard') || target.classList.contains('map-landmark') || target.classList.contains('map-rider-marker')) {
      soundManager.play('hoof');
    } else if (!target.closest('#heroTypewriterTitle')) {
      soundManager.play('pop');
    }
  }, { passive: true });
}

/* ==========================================================================
   HOME HERO TITLE: TYPEWRITER ANIMATION
   Triggered strictly after the opening & pantun card welcome flow completes.
   ========================================================================== */
function initHeroTypewriter() {
  const line1El = document.getElementById('heroTitleLine1');
  const line2El = document.getElementById('heroTitleLine2');
  if (!line1El || !line2El) return;

  const text1 = 'Kumpulan';
  const text2 = 'Karya & Ceritaku';
  let hasStarted = false;

  const cursorSpan = document.createElement('span');
  cursorSpan.className = 'hero-type-cursor is-typing';
  cursorSpan.setAttribute('aria-hidden', 'true');

  // Subtle scrapbook vintage typewriter return-key indicator (no emoji)
  const keyCueSpan = document.createElement('span');
  keyCueSpan.className = 'hero-type-key-cue';
  keyCueSpan.setAttribute('aria-hidden', 'true');
  keyCueSpan.innerHTML = `
    <svg viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Keycap bottom bevel -->
      <rect x="2" y="4.5" width="20" height="16" rx="4.2" fill="#AF1F24" fill-opacity="0.16" stroke="#AF1F24" stroke-width="1.6"/>
      <!-- Keycap cream top face -->
      <rect x="2" y="1.5" width="20" height="15.5" rx="3.8" fill="#FFFDF8" stroke="#AF1F24" stroke-width="1.6"/>
      <!-- Typewriter carriage return arrow -->
      <path d="M15.5 6.8V9.6C15.5 10.4 14.9 11 14.1 11H8.4" stroke="#AF1F24" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M10.8 8.7L8.2 11L10.8 13.3" stroke="#AF1F24" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;

  function showCompletedState() {
    line1El.textContent = text1;
    line2El.textContent = text2;
    cursorSpan.classList.remove('is-typing');
    cursorSpan.classList.add('is-idle');
    line2El.appendChild(cursorSpan);
    line2El.appendChild(keyCueSpan);
    requestAnimationFrame(() => {
      keyCueSpan.classList.add('is-visible');
    });
  }

  // Respect prefers-reduced-motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hasStarted = true;
    showCompletedState();
    window.startHeroTypewriter = () => {};
    return;
  }

  // Keep title cleared while opening mascot & pantun card modal are active
  line1El.textContent = '';
  line2El.textContent = '';

  let charIndex1 = 0;
  let charIndex2 = 0;

  function typeLine1() {
    if (charIndex1 < text1.length) {
      charIndex1++;
      line1El.textContent = text1.slice(0, charIndex1);
      line1El.appendChild(cursorSpan);
      soundManager.play('type');
      const delay = 75 + Math.floor(Math.random() * 26);
      setTimeout(typeLine1, delay);
    } else {
      // Brief carriage-return pause before typing line 2
      setTimeout(() => {
        cursorSpan.remove();
        line2El.appendChild(cursorSpan);
        typeLine2();
      }, 200);
    }
  }

  function typeLine2() {
    if (charIndex2 < text2.length) {
      charIndex2++;
      const ch = text2[charIndex2 - 1];
      line2El.textContent = text2.slice(0, charIndex2);
      line2El.appendChild(cursorSpan);
      if (ch !== ' ') {
        soundManager.play('type');
      }
      const delay = ch === ' ' ? 45 : 68 + Math.floor(Math.random() * 26);
      setTimeout(typeLine2, delay);
    } else {
      showCompletedState();
    }
  }

  function startHeroTypewriter(initialDelay = 140) {
    if (hasStarted) return;
    hasStarted = true;

    setTimeout(() => {
      line1El.textContent = '';
      line2El.textContent = '';
      cursorSpan.classList.remove('is-idle');
      cursorSpan.classList.add('is-typing');
      line1El.appendChild(cursorSpan);
      setTimeout(typeLine1, 180);
    }, initialDelay);
  }

  // Expose trigger to be called after visitor finishes the pantun card ritual
  window.startHeroTypewriter = startHeroTypewriter;

  // Only auto-start if BOTH mascot intro AND welcome pantun modal were bypassed
  // (e.g. direct deep-link #home / ?skipintro / ?section)
  const overlay = document.getElementById('mascot-intro');
  const welcomeModal = document.getElementById('welcomeCardModal');
  const introAlreadyDone = !overlay || overlay.classList.contains('is-finished') || overlay.style.display === 'none';
  const welcomeNotShowing = !welcomeModal || (!welcomeModal.classList.contains('is-active') && welcomeModal.style.display === 'none');

  if (introAlreadyDone && welcomeNotShowing) {
    startHeroTypewriter(220);
  }
}


document.addEventListener('DOMContentLoaded', () => {
  /* ==========================================================================
     0. Brand Logogram Switcher (LOGOGRAM-1 -> 2 -> 3 -> 4 Cycle & Home Button)
     ========================================================================== */
  function initBrandLogogramSwitcher() {
    const switchers = document.querySelectorAll('.brand-logogram-switcher');
    if (!switchers.length) return;

    const urlParams = new URLSearchParams(window.location.search);
    const forceStep = parseInt(urlParams.get('logoStep'), 10);

    switchers.forEach(switcher => {
      if (switcher.dataset.logogramInit === '1') return;
      switcher.dataset.logogramInit = '1';
      switcher.classList.add('js-active');
      const imgs = switcher.querySelectorAll('.brand-logogram-img');
      if (imgs.length <= 1) return;

      let currentIndex = 0;
      if (!isNaN(forceStep) && forceStep >= 1 && forceStep <= imgs.length) {
        currentIndex = forceStep - 1;
        imgs.forEach((img, idx) => {
          img.classList.toggle('is-active', idx === currentIndex);
        });
        return;
      }

      imgs.forEach((img, idx) => {
        img.classList.toggle('is-active', idx === 0);
      });

      setInterval(() => {
        imgs[currentIndex].classList.remove('is-active');
        currentIndex = (currentIndex + 1) % imgs.length;
        imgs[currentIndex].classList.add('is-active');
      }, 2200);
    });
  }
  initBrandLogogramSwitcher();

  /* ==========================================================================
     0.1 Ensure Navigation Sprinkles & Text Wrappers Exist
     ========================================================================== */
  function ensureNavSprinkles() {
    document.querySelectorAll('.nav-link').forEach(link => {
      if (!link.querySelector('.nav-link-text')) {
        const text = link.textContent.trim();
        link.innerHTML = `
          <span class="nav-link-text">${text}</span>
          <span class="nav-sprinkles" aria-hidden="true">
            <span class="nav-sprinkle nav-sprinkle--1 nav-sprinkle--red">✦</span>
            <span class="nav-sprinkle nav-sprinkle--2 nav-sprinkle--yellow">★</span>
            <span class="nav-sprinkle nav-sprinkle--3 nav-sprinkle--red">●</span>
            <span class="nav-sprinkle nav-sprinkle--4 nav-sprinkle--yellow">✦</span>
            <span class="nav-sprinkle nav-sprinkle--5 nav-sprinkle--red">╱</span>
            <span class="nav-sprinkle nav-sprinkle--6 nav-sprinkle--yellow">●</span>
          </span>
        `;
      }
    });

    const navParams = new URLSearchParams(window.location.search);
    const hoverNavTarget = navParams.get('hoverNav');
    if (hoverNavTarget) {
      const targetLink = document.querySelector(`.nav-link[href*="${hoverNavTarget}"]`);
      if (targetLink) targetLink.classList.add('is-hovered');
    }
  }
  ensureNavSprinkles();

/* ==========================================================================
1. Mobile Navigation Toggle (Accessible)
========================================================================== */
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');
const links = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.portfolio-section, .home-hero');

if (navToggle && navLinks) {
const toggleMenu = (open) => {
const isOpen = open !== undefined ? open : !navLinks.classList.contains('is-open');
navLinks.classList.toggle('is-open', isOpen);
navToggle.classList.toggle('is-active', isOpen);
navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
};

navToggle.addEventListener('click', (e) => {
e.stopPropagation();
toggleMenu();
});

// Close mobile menu and perform clean in-page section navigation without polluting URL hash
links.forEach((link) => {
link.addEventListener('click', (e) => {
const href = link.getAttribute('href') || '';
if (href.startsWith('#') && href.length > 1) {
  const targetId = href.slice(1);
  const targetEl = document.getElementById(targetId);
  if (targetEl) {
    e.preventDefault();
    setActivePage(targetId);
    if (targetId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    // Keep clean root URL so refreshing never reopens a stale #contact hash
    if (window.location.hash && typeof history.replaceState === 'function') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }
}
if (window.innerWidth <= 768) {
toggleMenu(false);
}
});
});

// Close menu when clicking outside
document.addEventListener('click', (e) => {
if (
navLinks.classList.contains('is-open') &&
!navLinks.contains(e.target) &&
!navToggle.contains(e.target)
) {
toggleMenu(false);
}
});

// Close on Escape key press
document.addEventListener('keydown', (e) => {
if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
toggleMenu(false);
navToggle.focus();
}
});

// Reset when resizing above mobile breakpoint
window.addEventListener('resize', () => {
if (window.innerWidth > 768 && navLinks.classList.contains('is-open')) {
toggleMenu(false);
}
});
}

/* ==========================================================================
2. Active Link Highlight on Scroll (Intersection Observer)
========================================================================== */
if ('IntersectionObserver' in window && sections.length > 0) {
const observerOptions = {
root: null,
rootMargin: '-20% 0px -70% 0px',
threshold: 0,
};

const sectionObserver = new IntersectionObserver((entries) => {
if (isIntroOrWelcomeActive()) return;
entries.forEach((entry) => {
if (entry.isIntersecting) {
const id = entry.target.getAttribute('id');
if (id) {
  setActivePage(id);
}
}
});
}, observerOptions);

sections.forEach((section) => sectionObserver.observe(section));
}

/* ==========================================================================
0. Initial Root Route Guard & Interactive Mascot Entrance Animation
========================================================================== */
const allowDirectDeepLink = isExplicitSubpageDeepLink();

if (!allowDirectDeepLink) {
  // Always start root visits / reloads cleanly at Home before Intro -> Pantun -> Home
  if (window.location.hash && typeof history.replaceState === 'function') {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  scrollToHomeTop(false);
}

initMascotEntrance(allowDirectDeepLink);
initWelcomeCards();
initHeroTypewriter();
initGlobalSoundSystem();

/* ==========================================================================
3. Scrapbook Hero: Physics-Based Interaction System
========================================================================== */
initScrapbookPhysics();

/* ==========================================================================
4. Physical Film Reel Project Archive & Editorial Showcase
========================================================================== */
initProjectSection();

/* ==========================================================================
5. Scrapbook About Profile Section
========================================================================== */
initAboutSection();

/* ==========================================================================
6. Experience Section: Interactive Character Creator
========================================================================== */
initExperienceSection();

/* ==========================================================================
7. Contact Section: Scrapbook Final Page Interaction
========================================================================== */
initContactSection();

// Direct navigation scroll support ONLY for explicit deep links (?section= or subpage #hash)
const navUrlParams = new URLSearchParams(window.location.search);
const targetSectionId = allowDirectDeepLink
  ? (navUrlParams.get('section') || (window.location.hash ? window.location.hash.replace('#', '') : null))
  : null;

if (targetSectionId) {
  const targetEl = document.getElementById(targetSectionId);
  if (targetEl) {
    setActivePage(targetSectionId);
    window.scrollTo(0, targetEl.offsetTop);
  }
} else {
  // Guarantee Home is active and positioned at top while Intro -> Pantun runs
  scrollToHomeTop(false);
}

// Guard against late browser scroll restoration on load while Intro/Pantun is active
window.addEventListener('load', () => {
  if (!allowDirectDeepLink && isIntroOrWelcomeActive()) {
    scrollToHomeTop(false);
  }
}, { once: true });
});

/**
 * Mouth-Only Portal Entrance Animation
 *
 * CRITICAL DESIGN RULE:
 *   - Uses the exact original 6 Maskot 49–54 PNG layers completely unchanged.
 *   - Hair, bangs, face, eyes, ears, mascot scale, and mascot position NEVER move, stretch, or distort.
 *   - ONLY the mouth (Maskot 53) opens vertically, then its interior becomes a deep dark-red / burgundy
 *     circular portal that expands smoothly from the exact mouth position until filling the viewport,
 *     then opens into the existing welcome/pantun card experience → portfolio homepage.
 *
 * Stages:
 *   Stage 1 (0.00–1.10s) : Normal original mascot (exact Maskot 49–54, completely untouched)
 *   Stage 2 (1.10–2.00s) : ONLY Maskot 53 mouth opens vertically (scaleX=1, scaleY 1 -> 1.48)
 *   Stage 3 (2.00–2.70s) : Deep dark-red / burgundy circular portal forms inside mouth center
 *   Stage 4 (2.70–3.85s) : Portal expands smoothly from mouth until it fills the viewport (+ subtle Logogram 1)
 *   Stage 5 (3.85–4.75s) : Camera enters through the portal into existing welcome/pantun experience
 */
function initMascotEntrance(allowBypass = false) {
  const overlay = document.getElementById('mascot-intro');
  const character = document.getElementById('mascot-character');
  const mouthEl = document.getElementById('layer-mouth');
  const portalCircle = document.getElementById('mascotPortalCircle');
  const portalEmblem = document.getElementById('mascotPortalEmblem');
  const ui = document.getElementById('mascot-intro-ui');
  const skipBtn = document.getElementById('mascot-skip-btn');
  const navBrand = document.querySelector('.nav-brand');

  if (!overlay || !character || !mouthEl || !portalCircle) return;

  // Brand Logo strictly acts as Home Button (Smooth scroll to #home with clean URL)
  if (navBrand) {
    navBrand.addEventListener('click', (e) => {
      const homeTarget = document.getElementById('home');
      if (homeTarget) {
        e.preventDefault();
        scrollToHomeTop(true);
        if (window.location.hash && typeof history.replaceState === 'function') {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        const navLinksEl = document.getElementById('nav-links');
        const navToggleEl = document.getElementById('nav-toggle');
        if (navLinksEl && navLinksEl.classList.contains('is-open')) {
          navLinksEl.classList.remove('is-open');
          if (navToggleEl) {
            navToggleEl.classList.remove('is-active');
            navToggleEl.setAttribute('aria-expanded', 'false');
          }
        }
      }
    });
  }

  // Bypass intro ONLY on explicit subpage deep-links or ?skipintro / ?section query params
  if (allowBypass) {
    overlay.classList.add('is-finished');
    overlay.style.display = 'none';
    const welcomeModal = document.getElementById('welcomeCardModal');
    if (welcomeModal) welcomeModal.style.display = 'none';
    document.body.style.overflow = '';
    if (typeof window.wakePhysicsLoop === 'function') {
      window.wakePhysicsLoop();
    }
    return;
  }

  // Lock page cleanly at Home (top: 0) while Intro -> Pantun flow runs
  document.body.style.overflow = 'hidden';
  scrollToHomeTop(false);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function norm(sec, start, end) {
    return clamp((sec - start) / (end - start), 0, 1);
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easePortalExpand(t) {
    // Smooth organic expansion: slow origin inside mouth -> fluid growth across viewport
    return easeInOutCubic(t) * 0.42 + Math.pow(t, 2.35) * 0.58;
  }

  let isComplete = false;
  let hasRevealedUnderneath = false;
  let rafId = null;
  let startTime = null;
  let mouthOrigin = null; // Exact viewport pixel center of Maskot 53 mouth

  // Measure the exact center of Maskot 53 inside the untouched mascot container
  function measureMouthCenter() {
    const charRect = character.getBoundingClientRect();
    if (charRect.width > 0 && charRect.height > 0) {
      // Maskot 53 sits at left: 36.2%, width: 27.4% (center X = 49.9%)
      // and top: 53%, height: 16.6% (center Y = 61.3%; slightly lower ~63.5% as jaw opens vertically)
      mouthOrigin = {
        x: charRect.left + charRect.width * 0.499,
        y: charRect.top + charRect.height * 0.635,
        mouthWidth: charRect.width * 0.274,
      };
    } else {
      mouthOrigin = {
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.52,
        mouthWidth: 96,
      };
    }

    portalCircle.style.left = `${mouthOrigin.x.toFixed(1)}px`;
    portalCircle.style.top = `${mouthOrigin.y.toFixed(1)}px`;
    if (portalEmblem) {
      portalEmblem.style.left = `${mouthOrigin.x.toFixed(1)}px`;
      portalEmblem.style.top = `${mouthOrigin.y.toFixed(1)}px`;
    }
  }

  window.addEventListener('resize', () => {
    if (!isComplete) {
      measureMouthCenter();
    }
  }, { passive: true });

  function revealNextStageUnderneath() {
    if (hasRevealedUnderneath) return;
    hasRevealedUnderneath = true;

    if (typeof window.showWelcomeCardModal === 'function') {
      window.showWelcomeCardModal();
    } else {
      if (typeof window.wakePhysicsLoop === 'function') {
        window.wakePhysicsLoop();
      }
      if (typeof window.startHeroTypewriter === 'function') {
        window.startHeroTypewriter(200);
      }
      if (window.laelMusic && typeof window.laelMusic.startFromWelcome === 'function') {
        window.laelMusic.startFromWelcome();
      }
    }
  }

  function finalizeOverlay() {
    if (isComplete) return;
    isComplete = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    revealNextStageUnderneath();
    overlay.classList.add('is-finished');
    overlay.style.display = 'none';
  }

  // Smooth Skip Intro (preserves pantun/welcome flow)
  function skipIntro() {
    if (isComplete) return;
    isComplete = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    revealNextStageUnderneath();
    overlay.style.webkitMaskImage = 'none';
    overlay.style.maskImage = 'none';
    overlay.classList.add('is-exiting');
    setTimeout(() => {
      overlay.classList.add('is-finished');
      overlay.style.display = 'none';
    }, 380);
  }

  // Reduced-motion simplified functional entrance
  function runReducedMotionIntro() {
    overlay.style.display = 'flex';
    overlay.style.opacity = '1';
    character.style.opacity = '1';
    mouthEl.style.transform = 'scale(1, 1)';
    mouthEl.style.opacity = '1';
    if (ui) ui.style.opacity = '1';

    setTimeout(() => {
      if (!isComplete) mouthEl.style.transform = 'scale(1, 1.35)';
    }, 650);
    setTimeout(() => {
      if (!isComplete) skipIntro();
    }, 1500);
  }

  // Main 60fps Loop — ONLY the mouth and mouth-originated portal animate; rest of mascot stays 100% untouched!
  function animateFrame(now) {
    if (isComplete) return;
    if (startTime === null) {
      startTime = now;
      measureMouthCenter();
    }
    const sec = (now - startTime) / 1000;

    // Stage 1 (0.00–1.10s): Original mascot fades in smoothly at exact fixed size & position (NO scaling/stretching)
    const enterOp = easeOutCubic(norm(sec, 0.0, 0.65));
    character.style.opacity = enterOp.toFixed(3);

    // Stage 2 (1.10–2.00s): ONLY Maskot 53 mouth opens vertically (scaleX stays 1.0 — never widened horizontally)
    const mouthOpenT = easeInOutCubic(norm(sec, 1.10, 2.00));
    const mouthScaleY = lerp(1.0, 1.48, mouthOpenT);
    // Mouth lips naturally dissolve into the expanding dark-red portal during Stage 3–4
    const mouthLipFade = 1 - easeInOutCubic(norm(sec, 2.25, 2.85));
    mouthEl.style.transform = `scale(1, ${mouthScaleY.toFixed(4)})`;
    mouthEl.style.opacity = mouthLipFade.toFixed(3);

    // Stage 3 & 4 (1.85–3.85s): Deep dark-red / burgundy circular portal forms inside mouth & expands to fill viewport
    // Base circle is 100px x 100px; calculate exact scale needed to cover entire viewport from mouthOrigin
    const portalAppearT = easeOutCubic(norm(sec, 1.85, 2.35));
    const portalSeedT = easeInOutCubic(norm(sec, 2.00, 2.70));
    const portalExpandT = easePortalExpand(norm(sec, 2.70, 3.85));

    const distX = Math.max(mouthOrigin.x, window.innerWidth - mouthOrigin.x);
    const distY = Math.max(mouthOrigin.y, window.innerHeight - mouthOrigin.y);
    const fullCoverRadius = Math.hypot(distX, distY) * 1.08;
    const fullCoverScale = (fullCoverRadius * 2) / 100;

    // Start inside the open mouth (~32% of mouth width), grow to mouth size (~78% of mouth width), then fill viewport
    const startScale = (mouthOrigin.mouthWidth * 0.28) / 100;
    const seedScale = (mouthOrigin.mouthWidth * 0.88) / 100;
    const currentPortalScale =
      lerp(startScale, seedScale, portalSeedT) + portalExpandT * (fullCoverScale - seedScale);

    portalCircle.style.opacity = portalAppearT.toFixed(3);
    portalCircle.style.transform = `translate3d(-50%, -50%, 0) scale(${currentPortalScale.toFixed(4)})`;

    // Subtle Logogram 1 appearing briefly deep inside the expanded burgundy portal (3.05–4.15s)
    if (portalEmblem) {
      const logoIn = easeOutCubic(norm(sec, 3.05, 3.55));
      const logoOut = 1 - easeInOutCubic(norm(sec, 3.78, 4.18));
      const logoOp = logoIn * logoOut * 0.86;
      const logoScale = lerp(0.58, 1.05, logoIn) + (1 - logoOut) * 0.45;
      portalEmblem.style.opacity = logoOp.toFixed(3);
      portalEmblem.style.transform = `translate3d(-50%, -50%, 0) scale(${logoScale.toFixed(3)})`;
    }

    // Caption & Skip Intro fade cleanly as the portal expands across the screen
    if (ui) {
      const uiIn = easeOutCubic(norm(sec, 0.15, 0.72));
      const uiOut = 1 - easeInOutCubic(norm(sec, 2.95, 3.45));
      const uiOp = uiIn * uiOut;
      ui.style.opacity = uiOp.toFixed(3);
      ui.style.pointerEvents = uiOp > 0.2 ? 'auto' : 'none';
    }

    // Stage 5 (3.85–4.75s): Camera enters through the filled portal -> existing welcome/pantun flow revealed!
    const enterPortalRaw = norm(sec, 3.85, 4.75);
    if (enterPortalRaw > 0) {
      if (!hasRevealedUnderneath) {
        revealNextStageUnderneath();
      }

      const revealT = easePortalExpand(enterPortalRaw);
      const revealRadius = revealT * fullCoverRadius * 1.12;
      const ox = mouthOrigin.x.toFixed(1);
      const oy = mouthOrigin.y.toFixed(1);

      const mask = `radial-gradient(circle ${revealRadius.toFixed(1)}px at ${ox}px ${oy}px, transparent 0%, transparent 86%, rgba(0, 0, 0, 0.52) 95%, #000 100%)`;
      overlay.style.webkitMaskImage = mask;
      overlay.style.maskImage = mask;

      const tailFade = easeOutCubic(norm(enterPortalRaw, 0.80, 1.0));
      overlay.style.opacity = (1 - tailFade).toFixed(3);
    } else {
      overlay.style.webkitMaskImage = 'none';
      overlay.style.maskImage = 'none';
    }

    if (sec >= 4.78) {
      finalizeOverlay();
      return;
    }

    rafId = requestAnimationFrame(animateFrame);
  }

  // Skip Intro button
  if (skipBtn) {
    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      skipIntro();
    });
  }

  // Keyboard Accessibility: Escape skips intro cleanly
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !isComplete) {
      skipIntro();
    }
  });

  // Initial state: exact original mascot, mouth normal (scale 1,1), portal hidden
  overlay.style.display = 'flex';
  overlay.style.opacity = '1';
  overlay.classList.remove('is-exiting', 'is-finished');
  overlay.style.webkitMaskImage = 'none';
  overlay.style.maskImage = 'none';
  mouthEl.style.transform = 'scale(1, 1)';
  mouthEl.style.opacity = '1';
  portalCircle.style.opacity = '0';

  if (prefersReducedMotion) {
    runReducedMotionIntro();
  } else {
    rafId = requestAnimationFrame(animateFrame);
  }
}

/* ==========================================================================
   0.5 Interactive Welcome Card Intro: Playing-Card Ritual ("Pick a card")
   ========================================================================== */
function initWelcomeCards() {
  const modal = document.getElementById('welcomeCardModal');
  const deck = document.getElementById('welcomeCardsDeck');
  const cardItems = Array.from(document.querySelectorAll('.welcome-card-item'));
  const hintText = document.getElementById('welcomeInstructionHint');
  const exploreBtn = document.getElementById('welcomeExploreBtn');

  if (!modal || !deck || cardItems.length === 0) return;

  let isCardChosen = false;

  function showWelcomeCardModal() {
    isCardChosen = false;
    deck.classList.remove('has-selected');
    cardItems.forEach((card) => {
      card.classList.remove('is-selected', 'is-flipped');
      card.style.removeProperty('--shift-x');
    });
    if (hintText) {
      hintText.style.display = 'block';
      hintText.style.opacity = '1';
    }
    if (exploreBtn) {
      exploreBtn.style.display = 'none';
    }

    modal.style.display = 'flex';
    modal.classList.add('is-active');
  }

  function closeWelcomeCardModal() {
    // Unlock and start background soundtrack gently inside user gesture so it blooms as Home appears
    if (window.laelMusic && typeof window.laelMusic.startFromWelcome === 'function') {
      window.laelMusic.startFromWelcome();
    }

    // Guarantee Home is the exact destination when exiting the welcome pantun transition
    scrollToHomeTop(false);
    document.body.style.overflow = '';

    modal.classList.remove('is-active');
    setTimeout(() => {
      modal.style.display = 'none';
      scrollToHomeTop(false);
      if (typeof window.wakePhysicsLoop === 'function') {
        window.wakePhysicsLoop();
      }
      if (typeof window.startHeroTypewriter === 'function') {
        window.startHeroTypewriter(120);
      }
    }, 500);
  }

  function pickCard(cardEl) {
    if (isCardChosen) return;
    isCardChosen = true;

    // Calculate exact horizontal shift to center of deck
    const deckRect = deck.getBoundingClientRect();
    const deckCenterX = deckRect.left + deckRect.width / 2;
    const cardRect = cardEl.getBoundingClientRect();
    const cardCenterX = cardRect.left + cardRect.width / 2;
    const shiftX = deckCenterX - cardCenterX;

    cardEl.style.setProperty('--shift-x', `${shiftX.toFixed(1)}px`);

    // Mark deck as having a selected card
    deck.classList.add('has-selected');
    cardEl.classList.add('is-selected');

    // Trigger 3D flip after brief delay for natural physical feeling
    setTimeout(() => {
      cardEl.classList.add('is-flipped');
    }, 200);

    // Hide instruction hint and reveal MULAI JELAJAHI button
    if (hintText) {
      hintText.style.opacity = '0';
      setTimeout(() => {
        hintText.style.display = 'none';
        if (exploreBtn) {
          exploreBtn.style.display = 'inline-flex';
          exploreBtn.focus();
        }
      }, 280);
    }
  }

  cardItems.forEach((card) => {
    card.addEventListener('click', () => {
      pickCard(card);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickCard(card);
      }
    });
  });

  if (exploreBtn) {
    exploreBtn.addEventListener('click', closeWelcomeCardModal);
  }

  // Recenter active card seamlessly on orientation change (Portrait <-> Landscape)
  function recenterSelectedCard() {
    if (!isCardChosen || !modal.classList.contains('is-active')) return;
    const selectedCard = deck.querySelector('.welcome-card-item.is-selected');
    if (!selectedCard) return;

    const prevTransition = selectedCard.style.transition;
    selectedCard.style.transition = 'none';
    selectedCard.style.setProperty('--shift-x', '0px');
    void selectedCard.offsetWidth;

    const deckRect = deck.getBoundingClientRect();
    const cardRect = selectedCard.getBoundingClientRect();
    const shiftX = (deckRect.left + deckRect.width / 2) - (cardRect.left + cardRect.width / 2);
    selectedCard.style.setProperty('--shift-x', `${shiftX.toFixed(1)}px`);
    void selectedCard.offsetWidth;
    selectedCard.style.transition = prevTransition;
  }

  window.addEventListener('resize', recenterSelectedCard, { passive: true });
  window.addEventListener('orientationchange', () => {
    setTimeout(recenterSelectedCard, 120);
  }, { passive: true });

  // Accessibility: Escape key closes/skips welcome card modal
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-active')) {
      closeWelcomeCardModal();
    }
  });

  // Expose global methods
  window.showWelcomeCardModal = showWelcomeCardModal;
  window.closeWelcomeCardModal = closeWelcomeCardModal;
}

window.initWelcomeCards = initWelcomeCards;

/**
* Initializes the full physics-based momentum and repulsion system for collage elements
*/
function initScrapbookPhysics() {
const heroSection = document.getElementById('home');
const heroCanvas = document.getElementById('hero-canvas');
if (!heroSection || !heroCanvas) return;

const items = Array.from(heroSection.querySelectorAll('.hero-item'));
if (items.length === 0) return;

// Respect accessibility preference for reduced motion
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if (prefersReducedMotion.matches) return;

// Pointer state tracking
let pointerActive = false;
let pointerX = -9999;
let pointerY = -9999;
let prevPointerX = -9999;
let prevPointerY = -9999;
let pointerFlickSpeed = 0;
let rafId = null;

// Physics state for each element
let physicsItems = [];

function setupPhysicsState() {
const canvasRect = heroCanvas.getBoundingClientRect();

physicsItems = items.map((item) => {
const itemRect = item.getBoundingClientRect();
const baseRot = parseFloat(item.getAttribute('data-base-rot') || '0');
const factor = parseFloat(item.getAttribute('data-factor') || '1.0');
const rotFactor = parseFloat(item.getAttribute('data-rot-factor') || '1.0');
const rotDir = parseFloat(item.getAttribute('data-rot-dir') || '1.0');

// Preserve existing position/velocity if updating on resize
const existing = physicsItems.find((p) => p.item === item);

return {
item,
// Base layout coordinates relative to canvas
baseLeft: itemRect.left - canvasRect.left,
baseTop: itemRect.top - canvasRect.top,
width: itemRect.width,
height: itemRect.height,
baseRot,
factor,
rotFactor,
rotDir,

// Dynamic physics simulation variables
x: existing ? existing.x : 0,
y: existing ? existing.y : 0,
vx: existing ? existing.vx : 0,
vy: existing ? existing.vy : 0,
rotation: existing ? existing.rotation : 0,
vRot: existing ? existing.vRot : 0,
};
});
}

setupPhysicsState();
window.addEventListener('resize', setupPhysicsState, { passive: true });

/**
* Main Physics Simulation Step (runs via requestAnimationFrame)
*/
function physicsStep() {
const canvasRect = heroCanvas.getBoundingClientRect();
const canvasWidth = canvasRect.width;
const canvasHeight = canvasRect.height;

// Adapt interaction radius dynamically for smaller screen sizes
const effectiveRadius = Math.min(
HERO_PHYSICS_CONFIG.interactionRadius,
Math.max(140, window.innerWidth * 0.28)
);

// Calculate critical damping coefficient for smooth, non-oscillating return
const springDamper = 2 * Math.sqrt(HERO_PHYSICS_CONFIG.returnStrength) * HERO_PHYSICS_CONFIG.springDampingRatio;
const springDamperRot = 2 * Math.sqrt(HERO_PHYSICS_CONFIG.returnStrengthRot) * HERO_PHYSICS_CONFIG.springDampingRatio;

let hasActiveMotion = false;

physicsItems.forEach((p) => {
// Current element center in viewport coordinates
const currentCenterX = canvasRect.left + p.baseLeft + p.x + p.width / 2;
const currentCenterY = canvasRect.top + p.baseTop + p.y + p.height / 2;

// 1. REPULSION FORCE (Direction away from cursor)
if (pointerActive) {
const dx = currentCenterX - pointerX; // Vector pointing AWAY from cursor
const dy = currentCenterY - pointerY;
const dist = Math.hypot(dx, dy);

if (dist < effectiveRadius) {
// Normalize direction vector
const nx = dist > 0.001 ? dx / dist : (Math.random() - 0.5);
const ny = dist > 0.001 ? dy / dist : (Math.random() - 0.5);

// Distance falloff curve (strongest near center, eases out to 0 at perimeter)
const proximityRatio = Math.max(0, 1 - dist / effectiveRadius);
const forceMagnitude = Math.pow(proximityRatio, 1.25) * HERO_PHYSICS_CONFIG.repulsionStrength * p.factor;

// Mouse speed boost (flicking cursor pushes items harder)
const boost = 1 + Math.min(2.5, pointerFlickSpeed * HERO_PHYSICS_CONFIG.cursorSpeedBoost);

p.vx += nx * forceMagnitude * boost;
p.vy += ny * forceMagnitude * boost;

// Angular impulse / torque (cross-product torque plus directional bias)
const torque = (nx * 0.7 - ny * 0.45) *
HERO_PHYSICS_CONFIG.angularImpulse *
Math.pow(proximityRatio, 1.1) *
p.rotFactor *
p.rotDir *
boost;

p.vRot += torque;
hasActiveMotion = true;
}
}

// 2. RESTORING SPRING-DAMPER FORCES (Pulls back to resting position)
const springForceX = -p.x * HERO_PHYSICS_CONFIG.returnStrength - p.vx * springDamper;
const springForceY = -p.y * HERO_PHYSICS_CONFIG.returnStrength - p.vy * springDamper;
p.vx += springForceX;
p.vy += springForceY;

// Rotational restoring force: settle to nearest multiple of 360° (0°, 360°, 720°, etc.)
const targetRot = Math.round(p.rotation / 360) * 360;
const rotDiff = p.rotation - targetRot;
const springTorque = -rotDiff * HERO_PHYSICS_CONFIG.returnStrengthRot - p.vRot * springDamperRot;
p.vRot += springTorque;

// 3. AIR DRAG & FRICTION DAMPING
p.vx *= HERO_PHYSICS_CONFIG.linearDamping;
p.vy *= HERO_PHYSICS_CONFIG.linearDamping;
p.vRot *= HERO_PHYSICS_CONFIG.angularDamping;

// 4. VELOCITY LIMITS (Prevent extreme speeds)
const currentSpeed = Math.hypot(p.vx, p.vy);
if (currentSpeed > HERO_PHYSICS_CONFIG.maxVelocity) {
p.vx = (p.vx / currentSpeed) * HERO_PHYSICS_CONFIG.maxVelocity;
p.vy = (p.vy / currentSpeed) * HERO_PHYSICS_CONFIG.maxVelocity;
}
p.vRot = Math.max(-HERO_PHYSICS_CONFIG.maxAngularVelocity, Math.min(HERO_PHYSICS_CONFIG.maxAngularVelocity, p.vRot));

// 5. POSITION & ROTATION INTEGRATION
p.x += p.vx;
p.y += p.vy;
p.rotation += p.vRot;

// 6. SOFT CANVAS BOUNDARY CONSTRAINT (Elastic bounce if reaching edge of hero section)
const currentLeft = p.baseLeft + p.x;
const currentTop = p.baseTop + p.y;

if (currentLeft < 0) {
p.x = -p.baseLeft;
p.vx = -p.vx * HERO_PHYSICS_CONFIG.boundaryElasticity;
} else if (currentLeft + p.width > canvasWidth) {
p.x = canvasWidth - p.width - p.baseLeft;
p.vx = -p.vx * HERO_PHYSICS_CONFIG.boundaryElasticity;
}

if (currentTop < 0) {
p.y = -p.baseTop;
p.vy = -p.vy * HERO_PHYSICS_CONFIG.boundaryElasticity;
} else if (currentTop + p.height > canvasHeight) {
p.y = canvasHeight - p.height - p.baseTop;
p.vy = -p.vy * HERO_PHYSICS_CONFIG.boundaryElasticity;
}

// Safety clamp on displacement
p.x = Math.max(-HERO_PHYSICS_CONFIG.maxDisplacement, Math.min(HERO_PHYSICS_CONFIG.maxDisplacement, p.x));
p.y = Math.max(-HERO_PHYSICS_CONFIG.maxDisplacement, Math.min(HERO_PHYSICS_CONFIG.maxDisplacement, p.y));

// 7. RENDER TO DOM (Hardware accelerated transforms)
p.item.style.setProperty('--shift-x', `${p.x.toFixed(2)}px`);
p.item.style.setProperty('--shift-y', `${p.y.toFixed(2)}px`);
p.item.style.setProperty('--shift-rot', `${p.rotation.toFixed(2)}deg`);

// Check if this item is still moving or displaced
const linearRestless = Math.hypot(p.vx, p.vy) > 0.04 || Math.hypot(p.x, p.y) > 0.12;
const angularRestless = Math.abs(p.vRot) > 0.03 || Math.abs(p.rotation - targetRot) > 0.12;
if (linearRestless || angularRestless) {
hasActiveMotion = true;
}
});

// Reset flick speed decay
pointerFlickSpeed *= 0.8;

// Continue loop if elements are moving or cursor is inside hero section
if (hasActiveMotion || pointerActive) {
rafId = requestAnimationFrame(physicsStep);
} else {
// Elements have fully settled -> snap exact resting state and pause loop (0% CPU idle)
physicsItems.forEach((p) => {
p.x = 0;
p.y = 0;
p.vx = 0;
p.vy = 0;
p.rotation = Math.round(p.rotation / 360) * 360;
p.vRot = 0;
p.item.style.setProperty('--shift-x', '0px');
p.item.style.setProperty('--shift-y', '0px');
p.item.style.setProperty('--shift-rot', `${p.rotation}deg`);
});
rafId = null;
}
}

function wakePhysicsLoop() {
if (!rafId) {
rafId = requestAnimationFrame(physicsStep);
}
}
window.wakePhysicsLoop = wakePhysicsLoop;

// Pointer Move Handler
function onPointerMove(e) {
pointerActive = true;
const clientX = e.clientX;
const clientY = e.clientY;

if (prevPointerX !== -9999) {
const pointerDeltaX = clientX - prevPointerX;
const pointerDeltaY = clientY - prevPointerY;
pointerFlickSpeed = Math.hypot(pointerDeltaX, pointerDeltaY);
}

prevPointerX = clientX;
prevPointerY = clientY;
pointerX = clientX;
pointerY = clientY;

wakePhysicsLoop();
}

function onPointerLeave() {
pointerActive = false;
prevPointerX = -9999;
prevPointerY = -9999;
pointerFlickSpeed = 0;
}

heroSection.addEventListener('pointermove', onPointerMove, { passive: true });
heroSection.addEventListener('pointerleave', onPointerLeave, { passive: true });

// Touch Drag Support (Finger acts as dynamic repulsion pointer)
heroSection.addEventListener('touchmove', (e) => {
if (e.touches.length > 0) {
pointerActive = true;
const touch = e.touches[0];
const clientX = touch.clientX;
const clientY = touch.clientY;

if (prevPointerX !== -9999) {
pointerFlickSpeed = Math.hypot(clientX - prevPointerX, clientY - prevPointerY);
}

prevPointerX = clientX;
prevPointerY = clientY;
pointerX = clientX;
pointerY = clientY;

wakePhysicsLoop();
}
}, { passive: true });

heroSection.addEventListener('touchend', onPointerLeave, { passive: true });
heroSection.addEventListener('touchcancel', onPointerLeave, { passive: true });

// Touch Tap / Click Impulse: Tapping an element gives it a playful physical kick and spin
physicsItems.forEach((p) => {
p.item.addEventListener('click', (e) => {
const canvasRect = heroCanvas.getBoundingClientRect();
const currentCenterX = canvasRect.left + p.baseLeft + p.x + p.width / 2;
const currentCenterY = canvasRect.top + p.baseTop + p.y + p.height / 2;

const clickX = e.clientX || (currentCenterX - 15);
const clickY = e.clientY || (currentCenterY - 15);

const dx = currentCenterX - clickX;
const dy = currentCenterY - clickY;
const dist = Math.hypot(dx, dy) || 1;
const nx = dx / dist;
const ny = dy / dist;

      p.vx += nx * HERO_PHYSICS_CONFIG.touchImpulse * p.factor;
      p.vy += ny * HERO_PHYSICS_CONFIG.touchImpulse * p.factor;
      p.vRot += p.rotDir * p.rotFactor * HERO_PHYSICS_CONFIG.touchAngularImpulse;

      wakePhysicsLoop();
    });
  });
}

/* ==========================================================================
   4. Physical Film Reel Project Archive & Editorial Showcase
   Structured Projects Data & Interactive Physics-Driven Reel Selector
   ========================================================================== */
const PROJECTS_DATA = [
  {
    id: 1,
    counter: "01 / 07",
    brandTag: "Jakarta Fair",
    title: "Jakarta Fair 2026",
    formattedTitle: 'Ayo kita ke Jakarta Fair',
    subtitle: "Ayo kita ke Jakarta Fair",
    dates: "19 Juni – 13 Juli 2026",
    location: "Arena JIExpo Kemayoran, Jakarta Pusat",
    category: "Branding & Visual Identity",
    year: "2026",
    role: "Lead Identity Designer & Illustrator",
    timeline: "19 Juni – 13 Juli 2026",
    shortDescription: "Perancangan ulang identitas visual Jakarta Fair 2026 untuk membangun citra acara yang lebih modern, dinamis, dan dekat dengan masyarakat.",
    fullDescription: "Perancangan ulang identitas visual Jakarta Fair 2026 untuk membangun citra acara yang lebih modern, dinamis, dan dekat dengan masyarakat. Identitas baru memadukan tipografi yang tegas, warna-warna cerah, serta elemen grafis yang terinspirasi dari suasana perayaan, hiburan, kuliner, dan keberagaman budaya Jakarta. Seluruh elemen dikembangkan menjadi sebuah sistem visual yang konsisten dan fleksibel untuk digunakan pada berbagai kebutuhan komunikasi dan lingkungan acara.",
    previewImage: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-THUMB.png",
    thumbImage: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-THUMB.png",
    gallery: [
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-THUMB.png", caption: "Jakarta Fair 2026 - Main Identity & Thumbnail" },
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-JKTFAIR-CARD1.png", caption: "Jakarta Fair 2026 - Invitation Card 1" },
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-JKTFAIR-CARD2.png", caption: "Jakarta Fair 2026 - Celebration Card 2" },
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-JKTFAIR-GATE.png", caption: "Jakarta Fair 2026 - Main Entrance Gate Visual System" },
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-JKTFAIR-HANGING-BANNER1.png", caption: "Jakarta Fair 2026 - Festival Hanging Banner 1" },
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-JKTFAIR-HANGING-BANNER2.png", caption: "Jakarta Fair 2026 - Festival Hanging Banner 2" },
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-JKTFAIR-SIGNAGE.png", caption: "Jakarta Fair 2026 - Event Signage System 1" },
      { url: "asset/image/PROJECTS/PROJECT-1/PROJECT-1-JKTFAIR-SIGNAGE2.png", caption: "Jakarta Fair 2026 - Event Signage System 2" }
    ],
    tools: ["Identitas Visual", "Perancangan Tipografi", "Sistem Grafis"],
    deliverables: ["Sistem Identitas Visual", "Logo & Logotype", "Elemen Grafis", "Signage Acara", "Media Promosi"],
    slug: "jakarta-fair",
    instagramCta: "SEE MORE FESTIVE DESIGNS ON MY IG ↗",
    recommendation: {
      eyebrow: "MORE VISUAL THINGS ↓",
      subtext: "A few other festive & visual projects from my scrapbook:",
      items: [
        { slug: "mayang-sari", title: "Mayang Sari", category: "Branding & Packaging" },
        { slug: "lael-personal-branding", title: "Lael — Personal Branding", category: "Visual Identity" },
        { slug: "child-art-therapy", title: "Child Art Therapy", category: "Editorial & Book Design" }
      ]
    }
  },
  {
    id: 2,
    counter: "02 / 07",
    brandTag: "Mayang Sari",
    title: "Mayang Sari",
    formattedTitle: 'Mayang Sari: Love Layer',
    subtitle: "Love at first layer",
    dates: "Kolaborasi DKV × Food Technology",
    location: "DKV × Food Technology, Jakarta",
    category: "Branding & Packaging Design",
    year: "2025",
    role: "Branding & Packaging Designer",
    timeline: "Kolaborasi DKV × Food Technology",
    shortDescription: "Perancangan identitas merek dan kemasan untuk Mayang Sari, produk Selendang Mayang instan yang mengangkat kuliner tradisional Betawi dengan pendekatan yang lebih modern dan praktis.",
    fullDescription: "Perancangan identitas merek dan kemasan untuk Mayang Sari, produk Selendang Mayang instan yang mengangkat kuliner tradisional Betawi dengan pendekatan yang lebih modern dan praktis. Identitas visual memadukan elemen heritage, ilustrasi yang playful, serta warna yang cerah untuk menciptakan karakter merek yang lively, contemporary, dan accessible.",
    previewImage: "asset/image/PROJECTS/PROJECT-2/PROJECT-2-THUMB.png",
    thumbImage: "asset/image/PROJECTS/PROJECT-2/PROJECT-2-THUMB.png",
    gallery: [
      { url: "asset/image/PROJECTS/PROJECT-2/PROJECT-2-THUMB.png", caption: "Mayang Sari - Main Brand Identity & Thumbnail" },
      { url: "asset/image/PROJECTS/PROJECT-2/PROJECT-2-PACKAGING-BRANDING-MAYANGSARI-1.png", caption: "Mayang Sari - Packaging & Brand Identity (Overview)" },
      { url: "asset/image/PROJECTS/PROJECT-2/PROJECT-2-PACKAGING-BRANDING-MAYANGSARI-2.png", caption: "Mayang Sari - Packaging & Brand Identity (Detail 1)" },
      { url: "asset/image/PROJECTS/PROJECT-2/PROJECT-2-PACKAGING-BRANDING-MAYANGSARI-3.png", caption: "Mayang Sari - Packaging & Brand Identity (Detail 2)" },
      { url: "asset/image/PROJECTS/PROJECT-2/PROJECT-2-PACKAGING-BRANDING-MAYANGSARI-4.png", caption: "Mayang Sari - Packaging & Brand Identity (Detail 3)" }
    ],
    tools: ["Branding", "Packaging Design", "Ilustrasi"],
    deliverables: ["Identitas Visual", "Kemasan Primer", "Kemasan Sekunder", "Promotion", "Ambience"],
    slug: "mayang-sari",
    instagramCta: "SEE PACKAGING PROCESS ON MY IG ↗",
    recommendation: {
      eyebrow: "MORE VISUAL THINGS ↓",
      subtext: "Like this one? Here are more playful identities & packaging:",
      items: [
        { slug: "shaak-ikan-hiu-makan-tomat", title: "SHAAK: Ikan Hiu Makan Tomat", category: "Product Brochure & Print" },
        { slug: "jakarta-fair", title: "Jakarta Fair", category: "Branding & Visual Identity" },
        { slug: "child-art-therapy", title: "Child Art Therapy", category: "Editorial & Book Design" }
      ]
    }
  },
  {
    id: 3,
    counter: "03 / 07",
    brandTag: "Personal Branding",
    title: "Lael — Personal Branding",
    formattedTitle: 'Lael: Personal Branding',
    subtitle: "Lael — Personal Branding",
    dates: "2025",
    location: "Studio Lael, Jakarta",
    category: "Personal Branding & Visual Identity",
    year: "2025",
    role: "Personal Identity Designer & Illustrator",
    timeline: "2025",
    shortDescription: "Personal branding yang dirancang untuk merepresentasikan identitas Lael sebagai pribadi yang terus bertumbuh, adaptif, kreatif, unik, dan positif.",
    fullDescription: "Personal branding yang dirancang untuk merepresentasikan identitas Lael sebagai pribadi yang terus bertumbuh, adaptif, kreatif, unik, dan positif. Sistem visual menggabungkan custom logotype, ilustrasi wajah, serta bunga mawar sebagai elemen utama yang merepresentasikan karakter personal dan nilai growth serta love. Penggunaan warna merah tua dan cream membangun identitas yang berani, hangat, playful, dan ekspresif.",
    previewImage: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-THUMB.png",
    thumbImage: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-THUMB.png",
    gallery: [
      { url: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-THUMB.png", caption: "Lael Personal Branding - Main Identity & Thumbnail" },
      { url: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-LOGOGRAM.png", caption: "Lael Personal Branding - Logogram Face & Rose Motif" },
      { url: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-LOGOTYPE.png", caption: "Lael Personal Branding - Custom Logotype System" },
      { url: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-MOCKUP-KEYCHAIN.png", caption: "Lael Personal Branding - Merchandising Keychain Mockup" },
      { url: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-VARIATION LOGOGRAM.png", caption: "Lael Personal Branding - Logogram Variations & Explorations" },
      { url: "asset/image/PROJECTS/PROJECT-3/PROJECT-3-AMBIENCE.png", caption: "Lael Personal Branding - Brand Ambience & Application" }
    ],
    tools: ["Branding & Visual Identity", "Logo Design", "Custom Typography", "Illustration"],
    deliverables: ["Face Logo Vase", "Custom Nail Design", "Name Card", "Custom Candy Wrapper", "Keychain", "Sticker"],
    slug: "lael-personal-branding",
    instagramCta: "FOLLOW MY CREATIVE JOURNEY ON IG ↗",
    recommendation: {
      eyebrow: "MORE VISUAL THINGS ↓",
      subtext: "Curious where this aesthetic comes from? Check out these works:",
      items: [
        { slug: "jakarta-fair", title: "Jakarta Fair", category: "Branding & Visual Identity" },
        { slug: "mayang-sari", title: "Mayang Sari", category: "Branding & Packaging" },
        { slug: "terbuang-dalam-waktu", title: "Terbuang Dalam Waktu", category: "Music Visualization" }
      ]
    }
  },
  {
    id: 4,
    counter: "04 / 07",
    brandTag: "Infografis",
    title: "Infografis Art Deco & Batik Indonesia",
    formattedTitle: 'Infografis: Art Deco & Batik',
    subtitle: "Eksplorasi Sejarah dan Budaya melalui Infografis",
    dates: "2025",
    location: "Studio Desain Grafis",
    category: "Infographic & Cultural Exploration",
    year: "2025",
    role: "Infographic Designer & Illustrator",
    timeline: "2025",
    shortDescription: "Perancangan infografis edukatif yang membahas Art Deco dan Batik Indonesia sebagai bentuk eksplorasi sejarah, karakteristik, dan nilai budaya.",
    fullDescription: "Perancangan infografis edukatif yang membahas Art Deco dan Batik Indonesia sebagai bentuk eksplorasi sejarah, karakteristik, dan nilai budaya. Informasi diterjemahkan melalui ilustrasi, tipografi, warna, serta elemen dekoratif yang disesuaikan dengan karakter masing-masing topik. Perancangan ini bertujuan menyampaikan informasi secara informatif, menarik, dan mudah dipahami melalui pendekatan visual yang kuat.",
    previewImage: "asset/image/PROJECTS/PROJECT-4/PROOJECT-4-THUMB.png",
    thumbImage: "asset/image/PROJECTS/PROJECT-4/PROOJECT-4-THUMB.png",
    gallery: [
      { url: "asset/image/PROJECTS/PROJECT-4/PROOJECT-4-THUMB.png", caption: "Infografis Art Deco & Batik - Main Thumbnail" },
      { url: "asset/image/PROJECTS/PROJECT-4/PROJECT-4-ART-DECO-LANDSCAPE.png", caption: "Infografis Art Deco - Landscape Layout" },
      { url: "asset/image/PROJECTS/PROJECT-4/PROJECT-4-ART-DECO-POTRAIT.png", caption: "Infografis Art Deco - Portrait Layout" },
      { url: "asset/image/PROJECTS/PROJECT-4/PROJECT-4-BATIK-LANDSCAPE.png", caption: "Infografis Batik Indonesia - Landscape Layout" },
      { url: "asset/image/PROJECTS/PROJECT-4/PROJECT-4-BATIK-POTRAIT.png", caption: "Infografis Batik Indonesia - Portrait Layout" }
    ],
    tools: ["Typography Design", "Illustration", "Infographic Design"],
    deliverables: ["Infografis Art Deco", "Infografis Batik Indonesia"],
    slug: "art-deco-batik-infographic",
    instagramCta: "SEE INFOGRAPHIC DETAILS ON MY IG ↗",
    recommendation: {
      eyebrow: "MORE VISUAL THINGS ↓",
      subtext: "More deep-dive research, grids, and cultural layouts:",
      items: [
        { slug: "child-art-therapy", title: "Child Art Therapy", category: "Editorial & Book Design" },
        { slug: "jakarta-fair", title: "Jakarta Fair", category: "Branding & Visual Identity" },
        { slug: "terbuang-dalam-waktu", title: "Terbuang Dalam Waktu", category: "Poster & Typography" }
      ]
    }
  },
  {
    id: 5,
    counter: "05 / 07",
    brandTag: "Sound to Image",
    title: "Terbuang Dalam Waktu",
    formattedTitle: 'Terbuang Dalam Waktu: Musik Karya',
    subtitle: "Visualisasi Musik ke Dalam Bentuk Visual",
    dates: "2025",
    location: "Soundtrack Film SORE: Istri dari Masa Depan",
    category: "Music Visualization & Poster Design",
    year: "2025",
    role: "Visual Artist & Typographer",
    timeline: "2025",
    shortDescription: "Poster visualisasi musik yang menginterpretasikan lagu 'Terbuang Dalam Waktu' oleh Barasuara melalui komposisi figur manusia dan tipografi ritmis.",
    fullDescription: "Karya ini merupakan poster visualisasi musik yang menginterpretasikan lagu “Terbuang Dalam Waktu“ oleh Barasuara, yang juga menjadi soundtrack film SORE: Istri dari Masa Depan. Perancangan bertujuan menerjemahkan suasana, makna, dan perjalanan emosional lagu ke dalam bentuk visual melalui komposisi figur manusia, aurora, titik-titik cahaya, serta tipografi yang mengikuti ritme musik. Pendekatan visual menggunakan warna monokromatik untuk menggambarkan kesan melankolis, reflektif, dan perjalanan waktu. Alur komposisi dari kiri bawah menuju kanan atas merepresentasikan perjalanan emosional dari keterikatan, kehilangan, hingga penerimaan.",
    previewImage: "asset/image/PROJECTS/PROJECT-5/PROJECT-5-THUMB.png",
    thumbImage: "asset/image/PROJECTS/PROJECT-5/PROJECT-5-THUMB.png",
    gallery: [
      { url: "asset/image/PROJECTS/PROJECT-5/PROJECT-5-THUMB.png", caption: "Terbuang Dalam Waktu - Main Thumbnail" },
      { url: "asset/image/PROJECTS/PROJECT-5/PROJECT-5-POSTER-SOUND-TO-IMAGE.png", caption: "Poster Visualisasi Musik - Terbuang Dalam Waktu (Barasuara)" }
    ],
    tools: ["Visualisasi Musik", "Tipografi", "Komposisi Visual"],
    deliverables: ["Poster Visualisasi Musik"],
    slug: "terbuang-dalam-waktu",
    instagramCta: "DISCOVER MORE ART POSTERS ON MY IG ↗",
    recommendation: {
      eyebrow: "MORE VISUAL THINGS ↓",
      subtext: "More expressive typographic and conceptual works:",
      items: [
        { slug: "art-deco-batik-infographic", title: "Infografis Art Deco & Batik", category: "Cultural Infographic" },
        { slug: "child-art-therapy", title: "Child Art Therapy", category: "Editorial & Book Design" },
        { slug: "lael-personal-branding", title: "Lael — Personal Branding", category: "Visual Identity" }
      ]
    }
  },
  {
    id: 6,
    counter: "06 / 07",
    brandTag: "Child Art Therapy",
    title: "CHILD ART THERAPY",
    formattedTitle: 'Child Art: Therapy Book',
    subtitle: "A visual journey through childhood, creativity, and emotional expression",
    dates: "2025",
    location: "Editorial & Book Design Studio",
    category: "Editorial & Book Design",
    year: "2025",
    role: "Editorial Designer & Book Designer",
    timeline: "2025",
    shortDescription: "Proyek desain editorial berupa buku informatif yang membahas peran seni dalam mendukung perkembangan emosional, sosial, dan ekspresif anak.",
    fullDescription: "Child Art Therapy merupakan proyek desain editorial berupa buku informatif yang membahas peran seni dalam mendukung perkembangan emosional, sosial, dan ekspresif anak. Desain buku menggabungkan pendekatan editorial yang terstruktur dengan visual yang playful untuk menciptakan pengalaman membaca yang hangat, inklusif, dan dekat dengan dunia anak. Keseluruhan visual menggunakan pendekatan yang lembut dan child-friendly melalui warna cream dan olive, ilustrasi bergaya gambar anak, bentuk organik, serta elemen visual yang menyerupai aktivitas kreatif anak. Pendekatan tersebut memperkuat tujuan buku untuk menghadirkan pengalaman membaca yang aman, hangat, kreatif, dan penuh empati.",
    previewImage: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-THUMB.png",
    thumbImage: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-THUMB.png",
    gallery: [
      { url: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-THUMB.png", caption: "Child Art Therapy - Main Cover & Thumbnail" },
      { url: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-BOOK-CAT-COVERBOOK.png", caption: "Child Art Therapy - Book Cover Spread" },
      { url: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-BOOK-CAT-PAGE-1.png", caption: "Child Art Therapy - Editorial Layout Page 1" },
      { url: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-BOOK-CAT-PAGE-2.png", caption: "Child Art Therapy - Editorial Layout Page 2" },
      { url: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-BOOK-CAT-PAGE-3.png", caption: "Child Art Therapy - Editorial Layout Page 3" },
      { url: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-BOOK-CAT-PAGE-4.png", caption: "Child Art Therapy - Editorial Layout Page 4" },
      { url: "asset/image/PROJECTS/PROJECT-6/PROJECT-6-BOOK-CAT-PAGE-5.png.png", caption: "Child Art Therapy - Editorial Layout Page 5" }
    ],
    tools: ["Editorial Design", "Book Design", "Typography", "Grid System", "Illustration", "Visual Composition"],
    deliverables: ["Book Cover", "Editorial Layout"],
    slug: "child-art-therapy",
    instagramCta: "PEEK BOOK PAGES ON MY IG ↗",
    recommendation: {
      eyebrow: "MORE VISUAL THINGS ↓",
      subtext: "More publications, book spreads & printed matter:",
      items: [
        { slug: "shaak-ikan-hiu-makan-tomat", title: "SHAAK: Ikan Hiu Makan Tomat", category: "Product Brochure & Print" },
        { slug: "mayang-sari", title: "Mayang Sari", category: "Branding & Packaging" },
        { slug: "art-deco-batik-infographic", title: "Infografis Art Deco & Batik", category: "Cultural Infographic" }
      ]
    }
  },
  {
    id: 7,
    counter: "07 / 07",
    brandTag: "SHAAK",
    title: "SHAAK",
    formattedTitle: 'SHAAK: Ikan Hiu Makan Tomat',
    subtitle: "Ikan Hiu Makan Tomat — Product Brochure Design Layout",
    dates: "2025",
    location: "SHAAK Merchandise Brand, Jakarta",
    category: "Product Brochure & Print Design",
    year: "2025",
    role: "Layout & Brosur Designer",
    timeline: "2025",
    shortDescription: "Perancangan brosur produk untuk SHAAK, brand merchandise dengan konsep playful (T-shirt, bucket hat, tumbler) melalui visual ceria bertema 'Ikan Hiu Makan Tomat'.",
    fullDescription: "Proyek ini merupakan perancangan brosur produk untuk SHAAK, sebuah brand merchandise dengan konsep playful yang menjual T-shirt, bucket hat, dan tumbler. Brosur dirancang untuk menampilkan produk sekaligus memperkuat karakter brand melalui visual yang ceria, ekspresif, dan youthful. Identitas “Ikan Hiu Makan Tomat” diterjemahkan melalui kombinasi warna-warna cerah, bentuk geometris, ilustrasi karakter, serta tipografi bergaya handwritten yang memberikan kesan fun dan approachable. Tata letak dibuat dinamis dengan elemen visual yang menyerupai potongan kertas dan stiker sehingga brosur terasa seperti media promosi yang interaktif dan sesuai dengan karakter target audiens.",
    previewImage: "asset/image/PROJECTS/PROJECT-7/PROJECT-7-THUMB.png",
    thumbImage: "asset/image/PROJECTS/PROJECT-7/PROJECT-7-THUMB.png",
    gallery: [
      { url: "asset/image/PROJECTS/PROJECT-7/PROJECT-7-THUMB.png", caption: "SHAAK Product Brochure - Main Thumbnail" },
      { url: "asset/image/PROJECTS/PROJECT-7/PROJECT-7-BROSUR-SHAAK-COVER.png", caption: "SHAAK Product Brochure - Cover Spread" },
      { url: "asset/image/PROJECTS/PROJECT-7/PROJECT-7-BROSUR-SHAAK-ISI.png", caption: "SHAAK Product Brochure - Interior Content Spread" }
    ],
    tools: ["Layout Design", "Typography", "Illustration", "Product Presentation", "Print Design"],
    deliverables: ["Product Brochure", "Product Catalogue"],
    slug: "shaak-ikan-hiu-makan-tomat",
    instagramCta: "SEE MORE PLAYFUL MERCH ON MY IG ↗",
    recommendation: {
      eyebrow: "MORE VISUAL THINGS ↓",
      subtext: "LIKE THIS ONE? Maybe you'll like Mayang Sari too →",
      items: [
        { slug: "mayang-sari", title: "Mayang Sari", category: "Branding & Packaging" },
        { slug: "child-art-therapy", title: "Child Art Therapy", category: "Editorial & Book Design" },
        { slug: "jakarta-fair", title: "Jakarta Fair", category: "Branding & Visual Identity" }
      ]
    }
  }
];

/**
 * Initializes the full Physical Film Reel Project Archive interaction system:
 * - Circular 7-slot Film Reel with drag & snap physics
 * - Radial View-Master slots & authentic sprocket graphics
 * - Preview panel with terracotta backing and ^ / v chevrons
 * - Expanded detail modal with gallery thumbnail switching
 * - Mobile swipeable film strip
 * - Synchronized state machine across all views
 */
function initProjectSection() {
  const projectSection = document.getElementById('project');
  const reelWheel = document.getElementById('film-reel-wheel');
  const slotsWrap = document.getElementById('reel-slots-wrap');
  const teethGroup = document.getElementById('reel-gear-teeth');
  const mobileTrack = document.getElementById('mobile-film-strip-track');
  const mobileCounter = document.getElementById('mobile-strip-counter');

  // Preview panel elements
  const terracottaPanel = document.getElementById('terracotta-panel');
  const previewCard = document.getElementById('project-preview-card');
  const previewGrid = previewCard ? previewCard.querySelector('.preview-card-grid') : null;
  const previewBrandTag = document.getElementById('preview-brand-tag');
  const previewCounterTag = document.getElementById('preview-counter-tag');
  const previewTitle = document.getElementById('preview-title');
  const previewDates = document.getElementById('preview-dates');
  const previewLocation = document.getElementById('preview-location');
  const previewArtworkImg = document.getElementById('preview-artwork-image');
  const previewDescriptionBody = document.getElementById('preview-description-body');
  const previewMetaDetails = document.getElementById('preview-meta-details');
  const btnPrev = document.getElementById('panel-btn-prev');
  const btnNext = document.getElementById('panel-btn-next');

  // Preload preview images in background so mid-transition swaps are flicker-free
  PROJECTS_DATA.forEach((p) => {
    if (p && p.previewImage) {
      const preloadImg = new Image();
      preloadImg.src = p.previewImage;
    }
  });

  /**
   * Renders existing project metadata dynamically in the right column of the preview card.
   * Only renders fields that actually exist and have values on the project object.
   */
  function renderPreviewMetaDetails(proj) {
    if (!previewMetaDetails || !proj) return;
    previewMetaDetails.innerHTML = '';

    function createMetaItem(label, value, extraClass = '') {
      const item = document.createElement('div');
      item.className = extraClass ? `preview-meta-item ${extraClass}` : 'preview-meta-item';
      const labelEl = document.createElement('span');
      labelEl.className = 'preview-meta-label';
      labelEl.textContent = label;
      const valEl = document.createElement('span');
      valEl.className = 'preview-meta-value';
      valEl.textContent = value;
      item.appendChild(labelEl);
      item.appendChild(valEl);
      return item;
    }

    const hasCategory = typeof proj.category === 'string' && proj.category.trim().length > 0;
    const hasYear = typeof proj.year === 'string' && proj.year.trim().length > 0;
    if (hasCategory || hasYear) {
      if (hasCategory && hasYear) {
        const splitRow = document.createElement('div');
        splitRow.className = 'preview-meta-row preview-meta-row--split';
        splitRow.appendChild(createMetaItem('CATEGORY', proj.category.trim()));
        splitRow.appendChild(createMetaItem('YEAR', proj.year.trim(), 'preview-meta-item--year'));
        previewMetaDetails.appendChild(splitRow);
      } else if (hasCategory) {
        previewMetaDetails.appendChild(createMetaItem('CATEGORY', proj.category.trim()));
      } else if (hasYear) {
        previewMetaDetails.appendChild(createMetaItem('YEAR', proj.year.trim()));
      }
    }

    if (typeof proj.role === 'string' && proj.role.trim().length > 0) {
      previewMetaDetails.appendChild(createMetaItem('ROLE', proj.role.trim()));
    }

    if (Array.isArray(proj.tools) && proj.tools.length > 0) {
      const cleaned = proj.tools.map((t) => String(t).trim()).filter(Boolean);
      if (cleaned.length > 0) {
        previewMetaDetails.appendChild(createMetaItem('DISCIPLINES', cleaned.join(' · ')));
      }
    }

    if (Array.isArray(proj.deliverables) && proj.deliverables.length > 0) {
      const cleaned = proj.deliverables.map((d) => String(d).trim()).filter(Boolean);
      if (cleaned.length > 0) {
        previewMetaDetails.appendChild(createMetaItem('DELIVERABLES', cleaned.join(' · ')));
      }
    }

    previewMetaDetails.style.display = previewMetaDetails.childElementCount > 0 ? 'flex' : 'none';
  }

  // Modal elements
  const modalBackdrop = document.getElementById('project-modal');
  const modalDialog = document.getElementById('project-modal-dialog');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalCounter = document.getElementById('modal-counter');
  const modalCategory = document.getElementById('modal-category');
  const modalYear = document.getElementById('modal-year');
  const modalActiveImg = document.getElementById('modal-active-image');
  const modalCaption = document.getElementById('modal-image-caption');
  const modalThumbTrack = document.getElementById('modal-thumbnails-track');
  const modalTitle = document.getElementById('modal-project-title');
  const modalSubtitle = document.getElementById('modal-project-subtitle');
  const modalFullDesc = document.getElementById('modal-full-description');
  const modalToolsContainer = document.getElementById('modal-tools-container');
  const modalDeliverablesContainer = document.getElementById('modal-deliverables-container');
  const modalBtnPrev = document.getElementById('modal-nav-prev');
  const modalBtnNext = document.getElementById('modal-nav-next');
  const modalImgPrev = document.getElementById('modal-img-arrow-prev');
  const modalImgNext = document.getElementById('modal-img-arrow-next');

  let activeGalleryIndex = 0;

  if (!projectSection || !reelWheel) return;

  const TOTAL_PROJECTS = 7;
  const STEP_ANGLE = 360 / TOTAL_PROJECTS; // ~51.42857°
  const REEL_RADIUS = 286; // px distance from center to slot center

  let activeIndex = 0;
  let cumulativeRotation = 0; // Degrees
  let isDragging = false;
  let startPointerAngle = 0;
  let startWheelRotation = 0;
  let hasMoved = false;
  let activePointerId = null;

  /* --------------------------------------------------------------------------
     1. Build View-Master Perimeter Gear Teeth & Sprocket Windows (SVG)
     -------------------------------------------------------------------------- */
  if (teethGroup) {
    const TOTAL_TEETH = 21; // 3 teeth per project slot
    const toothStep = 360 / TOTAL_TEETH;
    let teethSvgHtml = '';

    for (let i = 0; i < TOTAL_TEETH; i++) {
      const angleDeg = i * toothStep;
      const angleRad = (angleDeg * Math.PI) / 180;
      const rInner = 416;
      const rOuter = 434;

      // Outer tooth tab
      teethSvgHtml += `
        <g transform="rotate(${angleDeg} 440 440)">
          <!-- White sprocket backing tab -->
          <rect x="428" y="6" width="24" height="20" rx="3" fill="#ffffff" stroke="#c2baaa" stroke-width="1.5" />
          <!-- Rectangular sprocket punch hole -->
          <rect x="432" y="10" width="16" height="12" rx="2" fill="#20251b" />
          <!-- Small radial guide dot -->
          <circle cx="440" cy="46" r="3.5" fill="#587445" />
        </g>
      `;
    }
    teethGroup.innerHTML = teethSvgHtml;
  }

  /* --------------------------------------------------------------------------
     2. Build 7 Film Reel Slots (Desktop)
     -------------------------------------------------------------------------- */
  let animFrameId = null;

  /**
   * Updates the rotation of the reel wheel and keeps all 7 project labels
   * positioned directly BELOW their thumbnail frames in screen space and upright.
   */
  function updateWheelAndLabels(rotationDeg) {
    reelWheel.style.transform = `rotate(${rotationDeg}deg)`;

    const allLabels = slotsWrap ? slotsWrap.querySelectorAll('.reel-slot-label') : [];
    allLabels.forEach((label) => {
      const idx = parseInt(label.getAttribute('data-slot-index'), 10);
      if (isNaN(idx)) return;

      const baseAngle = idx * STEP_ANGLE;
      const alphaDeg = rotationDeg + baseAngle;
      const alphaRad = (alphaDeg * Math.PI) / 180;

      // Vertical extent (half-height in screen coordinates) of the rotated thumbnail frame (122x92)
      const hScreen = 61 * Math.abs(Math.cos(alphaRad)) + 46 * Math.abs(Math.sin(alphaRad));
      // Consistent distance from slot center to label center (provides ~8px clean gap from frame bottom to label top)
      const dist = hScreen + 22;

      // Net angle of slot element relative to screen
      const totalSlotDeg = rotationDeg + baseAngle + 90;
      const totalSlotRad = (totalSlotDeg * Math.PI) / 180;

      // Local displacement in slot coordinate frame so that screen displacement is (0, +dist)
      const dx = dist * Math.sin(totalSlotRad);
      const dy = dist * Math.cos(totalSlotRad);
      // Counter-rotate so text remains upright (0deg relative to viewport)
      const counterRot = -totalSlotDeg;

      label.style.transform = `translate(-50%, -50%) translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${counterRot.toFixed(2)}deg)`;
    });
  }

  /**
   * Smoothly animates the reel wheel and all attached upright labels to the target rotation
   * using requestAnimationFrame with a physical ease-out cubic curve.
   */
  function animateWheelTo(targetRotation, duration = 380) {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }

    const startRot = cumulativeRotation;
    const deltaRot = targetRotation - startRot;

    if (Math.abs(deltaRot) < 0.05 || duration <= 0) {
      cumulativeRotation = targetRotation;
      updateWheelAndLabels(cumulativeRotation);
      return;
    }

    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Smooth ease-out cubic curve matching View-Master physical snap
      const ease = 1 - Math.pow(1 - progress, 3);
      const currentRot = startRot + deltaRot * ease;

      updateWheelAndLabels(currentRot);

      if (progress < 1) {
        animFrameId = requestAnimationFrame(step);
      } else {
        cumulativeRotation = targetRotation;
        updateWheelAndLabels(targetRotation);
        animFrameId = null;
      }
    }

    animFrameId = requestAnimationFrame(step);
  }

  if (slotsWrap) {
    let slotsHtml = '';
    PROJECTS_DATA.forEach((proj, idx) => {
      const baseAngle = idx * STEP_ANGLE;
      const isSelected = idx === activeIndex ? 'is-selected' : '';

      slotsHtml += `
        <div class="reel-slot ${isSelected}" 
             data-index="${idx}" 
             id="reel-slot-${idx}"
             role="button"
             tabindex="0"
             aria-label="Select Project ${idx + 1}: ${proj.title}"
             style="transform: rotate(${baseAngle}deg) translate(${REEL_RADIUS}px) rotate(90deg);"
             title="Project ${idx + 1}: ${proj.title}">
          
          <!-- Outer Bevel Frame -->
          <div class="reel-slot-frame">
            <div class="reel-slot-inner">
              <img src="${proj.thumbImage || proj.previewImage}" alt="${proj.title} thumbnail" class="reel-slot-img" />
            </div>
          </div>

          <!-- Space Mono Project Label directly below thumbnail frame -->
          <div class="reel-slot-label" data-slot-index="${idx}" id="reel-slot-label-${idx}">
            <span class="reel-slot-label-num">${idx + 1}</span>
            <span class="reel-slot-label-text">Project ${idx + 1}</span>
          </div>

        </div>
      `;
    });
    slotsWrap.innerHTML = slotsHtml;
    // Position all 7 labels immediately directly below their thumbnail frames
    updateWheelAndLabels(cumulativeRotation);
  }

  // Hydrate initial active project's metadata panel from existing PROJECTS_DATA
  if (PROJECTS_DATA[activeIndex]) {
    renderPreviewMetaDetails(PROJECTS_DATA[activeIndex]);
  }

  /* --------------------------------------------------------------------------
     3. Build 7 Mobile Film Cards (< 992px)
     -------------------------------------------------------------------------- */
  if (mobileTrack) {
    let mobileHtml = '';
    PROJECTS_DATA.forEach((proj, idx) => {
      const isSelected = idx === activeIndex ? 'is-selected' : '';
      mobileHtml += `
        <div class="mobile-strip-card ${isSelected}" 
             data-index="${idx}" 
             id="mobile-card-${idx}"
             role="tab"
             aria-selected="${idx === activeIndex ? 'true' : 'false'}"
             tabindex="0"
             title="${proj.title}">
          <img src="${proj.thumbImage || proj.previewImage}" alt="${proj.title}" class="mobile-strip-card-img" />
          <span class="mobile-strip-card-badge">${proj.counter}</span>
        </div>
      `;
    });
    mobileTrack.innerHTML = mobileHtml;
  }

  /* --------------------------------------------------------------------------
     4. Synchronized Active Project Updater & Unified Composition Transition
     -------------------------------------------------------------------------- */
  const prefersReducedProjectMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let previewTransitionToken = 0;
  let previewExitTimer = null;
  let previewSettleTimer = null;
  let previewEnterRaf = null;
  let hasHydratedPreviewOnce = false;

  const PANEL_TRANSITION_CLASSES = [
    'is-exit-next',
    'is-enter-next',
    'is-exit-prev',
    'is-enter-prev'
  ];

  function clearPendingPreviewTransition() {
    if (previewExitTimer) {
      clearTimeout(previewExitTimer);
      previewExitTimer = null;
    }
    if (previewSettleTimer) {
      clearTimeout(previewSettleTimer);
      previewSettleTimer = null;
    }
    if (previewEnterRaf) {
      cancelAnimationFrame(previewEnterRaf);
      previewEnterRaf = null;
    }
  }

  function applyProjectPreviewContent(proj) {
    if (!proj) return;
    if (previewBrandTag) previewBrandTag.textContent = proj.brandTag;
    if (previewCounterTag) previewCounterTag.textContent = proj.counter;
    if (previewTitle) previewTitle.innerHTML = proj.formattedTitle;
    if (previewDates) previewDates.textContent = proj.dates;
    if (previewLocation) previewLocation.textContent = proj.location;
    if (previewArtworkImg) {
      previewArtworkImg.src = proj.previewImage;
      previewArtworkImg.alt = proj.previewAlt || `${proj.title} Artwork`;
    }
    const previewCtaLink = document.getElementById('preview-cta-link');
    if (previewCtaLink) {
      previewCtaLink.href = `projects/${proj.slug}/`;
      previewCtaLink.setAttribute('aria-label', `Explore case study of ${proj.title}`);
    }
    if (previewDescriptionBody) previewDescriptionBody.textContent = proj.shortDescription;
    renderPreviewMetaDetails(proj);
  }

  function transitionProjectComposition(proj, direction) {
    clearPendingPreviewTransition();
    const token = ++previewTransitionToken;

    if (!terracottaPanel || prefersReducedProjectMotion || !direction) {
      if (terracottaPanel) {
        terracottaPanel.classList.remove(...PANEL_TRANSITION_CLASSES);
      }
      applyProjectPreviewContent(proj);
      return;
    }

    const isNext = direction >= 0;
    const exitClass = isNext ? 'is-exit-next' : 'is-exit-prev';
    const enterClass = isNext ? 'is-enter-next' : 'is-enter-prev';

    // Phase 1 (240ms): Slide entire composition (coral backing + red-framed white card + content) smoothly out
    terracottaPanel.classList.remove(...PANEL_TRANSITION_CLASSES);
    void terracottaPanel.offsetWidth;
    terracottaPanel.classList.add(exitClass);

    previewExitTimer = setTimeout(() => {
      if (token !== previewTransitionToken) return;
      previewExitTimer = null;

      // Midpoint swap while opacity is 0: atomically update all project data, then launch Phase 2 enter keyframe
      terracottaPanel.classList.remove(...PANEL_TRANSITION_CLASSES);
      applyProjectPreviewContent(proj);
      void terracottaPanel.offsetWidth;
      terracottaPanel.classList.add(enterClass);

      // Phase 2 cleanup (390ms): resting state matches 100% keyframe seamlessly
      previewSettleTimer = setTimeout(() => {
        if (token !== previewTransitionToken) return;
        previewSettleTimer = null;
        terracottaPanel.classList.remove(...PANEL_TRANSITION_CLASSES);
      }, 390);
    }, 240);
  }

  function setActiveProject(newIndex, animateReel = true, explicitDirection = null) {
    // Wrap to 0..6
    newIndex = ((newIndex % TOTAL_PROJECTS) + TOTAL_PROJECTS) % TOTAL_PROJECTS;

    const isSameIndex = newIndex === activeIndex;
    if (isSameIndex && hasHydratedPreviewOnce && !animateReel) return;

    const prevIndex = activeIndex;
    activeIndex = newIndex;
    const proj = PROJECTS_DATA[activeIndex];

    // Compute shortest angular distance for smooth wheel rotation & default transition direction
    let diff = (newIndex - prevIndex) % TOTAL_PROJECTS;
    if (diff > 3.5) diff -= TOTAL_PROJECTS;
    if (diff < -3.5) diff += TOTAL_PROJECTS;

    if (animateReel && !isSameIndex) {
      const targetRotation = cumulativeRotation - diff * STEP_ANGLE;
      animateWheelTo(targetRotation, 540);
    } else {
      updateWheelAndLabels(cumulativeRotation);
    }

    // Update active class on desktop reel slots
    const allSlots = slotsWrap ? slotsWrap.querySelectorAll('.reel-slot') : [];
    allSlots.forEach((slot, idx) => {
      const isCurr = idx === activeIndex;
      slot.classList.toggle('is-selected', isCurr);
      slot.setAttribute('aria-selected', isCurr ? 'true' : 'false');
    });

    // Update active class on mobile film strip
    const allMobileCards = mobileTrack ? mobileTrack.querySelectorAll('.mobile-strip-card') : [];
    allMobileCards.forEach((card, idx) => {
      const isCurr = idx === activeIndex;
      card.classList.toggle('is-selected', isCurr);
      card.setAttribute('aria-selected', isCurr ? 'true' : 'false');
      if (isCurr && hasHydratedPreviewOnce) {
        card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    if (mobileCounter) {
      mobileCounter.textContent = proj.counter;
    }

    // Transition the entire right composition (coral frame + white card + all content) as ONE unit
    if (previewGrid) {
      let transitionDir = 0;
      if (hasHydratedPreviewOnce && !isSameIndex) {
        if (explicitDirection === 1 || explicitDirection === -1) {
          transitionDir = explicitDirection;
        } else {
          transitionDir = diff >= 0 ? 1 : -1;
        }
      }
      transitionProjectComposition(proj, transitionDir);
    }

    hasHydratedPreviewOnce = true;

    // If modal is open, refresh modal contents too
    if (modalBackdrop && modalBackdrop.classList.contains('is-open')) {
      populateModal(proj);
    }
  }

  /* --------------------------------------------------------------------------
     5. Circular Film Reel Drag & Rotation Physics
     -------------------------------------------------------------------------- */
  function onPointerDown(e) {
    if (e.button && e.button !== 0) return; // Only primary button

    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }

    isDragging = true;
    hasMoved = false;
    activePointerId = e.pointerId;

    try {
      reelWheel.setPointerCapture(activePointerId);
    } catch (err) {}

    reelWheel.classList.add('is-dragging');

    const rect = reelWheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    startPointerAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    startWheelRotation = cumulativeRotation;
  }

  function onPointerMove(e) {
    if (!isDragging) return;

    const rect = reelWheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const currentPointerAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    let delta = currentPointerAngle - startPointerAngle;

    // Handle wrapping around 180°/-180°
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;

    if (Math.abs(delta) > 2) {
      hasMoved = true;
    }

    const liveRotation = startWheelRotation + delta;
    cumulativeRotation = liveRotation;
    updateWheelAndLabels(liveRotation);
  }

  function onPointerUp(e) {
    if (!isDragging) return;
    isDragging = false;
    reelWheel.classList.remove('is-dragging');

    if (activePointerId !== null) {
      try {
        reelWheel.releasePointerCapture(activePointerId);
      } catch (err) {}
      activePointerId = null;
    }

    if (!hasMoved) {
      // Just a click, let the slot click handler do its work
      return;
    }

    // Determine current angle and snap to closest slot
    const snapSlotRaw = Math.round(-cumulativeRotation / STEP_ANGLE);
    const snappedTarget = ((snapSlotRaw % TOTAL_PROJECTS) + TOTAL_PROJECTS) % TOTAL_PROJECTS;

    const targetRotation = -snapSlotRaw * STEP_ANGLE;
    animateWheelTo(targetRotation, 300);
    setActiveProject(snappedTarget, false);
  }

  reelWheel.addEventListener('pointerdown', onPointerDown);
  reelWheel.addEventListener('pointermove', onPointerMove);
  reelWheel.addEventListener('pointerup', onPointerUp);
  reelWheel.addEventListener('pointercancel', onPointerUp);

  // Direct click on desktop slots
  if (slotsWrap) {
    slotsWrap.addEventListener('click', (e) => {
      const slotEl = e.target.closest('.reel-slot');
      if (!slotEl) return;
      if (hasMoved) return; // Prevent selection if user was dragging

      const targetIdx = parseInt(slotEl.getAttribute('data-index'), 10);
      if (!isNaN(targetIdx)) {
        setActiveProject(targetIdx, true);
      }
    });

    // Keyboard support on slots
    slotsWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const slotEl = e.target.closest('.reel-slot');
        if (slotEl) {
          e.preventDefault();
          const targetIdx = parseInt(slotEl.getAttribute('data-index'), 10);
          if (!isNaN(targetIdx)) setActiveProject(targetIdx, true);
        }
      }
    });
  }

  // Direct click on mobile strip cards
  if (mobileTrack) {
    mobileTrack.addEventListener('click', (e) => {
      const cardEl = e.target.closest('.mobile-strip-card');
      if (!cardEl) return;
      const targetIdx = parseInt(cardEl.getAttribute('data-index'), 10);
      if (!isNaN(targetIdx)) {
        setActiveProject(targetIdx, true);
      }
    });

    mobileTrack.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const cardEl = e.target.closest('.mobile-strip-card');
        if (cardEl) {
          e.preventDefault();
          const targetIdx = parseInt(cardEl.getAttribute('data-index'), 10);
          if (!isNaN(targetIdx)) setActiveProject(targetIdx, true);
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     6. Navigation Arrow Buttons on Terracotta Panel
     -------------------------------------------------------------------------- */
  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      setActiveProject(activeIndex - 1, true, -1);
    });
  }

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      setActiveProject(activeIndex + 1, true, 1);
    });
  }

  /* --------------------------------------------------------------------------
     7. Project Detail Expanded Modal Dialog
     -------------------------------------------------------------------------- */
  function setGalleryImage(targetIdx) {
    const proj = PROJECTS_DATA[activeIndex];
    const gallery = proj && proj.gallery && proj.gallery.length > 0
      ? proj.gallery
      : [{ url: proj ? proj.previewImage : '', caption: proj ? proj.title : '' }];

    // Constrain within current project's gallery
    const clampedIdx = Math.max(0, Math.min(targetIdx, gallery.length - 1));
    activeGalleryIndex = clampedIdx;
    const chosen = gallery[activeGalleryIndex];

    if (modalActiveImg && chosen) {
      modalActiveImg.style.opacity = '0.35';
      modalActiveImg.style.transform = 'scale(0.98)';
      setTimeout(() => {
        modalActiveImg.src = chosen.url;
        modalActiveImg.alt = chosen.alt || chosen.caption || proj.title;
        if (modalCaption) {
          modalCaption.textContent = chosen.caption || proj.title;
        }
        modalActiveImg.style.opacity = '1';
        modalActiveImg.style.transform = 'scale(1)';
      }, 90);
    }

    // Update Counter to: CURRENT IMAGE / TOTAL IMAGES IN CURRENT PROJECT (e.g. 01 / 08)
    if (modalCounter) {
      modalCounter.textContent = `${String(activeGalleryIndex + 1).padStart(2, '0')} / ${String(gallery.length).padStart(2, '0')}`;
    }

    // Update active thumbnail in track
    if (modalThumbTrack) {
      const allThumbBtns = modalThumbTrack.querySelectorAll('.modal-thumb-btn');
      allThumbBtns.forEach((b, idx) => {
        const isAct = idx === activeGalleryIndex;
        b.classList.toggle('is-active', isAct);
        b.setAttribute('aria-selected', isAct ? 'true' : 'false');
        if (isAct) {
          b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    }

    // Update disabled state for on-image Previous and Next arrows (Level 2: Never leave current project)
    const isAtStart = activeGalleryIndex <= 0;
    const isAtEnd = activeGalleryIndex >= gallery.length - 1;

    if (modalImgPrev) {
      modalImgPrev.disabled = isAtStart;
      modalImgPrev.classList.toggle('is-disabled', isAtStart);
    }

    if (modalImgNext) {
      modalImgNext.disabled = isAtEnd;
      modalImgNext.classList.toggle('is-disabled', isAtEnd);
    }
  }

  function populateModal(proj) {
    if (modalCategory) modalCategory.textContent = proj.category;
    if (modalYear) modalYear.textContent = proj.year;
    if (modalTitle) modalTitle.textContent = proj.title;
    if (modalSubtitle) modalSubtitle.textContent = proj.subtitle;
    if (modalFullDesc) modalFullDesc.textContent = proj.fullDescription;

    // Populate gallery items
    const gallery = proj.gallery && proj.gallery.length > 0
      ? proj.gallery
      : [{ url: proj.previewImage, caption: proj.title }];

    // Populate bottom thumbnails
    if (modalThumbTrack) {
      let thumbsHtml = '';
      gallery.forEach((gItem, gIdx) => {
        const isActive = gIdx === 0 ? 'is-active' : '';
        thumbsHtml += `
          <button type="button" class="modal-thumb-btn ${isActive}" 
                  data-gallery-idx="${gIdx}" 
                  aria-label="View image ${gIdx + 1} of ${gallery.length}"
                  title="${gItem.caption || proj.title}">
            <img src="${gItem.url}" alt="${gItem.alt || gItem.caption || ''}" loading="lazy" />
          </button>
        `;
      });
      modalThumbTrack.innerHTML = thumbsHtml;

      // Handle thumbnail switching
      const allThumbBtns = modalThumbTrack.querySelectorAll('.modal-thumb-btn');
      allThumbBtns.forEach((tBtn) => {
        tBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const gIdx = parseInt(tBtn.getAttribute('data-gallery-idx'), 10);
          if (!isNaN(gIdx)) {
            setGalleryImage(gIdx);
          }
        });
      });
    }

    // Populate Tools tags
    if (modalToolsContainer) {
      let toolsHtml = '';
      (proj.tools || []).forEach((tool) => {
        toolsHtml += `<span class="modal-tag-chip">${tool}</span>`;
      });
      modalToolsContainer.innerHTML = toolsHtml;
    }

    // Populate Deliverables tags
    if (modalDeliverablesContainer) {
      let delivHtml = '';
      (proj.deliverables || []).forEach((item) => {
        delivHtml += `<span class="modal-tag-chip">${item}</span>`;
      });
      modalDeliverablesContainer.innerHTML = delivHtml;
    }

    // Official External Entity Link
    const modalExternalWrap = document.getElementById('modal-external-wrap');
    const modalExternalLink = document.getElementById('modal-external-link');
    if (modalExternalWrap && modalExternalLink) {
      if (proj.externalLink) {
        modalExternalWrap.removeAttribute('hidden');
        modalExternalLink.href = proj.externalLink.url;
        modalExternalLink.textContent = proj.externalLink.label;
      } else {
        modalExternalWrap.setAttribute('hidden', '');
      }
    }

    // Instagram Direct CTA Sticker
    const modalIgLink = document.getElementById('modal-instagram-link');
    const modalIgText = document.getElementById('modal-instagram-text');
    if (modalIgText) {
      modalIgText.textContent = proj.instagramCta || 'SEE MORE ON MY IG ↗';
    }

    // Internal Project Discovery Section
    const modalRecSection = document.getElementById('modal-recommendation-section');
    if (modalRecSection && proj.recommendation) {
      const rec = proj.recommendation;
      const itemsHtml = (rec.items || []).map((item) => `
        <li class="modal-discovery-item">
          <a href="projects/${item.slug}/" class="modal-discovery-link" data-project-slug="${item.slug}">
            <span class="modal-discovery-bullet" aria-hidden="true">✦</span>
            <span class="modal-discovery-title">${item.title}</span>
            <span class="modal-discovery-category">${item.category}</span>
            <span class="modal-discovery-arrow" aria-hidden="true">→</span>
          </a>
        </li>
      `).join('');

      modalRecSection.innerHTML = `
        <section class="modal-discovery-box" aria-label="Internal Project Discovery">
          <div class="modal-discovery-header">
            <span class="modal-discovery-eyebrow">${rec.eyebrow}</span>
            <p class="modal-discovery-subtext">${rec.subtext}</p>
          </div>
          <ul class="modal-discovery-list">
            ${itemsHtml}
          </ul>
        </section>
      `;

      modalRecSection.querySelectorAll('a[data-project-slug]').forEach((a) => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const targetSlug = a.getAttribute('data-project-slug');
          const foundIdx = PROJECTS_DATA.findIndex((p) => p.slug === targetSlug);
          if (foundIdx !== -1) {
            setActiveProject(foundIdx, true);
            const scrollWrap = document.querySelector('.modal-info-scroll-container') || document.querySelector('.modal-body-content');
            if (scrollWrap) scrollWrap.scrollTop = 0;
          }
        });
      });
    }

    // Reset gallery position to first image (which is thumbImage)
    setGalleryImage(0);
  }

  function openModal() {
    if (!modalBackdrop) return;
    populateModal(PROJECTS_DATA[activeIndex]);
    modalBackdrop.removeAttribute('hidden');
    // Force browser reflow before adding open class for smooth transition
    void modalBackdrop.offsetWidth;
    modalBackdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling

    if (modalCloseBtn) modalCloseBtn.focus();
  }

  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove('is-open');
    setTimeout(() => {
      modalBackdrop.setAttribute('hidden', '');
      document.body.style.overflow = '';
      if (previewCard) previewCard.focus();
    }, 320);
  }

  // Open modal when preview card is clicked
  if (previewCard) {
    previewCard.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });

    previewCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal();
      }
    });
  }

  // Close modal with button
  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeModal();
    });
  }

  // Close modal when clicking backdrop outside dialog
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        closeModal();
      }
    });
  }

  // On-image Prev/Next arrows (Level 2 Navigation: Strictly within current project)
  if (modalImgPrev) {
    modalImgPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      setGalleryImage(activeGalleryIndex - 1);
    });
  }

  if (modalImgNext) {
    modalImgNext.addEventListener('click', (e) => {
      e.stopPropagation();
      setGalleryImage(activeGalleryIndex + 1);
    });
  }

  // Footer Prev/Next buttons (Level 1 Navigation: Strictly between PROJECTS)
  if (modalBtnPrev) {
    modalBtnPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      setActiveProject(activeIndex - 1, true, -1);
    });
  }

  if (modalBtnNext) {
    modalBtnNext.addEventListener('click', (e) => {
      e.stopPropagation();
      setActiveProject(activeIndex + 1, true, 1);
    });
  }

  // Global Keyboard shortcuts when modal is open
  document.addEventListener('keydown', (e) => {
    if (!modalBackdrop || !modalBackdrop.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target;
    if (
      target &&
      (target.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
    ) {
      return;
    }

    if (e.key === 'ArrowLeft') {
      // Prev image of CURRENT project only! Never change project.
      e.preventDefault();
      setGalleryImage(activeGalleryIndex - 1);
    } else if (e.key === 'ArrowRight') {
      // Next image of CURRENT project only! Never change project.
      e.preventDefault();
      setGalleryImage(activeGalleryIndex + 1);
    }
  });

  // Initialize at Project 1 (index 0)
  setActiveProject(0, false);
}

/**
* Structured content repository for the About section scrapbook flip cards.
* Easily edit messages, images, stamps, and metadata in one centralized place.
*/
const ABOUT_CARDS_DATA = {
cookie: {
id: "cookie",
name: "Chocolate Chip Cookie",
image: "asset/image/ABOUT/About_page_element2.png",
decorIcon: "✦",
message: "Cookies itu enak banget ♡",
hint: "tap to flip back",
ariaFrontLabel: "Chocolate Chip Cookie photograph. Click or press Enter to flip for secret note.",
ariaBackLabel: "Secret note for Cookie: Cookies itu enak banget ♡. Click to flip back."
},
coffee: {
id: "coffee",
name: "Iced Caramel Coffee",
image: "asset/image/ABOUT/About_page_element3.png",
decorIcon: "✦",
message: "Lael suka minum kopi ♡",
hint: "tap to flip back",
ariaFrontLabel: "Iced Coffee photograph. Click or press Enter to flip for secret note.",
ariaBackLabel: "Secret note for Coffee: Lael suka minum kopi ♡. Click to flip back."
},
illustrator: {
id: "illustrator",
name: "Adobe Illustrator",
image: "asset/image/ABOUT/About_page_element4.png",
tag: "Ai",
message: "Ilustrasi & artwork ✦",
hint: "tap to flip",
ariaFrontLabel: "Adobe Illustrator tool card. Click or press Enter to flip.",
ariaBackLabel: "Adobe Illustrator note: Ilustrasi & artwork ✦. Click to flip back."
},
photoshop: {
id: "photoshop",
name: "Adobe Photoshop",
image: "asset/image/ABOUT/About_page_element5.png",
tag: "Ps",
message: "Edit foto & visual ✦",
hint: "tap to flip",
ariaFrontLabel: "Adobe Photoshop tool card. Click or press Enter to flip.",
ariaBackLabel: "Adobe Photoshop note: Edit foto & visual ✦. Click to flip back."
},
canva: {
id: "canva",
name: "Canva",
image: "asset/image/ABOUT/About_page_element6.png",
tag: "Canva",
message: "Desain cepat & seru ✦",
hint: "tap to flip",
ariaFrontLabel: "Canva tool card. Click or press Enter to flip.",
ariaBackLabel: "Canva note: Desain cepat & seru ✦. Click to flip back."
},
selfie: {
id: "selfie",
name: "Selfie Lael",
image: "asset/image/ABOUT/About_page_element7.png",
message: "Halo dari Lael sekarang! Masih suka eksplor hal-hal seru ✦",
hint: "tap to flip back",
ariaFrontLabel: "Selfie photograph of Lael with sticker 'ini Lael sekarang!'. Click or press Enter to flip.",
ariaBackLabel: "Photo note: Halo dari Lael sekarang! Masih suka eksplor hal-hal seru ✦. Click to flip back."
},
mama: {
id: "mama",
name: "Lael & Mama",
image: "asset/image/ABOUT/About_page_element8.png",
message: "12 tahun lalu bersama Mama tercinta ♡ Waktu cepat berlalu ya!",
hint: "tap to flip back",
ariaFrontLabel: "Photograph of young Lael with her mother. Click or press Enter to flip.",
ariaBackLabel: "Photo note: 12 tahun lalu bersama Mama tercinta ♡ Waktu cepat berlalu ya! Click to flip back."
},
horse: {
id: "horse",
name: "Pony Riding Adventure",
image: "asset/image/ABOUT/About_page_element9.png",
message: "Dulu cita-citanya jadi penunggang kuda handal ✦",
hint: "tap to flip back",
ariaFrontLabel: "Photograph of young Lael riding a white pony. Click or press Enter to flip.",
ariaBackLabel: "Photo note: Dulu cita-citanya jadi penunggang kuda handal ✦. Click to flip back."
},
playground: {
id: "playground",
name: "Playground Toy Ride",
image: "asset/image/ABOUT/About_page_element10.png",
message: "Dari kecil emang nggak bisa diam kalau ada mainan! ✦",
hint: "tap to flip back",
ariaFrontLabel: "Photograph of toddler Lael on a colorful playground toy ride. Click or press Enter to flip.",
ariaBackLabel: "Photo note: Dari kecil emang nggak bisa diam kalau ada mainan! ✦. Click to flip back."
}
};

/**
* Initializes the interactive 3D flip card system for the About section scrapbook.
* - Manages 3D 180-degree flip animations without layout shift
* - Synchronizes structured data to card faces
* - Binds click and touch events
* - Provides full keyboard accessibility (Enter / Space)
* - Updates ARIA states dynamically for screen readers
*/
function initAboutSection() {
const cards = document.querySelectorAll('.about-flip-card');
if (!cards || cards.length === 0) return;

cards.forEach((card) => {
const cardId = card.getAttribute('data-card-id');
const data = ABOUT_CARDS_DATA[cardId];

// Synchronize text content and ARIA labels from ABOUT_CARDS_DATA
if (data) {
const msgEl = card.querySelector('.back-message-text, .photo-back-text, .tool-back-text');
if (msgEl && data.message) {
msgEl.textContent = data.message;
}
if (data.ariaFrontLabel) {
card.setAttribute('aria-label', data.ariaFrontLabel);
}
}

// Toggle Flip State Function
const toggleCard = (e) => {
if (e) {
e.stopPropagation();
}
const isCurrentlyFlipped = card.classList.contains('is-flipped');
const nextState = !isCurrentlyFlipped;

card.classList.toggle('is-flipped', nextState);
card.setAttribute('aria-pressed', nextState ? 'true' : 'false');

// Update accessible description based on flipped status
if (data) {
card.setAttribute(
'aria-label',
nextState ? (data.ariaBackLabel || data.message) : (data.ariaFrontLabel || data.name)
);
}
};

// Click & Touch Tap Listener
card.addEventListener('click', toggleCard);

// Keyboard Accessibility (Enter or Spacebar)
card.addEventListener('keydown', (e) => {
if (e.key === 'Enter' || e.key === ' ') {
e.preventDefault();
toggleCard(e);
}
});
});
}

// Expose structured data and initializer globally for extensibility & testing
window.ABOUT_CARDS_DATA = ABOUT_CARDS_DATA;
window.initAboutSection = initAboutSection;

/* ==========================================================================
   6. Interactive Character Creator Engine ("MAKE YOUR OWN LAEL FACE")
   ========================================================================== */

/**
 * Preload all character illustration assets to guarantee instant swaps
 */
(function preloadCharacterAssets() {
  const assets = [
    'asset/image/EXPERIENCE/experience_page_element-57.png',
    'asset/image/EXPERIENCE/experience_page_element-58.png',
    'asset/image/EXPERIENCE/experience_page_element-59.png',
    'asset/image/EXPERIENCE/experience_page_element-60.png',
    'asset/image/EXPERIENCE/experience_page_element-61.png',
    'asset/image/EXPERIENCE/experience_page_element-62.png',
    'asset/image/EXPERIENCE/experience_page_element-63.png',
    'asset/image/EXPERIENCE/experience_page_element-64.png',
    'asset/image/EXPERIENCE/experience_page_element-65.png',
    'asset/image/EXPERIENCE/experience_page_element-66.png',
    'asset/image/EXPERIENCE/experience_page_element-67.png'
  ];
  assets.forEach((src) => {
    const img = new Image();
    img.src = src;
  });
})();

/* ==========================================================================
   6. Experience Section: Perjalanan Lael Menuju Istana Emas
   Revisi Khusus: Sistem Interactive Character "Lael, Versi Kamu"
   ========================================================================== */

/* ==========================================================================
   EXPERIENCE JOURNEY ENGINE ("Perjalanan Lael Menuju Istana Emas")
   Revisi Khusus: Sistem Interactive Character "Lael, Versi Kamu"
   ========================================================================== */

// 1. STANDALONE DERBY HORSE SVG (Restored to exact Lael's Derby Horse design in Maroon #AF1F24 + Yellow #F5D45A)
function generateStandalonePonySvg() {
  const theme = {
    body: '#AF1F24',        // Deep maroon / red (dominant)
    belly: '#FAF2E4',       // Warm cream underbelly & inner ear highlight
    mane: '#781216',        // Rich burgundy / deep wine mane
    hoof: '#2E0A0D',        // Dark espresso / charcoal brown hoof
    saddle: '#F5D45A',      // Warm yellow accent saddle
    saddleTrim: '#AF1F24',  // Maroon dashed stitch on saddle
    accent: '#F5D45A'       // Warm yellow strand accents in mane & tail
  };

  const accessorySvg = `
    <!-- Tasteful Yellow Star Button on Saddle -->
    <g class="derby-acc-detail" transform="translate(39, 27)">
      <circle cx="0" cy="0" r="2.8" fill="#AF1F24" stroke="#232720" stroke-width="0.8"/>
      <path d="M 0,-1.8 L 0.5,-0.5 L 1.8,0 L 0.5,0.5 L 0,1.8 L -0.5,0.5 L -1.8,0 L -0.5,-0.5 Z" fill="#F5D45A"/>
    </g>
  `;

  return `
    <svg class="derby-horse-svg" viewBox="0 0 88 68" xmlns="http://www.w3.org/2000/svg" aria-label="Kuda Petualang Lael">
      <g stroke="#232720" stroke-linecap="round" stroke-linejoin="round">
        
        <!-- Animated Tail -->
        <g class="derby-tail">
          <path d="M 14,28 C 8,26 3,33 4,40 C 5,45 10,48 13,38 Z" 
                fill="${theme.mane}" stroke-width="2.2" />
          <path d="M 10,32 C 6,37 7,42 9,45" 
                fill="none" stroke="${theme.accent}" stroke-width="1.4" />
        </g>

        <!-- Back Leg (Hind) -->
        <g class="derby-leg-back">
          <path d="M 21,36 L 17,54 L 24,54 L 25,37 Z" 
                fill="${theme.body}" stroke-width="2.2" />
          <path d="M 17,50 L 16,56 L 24,56 L 24,50 Z" 
                fill="${theme.hoof}" stroke-width="2" />
        </g>

        <!-- Main Horse Body Group -->
        <g class="derby-horse-body">
          <!-- Torso & Belly -->
          <path d="M 16,28 C 16,22 25,20 38,22 C 48,24 54,23 58,16 C 62,10 68,10 72,13 C 76,16 76,21 72,25 C 67,29 60,32 54,35 C 50,42 42,46 30,46 C 20,46 16,38 16,28 Z" 
                fill="${theme.body}" stroke-width="2.4" />
          
          <!-- Underbelly Highlight -->
          <path d="M 24,42 C 32,44 42,42 46,36 C 42,39 33,40 24,42 Z" 
                fill="${theme.belly}" stroke="none" />

          <!-- Saddle Blanket / Seat (Warm Yellow Accent) -->
          <path d="M 32,22 C 32,22 43,23 45,26 C 45,31 32,32 32,32 Z" 
                fill="${theme.saddle}" stroke-width="1.8" />
          <path d="M 34,25 L 43,27" 
                fill="none" stroke="${theme.saddleTrim}" stroke-width="1.4" stroke-dasharray="2,2" />

          ${accessorySvg}

          <!-- Nostril & Cute Smile -->
          <circle cx="73" cy="18" r="1.1" fill="#232720" stroke="none" />
          <path d="M 71,21 C 72,22.5 74,22.5 75,21" fill="none" stroke="#232720" stroke-width="1.2" />

          <!-- Big Cute Sparkle Eye -->
          <ellipse cx="64" cy="16" rx="2.8" ry="3.2" fill="#232720" stroke="none" />
          <circle cx="65" cy="15" r="1.1" fill="#FFFFFF" stroke="none" />
          <circle cx="63" cy="17.2" r="0.6" fill="#FFFFFF" stroke="none" />
          
          <!-- Cheek Blush -->
          <ellipse cx="67" cy="22" rx="2.4" ry="1.4" fill="#FFAAA6" opacity="0.6" stroke="none" />

          <!-- Perky Ears -->
          <path d="M 57,14 L 56,7 C 56,6 59,6 60,8 L 60,13 Z" 
                fill="${theme.body}" stroke-width="2" />
          <path d="M 61,13 L 61,7 C 61,5.5 64,6 64,8.5 L 63,13 Z" 
                fill="${theme.belly}" stroke-width="1.8" />
        </g>

        <!-- Animated Mane -->
        <g class="derby-mane">
          <path d="M 54,14 C 52,10 48,12 47,15 C 45,12 41,15 42,19 C 40,18 37,21 39,25 C 43,23 48,20 54,16 Z" 
                fill="${theme.mane}" stroke-width="2.2" />
          <path d="M 50,13 C 48,15 47,18 47,21" 
                fill="none" stroke="${theme.accent}" stroke-width="1.4" />
        </g>

        <!-- Front Leg -->
        <g class="derby-leg-front">
          <path d="M 48,36 L 52,55 L 59,54 L 55,36 Z" 
                fill="${theme.body}" stroke-width="2.2" />
          <path d="M 51,51 L 52,57 L 60,56 L 58,50 Z" 
                fill="${theme.hoof}" stroke-width="2" />
        </g>

      </g>
    </svg>
  `;
}

// 2. FEATURE CONFIGURATIONS (Using authentic project assets)
const EYE_OPTIONS = [
  {
    id: 'terbuka',
    label: 'Mata Terbuka',
    leftSrc: 'asset/image/EXPERIENCE/experience_page_element-66.png',
    rightSrc: 'asset/image/EXPERIENCE/experience_page_element-67.png'
  },
  {
    id: 'tersenyum',
    label: 'Mata Tersenyum',
    leftSrc: 'asset/image/EXPERIENCE/experience_page_element-59.png',
    rightSrc: 'asset/image/EXPERIENCE/experience_page_element-58.png'
  },
  {
    id: 'kedip-kanan',
    label: 'Kedip Kanan',
    leftSrc: 'asset/image/EXPERIENCE/experience_page_element-66.png',
    rightSrc: 'asset/image/EXPERIENCE/experience_page_element-58.png'
  },
  {
    id: 'kedip-kiri',
    label: 'Kedip Kiri',
    leftSrc: 'asset/image/EXPERIENCE/experience_page_element-59.png',
    rightSrc: 'asset/image/EXPERIENCE/experience_page_element-67.png'
  },
  {
    id: 'melirik',
    label: 'Mata Melirik',
    leftSrc: 'asset/image/EXPERIENCE/experience_page_element-68.png',
    rightSrc: 'asset/image/EXPERIENCE/experience_page_element-69.png'
  },
  {
    id: 'mengantuk',
    label: 'Mata Mengantuk',
    leftSrc: 'asset/image/EXPERIENCE/experience_page_element-73.png',
    rightSrc: 'asset/image/EXPERIENCE/experience_page_element-74.png'
  }
];

const MOUTH_OPTIONS = [
  {
    id: 'kelinci',
    label: 'Rabbit Teeth',
    src: 'asset/image/EXPERIENCE/experience_page_element-61.png'
  },
  {
    id: 'tertawa',
    label: 'Tertawa',
    src: 'asset/image/EXPERIENCE/experience_page_element-75.png'
  },
  {
    id: 'senyum',
    label: 'Senyum',
    src: 'asset/image/EXPERIENCE/experience_page_element-63.png'
  },
  {
    id: 'ceria',
    label: 'Mulut Terbuka',
    src: 'asset/image/EXPERIENCE/experience_page_element-62.png'
  },
  {
    id: 'manyun',
    label: 'Manyun',
    src: 'asset/image/EXPERIENCE/experience_page_element-64.png'
  }
];

const ACCESSORY_OPTIONS = [
  {
    id: 'polos',
    label: 'Polos'
  },
  {
    id: 'pita',
    label: 'Pita Kuning',
    src: 'asset/image/EXPERIENCE/experience_page_element-65.png'
  },
  {
    id: 'bunga',
    label: 'Bunga Ceria',
    src: 'asset/image/EXPERIENCE/experience_page_element-60.png'
  },
  {
    id: 'pita-bunga',
    label: 'Pita & Bunga',
    src1: 'asset/image/EXPERIENCE/experience_page_element-65.png',
    src2: 'asset/image/EXPERIENCE/experience_page_element-60.png'
  },
  {
    id: 'kacamata',
    label: 'Kacamata Retro'
  },
  {
    id: 'bintang',
    label: 'Bintang'
  }
];

// 3. JOURNEY & AVATAR STATE
const JourneyState = {
  currentStep: 0,
  unlockedSteps: [0],
  isCompleted: false,
  activeTabByStep: {
    1: 'eyes',
    2: 'mouth',
    3: 'accessories',
    4: 'eyes'
  },
  laelFace: {
    eyes: 'terbuka',
    mouth: 'kelinci',
    accessories: [] // multi-select array, empty = polos
  }
};
window.JourneyState = JourneyState;

const LANDMARKS = [
  { id: 'lmRumah', step: 0, x: '10%', y: '73%', title: 'Rumah Lael' },
  { id: 'lmCp1', step: 1, x: '25.5%', y: '55%', title: 'Mari Membaca 9' },
  { id: 'lmCp2', step: 2, x: '42.7%', y: '30%', title: 'Mission Trip SG' },
  { id: 'lmCp3', step: 3, x: '59%', y: '60%', title: 'Spiritual Growth' },
  { id: 'lmCp4', step: 4, x: '71.8%', y: '31.5%', title: 'BPH HMDKV UPH' },
  { id: 'lmPalace', step: 5, x: '88.2%', y: '48%', title: 'Istana Emas' }
];

// EXPERIENCE REAL IMAGE ASSET ARCHIVE & OUTBOUND DOCUMENTATION SYSTEM
const EXPERIENCE_GALLERIES = {
  // Step 1: Mari Membaca 9 (Folder: asset/image/EXPERIENCE/mari-membaca-9/)
  1: {
    id: 'mari-membaca-9',
    folder: 'asset/image/EXPERIENCE/mari-membaca-9/',
    experienceTitle: 'Panitia DDM Mari Membaca 9',
    badgeText: 'CHECKPOINT 01',
    metaText: '2025 · Committee · Design',
    descText: '“Berperan dalam tim DDM Mari Membaca 9, khususnya dalam kebutuhan desain untuk mendukung penyelenggaraan acara.”',
    instagram: {
      handle: '@marimembaca_slc',
      url: 'https://www.instagram.com/marimembaca_slc/',
      cta: 'SEE MORE OF MARI MEMBACA → @marimembaca_slc ↗',
      tagline: 'Kumpulan cerita & kegiatan literasi membaca bersama anak-anak'
    },
    nextChapter: {
      step: 2,
      label: 'NEXT STOP →',
      title: 'Mission Trip 2026',
      cta: 'NEXT STOP → MISSION TRIP 2026'
    },
    images: [
      {
        src: 'asset/image/EXPERIENCE/mari-membaca-9/DESAIN-THUMB.png',
        title: 'Desain Identitas & Nametag',
        caption: 'Desain Identitas Acara, Nametag & Karakter Mari Membaca 9',
        alt: 'Desain nametag dan identitas visual Mari Membaca 9 oleh Lael',
        isThumb: true,
        instagram: {
          handle: '@marimembaca_slc',
          url: 'https://www.instagram.com/marimembaca_slc/',
          cta: 'SEE MORE OF MARI MEMBACA → @marimembaca_slc ↗'
        }
      },
      {
        src: 'asset/image/EXPERIENCE/mari-membaca-9/DOKUMENTASI-KEGIATAN-THUMB.png',
        title: 'Dokumentasi Lapangan',
        caption: 'Dokumentasi Kegiatan Membaca & Belajar Bersama Anak-Anak',
        alt: 'Dokumentasi interaksi membaca bersama anak-anak di Mari Membaca 9',
        isThumb: false,
        instagram: {
          handle: '@marimembaca_slc',
          url: 'https://www.instagram.com/marimembaca_slc/',
          cta: 'KEEP READING OVER AT @marimembaca_slc ↗'
        }
      }
    ]
  },

  // Step 2: Mission Trip 2026 (Folder: asset/image/EXPERIENCE/mission-trip-2026/)
  2: {
    id: 'mission-trip-2026',
    folder: 'asset/image/EXPERIENCE/mission-trip-2026/',
    experienceTitle: 'Panitia DDM Mission Trip SG',
    badgeText: 'CHECKPOINT 02',
    metaText: '2025 · Committee · Design',
    descText: '“Berperan dalam tim DDM Mission Trip SG, khususnya dalam kebutuhan desain untuk mendukung kegiatan Mission Trip.”',
    instagram: {
      handle: '@missiontrip_uph',
      url: 'https://www.instagram.com/missiontrip_uph/',
      cta: 'FOLLOW THE JOURNEY → @missiontrip_uph ↗',
      tagline: 'Dokumentasi & publikasi lengkap pelayanan Mission Trip'
    },
    nextChapter: {
      step: 3,
      label: "FROM HERE, LET'S GO →",
      title: 'Spiritual Growth',
      cta: "FROM HERE, LET'S GO → SPIRITUAL GROWTH"
    },
    projectCta: {
      url: '#project',
      cta: 'WANT TO SEE WHAT I MADE? → EXPLORE MY PROJECTS'
    },
    images: [
      {
        src: 'asset/image/EXPERIENCE/mission-trip-2026/DESAIN-THUMB.png',
        title: 'Instagram Countdown Feeds',
        caption: 'Desain Feed Countdown #DaysToGo Mission Trip 2025',
        alt: 'Desain countdown feeds Instagram Mission Trip 2025 oleh Lael',
        isThumb: true,
        instagram: {
          handle: '@missiontrip_uph',
          url: 'https://www.instagram.com/missiontrip_uph/',
          cta: 'FOLLOW THE JOURNEY → @missiontrip_uph ↗'
        }
      },
      {
        src: 'asset/image/EXPERIENCE/mission-trip-2026/DOKUMENTASI-KEGIATAN-THUMB.png',
        title: 'Dokumentasi Pelayanan',
        caption: 'Dokumentasi Lapangan & Pelayanan Bersama Tim Mission Trip',
        alt: 'Dokumentasi kegiatan pelayanan dan pengajaran anak-anak pada Mission Trip',
        isThumb: false,
        instagram: {
          handle: '@missiontrip_uph',
          url: 'https://www.instagram.com/missiontrip_uph/',
          cta: 'THE JOURNEY CONTINUES AT @missiontrip_uph ↗'
        }
      },
      {
        src: 'asset/image/EXPERIENCE/mission-trip-2026/DESAIN-FEEDS.png',
        title: 'Instagram Panorama Feeds',
        caption: 'Desain Grid Feed Instagram & Story Publikasi Acara',
        alt: 'Desain susunan panorama feed grid Instagram Mission Trip oleh Lael',
        isThumb: false,
        instagram: {
          handle: '@missiontrip_uph',
          url: 'https://www.instagram.com/missiontrip_uph/',
          cta: 'SEE THE ORIGINAL FEEDS → @missiontrip_uph ↗'
        }
      },
      {
        src: 'asset/image/EXPERIENCE/mission-trip-2026/DESAIN-MASKOT-LUMI.png',
        title: 'Karakter Maskot Lumi',
        caption: 'Ilustrasi & Lembar Ekspresi Karakter Maskot Lumi',
        alt: 'Lembar karakter ilustrasi maskot lilin Lumi untuk Mission Trip',
        isThumb: false,
        instagram: {
          handle: '@missiontrip_uph',
          url: 'https://www.instagram.com/missiontrip_uph/',
          cta: 'MEET LUMI ON @missiontrip_uph ↗'
        }
      },
      {
        src: 'asset/image/EXPERIENCE/mission-trip-2026/DESAIN-MERCHENDISE.png',
        title: 'Desain Merchandise Acara',
        caption: 'Desain Gantungan Kunci Maskot Lumi & Hoodie Mission Trip',
        alt: 'Desain merchandise gantungan kunci Lumi dan hoodie Mission Trip',
        isThumb: false,
        instagram: {
          handle: '@missiontrip_uph',
          url: 'https://www.instagram.com/missiontrip_uph/',
          cta: 'MERCH & MORE AT @missiontrip_uph ↗'
        }
      }
    ]
  },

  // Step 3: Spiritual Growth (Folder: asset/image/EXPERIENCE/spiritual-growth/)
  3: {
    id: 'spiritual-growth',
    folder: 'asset/image/EXPERIENCE/spiritual-growth/',
    experienceTitle: 'Anggota DDM Spiritual Growth',
    badgeText: 'CHECKPOINT 03',
    metaText: '2025–2026 · Anggota · Design, Documentation & Multimedia',
    descText: '“Menjadi bagian dari DDM Spiritual Growth dengan fokus pada design, documentation, dan multimedia untuk mendukung berbagai kegiatan pelayanan.”',
    doorsTitle: "THERE'S MORE TO THIS STORY ↓",
    doorsSubtitle: 'Tiga pintu arsip resmi dari setiap kegiatan pelayanan visual yang aku ikuti:',
    doors: [
      {
        id: 'door-sg',
        label: 'THUMB 01',
        title: 'SPIRITUAL GROWTH',
        handle: '@sg_uph',
        url: 'https://www.instagram.com/sg_uph/',
        cta: 'MORE FROM SPIRITUAL GROWTH → @sg_uph ↗',
        desc: 'Komunitas, renungan & konten visual rohani mingguan'
      },
      {
        id: 'door-mt',
        label: 'THUMB 02',
        title: 'MISSION TRIP',
        handle: '@missiontrip_uph',
        url: 'https://www.instagram.com/missiontrip_uph/',
        cta: 'MORE FROM THE MISSION → @missiontrip_uph ↗',
        desc: 'Pelayanan misi lapangan & karya visual acara'
      },
      {
        id: 'door-yc',
        label: 'THUMB 03',
        title: 'YOUTH CAMP',
        handle: '@youthcamp_uph',
        url: 'https://www.instagram.com/youthcamp_uph/',
        cta: 'MORE FROM YOUTHCAMP → @youthcamp_uph ↗',
        desc: 'Visual neon identitas & publikasi camp mahasiswa'
      }
    ],
    nextChapter: {
      step: 4,
      label: 'WHERE DID THIS LEAD? →',
      title: 'Himpunan Mahasiswa DKV',
      cta: 'WHERE DID THIS LEAD? → HIMPUNAN MAHASISWA DKV'
    },
    images: [
      {
        src: 'asset/image/EXPERIENCE/spiritual-growth/SG-DDM-THUMB.png',
        title: 'Instagram DDM Spiritual Growth',
        caption: 'Desain Feed & Story Instagram DDM Spiritual Growth',
        alt: 'Desain konten media sosial dan Instagram feed Spiritual Growth oleh Lael',
        isThumb: true,
        instagram: {
          handle: '@sg_uph',
          url: 'https://www.instagram.com/sg_uph/',
          cta: 'MORE FROM SPIRITUAL GROWTH → @sg_uph ↗'
        }
      },
      {
        src: 'asset/image/EXPERIENCE/spiritual-growth/SG-BPH-YC-26-THUMB.png',
        title: 'Publikasi Youth Camp 2026',
        caption: 'Kepala Bidang 3 Publikasi & Visual Youth Camp 2026',
        alt: 'Desain identitas visual neon dan publikasi acara Youth Camp 2026',
        isThumb: false,
        instagram: {
          handle: '@youthcamp_uph',
          url: 'https://www.instagram.com/youthcamp_uph/',
          cta: 'MORE FROM YOUTHCAMP → @youthcamp_uph ↗'
        }
      },
      {
        src: 'asset/image/EXPERIENCE/spiritual-growth/SG-DDM-MT-26-THUMB.png',
        title: 'Koordinator DDM Mission Trip 2026',
        caption: 'Koordinasi Desain, Dokumentasi & Multimedia Acara',
        alt: 'Dokumentasi tim dan koordinasi DDM Mission Trip 2026',
        isThumb: false,
        instagram: {
          handle: '@missiontrip_uph',
          url: 'https://www.instagram.com/missiontrip_uph/',
          cta: 'MORE FROM THE MISSION → @missiontrip_uph ↗'
        }
      }
    ]
  },

  // Step 4: BPH Himpunan Mahasiswa DKV UPH (Folder: asset/image/EXPERIENCE/Himpunan-Mahasiswa-dkv/)
  4: {
    id: 'Himpunan-Mahasiswa-dkv',
    folder: 'asset/image/EXPERIENCE/Himpunan-Mahasiswa-dkv/',
    experienceTitle: 'BPH Himpunan Mahasiswa DKV UPH',
    badgeText: 'CHECKPOINT 04',
    metaText: '2025–2027 · Organisasi · Kepengurusan',
    descText: '“Menjadi bagian dari kepengurusan BPH Himpunan Mahasiswa DKV UPH dan terlibat dalam perjalanan organisasi serta berbagai kegiatan mahasiswa.”',
    instagram: {
      handle: '@hmdkv_uph',
      url: 'https://www.instagram.com/hmdkv_uph/',
      cta: 'SCROLL THROUGH FOR MORE ON @hmdkv_uph ↗',
      tagline: 'Dokumentasi resmi kegiatan kepengurusan & mahasiswa DKV'
    },
    nextChapter: {
      step: 5,
      label: 'FINAL DESTINATION →',
      title: 'Istana Emas Photobooth',
      cta: 'MENUJU ISTANA EMAS PHOTOBOOTH'
    },
    projectCta: {
      url: '#project',
      cta: 'FROM EXPERIENCE TO DESIGN → SEE THE WORK ↗'
    },
    contactCta: {
      url: '#contact',
      cta: "SO... WHAT SHOULD WE MAKE NEXT? LET'S MAKE SOMETHING →"
    },
    images: [
      {
        src: 'asset/image/EXPERIENCE/Himpunan-Mahasiswa-dkv/HM-DKV-THUMB.png',
        title: 'Sekretaris HMDKV UPH',
        caption: 'Sekretaris HMDKV UPH 2025–2027 · Dokumentasi & Publikasi',
        alt: 'Dokumentasi kepengurusan BPH Himpunan Mahasiswa DKV UPH dan sekretariat',
        isThumb: true,
        instagram: {
          handle: '@hmdkv_uph',
          url: 'https://www.instagram.com/hmdkv_uph/',
          cta: 'SCROLL THROUGH FOR MORE ON @hmdkv_uph ↗'
        }
      }
    ]
  }
};

// 4. UPDATE PONY MARKER (Standalone maroon pony trotting along trail)
function updatePonyMarkerPosition(stepIndex) {
  const lm = LANDMARKS.find(l => l.step === stepIndex);
  if (!lm) return;

  const marker = document.getElementById('mapRiderMarker');
  const box = document.getElementById('ponyRiderSpriteBox');
  if (marker) {
    marker.style.left = lm.x;
    marker.style.top = lm.y;
  }
  if (box && (!box.querySelector('svg') || !box.querySelector('.derby-horse-svg'))) {
    box.innerHTML = generateStandalonePonySvg();
  }
}

// 5. UPDATE MAP PROGRESS & LANDMARKS UI
function updateMapProgressUI() {
  LANDMARKS.forEach(lm => {
    const el = document.getElementById(lm.id);
    if (!el) return;

    const badge = el.querySelector('.landmark-badge-status');
    const isUnlocked = JourneyState.unlockedSteps.includes(lm.step);
    const isCurrent = JourneyState.currentStep === lm.step;
    const isCompleted = lm.step < JourneyState.currentStep || JourneyState.isCompleted;

    el.classList.remove('is-active', 'is-locked', 'is-completed');

    if (isCompleted) {
      el.classList.add('is-completed');
      if (badge) badge.textContent = '★ SELESAI';
    } else if (isCurrent) {
      el.classList.add('is-active');
      if (badge) badge.textContent = lm.step === 0 ? 'MULAI!' : (lm.step === 5 ? 'TUJUAN' : 'DI SINI!');
    } else if (isUnlocked) {
      el.classList.add('is-active');
      if (badge) badge.textContent = 'BUKA';
    } else {
      el.classList.add('is-locked');
      if (badge) badge.textContent = lm.step === 5 ? 'TUJUAN' : 'TERKUNCI';
    }
  });

  // Top Progress Bar
  const nodes = document.querySelectorAll('.progress-node');
  nodes.forEach(n => {
    const s = parseInt(n.getAttribute('data-step'), 10);
    n.classList.toggle('is-active', JourneyState.currentStep === s);
    n.classList.toggle('is-completed', s < JourneyState.currentStep || JourneyState.isCompleted);
  });
}

// 6. AVATAR STAGE HTML GENERATOR (Authentic PNG Layers)
function renderAvatarStageHtml(step) {
  const eyes = JourneyState.laelFace.eyes || 'terbuka';
  let mouth = JourneyState.laelFace.mouth || 'kelinci';
  if (mouth === 'melet') {
    mouth = 'kelinci';
    JourneyState.laelFace.mouth = 'kelinci';
  }
  const accs = Array.isArray(JourneyState.laelFace.accessories) ? JourneyState.laelFace.accessories : [];

  const eyeCfg = EYE_OPTIONS.find(e => e.id === eyes) || EYE_OPTIONS[0];
  const mouthCfg = MOUTH_OPTIONS.find(m => m.id === mouth) || MOUTH_OPTIONS[0];

  const showEyes = step >= 1;
  const showMouth = step >= 2;
  const showAccs = step >= 3;

  const showBow = showAccs && accs.includes('pita');
  const showFlower = showAccs && accs.includes('bunga');
  const showGlasses = showAccs && accs.includes('kacamata');
  const showStar = showAccs && accs.includes('bintang');

  const isSmileL = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kiri' || eyeCfg.id === 'mengantuk';
  const isSmileR = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kanan' || eyeCfg.id === 'mengantuk';

  return `
    <div class="lael-avatar-stage" id="modalAvatarStage">
      <!-- Base Character (Hair + Head + Ears + Neck) -->
      <img src="asset/image/EXPERIENCE/experience_page_element-57.png" class="lael-avatar-base" alt="Base Lael" />

      <!-- EYES LAYER -->
      <div class="lael-avatar-layer layer-eyes" style="display: ${showEyes ? 'block' : 'none'};">
        <img src="${eyeCfg.leftSrc}" class="feature-part eye-left ${isSmileL ? 'eye-smile-adj' : ''}" id="modalEyeLeft" alt="Eye L" />
        <img src="${eyeCfg.rightSrc}" class="feature-part eye-right ${isSmileR ? 'eye-smile-adj' : ''}" id="modalEyeRight" alt="Eye R" />
      </div>

      <!-- MOUTH LAYER -->
      <div class="lael-avatar-layer layer-mouth" style="display: ${showMouth ? 'block' : 'none'};">
        <img src="${mouthCfg.src}" class="feature-part mouth-main mouth-${mouthCfg.id}" id="modalMouthImg" alt="Mouth" />
      </div>

      <!-- ACCESSORIES LAYER -->
      <div class="lael-avatar-layer layer-accessories" style="display: ${showAccs ? 'block' : 'none'};">
        <img src="asset/image/EXPERIENCE/experience_page_element-65.png" class="feature-part acc-bow" id="modalAccBow" 
             style="display: ${showBow ? 'block' : 'none'};" alt="Pita Kuning" />
        <img src="asset/image/EXPERIENCE/experience_page_element-60.png" class="feature-part acc-flower" id="modalAccFlower" 
             style="display: ${showFlower ? 'block' : 'none'};" alt="Bunga Ceria" />
        <div class="feature-part acc-glasses" id="modalAccGlasses" style="display: ${showGlasses ? 'flex' : 'none'};">
          <div class="acc-glasses-lens"></div>
          <div class="acc-glasses-bridge"></div>
          <div class="acc-glasses-lens"></div>
        </div>
        <div class="feature-part acc-star" id="modalAccStar" style="display: ${showStar ? 'block' : 'none'};">✦</div>
      </div>
    </div>
  `;
}

// 7. REAL-TIME AVATAR STAGE UPDATE (No full re-render)
function updateAvatarStageLive(step) {
  const eyes = JourneyState.laelFace.eyes || 'terbuka';
  let mouth = JourneyState.laelFace.mouth || 'kelinci';
  if (mouth === 'melet') {
    mouth = 'kelinci';
    JourneyState.laelFace.mouth = 'kelinci';
  }
  const accs = Array.isArray(JourneyState.laelFace.accessories) ? JourneyState.laelFace.accessories : [];

  const eyeCfg = EYE_OPTIONS.find(e => e.id === eyes) || EYE_OPTIONS[0];
  const mouthCfg = MOUTH_OPTIONS.find(m => m.id === mouth) || MOUTH_OPTIONS[0];

  const eyeL = document.getElementById('modalEyeLeft');
  const eyeR = document.getElementById('modalEyeRight');
  const mouthImg = document.getElementById('modalMouthImg');
  const bow = document.getElementById('modalAccBow');
  const flower = document.getElementById('modalAccFlower');
  const glasses = document.getElementById('modalAccGlasses');
  const star = document.getElementById('modalAccStar');
  const stage = document.getElementById('modalAvatarStage');

  const isSmileL = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kiri' || eyeCfg.id === 'mengantuk';
  const isSmileR = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kanan' || eyeCfg.id === 'mengantuk';

  if (eyeL && eyeR) {
    eyeL.src = eyeCfg.leftSrc;
    eyeR.src = eyeCfg.rightSrc;
    eyeL.className = `feature-part eye-left ${isSmileL ? 'eye-smile-adj' : ''}`;
    eyeR.className = `feature-part eye-right ${isSmileR ? 'eye-smile-adj' : ''}`;
  }
  if (mouthImg) {
    mouthImg.src = mouthCfg.src;
    mouthImg.className = `feature-part mouth-main mouth-${mouthCfg.id}`;
  }

  const showAccs = step >= 3;
  if (bow) bow.style.display = (showAccs && accs.includes('pita')) ? 'block' : 'none';
  if (flower) flower.style.display = (showAccs && accs.includes('bunga')) ? 'block' : 'none';
  if (glasses) glasses.style.display = (showAccs && accs.includes('kacamata')) ? 'flex' : 'none';
  if (star) star.style.display = (showAccs && accs.includes('bintang')) ? 'block' : 'none';

  if (stage) {
    stage.classList.remove('feature-pop');
    void stage.offsetWidth;
    stage.classList.add('feature-pop');
  }
}

// 8. TABS HTML BUILDER
function renderTabsHtml(step, activeCat) {
  const isEyesUnlocked = step >= 1;
  const isMouthUnlocked = step >= 2;
  const isAccsUnlocked = step >= 3;

  return `
    <div class="creator-category-tabs">
      <button type="button" class="creator-tab ${activeCat === 'eyes' ? 'is-active' : (isEyesUnlocked ? 'is-unlocked' : 'is-locked')}" 
              data-cat="eyes" ${!isEyesUnlocked ? 'disabled title="Buka di Checkpoint 01!"' : ''}>
        ${isEyesUnlocked && step > 1 ? '✓ ' : ''}MATA
      </button>

      <button type="button" class="creator-tab ${activeCat === 'mouth' ? 'is-active' : (isMouthUnlocked ? 'is-unlocked' : 'is-locked')}" 
              data-cat="mouth" ${!isMouthUnlocked ? 'disabled title="Buka di Checkpoint 02!"' : ''}>
        ${isMouthUnlocked && step > 2 ? '✓ ' : ''}MULUT ${!isMouthUnlocked ? '[KUNCI]' : ''}
      </button>

      <button type="button" class="creator-tab ${activeCat === 'accessories' ? 'is-active' : (isAccsUnlocked ? 'is-unlocked' : 'is-locked')}" 
              data-cat="accessories" ${!isAccsUnlocked ? 'disabled title="Buka di Checkpoint 03!"' : ''}>
        ${isAccsUnlocked && step > 3 ? '✓ ' : ''}AKSESORI ${!isAccsUnlocked ? '[KUNCI]' : ''}
      </button>
    </div>
  `;
}

// 9. OPTIONS GRID HTML BUILDER
function renderOptionsGridHtml(activeCat) {
  const currentEyes = JourneyState.laelFace.eyes;
  const currentMouth = JourneyState.laelFace.mouth;
  const currentAccs = JourneyState.laelFace.accessories;

  if (activeCat === 'eyes') {
    return EYE_OPTIONS.map(opt => `
      <button type="button" class="opt-btn ${currentEyes === opt.id ? 'is-selected' : ''}" 
              data-type="eyes" data-val="${opt.id}">
        <span class="opt-preview-asset opt-preview-eyes">
          <img src="${opt.leftSrc}" alt="" class="opt-img-eye opt-img-eye-l" />
          <img src="${opt.rightSrc}" alt="" class="opt-img-eye opt-img-eye-r" />
        </span>
        <span class="opt-label">${opt.label}</span>
      </button>
    `).join('');
  } else if (activeCat === 'mouth') {
    return MOUTH_OPTIONS.map(opt => `
      <button type="button" class="opt-btn ${currentMouth === opt.id ? 'is-selected' : ''}" 
              data-type="mouth" data-val="${opt.id}">
        <span class="opt-preview-asset opt-preview-mouth">
          <img src="${opt.src}" alt="${opt.label}" class="opt-img-mouth" />
        </span>
        <span class="opt-label">${opt.label}</span>
      </button>
    `).join('');
  } else if (activeCat === 'accessories') {
    return ACCESSORY_OPTIONS.map(opt => {
      let isSel = false;
      if (opt.id === 'polos') {
        isSel = currentAccs.length === 0;
      } else if (opt.id === 'pita-bunga') {
        isSel = currentAccs.includes('pita') && currentAccs.includes('bunga');
      } else {
        isSel = currentAccs.includes(opt.id);
      }

      let previewHtml = '';
      if (opt.id === 'polos') {
        previewHtml = '<span class="opt-preview-none">—</span>';
      } else if (opt.id === 'pita') {
        previewHtml = `<img src="${opt.src}" alt="${opt.label}" class="opt-img-acc" />`;
      } else if (opt.id === 'bunga') {
        previewHtml = `<img src="${opt.src}" alt="${opt.label}" class="opt-img-acc" />`;
      } else if (opt.id === 'pita-bunga') {
        previewHtml = `
          <div class="opt-preview-combo">
            <img src="${opt.src1}" alt="" class="opt-img-acc-mini" />
            <img src="${opt.src2}" alt="" class="opt-img-acc-mini" />
          </div>`;
      } else if (opt.id === 'kacamata') {
        previewHtml = `
          <div class="opt-preview-glasses">
            <div class="acc-glasses-lens"></div>
            <div class="acc-glasses-bridge"></div>
            <div class="acc-glasses-lens"></div>
          </div>`;
      } else if (opt.id === 'bintang') {
        previewHtml = '<span class="opt-preview-star">✦</span>';
      }

      return `
        <button type="button" class="opt-btn ${isSel ? 'is-selected' : ''}" 
                data-type="accessories" data-val="${opt.id}">
          <span class="opt-preview-asset opt-preview-acc-wrap">
            ${previewHtml}
          </span>
          <span class="opt-label">${opt.label}</span>
        </button>
      `;
    }).join('');
  }
  return '';
}

// 10. TOGGLE ACCESSORY LOGIC (MULTI-SELECT)
function toggleAccessory(accId) {
  if (accId === 'polos') {
    JourneyState.laelFace.accessories = [];
    return;
  }

  if (accId === 'pita-bunga') {
    const hasPita = JourneyState.laelFace.accessories.includes('pita');
    const hasBunga = JourneyState.laelFace.accessories.includes('bunga');
    if (hasPita && hasBunga) {
      JourneyState.laelFace.accessories = JourneyState.laelFace.accessories.filter(a => a !== 'pita' && a !== 'bunga');
    } else {
      if (!hasPita) JourneyState.laelFace.accessories.push('pita');
      if (!hasBunga) JourneyState.laelFace.accessories.push('bunga');
    }
    return;
  }

  const idx = JourneyState.laelFace.accessories.indexOf(accId);
  if (idx >= 0) {
    JourneyState.laelFace.accessories.splice(idx, 1);
  } else {
    JourneyState.laelFace.accessories.push(accId);
  }
}

// 11. RANDOMIZER LOGIC (Respects unlocked progression)
function runRandomizeByStep(step) {
  // Step 1: Randomize eyes only
  if (step >= 1) {
    const randomEye = EYE_OPTIONS[Math.floor(Math.random() * EYE_OPTIONS.length)].id;
    JourneyState.laelFace.eyes = randomEye;
  }

  // Step 2: Randomize mouth as well
  if (step >= 2) {
    const randomMouth = MOUTH_OPTIONS[Math.floor(Math.random() * MOUTH_OPTIONS.length)].id;
    JourneyState.laelFace.mouth = randomMouth;
  }

  // Step 3 or 4: Randomize multiple accessories
  if (step >= 3) {
    const pool = ['pita', 'bunga', 'kacamata', 'bintang'];
    const count = Math.floor(Math.random() * 3) + 1; // 1 to 3 simultaneous accessories
    const shuffled = pool.sort(() => 0.5 - Math.random());
    JourneyState.laelFace.accessories = shuffled.slice(0, count);
  }
}

// 12. RESET AVATAR LOGIC (Does NOT reset checkpoint progression)
function runResetAvatarByStep(step) {
  if (step === 1) {
    JourneyState.laelFace.eyes = 'terbuka';
  } else if (step === 2) {
    JourneyState.laelFace.mouth = 'kelinci';
  } else if (step === 3) {
    JourneyState.laelFace.accessories = [];
  } else {
    // Step 4: reset all to canonical
    JourneyState.laelFace.eyes = 'terbuka';
    JourneyState.laelFace.mouth = 'kelinci';
    JourneyState.laelFace.accessories = [];
  }
}

// 13. OPEN STEP MODAL (STORY + CHARACTER REWARD)
function openStepModal(step) {
  soundManager.play('modalOpen');
  const backdrop = document.getElementById('expModalBackdrop');
  const container = document.getElementById('expModalDynamicContent');
  if (!backdrop || !container) return;

  // STEP 0: RUMAH LAEL
  if (step === 0) {
    container.innerHTML = `
      <div class="exp-story-modal">
        <div class="exp-modal-header-banner">
          <span class="exp-modal-badge">★ TITIK AWAL ★</span>
          <h2 class="exp-modal-title">Mulai Perjalananku!</h2>
          <span class="exp-modal-meta">Rumah Lael · Petualangan Menuju Istana Emas</span>
        </div>
        <div class="exp-modal-desc">
          <p>“Setiap pengalaman punya ceritanya sendiri. Yuk, ikut aku melewati jejak-jejak seru di masa kuliah dan pelayanan ini!”</p>
          <p style="color:#AF1F24; font-weight:700;">“Lewati setiap checkpoint untuk membuka cerita, melihat jejak pengalamanku, dan membuat Lael versi kamu sendiri.”</p>
        </div>
        <div style="text-align: right; margin-top: 24px;">
          <button type="button" class="btn-journey-advance" id="btnAdvanceModal">
            <span>MULAI PETUALANGAN →</span>
          </button>
        </div>
      </div>
    `;

    document.getElementById('btnAdvanceModal').onclick = () => advanceJourneyTo(1);
    backdrop.classList.add('is-active');
    return;
  }

  // STEP 5: ISTANA EMAS (PHOTOBOOTH ARCADE)
  if (step === 5) {
    renderPhotoboothModal(container);
    backdrop.classList.add('is-active');
    return;
  }

  // CHECKPOINTS 1..4 CONFIG
  const gallery = EXPERIENCE_GALLERIES[step];
  if (!gallery) return;

  const badgeText = gallery.badgeText;
  const titleText = gallery.experienceTitle;
  const metaText = gallery.metaText;
  const descText = gallery.descText;
  const images = gallery.images;

  let defaultCat = 'eyes';
  let nextStep = step + 1;
  let btnText = 'LANJUT KE PERJALANAN →';
  let hintText = 'Dapat Mata! Pilih ekspresi matamu.';

  if (step === 1) {
    defaultCat = 'eyes';
    hintText = 'Dapat Mata! Pilih ekspresi matamu.';
  } else if (step === 2) {
    defaultCat = 'mouth';
    hintText = 'Dapat Mulut! Pilih senyum atau tawamu.';
  } else if (step === 3) {
    defaultCat = 'accessories';
    hintText = 'Dapat Aksesori! Bisa pilih lebih dari satu sekaligus.';
  } else if (step === 4) {
    defaultCat = 'eyes';
    btnText = 'AKU SIAP KE ISTANA! →';
    hintText = 'Bebas mix & match semua bagian!';
  }

  let activeCat = JourneyState.activeTabByStep[step] || defaultCat;

  // Render Checkpoint Structure
  container.innerHTML = `
    <div class="exp-story-modal">
      <!-- Story Header -->
      <div class="exp-modal-header-banner">
        <span class="exp-modal-badge">${badgeText}</span>
        <h2 class="exp-modal-title">${titleText}</h2>
        <span class="exp-modal-meta">${metaText}</span>
      </div>

      <div class="exp-modal-desc">
        <p>${descText}</p>
      </div>

      <!-- Polaroid Scrapbook Photos (Interactive Real Image Archive) -->
      <div class="exp-photos-section-title">
        <div class="exp-photos-title-left">
          <span>Jejak Dokumentasi Pengalaman</span>
          <span class="exp-photos-count-badge">${images.length} Foto Asli</span>
        </div>
        <span class="exp-photos-hint">Klik foto untuk perbesar</span>
      </div>
      <div class="exp-polaroids-grid exp-polaroids-grid--${images.length}">
        ${images.map((p, idx) => `
          <div class="exp-polaroid-item ${idx === 0 ? 'is-primary-thumb' : 'is-supporting-thumb'}"
               data-img-idx="${idx}"
               role="button"
               tabindex="0"
               aria-label="Perbesar foto: ${p.title}"
               title="Klik untuk membuka foto besar">
            <div class="exp-polaroid-img-wrap">
              <img src="${p.src}" alt="${p.alt || p.caption}" loading="lazy">
              <div class="exp-polaroid-overlay" aria-hidden="true">
                <span class="exp-polaroid-zoom-pill">Perbesar</span>
              </div>
              ${p.isThumb ? '<span class="exp-thumb-badge">★ FOTO UTAMA</span>' : ''}
            </div>
            <div class="exp-polaroid-meta">
              <strong class="exp-polaroid-title">${p.title}</strong>
              <span class="exp-polaroid-caption">${p.caption}</span>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- OUTBOUND OFFICIAL ARCHIVE & INSTAGRAM EXPERIENCES -->
      ${gallery.doors ? `
        <!-- Spiritual Growth 3 Connected Doors / Paths -->
        <div class="exp-doors-section">
          <div class="exp-doors-header">
            <span class="exp-doors-badge">3 CONNECTED PATHS</span>
            <h4 class="exp-doors-title">${gallery.doorsTitle}</h4>
            <p class="exp-doors-desc">${gallery.doorsSubtitle}</p>
          </div>
          <div class="exp-doors-grid">
            ${gallery.doors.map(door => `
              <a href="${door.url}" target="_blank" rel="noopener noreferrer" class="exp-door-item exp-door-item--${door.id}" title="Buka arsip resmi ${door.title} (${door.handle}) di Instagram (Tab baru)">
                <div class="exp-door-top">
                  <span class="exp-door-label">${door.label}</span>
                  <span class="exp-door-arrow" aria-hidden="true">↗</span>
                </div>
                <strong class="exp-door-title">${door.title}</strong>
                <span class="exp-door-desc">${door.desc}</span>
                <span class="exp-door-handle">${door.cta}</span>
              </a>
            `).join('')}
          </div>
        </div>
      ` : `
        <!-- Outbound Official Documentation Card -->
        <div class="exp-modal-outbound-card">
          <div class="exp-modal-outbound-left">
            <span class="exp-outbound-stamp">OFFICIAL ARCHIVE</span>
            <span class="exp-outbound-hint">Ingin melihat dokumentasi asli &amp; cerita lengkap kegiatan ini?</span>
          </div>
          <a href="${gallery.instagram.url}" target="_blank" rel="noopener noreferrer" class="exp-outbound-link-btn" title="Buka profil resmi ${gallery.instagram.handle} di Instagram (Tab baru)">
            
            <span class="exp-outbound-text">${gallery.instagram.cta}</span>
          </a>
        </div>
      `}

      <!-- "LAEL, VERSI KAMU" INTERACTIVE CHARACTER CREATOR SECTION -->
      <div class="creator-interactive-container">
        <!-- Left: Live Avatar Stage -->
        <div class="avatar-stage-column">
          ${renderAvatarStageHtml(step)}
          <div class="avatar-tagline">“Lael, versi kamu!”</div>
        </div>

        <!-- Right: Category Tabs & Controls -->
        <div class="avatar-controls-column">
          <div class="creator-header-inline">
            <h3 class="creator-title-inline">Lael, Versi Kamu</h3>
            <span class="creator-hint-inline" id="creatorHintText">${hintText}</span>
          </div>

          <!-- Category Tabs with Locks -->
          <div id="tabsWrapper">
            ${renderTabsHtml(step, activeCat)}
          </div>

          <!-- Options Grid -->
          <div class="creator-options-grid" id="optionsGrid">
            ${renderOptionsGridHtml(activeCat)}
          </div>

          <!-- Action Bar (Randomizer & Reset) -->
          <div class="creator-action-bar">
            <button type="button" class="creator-action-btn creator-action-btn--random" id="btnRandomizeStep">
              <span>ACAK ${step === 4 ? 'WAJAHKU!' : (activeCat === 'eyes' ? 'MATA!' : (activeCat === 'mouth' ? 'MULUT!' : 'AKSESORI!'))}</span>
            </button>
            <button type="button" class="creator-action-btn creator-action-btn--reset" id="btnResetStep">
              <span>↺ ${step === 4 ? 'ULANG DARI AWAL' : 'RESET'}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- NEXT CHAPTER & PORTFOLIO ROUTE DISCOVERY FOOTER -->
      <div class="exp-modal-nav-footer">
        <div class="exp-next-chapter-box">
          <span class="exp-chapter-eyebrow">${gallery.nextChapter.label}</span>
          <a href="#experience" class="exp-chapter-internal-link" data-next-step="${gallery.nextChapter.step}" title="Lanjut ke bab berikutnya: ${gallery.nextChapter.title}">
            <span class="exp-chapter-link-title">${gallery.nextChapter.cta}</span>
          </a>
        </div>

        ${gallery.projectCta ? `
          <div class="exp-cross-nav-box">
            <a href="${gallery.projectCta.url}" class="exp-modal-cross-link exp-modal-cross-link--project" title="Jelajahi karya desain Lael di Showcase">
              
              <span>${gallery.projectCta.cta}</span>
            </a>
          </div>
        ` : ''}

        ${gallery.contactCta ? `
          <div class="exp-cross-nav-box">
            <a href="${gallery.contactCta.url}" class="exp-modal-cross-link exp-modal-cross-link--contact" title="Hubungi Lael untuk kolaborasi">
              
              <span>${gallery.contactCta.cta}</span>
            </a>
          </div>
        ` : ''}

        <div class="exp-modal-advance-wrap">
          <button type="button" class="btn-journey-advance" id="btnAdvanceModal">
            <span>${btnText}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  // Bind click & keyboard on polaroids to open Lightbox
  container.querySelectorAll('.exp-polaroid-item').forEach(item => {
    const handleOpen = () => {
      const idx = parseInt(item.getAttribute('data-img-idx'), 10);
      openExperienceLightbox(step, isNaN(idx) ? 0 : idx);
    };
    item.onclick = handleOpen;
    item.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleOpen();
      }
    };
  });

  // Bind tab switching
  function bindTabListeners() {
    container.querySelectorAll('.creator-tab').forEach(tab => {
      tab.onclick = () => {
        if (tab.classList.contains('is-locked') || tab.disabled) return;
        const cat = tab.getAttribute('data-cat');
        activeCat = cat;
        JourneyState.activeTabByStep[step] = cat;

        const tabsWrap = document.getElementById('tabsWrapper');
        if (tabsWrap) tabsWrap.innerHTML = renderTabsHtml(step, activeCat);
        const grid = document.getElementById('optionsGrid');
        if (grid) grid.innerHTML = renderOptionsGridHtml(activeCat);

        // Update button text
        const randBtn = document.getElementById('btnRandomizeStep');
        if (randBtn) {
          randBtn.innerHTML = `<span>ACAK ${step === 4 ? 'WAJAHKU!' : (activeCat === 'eyes' ? 'MATA!' : (activeCat === 'mouth' ? 'MULUT!' : 'AKSESORI!'))}</span>`;
        }

        bindTabListeners();
        bindOptionListeners();
      };
    });
  }

  // Bind option clicks
  function bindOptionListeners() {
    container.querySelectorAll('.opt-btn').forEach(btn => {
      btn.onclick = () => {
        const type = btn.getAttribute('data-type');
        const val = btn.getAttribute('data-val');

        if (type === 'eyes') {
          JourneyState.laelFace.eyes = val;
        } else if (type === 'mouth') {
          JourneyState.laelFace.mouth = val;
        } else if (type === 'accessories') {
          toggleAccessory(val);
        }

        // Live update avatar stage without full re-render
        updateAvatarStageLive(step);

        // Re-sync options grid selection states
        const grid = document.getElementById('optionsGrid');
        if (grid) grid.innerHTML = renderOptionsGridHtml(activeCat);
        bindOptionListeners();
      };
    });
  }

  // Bind Randomizer button
  const randBtn = document.getElementById('btnRandomizeStep');
  if (randBtn) {
    randBtn.onclick = () => {
      runRandomizeByStep(step);
      updateAvatarStageLive(step);
      const grid = document.getElementById('optionsGrid');
      if (grid) grid.innerHTML = renderOptionsGridHtml(activeCat);
      bindOptionListeners();
    };
  }

  // Bind Reset button
  const resetBtn = document.getElementById('btnResetStep');
  if (resetBtn) {
    resetBtn.onclick = () => {
      runResetAvatarByStep(step);
      updateAvatarStageLive(step);
      const grid = document.getElementById('optionsGrid');
      if (grid) grid.innerHTML = renderOptionsGridHtml(activeCat);
      bindOptionListeners();
    };
  }

  // Bind advance button
  const advanceBtn = document.getElementById('btnAdvanceModal');
  if (advanceBtn) {
    advanceBtn.onclick = () => advanceJourneyTo(nextStep);
  }

  // Bind internal next chapter links
  container.querySelectorAll('.exp-chapter-internal-link').forEach(link => {
    link.onclick = (e) => {
      e.preventDefault();
      const targetStep = parseInt(link.getAttribute('data-next-step'), 10);
      if (!isNaN(targetStep)) {
        advanceJourneyTo(targetStep);
      }
    };
  });

  // Bind cross-section internal links (Project, Contact)
  container.querySelectorAll('.exp-modal-cross-link').forEach(link => {
    link.onclick = (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        backdrop.classList.remove('is-active');
        const targetSection = document.querySelector(href);
        if (targetSection) {
          setTimeout(() => {
            targetSection.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        }
      }
    };
  });

  bindTabListeners();
  bindOptionListeners();
  backdrop.classList.add('is-active');
}

// 14. PHOTOBOOTH MODAL (Istana Emas)
let activeCameraStream = null;

function renderPhotoboothModal(container) {
  const eyes = JourneyState.laelFace.eyes || 'terbuka';
  let mouth = JourneyState.laelFace.mouth || 'kelinci';
  if (mouth === 'melet') {
    mouth = 'kelinci';
    JourneyState.laelFace.mouth = 'kelinci';
  }
  const accs = Array.isArray(JourneyState.laelFace.accessories) ? JourneyState.laelFace.accessories : [];
  const eyeCfg = EYE_OPTIONS.find(e => e.id === eyes) || EYE_OPTIONS[0];
  const mouthCfg = MOUTH_OPTIONS.find(m => m.id === mouth) || MOUTH_OPTIONS[0];

  const showBow = accs.includes('pita');
  const showFlower = accs.includes('bunga');
  const showGlasses = accs.includes('kacamata');
  const showStar = accs.includes('bintang');

  const isSmileL = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kiri' || eyeCfg.id === 'mengantuk';
  const isSmileR = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kanan' || eyeCfg.id === 'mengantuk';

  container.innerHTML = `
    <div class="exp-story-modal exp-photobooth-modal">
      <div class="exp-modal-header-banner">
        <span class="exp-modal-badge">★ ISTANA EMAS TERBUKA! ★</span>
        <h2 class="exp-modal-title">LAEL, VERSI KAMU</h2>
        <span class="exp-modal-meta">CEPIKA CEPIKI! · Photo Booth Arcade</span>
      </div>

      <p class="exp-modal-desc" style="margin: 4px 0 20px 0; text-align: center;">
        Hore! Kamu sudah melewati seluruh perjalanan Lael. Sekarang abadikan fotomu bareng Lael versi kamu sendiri!
      </p>

      <!-- Photobooth Viewport: Wide Landscape Frame -->
      <div class="photobooth-landscape-container">
        <div class="photobooth-camera-frame" id="cameraStreamBox">
          <video id="expCameraVideo" autoplay playsinline muted></video>
          <canvas id="expCameraCanvas" style="display:none;"></canvas>

          <!-- Companion INSIDE Camera Frame on the RIGHT (36% width) -->
          <div class="photobooth-character-inside">
            <div class="lael-avatar-stage">
              <img src="asset/image/EXPERIENCE/experience_page_element-57.png" class="lael-avatar-base" alt="Lael Companion" />
              <div class="lael-avatar-layer layer-eyes">
                <img src="${eyeCfg.leftSrc}" class="feature-part eye-left ${isSmileL ? 'eye-smile-adj' : ''}" alt="Eye L" />
                <img src="${eyeCfg.rightSrc}" class="feature-part eye-right ${isSmileR ? 'eye-smile-adj' : ''}" alt="Eye R" />
              </div>
              <div class="lael-avatar-layer layer-mouth">
                <img src="${mouthCfg.src}" class="feature-part mouth-main mouth-${mouthCfg.id}" alt="Mouth" />
              </div>
              <div class="lael-avatar-layer layer-accessories">
                <img src="asset/image/EXPERIENCE/experience_page_element-65.png" class="feature-part acc-bow" 
                     style="display: ${showBow ? 'block' : 'none'};" alt="Pita" />
                <img src="asset/image/EXPERIENCE/experience_page_element-60.png" class="feature-part acc-flower" 
                     style="display: ${showFlower ? 'block' : 'none'};" alt="Bunga" />
                <div class="feature-part acc-glasses" style="display: ${showGlasses ? 'flex' : 'none'};">
                  <div class="acc-glasses-lens"></div>
                  <div class="acc-glasses-bridge"></div>
                  <div class="acc-glasses-lens"></div>
                </div>
                <div class="feature-part acc-star" style="display: ${showStar ? 'block' : 'none'};">✦</div>
              </div>
            </div>
          </div>

          <!-- Countdown Overlay -->
          <div class="camera-countdown-overlay" id="cameraCountdown">3</div>
          <div class="camera-flash-overlay" id="cameraFlash"></div>
        </div>

        <!-- Snap Action: Centered directly underneath camera frame -->
        <div class="photobooth-controls-bar" id="photoControlsBar">
          <button type="button" class="btn-journey-advance btn-snap-center" id="btnSnapPhoto">
            <span>AMBIL FOTO!</span>
          </button>
          <p class="photobooth-hint">Senyum ke kamera... 3 detik hitungan mundur!</p>
        </div>

        <!-- Result Card Preview -->
        <div class="photobooth-result-view" id="photoResultView" style="display:none;">
          <div class="polaroid-final-card" id="polaroidFinalCard">
            <img id="polaroidFinalImg" alt="Hasil Foto Polaroid Lael">
          </div>
          <div class="photobooth-actions-row">
            <a class="btn-journey-advance" id="btnDownloadPhoto" download="lael-photobooth.png" href="#">
              <span>UNDUH FOTO (PNG)</span>
            </a>
            <button type="button" class="btn-fast-cv btn-finish-journey" id="btnRetakePhoto">
              <span>FOTO ULANG</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Bottom Button: Jelajahi Peta Perjalanan Kembali -->
      <div class="photobooth-bottom-nav">
        <button type="button" class="btn-fast-cv btn-finish-journey" id="btnFinishJourney">
          <span>JELAJAHI PETA PERJALANAN KEMBALI</span>
        </button>
      </div>
    </div>
  `;

  // Start Camera
  startCamera();

  document.getElementById('btnSnapPhoto').onclick = () => {
    runPhotoCountdown();
  };

  document.getElementById('btnRetakePhoto').onclick = () => {
    document.getElementById('photoResultView').style.display = 'none';
    document.getElementById('cameraStreamBox').style.display = 'flex';
    document.getElementById('photoControlsBar').style.display = 'flex';
    startCamera();
  };

  document.getElementById('btnFinishJourney').onclick = () => {
    JourneyState.isCompleted = true;
    updateMapProgressUI();
    closeModal();
  };
}

function startCamera() {
  const video = document.getElementById('expCameraVideo');
  if (!video) return;

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } })
      .then(stream => {
        activeCameraStream = stream;
        video.srcObject = stream;
      })
      .catch(() => {
        drawSimulatedSelfieBackground(video);
      });
  } else {
    drawSimulatedSelfieBackground(video);
  }
}

function drawSimulatedSelfieBackground(video) {
  if (video) {
    video.style.background = 'radial-gradient(ellipse at 35% 50%, #3B82F6 0%, #1E3A8A 55%, #0F172A 100%)';
  }
}

function stopCamera() {
  if (activeCameraStream) {
    activeCameraStream.getTracks().forEach(track => track.stop());
    activeCameraStream = null;
  }
}

function runPhotoCountdown() {
  const countdownEl = document.getElementById('cameraCountdown');
  let count = 3;
  countdownEl.textContent = count;
  countdownEl.classList.add('is-active');

  const timer = setInterval(() => {
    count--;
    if (count > 0) {
      countdownEl.textContent = count;
    } else {
      clearInterval(timer);
      countdownEl.classList.remove('is-active');

      const flashEl = document.getElementById('cameraFlash');
      flashEl.classList.add('is-flashing');
      setTimeout(() => flashEl.classList.remove('is-flashing'), 400);

      snapPolaroidPhoto();
    }
  }, 900);
}

function snapPolaroidPhoto() {
  soundManager.play('success');
  window.snapPolaroidPhoto = snapPolaroidPhoto;
  const video = document.getElementById('expCameraVideo');
  const canvas = document.getElementById('expCameraCanvas');
  const resultView = document.getElementById('photoResultView');
  const resultImg = document.getElementById('polaroidFinalImg');
  const downloadLink = document.getElementById('btnDownloadPhoto');
  const cameraBox = document.getElementById('cameraStreamBox');
  const controlsBar = document.getElementById('photoControlsBar');

  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Landscape Polaroid Canvas: 720 x 560
  canvas.width = 720;
  canvas.height = 560;

  // 1. Polaroid White Photo Card Base
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, 720, 560);

  // Subtle Outer Border
  ctx.strokeStyle = '#232720';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 716, 556);

  // 2. Landscape Photo Area (Aspect ratio ~1.6 : 1 = 656 x 410)
  const photoW = 656;
  const photoH = 410;
  const photoX = 32;
  const photoY = 32;

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(photoX, photoY, photoW, photoH);

  if (video && video.videoWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    ctx.translate(photoX + photoW, photoY);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, photoW, photoH);
    ctx.restore();
  } else {
    // Simulated selfie canvas gradient
    const grad = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
    grad.addColorStop(0, '#3B82F6');
    grad.addColorStop(0.5, '#1E3A8A');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(photoX, photoY, photoW, photoH);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Halo dari Istana Emas! ✦', photoX + photoW * 0.35, photoY + photoH * 0.45);
    ctx.font = '600 15px "Space Mono", monospace';
    ctx.fillText('[Kamera Disimulasikan]', photoX + photoW * 0.35, photoY + photoH * 0.45 + 32);
  }

  // 3. Draw Custom Lael Avatar Companion in bottom-right corner of photo (~36% width)
  const compW = 240;
  const compH = Math.round(compW * (684 / 713));
  const compX = photoX + photoW - compW - 14;
  const compY = photoY + photoH - compH;

  const baseImg = new Image();
  baseImg.onload = () => {
    ctx.drawImage(baseImg, compX, compY, compW, compH);

    // Draw eyes
    const eyeCfg = EYE_OPTIONS.find(e => e.id === JourneyState.laelFace.eyes) || EYE_OPTIONS[0];
    const isSmileL = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kiri' || eyeCfg.id === 'mengantuk';
    const isSmileR = eyeCfg.id === 'tersenyum' || eyeCfg.id === 'kedip-kanan' || eyeCfg.id === 'mengantuk';
    const eyeLImg = new Image();
    const eyeRImg = new Image();
    eyeLImg.onload = () => {
      ctx.drawImage(eyeLImg, compX + compW * 0.22, compY + compH * (isSmileL ? 0.385 : 0.365), compW * 0.27, compH * 0.22);
    };
    eyeRImg.onload = () => {
      ctx.drawImage(eyeRImg, compX + compW * 0.51, compY + compH * (isSmileR ? 0.385 : 0.365), compW * 0.27, compH * 0.22);
    };
    eyeLImg.src = eyeCfg.leftSrc;
    eyeRImg.src = eyeCfg.rightSrc;

    // Draw mouth
    let mouthId = JourneyState.laelFace.mouth || 'kelinci';
    if (mouthId === 'melet') mouthId = 'kelinci';
    const mouthCfg = MOUTH_OPTIONS.find(m => m.id === mouthId) || MOUTH_OPTIONS[0];
    const mouthImg = new Image();
    mouthImg.onload = () => {
      let mw = compW * 0.23;
      let mh = compH * 0.14;
      let my = compY + compH * 0.555;
      if (mouthCfg.id === 'tertawa') {
        mw = compW * 0.20;
        mh = compH * 0.17;
        my = compY + compH * 0.555;
      } else if (mouthCfg.id === 'senyum') {
        mw = compW * 0.24;
        mh = compH * 0.08;
        my = compY + compH * 0.585;
      } else if (mouthCfg.id === 'ceria') {
        mw = compW * 0.17;
        mh = compH * 0.18;
        my = compY + compH * 0.55;
      } else if (mouthCfg.id === 'manyun') {
        mw = compW * 0.12;
        mh = compH * 0.16;
        my = compY + compH * 0.56;
      }
      const mx = compX + (compW - mw) / 2;
      ctx.drawImage(mouthImg, mx, my, mw, mh);
    };
    mouthImg.src = mouthCfg.src;

    // Draw accessories
    const accs = JourneyState.laelFace.accessories || [];
    if (accs.includes('pita')) {
      const bowImg = new Image();
      bowImg.onload = () => {
        ctx.drawImage(bowImg, compX + compW * 0.05, compY + compH * 0.32, compW * 0.34, compH * 0.26);
      };
      bowImg.src = 'asset/image/EXPERIENCE/experience_page_element-65.png';
    }
    if (accs.includes('bunga')) {
      const flowerImg = new Image();
      flowerImg.onload = () => {
        ctx.drawImage(flowerImg, compX + compW * 0.71, compY + compH * 0.36, compW * 0.25, compH * 0.24);
      };
      flowerImg.src = 'asset/image/EXPERIENCE/experience_page_element-60.png';
    }
  };
  baseImg.src = 'asset/image/EXPERIENCE/experience_page_element-57.png';

  // 4. Clean Caption using Portfolio Brand Fonts (Plus Jakarta Sans & Space Mono)
  const now = new Date();
  const dateStr = now.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });
  ctx.fillStyle = '#AF1F24';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Lael, versi kamu ♡', 38, 482);

  ctx.fillStyle = '#4A5B40';
  ctx.font = '700 13px "Space Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`Perjalanan Istana Emas · ${dateStr}`, 38, 512);

  // 5. Convert to data URL after brief composition delay
  setTimeout(() => {
    const dataUrl = canvas.toDataURL('image/png');
    if (resultImg) resultImg.src = dataUrl;
    if (downloadLink) downloadLink.href = dataUrl;

    if (cameraBox) cameraBox.style.display = 'none';
    if (controlsBar) controlsBar.style.display = 'none';
    if (resultView) resultView.style.display = 'flex';
    stopCamera();
  }, 250);
}
window.snapPolaroidPhoto = snapPolaroidPhoto;

// 15. ADVANCE JOURNEY
function advanceJourneyTo(targetStep) {
  closeModal();
  updatePonyMarkerPosition(targetStep);

  setTimeout(() => {
    if (!JourneyState.unlockedSteps.includes(targetStep)) {
      JourneyState.unlockedSteps.push(targetStep);
    }
    JourneyState.currentStep = targetStep;
    updateMapProgressUI();
    openStepModal(targetStep);
  }, 850);
}

// 16. FAST CV QUICK MODAL
function openCvQuickModal() {
  const backdrop = document.getElementById('expModalBackdrop');
  const container = document.getElementById('expModalDynamicContent');
  if (!backdrop || !container) return;

  container.innerHTML = `
    <div class="exp-story-modal exp-cv-modal">
      <div class="exp-modal-header-banner">
        <span class="exp-modal-badge">CURRICULUM VITAE</span>
        <h2 class="exp-modal-title">Jejak Pengalaman Lael</h2>
        <span class="exp-modal-meta">Ringkasan Pengalaman Organisasi &amp; Desain</span>
      </div>

      <div class="cv-timeline-list" style="margin-top: 18px;">
        <div class="cv-item-card">
          <div class="cv-item-thumb-wrap" role="button" tabindex="0" data-cv-step="4" title="Klik untuk membuka foto besar (Himpunan Mahasiswa DKV)">
            <img src="asset/image/EXPERIENCE/Himpunan-Mahasiswa-dkv/HM-DKV-THUMB.png" alt="BPH HMDKV UPH Thumbnail" loading="lazy">
            <span class="cv-item-zoom-pill">1 Foto</span>
          </div>
          <div class="cv-item-content">
            <div class="cv-item-header">
              <h3 class="cv-item-title">BPH Himpunan Mahasiswa DKV UPH</h3>
              <span class="cv-item-year">2025–2027</span>
            </div>
            <span class="cv-item-cat">Organisasi · Kepengurusan</span>
            <p class="cv-item-desc">Menjadi bagian dari kepengurusan BPH Himpunan Mahasiswa DKV UPH dan terlibat dalam perjalanan organisasi serta berbagai kegiatan mahasiswa.</p>
            <div class="cv-item-links-row">
              <a href="https://www.instagram.com/hmdkv_uph/" target="_blank" rel="noopener noreferrer" class="cv-item-ig-link" title="Dokumentasi resmi di Instagram @hmdkv_uph (Tab Baru)">
                <span>SCROLL ON @hmdkv_uph ↗</span>
              </a>
              <a href="#experience" class="cv-item-map-jump-btn" data-cv-jump="4">
                <span>Buka di Peta →</span>
              </a>
            </div>
          </div>
        </div>

        <div class="cv-item-card">
          <div class="cv-item-thumb-wrap" role="button" tabindex="0" data-cv-step="3" title="Klik untuk membuka galeri foto (Spiritual Growth)">
            <img src="asset/image/EXPERIENCE/spiritual-growth/SG-DDM-THUMB.png" alt="Spiritual Growth Thumbnail" loading="lazy">
            <span class="cv-item-zoom-pill">3 Foto</span>
          </div>
          <div class="cv-item-content">
            <div class="cv-item-header">
              <h3 class="cv-item-title">DDM Spiritual Growth</h3>
              <span class="cv-item-year">2025–2026</span>
            </div>
            <span class="cv-item-cat">Anggota · Design, Documentation &amp; Multimedia</span>
            <p class="cv-item-desc">Menjadi bagian dari DDM Spiritual Growth dengan fokus pada design, documentation, dan multimedia untuk mendukung berbagai kegiatan pelayanan.</p>
            <div class="cv-item-links-row">
              <div class="cv-doors-mini-group">
                <span class="cv-doors-label">3 Pintu:</span>
                <a href="https://www.instagram.com/sg_uph/" target="_blank" rel="noopener noreferrer" class="cv-item-ig-link" title="Buka @sg_uph">@sg_uph ↗</a>
                <a href="https://www.instagram.com/missiontrip_uph/" target="_blank" rel="noopener noreferrer" class="cv-item-ig-link" title="Buka @missiontrip_uph">@missiontrip_uph ↗</a>
                <a href="https://www.instagram.com/youthcamp_uph/" target="_blank" rel="noopener noreferrer" class="cv-item-ig-link" title="Buka @youthcamp_uph">@youthcamp_uph ↗</a>
              </div>
              <a href="#experience" class="cv-item-map-jump-btn" data-cv-jump="3">
                <span>Buka di Peta →</span>
              </a>
            </div>
          </div>
        </div>

        <div class="cv-item-card">
          <div class="cv-item-thumb-wrap" role="button" tabindex="0" data-cv-step="2" title="Klik untuk membuka galeri foto (Mission Trip)">
            <img src="asset/image/EXPERIENCE/mission-trip-2026/DESAIN-THUMB.png" alt="Mission Trip SG Thumbnail" loading="lazy">
            <span class="cv-item-zoom-pill">5 Foto</span>
          </div>
          <div class="cv-item-content">
            <div class="cv-item-header">
              <h3 class="cv-item-title">Panitia DDM Mission Trip SG</h3>
              <span class="cv-item-year">2025</span>
            </div>
            <span class="cv-item-cat">Committee · Design</span>
            <p class="cv-item-desc">Berperan dalam tim DDM Mission Trip SG, khususnya dalam kebutuhan desain untuk mendukung kegiatan Mission Trip.</p>
            <div class="cv-item-links-row">
              <a href="https://www.instagram.com/missiontrip_uph/" target="_blank" rel="noopener noreferrer" class="cv-item-ig-link" title="Dokumentasi resmi di Instagram @missiontrip_uph (Tab Baru)">
                <span>FOLLOW @missiontrip_uph ↗</span>
              </a>
              <a href="#experience" class="cv-item-map-jump-btn" data-cv-jump="2">
                <span>Buka di Peta →</span>
              </a>
            </div>
          </div>
        </div>

        <div class="cv-item-card">
          <div class="cv-item-thumb-wrap" role="button" tabindex="0" data-cv-step="1" title="Klik untuk membuka galeri foto (Mari Membaca 9)">
            <img src="asset/image/EXPERIENCE/mari-membaca-9/DESAIN-THUMB.png" alt="Mari Membaca 9 Thumbnail" loading="lazy">
            <span class="cv-item-zoom-pill">2 Foto</span>
          </div>
          <div class="cv-item-content">
            <div class="cv-item-header">
              <h3 class="cv-item-title">Panitia DDM Mari Membaca 9</h3>
              <span class="cv-item-year">2025</span>
            </div>
            <span class="cv-item-cat">Committee · Design</span>
            <p class="cv-item-desc">Berperan dalam tim DDM Mari Membaca 9, khususnya dalam kebutuhan desain untuk mendukung penyelenggaraan acara.</p>
            <div class="cv-item-links-row">
              <a href="https://www.instagram.com/marimembaca_slc/" target="_blank" rel="noopener noreferrer" class="cv-item-ig-link" title="Dokumentasi resmi di Instagram @marimembaca_slc (Tab Baru)">
                <span>SEE MORE @marimembaca_slc ↗</span>
              </a>
              <a href="#experience" class="cv-item-map-jump-btn" data-cv-jump="1">
                <span>Buka di Peta →</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div class="cv-modal-footer">
        <button type="button" class="btn-cv-return-flow" id="btnReturnToAdventure">
          <span>KEMBALI KE PETUALANGAN</span>
        </button>
      </div>
    </div>
  `;

  // Bind click & keyboard on CV thumbnail wraps to open Lightbox
  container.querySelectorAll('.cv-item-thumb-wrap').forEach(wrap => {
    const handleOpen = () => {
      const step = parseInt(wrap.getAttribute('data-cv-step'), 10);
      if (!isNaN(step)) {
        openExperienceLightbox(step, 0);
      }
    };
    wrap.onclick = handleOpen;
    wrap.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleOpen();
      }
    };
  });

  // Bind "Buka di Peta →" jumps from CV list
  container.querySelectorAll('.cv-item-map-jump-btn').forEach(btn => {
    btn.onclick = (e) => {
      e.preventDefault();
      const jumpStep = parseInt(btn.getAttribute('data-cv-jump'), 10);
      if (!isNaN(jumpStep)) {
        advanceJourneyTo(jumpStep);
      }
    };
  });

  document.getElementById('btnReturnToAdventure').onclick = () => {
    closeModal();
  };

  backdrop.classList.add('is-active');
}

// 17. CLOSE MODAL
function closeModal() {
  soundManager.play('modalClose');
  const backdrop = document.getElementById('expModalBackdrop');
  if (backdrop) backdrop.classList.remove('is-active');
  stopCamera();
}

// 17.5. EXPERIENCE PHOTO LIGHTBOX ENGINE
let currentLightboxGallery = null;
let currentLightboxIndex = 0;

function openExperienceLightbox(step, initialIndex = 0) {
  soundManager.play('modalOpen');
  const gallery = EXPERIENCE_GALLERIES[step];
  if (!gallery || !gallery.images || !gallery.images.length) return;

  currentLightboxGallery = gallery;
  currentLightboxIndex = Math.max(0, Math.min(initialIndex, gallery.images.length - 1));

  const backdrop = document.getElementById('expLightboxBackdrop');
  if (!backdrop) return;

  renderLightboxContent();

  backdrop.removeAttribute('hidden');
  void backdrop.offsetWidth; // force reflow
  backdrop.classList.add('is-open', 'is-active');

  document.addEventListener('keydown', handleLightboxKeydown);
}

function renderLightboxContent() {
  if (!currentLightboxGallery) return;
  const gallery = currentLightboxGallery;
  const currentImg = gallery.images[currentLightboxIndex];

  const titleEl = document.getElementById('expLightboxExpTitle');
  const counterEl = document.getElementById('expLightboxCounter');
  const imgEl = document.getElementById('expLightboxImg');
  const imgTitleEl = document.getElementById('expLightboxImgTitle');
  const imgCaptionEl = document.getElementById('expLightboxImgCaption');
  const prevBtn = document.getElementById('expLightboxArrowPrev');
  const nextBtn = document.getElementById('expLightboxArrowNext');
  const thumbsStrip = document.getElementById('expLightboxThumbsStrip');

  if (titleEl) titleEl.textContent = gallery.experienceTitle;
  if (counterEl) counterEl.textContent = `${currentLightboxIndex + 1} / ${gallery.images.length}`;

  if (imgEl) {
    imgEl.style.opacity = '0.3';
    imgEl.style.transform = 'scale(0.98)';
    setTimeout(() => {
      imgEl.src = currentImg.src;
      imgEl.alt = currentImg.alt || currentImg.caption || '';
      imgEl.style.opacity = '1';
      imgEl.style.transform = 'scale(1)';
    }, 60);
  }

  if (imgTitleEl) {
    imgTitleEl.innerHTML = `
      ${currentImg.isThumb ? '<span class="exp-lightbox-tag-primary">★ FOTO UTAMA</span> ' : ''}
      ${currentImg.title}
    `;
  }

  const igData = currentImg.instagram || gallery.instagram;
  if (imgCaptionEl) {
    imgCaptionEl.innerHTML = `
      <span class="exp-lightbox-caption-text">${currentImg.caption}</span>
      ${igData ? `
        <div class="exp-lightbox-outbound-wrap">
          <span class="exp-lb-outbound-label">Arsip Dokumentasi Asli:</span>
          <a href="${igData.url}" target="_blank" rel="noopener noreferrer" class="exp-lightbox-outbound-link" title="Buka ${igData.handle} di Instagram (Tab baru)">
            
            <span>${igData.cta}</span>
          </a>
        </div>
      ` : ''}
    `;
  }

  // Arrow controls
  const hasMultiple = gallery.images.length > 1;
  if (prevBtn) {
    prevBtn.style.display = hasMultiple ? 'flex' : 'none';
    prevBtn.disabled = currentLightboxIndex <= 0;
    prevBtn.classList.toggle('is-disabled', currentLightboxIndex <= 0);
  }
  if (nextBtn) {
    nextBtn.style.display = hasMultiple ? 'flex' : 'none';
    nextBtn.disabled = currentLightboxIndex >= gallery.images.length - 1;
    nextBtn.classList.toggle('is-disabled', currentLightboxIndex >= gallery.images.length - 1);
  }

  // Thumbnails Strip
  if (thumbsStrip) {
    if (hasMultiple) {
      thumbsStrip.style.display = 'flex';
      thumbsStrip.innerHTML = gallery.images.map((img, idx) => `
        <button type="button" class="exp-lightbox-thumb-btn ${idx === currentLightboxIndex ? 'is-active' : ''}"
                data-idx="${idx}"
                aria-label="Lihat foto ${idx + 1}: ${img.title}"
                title="${img.title}">
          <img src="${img.src}" alt="${img.title}" loading="lazy">
          ${img.isThumb ? '<span class="thumb-mini-star" title="Foto Utama">★</span>' : ''}
        </button>
      `).join('');

      thumbsStrip.querySelectorAll('.exp-lightbox-thumb-btn').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          if (!isNaN(idx) && idx !== currentLightboxIndex) {
            currentLightboxIndex = idx;
            renderLightboxContent();
          }
        };
      });
    } else {
      thumbsStrip.style.display = 'none';
      thumbsStrip.innerHTML = '';
    }
  }
}

function navigateLightbox(delta) {
  if (!currentLightboxGallery) return;
  const total = currentLightboxGallery.images.length;
  if (total <= 1) return;
  const newIndex = currentLightboxIndex + delta;
  if (newIndex >= 0 && newIndex < total) {
    currentLightboxIndex = newIndex;
    renderLightboxContent();
  }
}

function closeExperienceLightbox() {
  soundManager.play('modalClose');
  const backdrop = document.getElementById('expLightboxBackdrop');
  if (backdrop) {
    backdrop.classList.remove('is-open', 'is-active');
    setTimeout(() => {
      backdrop.setAttribute('hidden', '');
    }, 220);
  }
  document.removeEventListener('keydown', handleLightboxKeydown);
  currentLightboxGallery = null;
}

function handleLightboxKeydown(e) {
  if (e.key === 'Escape') {
    e.preventDefault();
    closeExperienceLightbox();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    navigateLightbox(-1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    navigateLightbox(1);
  }
}

// 18. INITIALIZE EXPERIENCE SECTION
function initExperienceSection() {
  const mapBoard = document.getElementById('expMapBoard');
  if (!mapBoard) return;

  // Bind landmarks
  LANDMARKS.forEach(lm => {
    const el = document.getElementById(lm.id);
    if (!el) return;
    el.onclick = () => {
      const isUnlocked = JourneyState.unlockedSteps.includes(lm.step) || JourneyState.isCompleted;
      if (isUnlocked) {
        JourneyState.currentStep = lm.step;
        updatePonyMarkerPosition(lm.step);
        updateMapProgressUI();
        openStepModal(lm.step);
      } else {
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = 'shake 0.4s ease';
      }
    };
  });

  // Top progress bar nodes
  document.querySelectorAll('.progress-node').forEach(node => {
    node.onclick = () => {
      const step = parseInt(node.getAttribute('data-step'), 10);
      const isUnlocked = JourneyState.unlockedSteps.includes(step) || JourneyState.isCompleted;
      if (isUnlocked) {
        JourneyState.currentStep = step;
        updatePonyMarkerPosition(step);
        updateMapProgressUI();
        openStepModal(step);
      }
    };
  });

  // Fast CV Button
  const btnCv = document.getElementById('btnOpenCvModal');
  if (btnCv) {
    btnCv.onclick = openCvQuickModal;
  }

  // Close modal button
  const closeBtn = document.getElementById('expModalCloseBtn');
  if (closeBtn) {
    closeBtn.onclick = closeModal;
  }

  // Close on backdrop click outside card
  const backdrop = document.getElementById('expModalBackdrop');
  if (backdrop) {
    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeModal();
    };
  }

  // Escape key support
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop && backdrop.classList.contains('is-active')) {
      closeModal();
    }
  });

  // Experience Photo Lightbox controls
  const lbClose = document.getElementById('expLightboxCloseBtn');
  if (lbClose) lbClose.onclick = closeExperienceLightbox;

  const lbBackdrop = document.getElementById('expLightboxBackdrop');
  if (lbBackdrop) {
    lbBackdrop.onclick = (e) => {
      if (e.target === lbBackdrop) closeExperienceLightbox();
    };
  }

  const lbPrev = document.getElementById('expLightboxArrowPrev');
  if (lbPrev) lbPrev.onclick = () => navigateLightbox(-1);

  const lbNext = document.getElementById('expLightboxArrowNext');
  if (lbNext) lbNext.onclick = () => navigateLightbox(1);

  // Bind crawlable SEO hub & internal chapter jump links
  document.querySelectorAll('[data-exp-jump]').forEach(link => {
    link.addEventListener('click', (e) => {
      const step = parseInt(link.getAttribute('data-exp-jump'), 10);
      if (!isNaN(step)) {
        e.preventDefault();
        const mapBoard = document.getElementById('expMapBoard');
        if (mapBoard) {
          mapBoard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        setTimeout(() => advanceJourneyTo(step), 250);
      }
    });
  });

  // Deep-linking & initial UI render (?mapStep=0..5, ?expStep=1..5, ?expLightbox=1..4, ?expCv=1)
  const expParams = new URLSearchParams(window.location.search);
  const mapStepParam = parseInt(expParams.get('mapStep'), 10);
  if (!isNaN(mapStepParam) && mapStepParam >= 0 && mapStepParam <= 5) {
    JourneyState.currentStep = mapStepParam;
    JourneyState.unlockedSteps = [];
    for (let s = 0; s <= mapStepParam; s++) {
      JourneyState.unlockedSteps.push(s);
    }
    updatePonyMarkerPosition(mapStepParam);
    updateMapProgressUI();
  } else {
    updatePonyMarkerPosition(0);
    updateMapProgressUI();
  }

  if (expParams.get('scroll') === 'map') {
    setTimeout(() => {
      const mapBoard = document.getElementById('expMapBoard');
      if (mapBoard) mapBoard.scrollIntoView({ behavior: 'instant', block: 'center' });
    }, 400);
  }
  const deepLb = parseInt(expParams.get('expLightbox'), 10);
  const deepStep = parseInt(expParams.get('expStep'), 10);
  const deepCv = expParams.get('expCv');

  if (deepLb >= 1 && deepLb <= 4) {
    const imgIdx = parseInt(expParams.get('img'), 10) || 0;
    setTimeout(() => openExperienceLightbox(deepLb, imgIdx), 200);
  } else if (deepStep >= 1 && deepStep <= 5) {
    const deepTab = expParams.get('expTab');
    const deepEye = expParams.get('expEye');
    const deepMouth = expParams.get('expMouth');
    if (deepEye) JourneyState.laelFace.eyes = deepEye;
    if (deepMouth) JourneyState.laelFace.mouth = deepMouth;
    if (deepTab) JourneyState.activeTabByStep[deepStep] = deepTab;

    setTimeout(() => {
      openStepModal(deepStep);
      if (deepTab) {
        const tabBtn = document.querySelector(`.creator-tab[data-cat="${deepTab}"]`);
        if (tabBtn) tabBtn.click();
      }
      if (expParams.get('scroll') === 'bottom') {
        setTimeout(() => {
          const card = document.querySelector('.exp-modal-card');
          if (card) card.scrollTop = card.scrollHeight;
        }, 150);
      } else if (expParams.get('scroll') === 'creator') {
        setTimeout(() => {
          const creator = document.querySelector('.creator-interactive-container');
          if (creator) creator.scrollIntoView({ behavior: 'instant', block: 'center' });
        }, 150);
      }
    }, 200);
  } else if (deepCv === '1' || deepCv === 'true') {
    setTimeout(() => openCvQuickModal(), 200);
  }
}

window.initExperienceSection = initExperienceSection;

/* ==========================================================================
   7. Contact Section: Scrapbook Interactive System & Digital Letter Modal
   ========================================================================== */
function initContactSection() {
  const emailCard = document.getElementById('contactEmailCard');
  const igCard = document.getElementById('contactIgCard');
  const modalOverlay = document.getElementById('letterModalOverlay');
  const modalClose = document.getElementById('letterModalClose');
  const modalBackdrop = document.getElementById('letterModalBackdrop');
  const letterForm = document.getElementById('letterModalForm');

  function openLetterModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.add('is-open');
    modalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      const senderInput = document.getElementById('letterSender');
      if (senderInput) senderInput.focus();
    }, 100);
  }

  function closeLetterModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove('is-open');
    modalOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (emailCard) {
      emailCard.focus();
    }
  }

  // Card 1: KIRIM SURAT (Interactive Letter Postcard)
  if (emailCard) {
    emailCard.addEventListener('click', (e) => {
      openLetterModal();
    });

    emailCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLetterModal();
      }
    });
  }

  // Card 2: MAMPIR KE IG (Instagram Postcard)
  if (igCard) {
    igCard.addEventListener('click', (e) => {
      if (!e.target.closest('a')) {
        window.open('https://www.instagram.com/laelputriydi/', '_blank', 'noopener,noreferrer');
      }
    });

    igCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        window.open('https://www.instagram.com/laelputriydi/', '_blank', 'noopener,noreferrer');
      }
    });
  }

  // Modal Close Handlers
  if (modalClose) {
    modalClose.addEventListener('click', closeLetterModal);
  }

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', closeLetterModal);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('is-open')) {
      closeLetterModal();
    }
  });

  // Modal Form Submission: Mailto composer
  if (letterForm) {
    letterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const senderInput = document.getElementById('letterSender');
      const ccInput = document.getElementById('letterCc');
      const subjectInput = document.getElementById('letterSubject');
      const messageInput = document.getElementById('letterMessage');

      const sender = senderInput ? senderInput.value.trim() : '';
      const cc = ccInput ? ccInput.value.trim() : '';
      const subject = (subjectInput && subjectInput.value.trim()) || 'Surat dari pengunjung portfolio Lael';
      const message = messageInput ? messageInput.value.trim() : '';

      let bodyText = message;
      if (sender) {
        bodyText = `Dari: ${sender}\n\n${message}`;
      }

      let mailtoUrl = `mailto:laelputriyadi18@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
      if (cc) {
        mailtoUrl += `&cc=${encodeURIComponent(cc)}`;
      }

      window.location.href = mailtoUrl;
      closeLetterModal();
    });
  }
}

window.initContactSection = initContactSection;


