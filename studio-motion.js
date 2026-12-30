(() => {
  const study = document.querySelector('.glass-study');
  const button = study?.querySelector('.motion-control');
  if (!button) return;

  // A manual pause survives scrolling away and returning to the tab.
  let visible = true;
  function syncVisibility() {
    study.toggleAttribute('data-idle', document.hidden || !visible);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility();
    });
    observer.observe(study);
  }
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  button.addEventListener('click', () => {
    const pause = study.dataset.motion === 'playing';
    study.dataset.motion = pause ? 'paused' : 'playing';
    button.setAttribute('aria-label', pause ? 'Play animation' : 'Pause animation');
  });
  study.dataset.motion = 'playing';
  button.hidden = false;
})();
