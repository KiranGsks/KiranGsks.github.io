/* Muted motion clips from the project repos (assets/media, built by tools/media/build.py).

   <video data-loop muted playsinline loop preload="none" poster="...webp"> with webm + mp4 sources.
   A clip plays only while it is on the screen. Each frame that holds clips ([data-loop-frame]) gets one
   .loop-pause button that stops every clip in it (WCAG 2.2.2). Under reduced motion or Save-Data the
   clips never load: the poster stands. The watch section's own button ("Pause the watches",
   dials.js) stops its clips too. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const videos = [...document.querySelectorAll('video[data-loop]')];
  if (still) {
    for (const v of videos) { v.removeAttribute('autoplay'); v.preload = 'none'; }
    return;
  }
  const paused = new WeakSet();          // frames the visitor paused
  const frameOf = v => v.closest('[data-loop-frame]') || v.parentElement;
  const sync = v => {
    const off = paused.has(frameOf(v)) || document.hidden || !v._seen;
    if (off) v.pause();
    else v.play().catch(() => {});
  };
  const io = new IntersectionObserver(entries => {
    for (const e of entries) { e.target._seen = e.isIntersecting; sync(e.target); }
  }, { threshold: 0.25 });
  for (const v of videos) { v.muted = true; io.observe(v); }
  document.addEventListener('visibilitychange', () => videos.forEach(sync));

  const icon = on => on
    ? '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="3" height="10" rx="1"/><rect x="8" y="2" width="3" height="10" rx="1"/></svg>'
    : '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.2v9.6L11.6 7z"/></svg>';
  function setFrame(frame, stop) {
    stop ? paused.add(frame) : paused.delete(frame);
    const b = frame.querySelector(':scope > .loop-pause');
    if (b) { b.innerHTML = icon(!stop); b.setAttribute('aria-label', (stop ? 'Play ' : 'Pause ') + (frame.dataset.loopName || 'the clip')); }
    frame.querySelectorAll('video[data-loop]').forEach(sync);
  }
  for (const frame of document.querySelectorAll('[data-loop-frame]')) {
    if (frame.hasAttribute('data-loop-shared')) continue;   // a section button drives it
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'loop-pause' });
    frame.append(b);
    b.addEventListener('click', () => setFrame(frame, !paused.has(frame)));
    setFrame(frame, false);
  }
  // the watch section's one button pauses its dials (dials.js) and its clips together
  document.addEventListener('dials-paused', e => {
    const section = e.target.closest('section');
    section?.querySelectorAll('[data-loop-frame]').forEach(f => setFrame(f, e.detail));
  });
})();
