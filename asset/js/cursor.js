/**
 * Lael's Portfolio - Custom Scrapbook Dual Cursor System
 * 
 * PAGE MAPPING:
 * - ROSE CURSOR: Home, Project, About, Contact
 * - TAPAL KUDA / HORSESHOE CURSOR: Experience, Lael's Derby
 * 
 * INTERACTIONS:
 * - Rose Hover: Rose blooms open slightly + scatters 3 small lightweight petals
 * - Rose Click: Stylized rose-shaped hoofprint stamp appears, bounces, falls downward & fades
 * - Tapal Kuda Hover: Emits magical warm yellow sparkles (✨/✦)
 * - Tapal Kuda Click: Subtle "clop" bounce + stamps temporary horseshoe track
 */

(function () {
  'use strict';

  // Desktop & fine-pointer detection (strictly disable on touch/coarse-pointer devices)
  function isDesktopFinePointer() {
    if (!window.matchMedia) return false;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const coarsePrimary = window.matchMedia('(pointer: coarse)').matches;
    return fineHover && !coarsePrimary;
  }

  // If mobile or touch device, do not initialize
  if (!isDesktopFinePointer()) {
    return;
  }

  // Hybrid touchscreen safeguard: tear down fake cursor immediately if a real touch occurs
  function disableOnTouchInteraction() {
    document.body.classList.remove('lael-cursor-enabled');
    if (cursorEl && cursorEl.parentNode) {
      cursorEl.parentNode.removeChild(cursorEl);
      cursorEl = null;
    }
    if (hoofprintContainer && hoofprintContainer.parentNode) {
      hoofprintContainer.parentNode.removeChild(hoofprintContainer);
      hoofprintContainer = null;
    }
  }
  window.addEventListener('touchstart', disableOnTouchInteraction, { once: true, passive: true });

  // Determine if current page is Derby standalone game
  const isDerbyPage = window.location.pathname.toLowerCase().includes('derby.html');

  // DOM Elements & State
  let cursorEl = null;
  let hoofprintContainer = null;
  let currentMode = isDerbyPage ? 'horseshoe' : 'rose';
  let mouseX = -100;
  let mouseY = -100;
  let pageX = -100;
  let pageY = -100;
  let rafId = null;
  let isHovered = false;
  let lastInteractiveTarget = null;
  let lastSparkleTime = 0;
  let lastRoseHoverTime = 0;

  // Cached Section Elements
  let expSection = null;
  let expBackdrop = null;
  let derbySection = null;

  // Build Cursor DOM
  function createCursorDOM() {
    // Enable cursor style on body
    document.body.classList.add('lael-cursor-enabled');

    // Create cursor container
    cursorEl = document.createElement('div');
    cursorEl.id = 'laelCursor';
    cursorEl.className = `lael-custom-cursor mode-${currentMode} is-hidden`;
    cursorEl.setAttribute('aria-hidden', 'true');

    // 1. Rose Icon (Home, Project, About, Contact)
    const roseIcon = document.createElement('div');
    roseIcon.className = 'cursor-icon cursor-icon--rose';
    roseIcon.innerHTML = `
      <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <g stroke="#232720" stroke-linecap="round" stroke-linejoin="round">
          <!-- Rose stem & sage green leaf -->
          <path d="M 10,24 C 9,28 7,29 6,30" fill="none" stroke-width="1.8"/>
          <path d="M 9,25 C 5,26 4,22 8,20 C 11,20 10,23 9,25 Z" fill="#96BA7B" stroke-width="1.5"/>
          <!-- Outer Rose Petals (Deep Maroon #AF1F24) -->
          <path d="M 16,8 C 22,6 27,11 26,17 C 25,23 19,26 13,24 C 8,22 7,16 9,12 C 11,8 14,7 16,8 Z" fill="#AF1F24" stroke-width="2"/>
          <!-- Inner Swirl Petals (Cream/Blush) -->
          <path d="M 12,13 C 14,10 19,9 21,13 C 23,17 19,21 15,20 C 12,19 12,16 15,14 C 17,13 18,15 17,16" fill="none" stroke="#FCE0E8" stroke-width="1.8"/>
          <!-- Center Rose Bud & highlight -->
          <circle cx="16" cy="14" r="2.2" fill="#AF1F24" stroke="#FCE0E8" stroke-width="1.2"/>
          <circle cx="16" cy="14" r="0.8" fill="#F3F5E8"/>
        </g>
      </svg>
    `;

    // 2. Tapal Kuda / Horseshoe Icon (Experience & Lael's Derby)
    const horseshoeIcon = document.createElement('div');
    horseshoeIcon.className = 'cursor-icon cursor-icon--horseshoe';
    horseshoeIcon.innerHTML = `
      <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <g stroke="#232720" stroke-linecap="round" stroke-linejoin="round">
          <!-- Warm Yellow Golden Horseshoe (#F5D45A) -->
          <path d="M 7,8 C 7,6 9,5 11,6 C 12,9 12,16 16,16 C 20,16 20,9 21,6 C 23,5 25,6 25,8 C 26,17 23,26 16,26 C 9,26 6,17 7,8 Z" 
                fill="#F5D45A" stroke-width="2.2"/>
          <!-- Inner Maroon Grooved Arch (#AF1F24) -->
          <path d="M 9,10 C 9,18 12,23 16,23 C 20,23 23,18 23,10" 
                fill="none" stroke="#AF1F24" stroke-width="1.4" stroke-dasharray="1.5,2"/>
          <!-- 6 Nail Holes (Deep Maroon #AF1F24) -->
          <circle cx="8.5" cy="11" r="1" fill="#AF1F24" stroke="none"/>
          <circle cx="9.5" cy="16" r="1" fill="#AF1F24" stroke="none"/>
          <circle cx="12" cy="21" r="1" fill="#AF1F24" stroke="none"/>
          <circle cx="20" cy="21" r="1" fill="#AF1F24" stroke="none"/>
          <circle cx="22.5" cy="16" r="1" fill="#AF1F24" stroke="none"/>
          <circle cx="23.5" cy="11" r="1" fill="#AF1F24" stroke="none"/>
          <!-- Toe Highlight -->
          <path d="M 14,24.5 Q 16,25.5 18,24.5" fill="none" stroke="#FFFDF8" stroke-width="1.2"/>
        </g>
      </svg>
    `;

    cursorEl.appendChild(roseIcon);
    cursorEl.appendChild(horseshoeIcon);
    document.body.appendChild(cursorEl);

    // Stamp Container for hoofprints
    hoofprintContainer = document.createElement('div');
    hoofprintContainer.id = 'laelHoofprintContainer';
    hoofprintContainer.className = 'lael-hoofprint-container';
    hoofprintContainer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(hoofprintContainer);
  }

  // Check section mode:
  // - Horseshoe / Tapal Kuda: Experience, Lael's Derby (#derby & derby.html)
  // - Rose: Home, Project, About, Contact
  function checkSectionMode(cx, cy) {
    let mode = 'rose';

    if (isDerbyPage) {
      mode = 'horseshoe';
    } else {
      // 1. Experience Modal Check
      if (!expBackdrop) {
        expBackdrop = document.getElementById('expModalBackdrop');
      }
      if (expBackdrop && expBackdrop.classList.contains('is-active')) {
        mode = 'horseshoe';
      } else {
        // 2. Experience Section Check
        if (!expSection) {
          expSection = document.getElementById('experience');
        }
        if (expSection) {
          const rect = expSection.getBoundingClientRect();
          if (cy >= rect.top && cy <= rect.bottom && cx >= rect.left && cx <= rect.right) {
            mode = 'horseshoe';
          }
        }

        // 3. Lael's Derby Section Check (#derby on index.html)
        if (mode === 'rose') {
          if (!derbySection) {
            derbySection = document.getElementById('derby');
          }
          if (derbySection) {
            const dRect = derbySection.getBoundingClientRect();
            if (cy >= dRect.top && cy <= dRect.bottom && cx >= dRect.left && cx <= dRect.right) {
              mode = 'horseshoe';
            }
          }
        }
      }
    }

    if (mode !== currentMode) {
      currentMode = mode;
      if (cursorEl) {
        cursorEl.className = `lael-custom-cursor mode-${currentMode}${isHovered ? ' is-hover' : ''}`;
      }
    }
  }

  // Update cursor position with RAF
  function updateCursor() {
    if (document.hidden) {
      rafId = null;
      return;
    }
    if (cursorEl) {
      cursorEl.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    }
    rafId = null;
  }

  // Interactive Target Detection
  function isInteractiveElement(target) {
    if (!target) return false;
    return target.closest(
      'a, button, input, select, textarea, [role="button"], [tabindex="0"], label, summary, [data-interactive], .project-card, .derby-btn, .btn, .card-interactive, .checkpoint-node, .checkpoint-marker, .cp-nav-item, .nav-link, .contact-card, .pantun-paper-card, .welcome-card, .welcome-card-front, .choice-btn, .acc-item, .photobooth-action-btn'
    );
  }

  // Event Listeners
  function initEventListeners() {
    // Pointer Move
    window.addEventListener('pointermove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      pageX = e.pageX;
      pageY = e.pageY;

      if (cursorEl && cursorEl.classList.contains('is-hidden')) {
        cursorEl.classList.remove('is-hidden');
      }

      checkSectionMode(mouseX, mouseY);

      // Hover state
      const interactive = isInteractiveElement(e.target);
      if (interactive) {
        if (!isHovered || interactive !== lastInteractiveTarget) {
          lastInteractiveTarget = interactive;
          isHovered = true;
          if (cursorEl) cursorEl.classList.add('is-hover');

          if (currentMode === 'rose') {
            // Rose: Bloom + scatter 3 small lightweight petals
            createRoseHoverPetals(mouseX, mouseY);
          } else if (currentMode === 'horseshoe') {
            // Tapal Kuda: Emits yellow sparkles
            createSparkle(mouseX, mouseY);
          }
        }
      } else {
        lastInteractiveTarget = null;
        if (isHovered) {
          isHovered = false;
          if (cursorEl) cursorEl.classList.remove('is-hover');
        }
      }

      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(updateCursor);
      }
    }, { passive: true });

    // Scroll Mode Update
    window.addEventListener('scroll', () => {
      checkSectionMode(mouseX, mouseY);
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(updateCursor);
      }
    }, { passive: true });

    // Pause cursor animation when tab is hidden, resume cleanly when visible again
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (cursorEl && !rafId) {
        rafId = requestAnimationFrame(updateCursor);
      }
    });

    // Window Enter / Leave
    document.addEventListener('mouseleave', () => {
      if (cursorEl) cursorEl.classList.add('is-hidden');
    });
    document.addEventListener('mouseenter', () => {
      if (cursorEl) cursorEl.classList.remove('is-hidden');
    });

    // Pointer Down (Click Interactions)
    window.addEventListener('pointerdown', (e) => {
      if (currentMode === 'rose') {
        // Rose Click: Rose-shaped hoofprint stamp appears, bounces, falls downward & fades
        createRoseHoofprintStamp(e.pageX, e.pageY);
      } else {
        // Tapal Kuda Click: "Clop" bounce + temporary hoofprint stamp
        if (cursorEl) {
          cursorEl.classList.remove('is-clop');
          void cursorEl.offsetWidth; // trigger reflow
          cursorEl.classList.add('is-clop');
          setTimeout(() => {
            if (cursorEl) cursorEl.classList.remove('is-clop');
          }, 240);
        }

        // Stamp 1 Horseshoe Hoofprint at click location
        createHoofprint(e.pageX, e.pageY);

        // Subtle contextual horseshoe clop sound feedback
        if (window.soundManager) {
          window.soundManager.play('hoof');
        }
      }
    }, { passive: true });
  }

  // 1. Rose Hover: Scatter 3 small lightweight rose petals (Bloom + Scatter)
  function createRoseHoverPetals(x, y) {
    const now = Date.now();
    if (now - lastRoseHoverTime < 180) return; // rate limit
    lastRoseHoverTime = now;

    const colors = ['#AF1F24', '#F4B6B9', '#F3F5E8'];
    for (let i = 0; i < 3; i++) {
      const petal = document.createElement('div');
      petal.className = 'rose-hover-petal';
      const angle = (-50 + i * 50 + (Math.random() * 20 - 10)) * (Math.PI / 180);
      const dist = 16 + Math.random() * 12;
      const tx1 = (Math.cos(angle) * dist).toFixed(1) + 'px';
      const ty1 = (Math.sin(angle) * dist).toFixed(1) + 'px';
      const rot0 = (Math.random() * 40 - 20).toFixed(0) + 'deg';
      const rot1 = (Math.random() * 140 - 70).toFixed(0) + 'deg';

      petal.style.left = x + 'px';
      petal.style.top = y + 'px';
      petal.style.setProperty('--tx1', tx1);
      petal.style.setProperty('--ty1', ty1);
      petal.style.setProperty('--rot0', rot0);
      petal.style.setProperty('--rot1', rot1);

      petal.innerHTML = `
        <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
          <path d="M 8,2 C 12,2 14,6 13,10 C 12,13 8,15 8,15 C 8,15 4,13 3,10 C 2,6 4,2 8,2 Z" 
                fill="${colors[i]}" stroke="#232720" stroke-width="1.1"/>
        </svg>
      `;
      document.body.appendChild(petal);
      setTimeout(() => petal.remove(), 450);
    }
  }

  // 2. Rose Click: Rose-shaped Hoofprint Stamp (Appears -> Falls Downward -> Fades Away)
  function createRoseHoofprintStamp(px, py) {
    const stamp = document.createElement('div');
    stamp.className = 'rose-hoofprint-stamp';
    stamp.style.left = px + 'px';
    stamp.style.top = py + 'px';
    const stampRot = (Math.random() * 24 - 12).toFixed(1) + 'deg';
    const fallRot = (Math.random() * 32 - 16).toFixed(1) + 'deg';
    stamp.style.setProperty('--stamp-rot', stampRot);
    stamp.style.setProperty('--fall-rot', fallRot);

    stamp.innerHTML = `
      <svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
        <g stroke="#232720" stroke-linecap="round" stroke-linejoin="round">
          <!-- Stylized Rose Hoofprint Arch in Deep Maroon #AF1F24 -->
          <path d="M 6,8 C 6,4.5 9,3 11,4.5 C 12,7 12,12 14,12 C 16,12 16,7 17,4.5 C 19,3 22,4.5 22,8 C 23,15 20,24 14,24 C 8,24 5,15 6,8 Z" 
                fill="#AF1F24" opacity="0.92" stroke-width="1.6"/>
          <!-- Inner Rose Petal Swirls within the Stamp -->
          <path d="M 10,9 C 11,14 13,18 14,18 C 15,18 17,14 18,9" 
                fill="none" stroke="#FCE0E8" stroke-width="1.3"/>
          <path d="M 11,13 C 12.5,11 15.5,11 17,13 C 16,16 12,16 11,13 Z" 
                fill="#781216" stroke="#232720" stroke-width="1"/>
          <!-- Central Rose Bud Highlight -->
          <circle cx="14" cy="13.5" r="1.5" fill="#F3F5E8" stroke="none"/>
          <path d="M 12,21.5 Q 14,22.8 16,21.5" fill="none" stroke="#FCE0E8" stroke-width="1.2"/>
        </g>
      </svg>
    `;

    const container = hoofprintContainer || document.body;
    container.appendChild(stamp);
    setTimeout(() => stamp.remove(), 1100);
  }

  // 3. Tapal Kuda Hover: Yellow Sparkle (✨)
  function createSparkle(x, y) {
    const now = Date.now();
    if (now - lastSparkleTime < 180) return; // rate limit
    lastSparkleTime = now;

    for (let i = 0; i < 2; i++) {
      const sparkle = document.createElement('div');
      sparkle.className = 'horseshoe-sparkle-particle';
      const offsetX = (i === 0 ? -12 : 14) + (Math.random() * 8 - 4);
      const offsetY = (Math.random() * 12 - 6);
      sparkle.style.left = (x + offsetX) + 'px';
      sparkle.style.top = (y + offsetY) + 'px';
      sparkle.style.setProperty('--tx0', '0px');
      sparkle.style.setProperty('--ty0', '0px');
      sparkle.style.setProperty('--tx1', ((Math.random() * 16 - 8)).toFixed(1) + 'px');

      sparkle.innerHTML = `
        <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
          <path d="M 8,0 L 9.5,5.5 L 15,8 L 9.5,10.5 L 8,16 L 6.5,10.5 L 1,8 L 6.5,5.5 Z" 
                fill="#F5D45A" stroke="#232720" stroke-width="0.8"/>
        </svg>
      `;
      document.body.appendChild(sparkle);
      setTimeout(() => sparkle.remove(), 560);
    }
  }

  // 4. Tapal Kuda Click: Hoofprint Stamp (Single Hand-drawn Track in Maroon)
  function createHoofprint(px, py) {
    const stamp = document.createElement('div');
    stamp.className = 'hoofprint-stamp';
    stamp.style.left = px + 'px';
    stamp.style.top = py + 'px';
    const rot = (Math.random() * 30 - 15).toFixed(1) + 'deg';
    stamp.style.setProperty('--stamp-rot', rot);

    stamp.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <g stroke="#232720" stroke-linecap="round" stroke-linejoin="round">
          <!-- Hand-drawn Hoof Arc in Deep Maroon #AF1F24 -->
          <path d="M 5,6 C 5,4 7,3 9,4 C 10,7 10,12 12,12 C 14,12 14,7 15,4 C 17,3 19,4 19,6 C 20,13 18,20 12,20 C 6,20 4,13 5,6 Z" 
                fill="#AF1F24" opacity="0.82" stroke-width="1.6"/>
          <!-- Inner cleft / frog accent -->
          <path d="M 12,14 L 10.5,17.5 L 13.5,17.5 Z" fill="#FAF2E4" stroke="#232720" stroke-width="1"/>
        </g>
      </svg>
    `;
    const container = hoofprintContainer || document.body;
    container.appendChild(stamp);
    setTimeout(() => stamp.remove(), 1450);
  }

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      createCursorDOM();
      initEventListeners();
    });
  } else {
    createCursorDOM();
    initEventListeners();
  }
})();
