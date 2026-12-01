/* ==========================================================
   Ocean View – Room & Suites page
   Views:  list  ->  <suite>  ->  <suite>/more  ->  <suite>/explore
   The URL hash follows the view, so the browser Back button and
   shared links work (e.g. /rooms/#executive/more).
   ========================================================== */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- side rail (tap to open on touch screens) ---------- */
  const rail = $('#side-nav');
  rail.addEventListener('click', (e) => {
    if (window.matchMedia('(hover: none)').matches && !rail.classList.contains('is-open')) {
      e.preventDefault();
      rail.classList.add('is-open');
    }
  });
  document.addEventListener('click', (e) => { if (!rail.contains(e.target)) rail.classList.remove('is-open'); });

  /* ---------- elements ---------- */
  const listView  = $('#view-list');
  const track     = $('#car-track');
  const viewport  = $('#car-viewport');
  const prevBtn   = $('#car-prev');
  const nextBtn   = $('#car-next');
  const dotsBox   = $('#car-dots');
  const cards     = $$('.suite-card', track);
  const slugs     = cards.map((c) => c.dataset.slug);
  const total     = cards.length;

  /* ==========================================================
     1. CAROUSEL – two suites per page (one on phones)
     ========================================================== */
  let perView = 2;
  let page = 0;

  const pageCount = () => Math.ceil(total / perView);

  function layoutCarousel() {
    perView = window.matchMedia('(max-width: 760px)').matches ? 1 : 2;
    track.style.width = `${(total / perView) * 100}%`;
    cards.forEach((c) => { c.style.width = `${100 / total}%`; });
    page = Math.min(page, pageCount() - 1);
    renderCarousel();
  }

  function renderCarousel() {
    const first = Math.min(page * perView, total - perView);
    track.style.transform = `translateX(${-(first / total) * 100}%)`;

    prevBtn.disabled = page === 0;
    nextBtn.disabled = page >= pageCount() - 1;

    // tab order / screen readers: only the visible cards are reachable
    cards.forEach((c, i) => {
      const visible = i >= first && i < first + perView;
      c.toggleAttribute('inert', !visible);
      c.setAttribute('aria-hidden', visible ? 'false' : 'true');
    });

    dotsBox.innerHTML = '';
    for (let i = 0; i < pageCount(); i++) {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'dot' + (i === page ? ' is-active' : '');
      d.setAttribute('role', 'tab');
      d.setAttribute('aria-selected', i === page ? 'true' : 'false');
      d.setAttribute('aria-label', `Suites page ${i + 1}`);
      d.addEventListener('click', () => goPage(i));
      dotsBox.appendChild(d);
    }
  }

  function goPage(n) {
    page = Math.max(0, Math.min(n, pageCount() - 1));
    renderCarousel();
  }

  prevBtn.addEventListener('click', () => goPage(page - 1));
  nextBtn.addEventListener('click', () => goPage(page + 1));
  window.addEventListener('resize', layoutCarousel);

  // swipe on touch screens
  let startX = null;
  viewport.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') startX = e.clientX; });
  viewport.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) goPage(page + (dx < 0 ? 1 : -1));
  });
  viewport.addEventListener('pointercancel', () => { startX = null; });

  // clicking anywhere on a card opens it (the button does the same for keyboards)
  cards.forEach((card) => {
    $('.card-frame', card).addEventListener('click', () => navigate(card.dataset.slug));
  });

  /* ==========================================================
     2. VIEW FLOW  (hash routing)
     ========================================================== */
  const detailViews  = Object.fromEntries($$('.view-detail').map((v) => [v.dataset.suite, v]));
  const galleryViews = Object.fromEntries($$('.view-gallery').map((v) => [v.dataset.suite, v]));
  const allViews = [listView, ...Object.values(detailViews), ...Object.values(galleryViews)];

  function parse(hash) {
    const [slug, step] = hash.replace(/^#/, '').split('/');
    if (!slugs.includes(slug)) return { view: 'list' };
    if (step === 'more' || step === 'explore') return { view: 'gallery', slug, mode: step === 'explore' ? 'actions' : 'specs' };
    return { view: 'detail', slug };
  }

  function parentOf(route) {
    const r = parse(route);
    if (r.view === 'gallery') return r.mode === 'actions' ? `${r.slug}/more` : r.slug;
    return '';
  }

  function show(el) {
    allViews.forEach((v) => { v.hidden = v !== el; });
    // restart the entrance animation
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }

  function render() {
    closeContact(true);
    closeLightbox(true);
    const r = parse(location.hash);

    if (r.view === 'list') {
      show(listView);
      return;
    }

    // keep the carousel on the page where this suite lives
    page = Math.floor(slugs.indexOf(r.slug) / perView);
    renderCarousel();

    if (r.view === 'detail') {
      show(detailViews[r.slug]);
      $('.big-title', detailViews[r.slug]).focus({ preventScroll: true });
    } else {
      const g = galleryViews[r.slug];
      g.dataset.mode = r.mode;
      $('[data-back-label]', g).textContent = r.mode === 'actions' ? 'Back to details' : 'Back';
      show(g);
      $('.big-title', g).focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0 });
  }

  function navigate(route) {
    const target = route ? `#${route}` : location.pathname + location.search;
    if ((location.hash || '') === (route ? target : '')) return;
    history.pushState(null, '', target);
    render();
  }

  window.addEventListener('popstate', render);

  // buttons
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    if (open) { e.stopPropagation(); navigate(open.dataset.open); return; }

    const go = e.target.closest('[data-go]');
    if (go) { navigate(go.dataset.go); return; }

    const back = e.target.closest('[data-back]');
    if (back) { navigate(parentOf(location.hash)); return; }

    const contact = e.target.closest('[data-contact]');
    if (contact) { openContact(contact.dataset.contact, contact); return; }

    const book = e.target.closest('[data-book]');
    if (book && book.getAttribute('href') === `#book-${book.dataset.book}`) {
      // Placeholder until the booking form exists: see the TODO in rooms.html.
      e.preventDefault();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      rail.classList.remove('is-open');
      if (!lightbox.hidden) { closeLightbox(); return; }
      if (!modal.hidden) { closeContact(); return; }
    }
    if (!lightbox.hidden) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
      return;
    }
    if (!listView.hidden && modal.hidden) {
      if (e.key === 'ArrowLeft') goPage(page - 1);
      if (e.key === 'ArrowRight') goPage(page + 1);
    }
  });

  /* ==========================================================
     3. CALL / EMAIL POP-UP
     ========================================================== */
  const modal      = $('#contact-modal');
  const modalLabel = $('#modal-label');
  const copyBtn    = $('#copy-btn');
  let lastFocus = null;
  let contactKind = 'call';

  function openContact(kind, opener) {
    contactKind = kind;
    lastFocus = opener || document.activeElement;
    modalLabel.textContent = kind === 'email' ? 'Email us to book' : 'Call us to book';
    $$('.modal-body', modal).forEach((b) => { b.hidden = b.dataset.kind !== kind; });
    copyBtn.textContent = 'Copy';
    modal.hidden = false;
    $('#modal-close').focus();
  }

  function closeContact(silent) {
    if (modal.hidden) return;
    modal.hidden = true;
    if (!silent && lastFocus) lastFocus.focus();
  }

  $('#modal-close').addEventListener('click', () => closeContact());
  modal.addEventListener('click', (e) => { if (e.target === modal) closeContact(); });

  copyBtn.addEventListener('click', async () => {
    const line = $(`.modal-body[data-kind="${contactKind}"] .contact-line`, modal);
    const text = line.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = 'Copied!';
    } catch {
      copyBtn.textContent = 'Press Ctrl+C';
      const range = document.createRange();
      range.selectNodeContents(line);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
  });

  // keep keyboard focus inside the pop-up
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = $$('a[href], button', modal).filter((el) => !el.closest('[hidden]'));
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ==========================================================
     4. PHOTO VIEWER
     ========================================================== */
  const lightbox = $('#lightbox');
  const lbImg = $('#lb-img');
  let lbPhotos = [];
  let lbIndex = 0;
  let lbOpener = null;

  function showLightbox() {
    const img = $('img', lbPhotos[lbIndex]);
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbImg.style.animation = 'none';
    void lbImg.offsetWidth;
    lbImg.style.animation = '';
  }

  function openLightbox(photoBtn) {
    lbPhotos = $$('.photo', photoBtn.closest('.photo-grid'));
    lbIndex = lbPhotos.indexOf(photoBtn);
    lbOpener = photoBtn;
    showLightbox();
    lightbox.hidden = false;
    $('#lb-close').focus();
  }

  function stepLightbox(d) {
    lbIndex = (lbIndex + d + lbPhotos.length) % lbPhotos.length;
    showLightbox();
  }

  function closeLightbox(silent) {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    if (!silent && lbOpener) lbOpener.focus();
  }

  $$('.photo').forEach((p) => p.addEventListener('click', () => openLightbox(p)));
  $('#lb-close').addEventListener('click', () => closeLightbox());
  $('#lb-prev').addEventListener('click', () => stepLightbox(-1));
  $('#lb-next').addEventListener('click', () => stepLightbox(1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

  /* ---------- start ---------- */
  layoutCarousel();
  render();
})();
