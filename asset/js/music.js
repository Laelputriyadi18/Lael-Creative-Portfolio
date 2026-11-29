/**
 * Lael's Portfolio — Background Soundtrack Engine ("Lael's Little Adventure")
 *
 * - Plays local soundtrack: asset/image/AUDIO/laels-little-adventure.mp3
 * - Ambient volume (~0.18) with gentle fade-in / fade-out
 * - Seamless loop (`loop`), lazy-loaded (`preload="none"`) for fast initial page load
 * - NEVER autoplays before user interaction
 * - On homepage: starts softly right after the visitor completes the welcome/pantun card flow
 * - Separate from UI sound effects (uses its own localStorage key: `lael_music_enabled`)
 * - Works cleanly across index.html, derby.html, and projects/* pages
 */
(function () {
  'use strict';

  // Prevent duplicate initialization / duplicate audio elements
  if (window.laelMusic) return;

  const STORAGE_KEY = 'lael_music_enabled';
  const TARGET_VOLUME = 0.18;
  const PRIMARY_REL_PATH = 'asset/image/AUDIO/laels-little-adventure.mp3';
  const FALLBACK_REL_PATH = 'audio/laels-little-adventure.mp3';

  // Resolve project root prefix cleanly from this script's own src attribute
  function getRootPrefix() {
    const current = document.currentScript;
    const scriptSrc = current && current.getAttribute('src');
    if (scriptSrc) {
      const idx = scriptSrc.indexOf('asset/js/music.js');
      if (idx >= 0) {
        return scriptSrc.slice(0, idx);
      }
    }
    const path = window.location.pathname || '';
    if (path.includes('/projects/') && !path.endsWith('/projects/') && !path.endsWith('/projects/index.html')) {
      return '../../';
    }
    if (path.includes('/projects/')) {
      return '../';
    }
    return '';
  }

  const rootPrefix = getRootPrefix();
  const primaryAudioSrc = rootPrefix + PRIMARY_REL_PATH;
  const fallbackAudioSrc = rootPrefix + FALLBACK_REL_PATH;

  let audioEl = null;
  let fadeRafId = null;
  let delayTimerId = null;
  let isPlayingState = false;
  let hasTriedFallback = false;
  let interactionArmed = false;

  function isPreferenceEnabled() {
    try {
      return localStorage.getItem(STORAGE_KEY) !== '0';
    } catch (_) {
      return true;
    }
  }

  function savePreference(enabled) {
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch (_) {
      // Ignore storage errors in private browsing modes
    }
  }

  function ensureAudioElement() {
    if (audioEl) return audioEl;

    const existing = document.getElementById('laelBgMusic');
    if (existing) {
      audioEl = existing;
      return audioEl;
    }

    audioEl = document.createElement('audio');
    audioEl.id = 'laelBgMusic';
    audioEl.src = primaryAudioSrc;
    audioEl.loop = true;
    audioEl.preload = 'none';
    audioEl.volume = 0;
    audioEl.setAttribute('aria-hidden', 'true');

    // Graceful fallback if audio is ever moved to root audio/ folder
    audioEl.addEventListener('error', () => {
      if (!hasTriedFallback && audioEl.getAttribute('src') !== fallbackAudioSrc) {
        hasTriedFallback = true;
        audioEl.src = fallbackAudioSrc;
      }
    });

    audioEl.addEventListener('play', () => {
      isPlayingState = true;
      updateToggleUI();
    });

    audioEl.addEventListener('pause', () => {
      isPlayingState = false;
      updateToggleUI();
    });

    document.body.appendChild(audioEl);
    return audioEl;
  }

  function cancelPendingFade() {
    if (delayTimerId) {
      clearTimeout(delayTimerId);
      delayTimerId = null;
    }
    if (fadeRafId) {
      cancelAnimationFrame(fadeRafId);
      fadeRafId = null;
    }
  }

  function fadeVolume(toVolume, durationMs, onComplete) {
    const audio = ensureAudioElement();
    cancelPendingFade();

    const fromVolume = audio.volume;
    if (durationMs <= 0) {
      audio.volume = Math.max(0, Math.min(1, toVolume));
      if (typeof onComplete === 'function') onComplete();
      return;
    }

    const startTime = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - startTime) / durationMs);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - progress, 2);
      audio.volume = Math.max(0, Math.min(1, fromVolume + (toVolume - fromVolume) * eased));

      if (progress < 1) {
        fadeRafId = requestAnimationFrame(step);
      } else {
        fadeRafId = null;
        if (typeof onComplete === 'function') onComplete();
      }
    }

    fadeRafId = requestAnimationFrame(step);
  }

  function startMusic(options = {}) {
    const { delayMs = 0, fadeMs = 950, force = false } = options;
    if (!force && !isPreferenceEnabled()) {
      updateToggleUI();
      return false;
    }

    const audio = ensureAudioElement();
    cancelPendingFade();

    // Already playing cleanly
    if (!audio.paused && isPlayingState) {
      fadeVolume(TARGET_VOLUME, Math.min(fadeMs, 400));
      updateToggleUI();
      return true;
    }

    // Unlock audio synchronously within user gesture at volume 0, then fade in gently
    audio.volume = 0;
    let playPromise;
    try {
      playPromise = audio.play();
    } catch (_) {
      isPlayingState = false;
      updateToggleUI();
      return false;
    }

    const beginFadeIn = () => {
      isPlayingState = true;
      updateToggleUI();
      if (delayMs > 0) {
        delayTimerId = setTimeout(() => {
          delayTimerId = null;
          if (!audio.paused && isPreferenceEnabled()) {
            fadeVolume(TARGET_VOLUME, fadeMs);
          }
        }, delayMs);
      } else {
        fadeVolume(TARGET_VOLUME, fadeMs);
      }
    };

    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(beginFadeIn)
        .catch(() => {
          // Autoplay rejected or gesture expired — fail quietly without console errors
          isPlayingState = false;
          updateToggleUI();
        });
    } else {
      beginFadeIn();
    }

    return true;
  }

  function stopMusic(fadeMs = 260) {
    const audio = ensureAudioElement();
    cancelPendingFade();

    if (audio.paused) {
      isPlayingState = false;
      updateToggleUI();
      return;
    }

    isPlayingState = false;
    updateToggleUI();

    fadeVolume(0, fadeMs, () => {
      audio.pause();
    });
  }

  function toggleMusic() {
    disarmFirstInteraction();
    if (isPlayingState || (audioEl && !audioEl.paused)) {
      savePreference(false);
      stopMusic(260);
      return false;
    }

    savePreference(true);
    startMusic({ delayMs: 0, fadeMs: 700, force: true });
    return true;
  }

  // Called synchronously from homepage welcome/pantun completion transition
  function startFromWelcome() {
    disarmFirstInteraction();
    if (!isPreferenceEnabled()) {
      updateToggleUI();
      return false;
    }
    // Unlocks immediately inside click gesture while silent, then blooms softly as Home appears
    return startMusic({ delayMs: 360, fadeMs: 1100, force: false });
  }

  function updateToggleUI() {
    const buttons = document.querySelectorAll('#globalMusicToggle, .nav-music-toggle');
    buttons.forEach((btn) => {
      const playing = isPlayingState;
      const prefEnabled = isPreferenceEnabled();

      btn.classList.toggle('is-playing', playing);
      btn.classList.toggle('is-muted', !playing);
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');

      const label = btn.querySelector('.music-toggle-label');
      if (label) {
        label.textContent = playing ? 'MUSIC ON' : 'MUSIC OFF';
      }

      if (playing) {
        btn.title = 'Lael’s Little Adventure — Musik Nyala (Klik untuk matikan)';
        btn.setAttribute('aria-label', 'Matikan musik latar Lael’s Little Adventure');
      } else if (!prefEnabled) {
        btn.title = 'Lael’s Little Adventure — Musik Mati (Klik untuk putar)';
        btn.setAttribute('aria-label', 'Putar musik latar Lael’s Little Adventure');
      } else {
        btn.title = 'Lael’s Little Adventure — Klik untuk putar musik latar';
        btn.setAttribute('aria-label', 'Putar musik latar Lael’s Little Adventure');
      }
    });
  }

  function isOpeningExperienceActive() {
    const mascot = document.getElementById('mascot-intro');
    const welcome = document.getElementById('welcomeCardModal');
    const mascotOpen = mascot && !mascot.classList.contains('is-finished') && mascot.style.display !== 'none';
    const welcomeOpen = welcome && welcome.classList.contains('is-active');
    return Boolean(mascotOpen || welcomeOpen);
  }

  function onFirstMeaningfulInteraction(e) {
    // Never start before the opening mascot + pantun flow finishes
    if (isOpeningExperienceActive()) return;

    // If user clicked directly on the music toggle button, let its own click handler run
    if (e.target && e.target.closest && e.target.closest('#globalMusicToggle, .nav-music-toggle')) {
      disarmFirstInteraction();
      return;
    }

    // Ignore modifier-only keys
    if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) {
      return;
    }

    disarmFirstInteraction();
    if (isPreferenceEnabled()) {
      startMusic({ delayMs: 0, fadeMs: 950, force: false });
    }
  }

  function armFirstInteraction() {
    if (interactionArmed) return;
    interactionArmed = true;
    window.addEventListener('pointerdown', onFirstMeaningfulInteraction, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstMeaningfulInteraction, { capture: true, passive: true });
  }

  function disarmFirstInteraction() {
    if (!interactionArmed) return;
    interactionArmed = false;
    window.removeEventListener('pointerdown', onFirstMeaningfulInteraction, { capture: true });
    window.removeEventListener('keydown', onFirstMeaningfulInteraction, { capture: true });
  }

  function init() {
    const buttons = document.querySelectorAll('#globalMusicToggle, .nav-music-toggle');
    buttons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleMusic();
      });
    });

    updateToggleUI();

    // Arm first-interaction listener (guarded by isOpeningExperienceActive(), so it never
    // fires while #mascot-intro or #welcomeCardModal is active, and works seamlessly on
    // subpages or when the homepage intro is bypassed via #hash / ?skipintro).
    if (isPreferenceEnabled()) {
      armFirstInteraction();
    }
  }

  window.laelMusic = {
    start: startMusic,
    startFromWelcome,
    stop: stopMusic,
    toggle: toggleMusic,
    isPlaying: () => isPlayingState,
    isEnabled: isPreferenceEnabled
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
