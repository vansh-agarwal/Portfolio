/** A short synth loop for the cassette in the About section. Nothing is downloaded, and nothing plays until asked. */
const CHORDS = [
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [48, 55, 60, 64],
  [55, 59, 62, 66],
];
const TUNE = [76, 0, 74, 72, 0, 71, 72, 0, 69, 0, 72, 74, 0, 72, 69, 0, 67, 0, 69, 72, 0, 76, 74, 0, 74, 0, 71, 69, 0, 67, 66, 0];
const STEP = 60 / 100 / 2;
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

export function setUpMusic() {
  const button = document.querySelector<HTMLButtonElement>('#music')!;
  const cassette = document.querySelector('.cassette')!;
  let context: AudioContext | undefined;
  let timer = 0;

  function note(out: AudioNode, type: OscillatorType, midi: number, at: number, length: number, loud: number) {
    const osc = new OscillatorNode(context!, { type, frequency: pitch(midi) });
    const gain = new GainNode(context!, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + length);
  }

  function play() {
    context = new AudioContext();
    const volume = new GainNode(context, { gain: 0.5 });
    const warm = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1500 });
    warm.connect(volume).connect(context.destination);
    let step = 0;
    let next = context.currentTime + 0.05;
    const fill = () => {
      while (next < context!.currentTime + 0.3) {
        const chord = CHORDS[Math.floor(step / 8) % 4];
        if (step % 8 === 0) chord.forEach((n) => note(warm, 'sawtooth', n, next, STEP * 8, 0.05));
        note(warm, 'triangle', chord[0] - 12 - (chord[0] > 54 ? 12 : 0), next, STEP * 0.9, 0.3);
        const lead = TUNE[step % 32];
        if (lead) note(warm, 'square', lead, next, STEP * 1.6, 0.06);
        step++;
        next += STEP;
      }
    };
    fill();
    timer = window.setInterval(fill, 100);
  }

  function set(on: boolean) {
    if (on === Boolean(context)) return;
    if (on) play();
    else {
      clearInterval(timer);
      void context!.close();
      context = undefined;
    }
    cassette.classList.toggle('playing', on);
    button.textContent = on ? 'Stop the music' : 'Play some music';
  }

  button.hidden = false;
  button.addEventListener('click', () => set(!context));
  document.addEventListener('visibilitychange', () => document.hidden && set(false));
}
