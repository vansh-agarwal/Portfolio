import { button, calm, el } from './dom';
import { games } from './games';

/** Tapes choose a project. Its game loads on the TV and its notes open beside it. */
export function setUpTelevision() {
  const screen = document.querySelector<HTMLElement>('#screen')!;
  const tapes = [...document.querySelectorAll<HTMLAnchorElement>('.tape')];
  const notes = [...document.querySelectorAll<HTMLElement>('.notes')];
  let timers: number[] = [];

  function stop() {
    timers.forEach((t) => {
      clearTimeout(t);
      clearInterval(t);
    });
    timers = [];
  }
  const later = (ms: number, run: () => void) => void timers.push(window.setTimeout(run, ms));
  const every = (ms: number, run: () => void) => void timers.push(window.setInterval(run, ms));

  function begin(id: string) {
    stop();
    games[id].start({
      screen,
      later,
      every,
      end(headline, detail) {
        stop();
        const again = button('Play again', () => begin(id), 'choice go');
        screen.replaceChildren(el('div.card', { role: 'status' }, el('h4', {}, headline), el('p', {}, detail)), again);
        again.focus({ preventScroll: true });
      },
    });
  }

  function load(id: string) {
    stop();
    tapes.forEach((t) => {
      const on = t.hash === `#${id}`;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    notes.forEach((n) => (n.hidden = n.id !== id));
    const { title, how } = games[id];
    const ready = () => {
      screen.classList.remove('loading');
      screen.replaceChildren(el('div.card', {}, el('h4', {}, title), el('p', {}, how)), button('Start', () => begin(id), 'choice go'));
    };
    if (calm()) return ready();
    // The coloured bars home computers showed while a tape loaded.
    screen.replaceChildren(el('p.wait', {}, 'Loading tape…'));
    screen.classList.add('loading');
    later(850, ready);
  }

  tapes.forEach((tape, i) => {
    tape.addEventListener('click', (e) => {
      e.preventDefault();
      history.replaceState(null, '', tape.hash);
      load(tape.hash.slice(1));
      // On small screens the TV is below the tapes, so bring it into view.
      const tv = document.querySelector('.television')!;
      if (tv.getBoundingClientRect().bottom > innerHeight + 80)
        tv.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    });
    tape.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (e.key === ' ') tape.click();
      if (step) {
        const next = tapes[(i + step + tapes.length) % tapes.length];
        next.focus();
        next.click();
      }
      if (step || e.key === ' ') e.preventDefault();
    });
  });

  const open = () => {
    const id = location.hash.slice(1);
    if (!(id in games)) return false;
    load(id);
    document.querySelector('#projects')!.scrollIntoView();
    return true;
  };
  addEventListener('hashchange', open);
  if (!open()) load(tapes[0].hash.slice(1));
  // The browser jumps to the write-up itself once the page has loaded. Go back up to the tapes and TV.
  else addEventListener('load', () => setTimeout(() => document.querySelector('#projects')!.scrollIntoView({ behavior: 'instant' }), 50));
}
