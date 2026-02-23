/**
 * script.js — Mobile Health App UX Case Study
 * Ryan Cheung · 40282200 · SOEN 357 · February 2026
 *
 * Features:
 *  1. Smooth scrolling for TOC anchor links
 *  2. Active TOC link highlight on scroll (IntersectionObserver)
 *  3. Image lightbox (<dialog>) with keyboard nav, prev/next, close
 *  4. Persona avatar image fallback (data-fallback initials)
 *  5. Mobile TOC toggle
 */

(function () {
  'use strict';

  /* ─────────────────────────────────────────────────────────
   * 1. SMOOTH SCROLLING
   * ───────────────────────────────────────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var targetId = this.getAttribute('href');
      if (targetId === '#') return;
      var target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });

      if (history.pushState) {
        history.pushState(null, '', targetId);
      }

      var heading = target.querySelector('h2, h3, h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    });
  });

  /* ─────────────────────────────────────────────────────────
   * 2. ACTIVE TOC HIGHLIGHT (IntersectionObserver)
   * ───────────────────────────────────────────────────────── */
  var tocLinks = Array.from(document.querySelectorAll('.toc__link'));
  var sections = tocLinks
    .map(function (link) {
      var id = link.getAttribute('href').slice(1);
      return document.getElementById(id);
    })
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    var activeSectionId = null;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            activeSectionId = entry.target.id;
          }
        });
        tocLinks.forEach(function (link) {
          var id = link.getAttribute('href').slice(1);
          link.classList.toggle('is-active', id === activeSectionId);
        });
      },
      { rootMargin: '-80px 0px -50% 0px', threshold: 0 }
    );

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ─────────────────────────────────────────────────────────
   * 3. PERSONA AVATAR FALLBACK
   * Images with data-fallback="XX" show initials when missing.
   * ───────────────────────────────────────────────────────── */
  document.querySelectorAll('img[data-fallback]').forEach(function (img) {
    img.addEventListener('error', function () {
      var initials = img.getAttribute('data-fallback') || '?';
      var fallback = document.createElement('div');
      fallback.className = 'persona-card__avatar-fallback';
      fallback.textContent = initials;
      // Replace the entire <figure> contents inside the avatar wrapper
      var figure = img.closest('figure');
      var wrapper = img.closest('.persona-card__avatar');
      if (figure && wrapper) {
        wrapper.innerHTML = '';
        wrapper.appendChild(fallback);
      }
    });
  });

  /* ─────────────────────────────────────────────────────────
   * 4. LIGHTBOX  (<dialog> API)
   * ───────────────────────────────────────────────────────── */
  var lightbox  = document.getElementById('lightbox');
  var lbImg     = document.getElementById('lightbox-img');
  var lbCaption = document.getElementById('lightbox-caption');
  var lbClose   = document.getElementById('lightbox-close');
  var lbPrev    = document.getElementById('lightbox-prev');
  var lbNext    = document.getElementById('lightbox-next');

  var figures      = Array.from(document.querySelectorAll('figure[data-lightbox]'));
  var currentIndex = 0;
  var previouslyFocused = null;

  // Always use hidden-attribute approach (lightbox is a <div>, not <dialog>)
  var useDialogAPI = false;

  function openLightbox(index) {
    if (!figures.length || !lightbox) return;
    currentIndex = index;
    var fig = figures[currentIndex];
    var img = fig.querySelector('img');
    var cap = fig.querySelector('figcaption');

    lbImg.src = img ? img.src : '';
    lbImg.alt = img ? img.alt : '';
    lbCaption.textContent = cap ? cap.textContent : '';

    lbPrev.disabled = (currentIndex === 0);
    lbNext.disabled = (currentIndex === figures.length - 1);

    previouslyFocused = document.activeElement;

    if (useDialogAPI) {
      lightbox.showModal();
    } else {
      lightbox.removeAttribute('hidden');
    }
    document.body.style.overflow = 'hidden';

    lbCaption.style.opacity = '0';
    requestAnimationFrame(function () {
      lbCaption.style.transition = 'opacity 200ms ease';
      lbCaption.style.opacity    = '1';
    });

    lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    if (useDialogAPI) {
      lightbox.close();
    } else {
      lightbox.setAttribute('hidden', '');
    }
    document.body.style.overflow = '';
    lbImg.src = '';
    if (previouslyFocused) previouslyFocused.focus();
  }

  function navigateLightbox(direction) {
    var next = currentIndex + direction;
    if (next < 0 || next >= figures.length) return;
    openLightbox(next);
  }

  // Wire up figure images
  figures.forEach(function (fig, idx) {
    var img = fig.querySelector('img');
    if (!img) return;

    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'View enlarged image');

    img.addEventListener('click', function () { openLightbox(idx); });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(idx);
      }
    });
  });

  if (lbClose)  lbClose.addEventListener('click', closeLightbox);
  if (lbPrev)   lbPrev.addEventListener('click',  function () { navigateLightbox(-1); });
  if (lbNext)   lbNext.addEventListener('click',  function () { navigateLightbox(+1); });

  // Backdrop click: for <dialog> the click target IS the dialog element itself
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    // Native dialog 'cancel' event (Esc key via browser)
    lightbox.addEventListener('cancel', function (e) {
      e.preventDefault(); // prevent default close so we restore scroll
      closeLightbox();
    });
  }

  // Global keyboard shortcuts
  document.addEventListener('keydown', function (e) {
    var isOpen = useDialogAPI ? lightbox && lightbox.open : lightbox && !lightbox.hasAttribute('hidden');
    if (!isOpen) return;

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        closeLightbox();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        navigateLightbox(-1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        navigateLightbox(+1);
        break;
    }
  });

  // Focus trap inside lightbox
  if (lightbox) {
    lightbox.addEventListener('keydown', function (e) {
      var isOpen = useDialogAPI ? lightbox.open : !lightbox.hasAttribute('hidden');
      if (!isOpen || e.key !== 'Tab') return;
      var focusable = Array.from(
        lightbox.querySelectorAll('button:not([disabled]), [tabindex="0"]:not([disabled])')
      );
      if (!focusable.length) return;
      var first = focusable[0];
      var last  = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ─────────────────────────────────────────────────────────
   * 5. MOBILE TOC TOGGLE
   * ───────────────────────────────────────────────────────── */
  (function initMobileToc() {
    if (window.innerWidth >= 1024) return;

    var toc = document.querySelector('.toc');
    if (!toc) return;

    var toggleBtn = document.createElement('button');
    toggleBtn.className = 'mobile-toc-toggle';
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-controls', 'mobile-toc-panel');
    toggleBtn.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
      '<span>Contents</span>';

    var panel = document.createElement('div');
    panel.id        = 'mobile-toc-panel';
    panel.className = 'mobile-toc-panel';
    panel.setAttribute('hidden', '');
    panel.appendChild(toc.querySelector('nav').cloneNode(true));

    document.body.appendChild(toggleBtn);
    document.body.appendChild(panel);

    var style = document.createElement('style');
    style.textContent = [
      '.mobile-toc-toggle {',
      '  position: fixed; bottom: 24px; right: 20px;',
      '  display: flex; align-items: center; gap: 8px;',
      '  background: var(--color-accent); color: #fff;',
      '  border: none; border-radius: 999px;',
      '  padding: 0 20px; height: 48px;',
      '  font-family: var(--font-sans); font-size: 0.875rem; font-weight: 600;',
      '  cursor: pointer; box-shadow: 0 4px 16px rgba(14,165,233,.45);',
      '  z-index: 900; transition: background 150ms ease;',
      '}',
      '.mobile-toc-toggle:hover { background: var(--color-accent-dark); }',
      '.mobile-toc-toggle:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 3px; }',
      '.mobile-toc-panel {',
      '  position: fixed; bottom: 84px; right: 16px;',
      '  background: var(--color-surface); border: 1px solid var(--color-border);',
      '  border-radius: var(--radius-xl); padding: 16px;',
      '  box-shadow: var(--shadow-lg);',
      '  z-index: 899; max-height: 60vh; overflow-y: auto;',
      '  min-width: 220px;',
      '}',
      '.mobile-toc-panel[hidden] { display: none; }'
    ].join('\n');
    document.head.appendChild(style);

    toggleBtn.addEventListener('click', function () {
      var isOpen = !panel.hasAttribute('hidden');
      if (isOpen) {
        panel.setAttribute('hidden', '');
        toggleBtn.setAttribute('aria-expanded', 'false');
      } else {
        panel.removeAttribute('hidden');
        toggleBtn.setAttribute('aria-expanded', 'true');
      }
    });

    panel.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        panel.setAttribute('hidden', '');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.focus();
      });
    });
  })();

})();
