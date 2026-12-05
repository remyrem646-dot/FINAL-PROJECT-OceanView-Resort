(() => {
  'use strict';

  /* ---- side rail: tap to open on touch screens ---- */
  const rail = document.getElementById('side-nav');
  rail.addEventListener('click', (e) => {
    if (window.matchMedia('(hover: none)').matches && !rail.classList.contains('is-open')) {
      e.preventDefault();
      rail.classList.add('is-open');
    }
  });
  document.addEventListener('click', (e) => { if (!rail.contains(e.target)) rail.classList.remove('is-open'); });

  /* ---- back: return to the page the visitor came from, otherwise Home ---- */
  document.getElementById('backBtn').addEventListener('click', (e) => {
    if (document.referrer.startsWith(location.origin) && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });

  /* ---- click a photo to see it large ---- */
  const viewer = document.getElementById('viewer');
  const viewerImg = document.getElementById('viewerImg');

  function closeViewer() {
    viewer.hidden = true;
    viewerImg.removeAttribute('src');
    document.body.style.overflow = '';
  }
  document.querySelectorAll('.room-photo').forEach((btn) => {
    btn.addEventListener('click', () => {
      const img = btn.querySelector('img');
      viewerImg.src = img.src;
      viewerImg.alt = img.alt;
      viewer.hidden = false;
      document.body.style.overflow = 'hidden';
      document.getElementById('viewerClose').focus();
    });
  });
  document.getElementById('viewerClose').addEventListener('click', closeViewer);
  viewer.addEventListener('click', (e) => { if (e.target !== viewerImg) closeViewer(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeViewer(); rail.classList.remove('is-open'); }
  });
})();