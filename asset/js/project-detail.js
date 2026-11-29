/**
 * Project Detail Page Interactive Engine
 * Handles standalone case study image gallery switching, keyboard shortcuts,
 * image boundaries, and scrapbook rose custom cursor.
 */
document.addEventListener('DOMContentLoaded', () => {
  const activeImg = document.getElementById('detailActiveImage');
  const captionEl = document.getElementById('detailImageCaption');
  const thumbTrack = document.getElementById('detailThumbTrack');
  const btnPrev = document.getElementById('detailImgPrev');
  const btnNext = document.getElementById('detailImgNext');

  if (!thumbTrack || !activeImg) return;

  const thumbBtns = Array.from(thumbTrack.querySelectorAll('.modal-thumb-btn'));
  let currentIndex = 0;

  function setImage(idx) {
    if (idx < 0 || idx >= thumbBtns.length) return;
    currentIndex = idx;
    const targetBtn = thumbBtns[currentIndex];
    const newSrc = targetBtn.getAttribute('data-img-src');
    const newAlt = targetBtn.getAttribute('data-img-alt');
    const newCaption = targetBtn.getAttribute('data-img-caption');

    activeImg.style.opacity = '0.4';
    activeImg.style.transform = 'scale(0.98)';

    setTimeout(() => {
      activeImg.src = newSrc;
      activeImg.alt = newAlt || '';
      if (captionEl) captionEl.textContent = newCaption || '';
      activeImg.style.opacity = '1';
      activeImg.style.transform = 'scale(1)';
    }, 80);

    thumbBtns.forEach((btn, i) => {
      const isAct = i === currentIndex;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      if (isAct) {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    if (btnPrev) {
      btnPrev.disabled = currentIndex <= 0;
      btnPrev.classList.toggle('is-disabled', currentIndex <= 0);
    }
    if (btnNext) {
      btnNext.disabled = currentIndex >= thumbBtns.length - 1;
      btnNext.classList.toggle('is-disabled', currentIndex >= thumbBtns.length - 1);
    }
  }

  thumbBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => setImage(idx));
  });

  if (btnPrev) {
    btnPrev.addEventListener('click', () => setImage(currentIndex - 1));
  }
  if (btnNext) {
    btnNext.addEventListener('click', () => setImage(currentIndex + 1));
  }

  // Keyboard navigation strictly within this project's images (ignore editable elements)
  document.addEventListener('keydown', (e) => {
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
      e.preventDefault();
      setImage(currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setImage(currentIndex + 1);
    }
  });

  // Initialize at image 0 (thumbnail)
  setImage(0);

  /* --------------------------------------------------------------------------
     Rose Custom Cursor for Project Pages (Desktop fine-pointer only)
     -------------------------------------------------------------------------- */
  function isDesktopFinePointer() {
    if (!window.matchMedia) return false;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const coarsePrimary = window.matchMedia('(pointer: coarse)').matches;
    return fineHover && !coarsePrimary;
  }

  if (isDesktopFinePointer()) {
    let roseCursor = document.createElement('div');
    roseCursor.className = 'custom-cursor cursor-rose';
    roseCursor.setAttribute('aria-hidden', 'true');
    roseCursor.innerHTML = `
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="17" cy="17" r="14" fill="#AF1F24" fill-opacity="0.12" stroke="#AF1F24" stroke-width="1.8" stroke-dasharray="3 3"/>
        <path d="M17 9C13 9 10 12 10 16C10 20.5 17 25 17 25C17 25 24 20.5 24 16C24 12 21 9 17 9Z" fill="#AF1F24"/>
        <circle cx="17" cy="15" r="3.2" fill="#F5D45A"/>
        <path d="M12 21C10 23 8 26 8 26" stroke="#4B5245" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M22 21C24 23 26 26 26 26" stroke="#4B5245" stroke-width="1.6" stroke-linecap="round"/>
      </svg>
    `;
    document.body.appendChild(roseCursor);

    let mouseX = -100, mouseY = -100;
    let cursorX = -100, cursorY = -100;
    let cursorRafId = null;
    let cursorDisabled = false;

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    }, { passive: true });

    function renderCursor() {
      if (cursorDisabled || document.hidden || !roseCursor) {
        cursorRafId = null;
        return;
      }
      cursorX += (mouseX - cursorX) * 0.35;
      cursorY += (mouseY - cursorY) * 0.35;
      roseCursor.style.transform = `translate3d(${cursorX - 17}px, ${cursorY - 17}px, 0)`;
      cursorRafId = requestAnimationFrame(renderCursor);
    }

    function startCursorLoop() {
      if (!cursorDisabled && !document.hidden && !cursorRafId && roseCursor) {
        cursorRafId = requestAnimationFrame(renderCursor);
      }
    }

    function stopCursorLoop() {
      if (cursorRafId) {
        cancelAnimationFrame(cursorRafId);
        cursorRafId = null;
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopCursorLoop();
      } else {
        startCursorLoop();
      }
    });

    window.addEventListener('touchstart', () => {
      cursorDisabled = true;
      stopCursorLoop();
      if (roseCursor && roseCursor.parentNode) {
        roseCursor.parentNode.removeChild(roseCursor);
        roseCursor = null;
      }
    }, { once: true, passive: true });

    startCursorLoop();

    // Hover reactive scaling on interactive elements
    const interactives = document.querySelectorAll('a, button, input, .modal-thumb-btn');
    interactives.forEach((el) => {
      el.addEventListener('mouseenter', () => { if (roseCursor) roseCursor.classList.add('is-hovering'); });
      el.addEventListener('mouseleave', () => { if (roseCursor) roseCursor.classList.remove('is-hovering'); });
    });
  }

  // Header Brand Logogram Switcher
  const switchers = document.querySelectorAll('.brand-logogram-switcher');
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
      imgs.forEach((img, idx) => img.classList.toggle('is-active', idx === currentIndex));
      return;
    }
    imgs.forEach((img, idx) => img.classList.toggle('is-active', idx === 0));
    setInterval(() => {
      imgs[currentIndex].classList.remove('is-active');
      currentIndex = (currentIndex + 1) % imgs.length;
      imgs[currentIndex].classList.add('is-active');
    }, 2200);
  });
});

