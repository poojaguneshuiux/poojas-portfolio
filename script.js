(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 60rem)');

  /* One reveal */
  const revealed = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    revealed.forEach((el) => io.observe(el));
  } else {
    revealed.forEach((el) => el.classList.add('is-in'));
  }

  /* Recordings play while in view, and can be paused */
  document.querySelectorAll('[data-loop]').forEach((el) => {
    const video = el.querySelector('video');
    const btn = el.querySelector('[data-loop-toggle]');
    const s = { seen: false, held: reduce };
    const sync = () => {
      if (s.seen && !s.held) video.play().catch(() => {}); else video.pause();
      btn.textContent = s.held ? 'Play' : 'Pause';
    };
    btn.addEventListener('click', () => { s.held = !s.held; sync(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(el);
    }
    sync();
  });
})();
