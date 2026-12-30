(() => {
  const view = document.querySelector('.store-reveal');
  if (!view) return;

  const slider = view.querySelector('.store-slider');
  const photo = view.querySelector('img');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const restingSplit = Number(slider.defaultValue);
  const intro = new AbortController();
  const options = { signal:intro.signal };
  let frame;

  function paint(split) {
    slider.value = Math.round(split);
    view.style.setProperty('--split', split + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% of finished design revealed');
  }

  // A visitor can take over before or during the demonstration.
  function takeOver() {
    intro.abort();
    cancelAnimationFrame(frame);
    paint(slider.valueAsNumber);
  }
  slider.addEventListener('input', takeOver);
  slider.addEventListener('focus', takeOver);
  slider.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') takeOver();
  });
  slider.hidden = false;
  paint(slider.valueAsNumber);
  if (motion.matches || slider.valueAsNumber !== restingSplit) return;

  // Wait for the photo and for the divider to be visible, including when
  // the first-visit banner covers the lower part of a phone screen.
  function checkVisibility() {
    if (document.hidden || !photo.naturalWidth) return;
    const rect = view.getBoundingClientRect();
    const visible = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
    if (visible < .65 * Math.min(rect.height, innerHeight)) return;
    const x = rect.left + rect.width * restingSplit / 100;
    const y = rect.top + rect.height / 2;
    if (!view.contains(document.elementFromPoint(x, y))) return;

    intro.abort();
    const start = performance.now();
    function finish() {
      cancelAnimationFrame(frame);
      paint(restingSplit);
    }
    function reveal(now) {
      if (motion.matches || document.hidden) return finish();
      // Start and end at the static split to avoid a jump on load.
      const time = now - start;
      const t = time < 800 ? 1 - time / 800 : Math.min(1, (time - 800) / 1500);
      const eased = t * t * (3 - 2 * t);
      paint(14 + (restingSplit - 14) * eased);
      if (time < 2300) frame = requestAnimationFrame(reveal);
    }
    frame = requestAnimationFrame(reveal);
  }

  function scheduleCheck() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(checkVisibility);
  }
  window.addEventListener('scroll', scheduleCheck, { ...options, passive:true });
  window.addEventListener('resize', scheduleCheck, options);
  document.addEventListener('visibilitychange', scheduleCheck, options);
  document.addEventListener('click', scheduleCheck, options);
  photo.addEventListener('load', scheduleCheck, options);
  motion.addEventListener('change', takeOver, options);
  window.addEventListener('load', scheduleCheck, options);
  scheduleCheck();
})();
