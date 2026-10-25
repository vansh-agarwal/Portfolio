const MIN_MS = 1100;
const FAILSAFE_MS = 6000;
const MESSAGES = ['Warming up the engine...', 'Picking a playlist...', 'Checking the map...', 'Buckle up!'];

/** Full-screen road-trip loader. Fades out once the page, fonts and a minimum beat have passed. */
export function initLoader(): void {
  const el = document.getElementById('loader');
  if (!el) return;
  const bar = document.getElementById('loader-bar');
  const text = document.getElementById('loader-text');
  const began = performance.now();
  let progress = 0;
  let done = false;

  document.body.classList.add('is-loading');

  const paint = () => {
    if (bar) bar.style.transform = `scaleX(${progress})`;
    if (text) text.textContent = MESSAGES[Math.min(MESSAGES.length - 1, Math.floor(progress * MESSAGES.length))];
  };

  // Ease toward 90% while waiting; the last stretch happens once everything is ready.
  const tick = window.setInterval(() => {
    if (!done) progress += (0.9 - progress) * 0.08;
    paint();
  }, 80);

  const finish = () => {
    if (done) return;
    done = true;
    window.clearInterval(tick);
    progress = 1;
    paint();
    const wait = Math.max(0, MIN_MS - (performance.now() - began));
    window.setTimeout(() => {
      el.classList.add('is-done');
      document.body.classList.remove('is-loading');
      window.setTimeout(() => el.remove(), 600);
    }, wait + 250);
  };

  const loaded =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise<void>((resolve) => window.addEventListener('load', () => resolve(), { once: true }));
  void Promise.all([loaded, document.fonts?.ready]).then(finish);
  window.setTimeout(finish, FAILSAFE_MS);
}
