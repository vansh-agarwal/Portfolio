import { button, calm, el, pick, shuffle } from './dom';

export interface Play {
  screen: HTMLElement;
  /** Runs after a delay, unless the tape has been changed in the meantime. */
  later: (ms: number, run: () => void) => void;
  /** Runs repeatedly until the game ends. */
  every: (ms: number, run: () => void) => void;
  end: (headline: string, detail: string) => void;
}

export interface Game {
  title: string;
  how: string;
  start: (play: Play) => void;
}

/** Top line of every game: where you are, and how it is going. */
function board(play: Play) {
  const left = el('span');
  const right = el('span');
  const say = el('p.say', { role: 'status' });
  const area = el('div.area');
  play.screen.replaceChildren(el('div.score', {}, left, right), area, say);
  return { left, right, say, area };
}

/* 1. Newborn EEG. The scores are the real ones from the per-seed plot. */
const MODELS = [
  { name: 'XGBoost', scores: [0.777] },
  { name: 'CNN', scores: [0.707, 0.742, 0.76] },
  { name: 'CNN + quantum', scores: [0.537, 0.71, 0.781] },
];

const seeds: Game = {
  title: 'Pick a winner',
  how: 'Three models train again with a new random seed each round. Back the one you think will score highest.',
  start(play) {
    const { left, right, say, area } = board(play);
    const rounds = 5;
    let round = 1;
    let hits = 0;
    let busy = false;
    const numbers = MODELS.map(() => el('strong.reel', {}, '0.???'));
    const reels = MODELS.map((m, i) => button([el('span', {}, m.name), numbers[i]], () => pull(i), 'choice machine'));
    area.className = 'area three';
    area.append(...reels);
    const status = () => {
      left.textContent = `Round ${round} of ${rounds}`;
      right.textContent = `${hits} right`;
    };
    status();
    say.textContent = 'Which model do you back?';
    reels[0].focus({ preventScroll: true });

    function pull(choice: number) {
      if (busy) return;
      busy = true;
      reels.forEach((r, i) => {
        r.classList.toggle('picked', i === choice);
        r.classList.remove('won');
      });
      say.textContent = 'Training…';
      const result = MODELS.map((m) => pick(m.scores));
      let spinning = !calm();
      play.every(60, () => {
        if (spinning) numbers.forEach((n) => (n.textContent = (0.5 + Math.random() * 0.3).toFixed(3)));
      });
      play.later(calm() ? 50 : 900, () => {
        spinning = false;
        numbers.forEach((n, i) => (n.textContent = result[i].toFixed(3)));
        const best = result.indexOf(Math.max(...result));
        reels[best].classList.add('won');
        if (best === choice) hits++;
        status();
        say.textContent = best === choice ? `Yes, ${MODELS[best].name} took it.` : `${MODELS[best].name} took it.`;
        play.later(1500, () => {
          if (round === rounds)
            return play.end(
              `${hits} out of ${rounds}`,
              'XGBoost scores 0.777 on every seed. The quantum model beat it on one of its three seeds, and nearly hit a coin flip (0.5) on another.',
            );
          round++;
          busy = false;
          status();
          say.textContent = 'New seed. Which one now?';
        });
      });
    }
  },
};

/* 2. Unitech stock */
const ROLLS = ['Red', 'Pink', 'Blue', 'White'] as const;
const roll = (kind: string) => el(`span.roll`, { 'data-kind': kind, 'aria-hidden': 'true' });

const dispatch: Game = {
  title: 'Out for dispatch',
  how: 'Pull the rolls on each order off the shelf. A wrong roll costs three seconds. You have 40.',
  start(play) {
    const { left, right, say, area } = board(play);
    const order = el('div.order');
    const shelf = el('div.shelf');
    area.className = 'area warehouse';
    area.append(order, shelf);
    let sent = 0;
    let time = 40;
    let needed: string[] = [];
    let over = false;
    const status = () => {
      left.textContent = `${Math.max(0, Math.ceil(time))} seconds`;
      right.textContent = `${sent} sent`;
    };
    const showOrder = () => order.replaceChildren(el('span', {}, 'Order:'), ...needed.map((k) => el('span.item', {}, roll(k), k)));

    function next() {
      needed = Array.from({ length: Math.min(5, 2 + Math.floor(sent / 2)) }, () => pick(ROLLS));
      showOrder();
      const stock = shuffle([...needed, ...Array.from({ length: 12 - needed.length }, () => pick(ROLLS))]);
      shelf.replaceChildren(
        ...stock.map((kind) => {
          const b = button(roll(kind), () => take(kind, b), 'slot');
          b.setAttribute('aria-label', `${kind} roll`);
          return b;
        }),
      );
      (shelf.firstElementChild as HTMLElement).focus({ preventScroll: true });
    }

    function take(kind: string, from: HTMLElement) {
      if (over || from.classList.contains('gone')) return;
      const at = needed.indexOf(kind);
      if (at < 0) {
        time -= 3;
        say.textContent = `No ${kind.toLowerCase()} left on this order. Three seconds gone.`;
        return status();
      }
      needed.splice(at, 1);
      from.classList.add('gone');
      from.setAttribute('aria-disabled', 'true');
      showOrder();
      say.textContent = '';
      if (!needed.length) {
        sent++;
        say.textContent = 'Sent. Next order.';
        status();
        next();
      }
    }
    status();
    next();
    play.every(100, () => {
      if (over) return;
      time -= 0.1;
      status();
      if (time <= 0) {
        over = true;
        play.end(
          `${sent} ${sent === 1 ? 'order' : 'orders'} sent`,
          'The real system tracks 2,429 rolls, and staff scan a QR code instead of trusting their eyes.',
        );
      }
    });
  },
};

