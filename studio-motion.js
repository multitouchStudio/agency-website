(() => {
  const study = document.querySelector('.glass-study');
  if (!study) return;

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
  study.setAttribute('data-motion', '');
})();
