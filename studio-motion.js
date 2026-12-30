(() => {
  const view = document.querySelector('.store-reveal');
  if (!view) return;

  const slider = view.querySelector('.store-slider');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const restingSplit = Number(slider.defaultValue);
  let frame;

  function sync() {
    cancelAnimationFrame(frame);
    view.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% of finished design revealed');
  }

  slider.addEventListener('input', sync);
  slider.addEventListener('focus', sync);
  slider.addEventListener('pointerdown', sync);
  slider.hidden = false;
  sync();

  // Demonstrate the comparison once. Keep the native control in step so
  // a visitor can take over mid-reveal with a pointer or the keyboard.
  if (motion.matches || document.hidden || slider.valueAsNumber !== restingSplit) return;
  motion.addEventListener('change', sync, { once:true });
  document.addEventListener('visibilitychange', sync, { once:true });
  const start = performance.now();

  function reveal(now) {
    const progress = Math.min(1, Math.max(0, (now - start - 180) / 1750));
    const ease = progress * progress * (3 - 2 * progress);
    const split = 14 + (restingSplit - 14) * ease;
    slider.value = Math.round(split);
    view.style.setProperty('--split', split + '%');
    if (progress < 1) frame = requestAnimationFrame(reveal);
    else sync();
  }
  reveal(start);
})();