/* 3. Face liveness */
type Kind = 'real' | 'photo' | 'screen';
const KINDS: [Kind, string][] = [['real', 'Real person'], ['photo', 'Printed photo'], ['screen', 'Phone screen']];
const TELLS: Record<Kind, string> = {
  real: 'Real: no paper edge, no ripple.',
  photo: 'Photo: look for the crease and the paper edge.',
  screen: 'Screen: look for the ripple across the face.',
};

function face(kind: Kind) {
  const skin = pick(['#8d5636', '#b97a50', '#d79f78', '#6d3f28']);
  const hair = pick(['#1d1220', '#3a2230', '#54302a']);
  const shirt = pick(['#d13a24', '#0f5e63', '#f2a7b5', '#6b4a86']);
  const glasses = Math.random() < 0.5;
  const long = Math.random() < 0.5;
  const box = el('div.face', { 'data-kind': kind });
  box.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true">
    <rect width="200" height="200" fill="#a9c9c2"/>
    <g class="head">
      ${long ? `<path d="M48 95Q45 28 100 28T152 95V160H48Z" fill="${hair}"/>` : ''}
      <path d="M30 200Q36 152 82 148H118Q164 152 170 200Z" fill="${shirt}"/>
      <rect x="84" y="122" width="32" height="36" rx="14" fill="${skin}"/>
      <ellipse cx="100" cy="92" rx="40" ry="48" fill="${skin}"/>
      <path d="M58 88Q54 36 100 36T142 88Q132 62 104 62T58 88Z" fill="${hair}"/>
      <g class="eyes" fill="#1d1220"><circle cx="84" cy="94" r="4.5"/><circle cx="116" cy="94" r="4.5"/></g>
      ${glasses ? '<g fill="none" stroke="#1d1220" stroke-width="3"><rect x="70" y="83" width="26" height="21" rx="6"/><rect x="104" y="83" width="26" height="21" rx="6"/><path d="M96 92H104"/></g>' : ''}
      <path d="M88 118Q100 ${pick([118, 125, 129])} 112 118" fill="none" stroke="#1d1220" stroke-width="3" stroke-linecap="round"/>
    </g>
    ${kind === 'photo' ? '<path d="M0 142L200 118" stroke="#fff" stroke-opacity=".45" stroke-width="2"/><path d="M0 144L200 120" stroke="#000" stroke-opacity=".25" stroke-width="2"/><path d="M200 168V200H162Z" fill="#f7faf6"/>' : ''}
  </svg>`;
  return box;
}

const liveness: Game = {
  title: 'Real or fake?',
  how: 'You are the camera. Decide whether each face is a person, a printed photo or a phone screen.',
  start(play) {
    const { left, right, say, area } = board(play);
    const deck = shuffle<Kind>(['real', 'real', 'real', 'photo', 'photo', 'photo', 'screen', 'screen']);
    const frame = el('div.camera');
    const buttons = KINDS.map(([kind, label]) => button(label, () => answer(kind)));
    area.className = 'area camera-game';
    area.append(frame, el('div.row', {}, ...buttons));
    let at = 0;
    let hits = 0;
    let busy = false;
    const show = () => {
      left.textContent = `Face ${at + 1} of ${deck.length}`;
      right.textContent = `${hits} right`;
      frame.replaceChildren(face(deck[at]));
    };
    show();
    say.textContent = 'What is in front of the camera?';
    buttons[0].focus({ preventScroll: true });

    function answer(kind: Kind) {
      if (busy) return;
      busy = true;
      const truth = deck[at];
      if (kind === truth) hits++;
      right.textContent = `${hits} right`;
      say.textContent = `${kind === truth ? 'Right.' : 'Not quite.'} ${TELLS[truth]}`;
      play.later(1600, () => {
        at++;
        if (at === deck.length)
          return play.end(
            `${hits} out of ${deck.length}`,
            'These are cartoons. On the real OULU-NPU benchmark (Protocol 1), our system averages 3.4% error.',
          );
        busy = false;
        show();
        say.textContent = 'And this one?';
      });
    }
  },
};

/* 4. Taxi fares, worked out from the New York meter rates of 2016 */
const money = (n: number) => `$${n.toFixed(2)}`;

const fares: Game = {
  title: 'Guess the fare',
  how: 'The meter starts at $2.50, then adds $2.50 a mile and 50 cents a minute in traffic, plus 80 cents of surcharges. My model is off by 66 cents on average. Do it in your head and beat that.',
  start(play) {
    const { left, right, say, area } = board(play);
    const rounds = 4;
    let round = 1;
    let missed = 0;
    let fare = 0;
    let waiting = false;
    const trip = el('p.trip');
    const amount = el('output.amount', { for: 'fare' });
    const slider = el('input', { type: 'range', id: 'fare', min: '4', max: '40', step: '0.25', value: '15' });
    const show = () => (amount.textContent = money(Number(slider.value)));
    slider.addEventListener('input', show);
    const lock = button('Lock it in', guess, 'choice go');
    area.className = 'area fare';
    area.append(trip, amount, el('label.sr-only', { for: 'fare' }, 'Your guess in dollars'), slider, lock);

    function next() {
      const miles = Math.round((1 + Math.random() * 9) * 10) / 10;
      const stuck = Math.floor(Math.random() * 13);
      fare = 2.5 + miles * 2.5 + stuck * 0.5 + 0.8;
      trip.replaceChildren(el('strong', {}, `${miles.toFixed(1)} miles`), ` and ${stuck} ${stuck === 1 ? 'minute' : 'minutes'} stuck in traffic`);
      slider.value = '15';
      show();
      left.textContent = `Trip ${round} of ${rounds}`;
      right.textContent = round === 1 ? 'Beat $0.66' : `Off by ${money(missed / (round - 1))} so far`;
      waiting = false;
      slider.focus({ preventScroll: true });
    }

    function guess() {
      if (waiting) return;
      waiting = true;
      const off = Math.abs(Number(slider.value) - fare);
      missed += off;
      say.textContent = `The meter says ${money(fare)}. You were off by ${money(off)}.`;
      play.later(2200, () => {
        if (round === rounds) {
          const average = missed / rounds;
          return play.end(
            `Off by ${money(average)}`,
            average < 0.66
              ? 'You beat my model, which is off by 66 cents on average across real trips from 2016.'
              : 'My model is off by 66 cents on average, across real trips from 2016.',
          );
        }
        round++;
        say.textContent = '';
        next();
      });
    }
    next();
  },
};

/* 5. r/technology. Posts per hour in UTC, Monday to Sunday: 2,091 in all. */
const HOURS = [
  [7, 9, 12, 8, 9, 8, 6, 7, 6, 3, 9, 1, 5, 1, 5, 9, 9, 15, 23, 25, 12, 26, 17, 15],
  [7, 13, 22, 19, 13, 20, 9, 9, 8, 13, 2, 8, 2, 5, 7, 13, 19, 18, 20, 24, 29, 21, 20, 30],
  [21, 16, 17, 11, 26, 19, 17, 13, 12, 11, 10, 6, 11, 3, 8, 12, 11, 37, 15, 23, 28, 24, 20, 24],
  [23, 14, 17, 18, 19, 19, 14, 21, 12, 4, 5, 7, 6, 4, 5, 11, 14, 30, 23, 14, 26, 19, 13, 20],
  [11, 11, 18, 25, 20, 18, 11, 7, 7, 9, 7, 10, 5, 8, 9, 5, 19, 10, 16, 19, 17, 18, 17, 15],
  [10, 9, 20, 20, 17, 12, 6, 6, 13, 4, 11, 1, 3, 2, 1, 5, 10, 9, 11, 17, 11, 8, 9, 10],
  [12, 12, 5, 13, 8, 9, 7, 5, 3, 5, 7, 5, 8, 5, 4, 6, 10, 6, 12, 11, 10, 18, 9, 13],
];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const slot = () => {
  const day = Math.floor(Math.random() * 7);
  const hour = Math.floor(Math.random() * 24);
  return { day: DAYS[day], time: `${String(hour).padStart(2, '0')}:00`, posts: HOURS[day][hour] };
};

const busy: Game = {
  title: 'Rush hour',
  how: 'Two hours of the week on r/technology. Which one had more posts? Times are in UTC, and the counts are the real ones we scraped.',
  start(play) {
    const { left, right, say, area } = board(play);
    const rounds = 7;
    let round = 1;
    let hits = 0;
    area.className = 'area two';

    function next() {
      let a = slot();
      let b = slot();
      while (Math.abs(a.posts - b.posts) < 4) [a, b] = [slot(), slot()];
      let done = false;
      left.textContent = `Round ${round} of ${rounds}`;
      right.textContent = `${hits} right`;
      const cards = [a, b].map((s) => {
        const count = el('span.count', {}, '? posts');
        const card = button([el('span', {}, s.day), el('strong.reel', {}, s.time), count], () => {
          if (done) return;
          done = true;
          const right_ = s.posts === Math.max(a.posts, b.posts);
          if (right_) hits++;
          right.textContent = `${hits} right`;
          [a, b].forEach((t, i) => {
            cards[i].querySelector('.count')!.textContent = `${t.posts} ${t.posts === 1 ? 'post' : 'posts'}`;
            cards[i].classList.toggle('won', t.posts === Math.max(a.posts, b.posts));
          });
          card.classList.add('picked');
          say.textContent = right_ ? 'Right.' : 'The other one.';
          play.later(1500, () => {
            if (round === rounds)
              return play.end(`${hits} out of ${rounds}`, 'Weekday evenings, 16:00 to 23:00 UTC, are the busiest stretch. The single busiest hour was Wednesday at 17:00, with 37.');
            round++;
            say.textContent = 'Which hour was busier?';
            next();
          });
        }, 'choice machine');
        return card;
      });
      area.replaceChildren(...cards);
      cards[0].focus({ preventScroll: true });
    }
    say.textContent = 'Which hour was busier?';
    next();
  },
};

/* 6. Stock research assistant. The company and its filing are invented. */
const CHUNKS: [string, string][] = [
  ['How much is the dividend?', 'The board recommends ₹4 a share, to be paid once members approve it at the annual meeting.'],
  ['Who checks the accounts?', 'Rao & Pillai were reappointed as statutory auditors for a second term of five years.'],
  ['What could go wrong?', 'A sharp rise in the price of steel would reduce margins, as contracts are fixed for a year.'],
  ['Where is the new factory?', 'Work on the Coimbatore plant is on schedule, and the first line opens in March.'],
  ['How many people work there?', 'We ended the year with 1,240 permanent staff, up from 1,105.'],
  ['Is the company in debt?', 'All long-term borrowings were repaid in June. Only a working capital limit remains.'],
];

const filings: Game = {
  title: 'Find the chunk',
  how: 'You are the search step. Read the question, then pick the piece of the filing that answers it, as fast as you can. The company is made up.',
  start(play) {
    const { left, right, say, area } = board(play);
    const questions = shuffle(CHUNKS).slice(0, 5);
    const question = el('p.question');
    const grid = el('div.chunks');
    area.className = 'area filing';
    area.append(question, grid);
    let at = 0;
    let slips = 0;
    let time = 0;
    let over = false;

    function next() {
      question.textContent = questions[at][0];
      left.textContent = `Question ${at + 1} of ${questions.length}`;
      grid.replaceChildren(...shuffle(CHUNKS).map(([q, text]) => button(text, () => choose(q), 'choice chunk')));
      (grid.firstElementChild as HTMLElement).focus({ preventScroll: true });
    }
    function choose(q: string) {
      if (over) return;
      if (q !== questions[at][0]) {
        slips++;
        say.textContent = "That chunk doesn't answer it. Try another.";
        return;
      }
      at++;
      if (at === questions.length) {
        over = true;
        return play.end(
          `${time.toFixed(1)} seconds`,
          `${slips ? `With ${slips} wrong ${slips === 1 ? 'chunk' : 'chunks'}. ` : 'Without a wrong chunk. '}The assistant does this by comparing embeddings in ChromaDB, over real NSE, BSE and RBI filings.`,
        );
      }
      say.textContent = 'Found it.';
      next();
    }
    play.every(100, () => {
      if (over) return;
      time += 0.1;
      right.textContent = `${time.toFixed(1)} s`;
    });
    next();
  },
};

/** Keyed by the id of the project's write-up in index.html. */
export const games: Record<string, Game> = { eeg: seeds, unitech: dispatch, liveness, taxi: fares, reddit: busy, agent: filings };
