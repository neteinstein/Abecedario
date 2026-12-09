/**
 * Tiny synthesised sound effects (no audio files needed).
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let unlocked = false;
let lastPop = 0;

function ac(): AudioContext | null {
  // Browsers only allow audio after a user gesture: never create it earlier.
  if (!enabled || !unlocked) return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  // iOS can leave the context "suspended" or "interrupted" (after a call, the lock screen…).
  const state = ctx.state as string;
  if (state === 'suspended' || state === 'interrupted') ctx.resume().catch(() => undefined);
  return ctx;
}

/** Call from a user gesture so mobile browsers allow audio. */
export function unlockAudio(): void {
  unlocked = true;
  ac();
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (!on && ctx) void ctx.suspend();
  if (on) ac();
}

export const isSoundEnabled = (): boolean => enabled;

interface ToneOpts {
  type?: OscillatorType;
  freq: number;
  to?: number;
  dur: number;
  vol?: number;
  delay?: number;
  attack?: number;
}

function tone({ type = 'triangle', freq, to, dur, vol = 0.3, delay = 0, attack = 0.005 }: ToneOpts): void {
  const a = ac();
  if (!a || !master) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const NOTE = (semitonesFromA4: number) => 440 * 2 ** (semitonesFromA4 / 12);

export const sfx = {
  tap() {
    tone({ type: 'sine', freq: 700, to: 500, dur: 0.06, vol: 0.15 });
  },
  correct(streak: number) {
    const base = 3 + Math.min(streak, 10); // climbs with the streak
    tone({ freq: NOTE(base), dur: 0.12, vol: 0.28 });
    tone({ freq: NOTE(base + 7), dur: 0.18, vol: 0.28, delay: 0.07 });
    if (streak >= 3) tone({ type: 'sine', freq: NOTE(base + 12), dur: 0.22, vol: 0.18, delay: 0.14 });
  },
  /** Festa de acerto: arpejo a subir com brilhos (mais alto com a série). */
  yay(streak = 0) {
    const base = 3 + Math.min(streak, 8);
    [0, 4, 7, 12].forEach((st, i) => tone({ type: 'triangle', freq: NOTE(base + st), dur: 0.14, vol: 0.24, delay: i * 0.06 }));
    for (let i = 0; i < 5; i++) tone({ type: 'sine', freq: NOTE(base + 24 + ((i * 5) % 12)), dur: 0.08, vol: 0.07, delay: 0.25 + i * 0.05 });
    if (streak >= 3) tone({ type: 'square', freq: NOTE(base + 19), to: NOTE(base + 24), dur: 0.25, vol: 0.06, delay: 0.3 });
  },
  /** Erro: trombone triste "uá-uá". */
  sad() {
    [0, -1, -2].forEach((st, i) => tone({ type: 'sawtooth', freq: NOTE(-14 + st), to: NOTE(-15 + st), dur: 0.22, vol: 0.1, delay: i * 0.2, attack: 0.03 }));
    tone({ type: 'sawtooth', freq: NOTE(-17), to: NOTE(-20), dur: 0.5, vol: 0.1, delay: 0.6, attack: 0.03 });
  },
  /** "Boing" quando se toca numa letra errada. */
  boing() {
    tone({ type: 'sine', freq: 180, to: 520, dur: 0.12, vol: 0.2 });
    tone({ type: 'sine', freq: 520, to: 140, dur: 0.22, vol: 0.18, delay: 0.1 });
  },
  wrong() {
    tone({ type: 'sawtooth', freq: 220, to: 110, dur: 0.28, vol: 0.18 });
    tone({ type: 'square', freq: 160, to: 90, dur: 0.24, vol: 0.08, delay: 0.04 });
  },
  pop(stolen: boolean) {
    const now = performance.now();
    if (now - lastPop < 35) return; // avoid a wall of noise on big claims
    lastPop = now;
    const f = stolen ? 260 + Math.random() * 80 : 520 + Math.random() * 300;
    tone({ type: 'sine', freq: f, to: f * 1.6, dur: 0.07, vol: stolen ? 0.22 : 0.14 });
  },
  shrink() {
    tone({ type: 'sine', freq: 400, to: 200, dur: 0.12, vol: 0.12 });
  },
  golden() {
    [0, 4, 7, 12, 16].forEach((s, i) => tone({ type: 'sine', freq: NOTE(15 + s), dur: 0.15, vol: 0.14, delay: i * 0.045 }));
  },
  count() {
    tone({ type: 'square', freq: NOTE(3), dur: 0.12, vol: 0.12 });
  },
  go() {
    tone({ type: 'square', freq: NOTE(15), dur: 0.35, vol: 0.14 });
    tone({ type: 'triangle', freq: NOTE(22), dur: 0.35, vol: 0.2 });
  },
  tick() {
    tone({ type: 'square', freq: 1200, dur: 0.03, vol: 0.06 });
  },
  win() {
    const seq = [0, 4, 7, 12, 7, 12, 16];
    seq.forEach((s, i) => tone({ type: 'triangle', freq: NOTE(3 + s), dur: i === seq.length - 1 ? 0.6 : 0.16, vol: 0.25, delay: i * 0.12 }));
  },
  /**
   * A melodia da canção do abecedário (a mesma do "Brilha, brilha, estrelinha", tradicional).
   * `notes` limita quantas notas tocar (a frase inteira tem 14).
   */
  abc(notes = 14) {
    // dó dó sol sol lá lá sol — fá fá mi mi ré ré dó
    const seq: [number, number][] = [[-9, 1], [-9, 1], [-2, 1], [-2, 1], [0, 1], [0, 1], [-2, 2], [-4, 1], [-4, 1], [-5, 1], [-5, 1], [-7, 1], [-7, 1], [-9, 2]];
    let t = 0;
    for (const [semi, len] of seq.slice(0, notes)) {
      tone({ type: 'triangle', freq: NOTE(semi + 12), dur: 0.22 * len, vol: 0.22, delay: t });
      tone({ type: 'sine', freq: NOTE(semi), dur: 0.22 * len, vol: 0.1, delay: t });
      t += 0.24 * len;
    }
  },
  /** Uma nota da canção (semitons a partir do Lá 4), para cantar o abecedário letra a letra. */
  note(semi: number, dur = 0.4) {
    tone({ type: 'triangle', freq: NOTE(semi), dur, vol: 0.2 });
    tone({ type: 'sine', freq: NOTE(semi - 12), dur, vol: 0.12 });
  },
  /** A cobra come uma letra: "nham" a subir. */
  chomp(n = 0) {
    const base = Math.min(n, 20);
    tone({ type: 'square', freq: NOTE(base - 2), to: NOTE(base + 5), dur: 0.08, vol: 0.08 });
    tone({ type: 'triangle', freq: NOTE(base + 7), dur: 0.12, vol: 0.2, delay: 0.05 });
  },
  /** Bomba de confetis: um "pum" grave com estalidos. */
  boom() {
    const a = ac();
    if (!a || !master) return;
    const len = Math.floor(a.sampleRate * 0.5);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const src = a.createBufferSource();
    src.buffer = buf;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const g = a.createGain();
    g.gain.value = 0.5;
    src.connect(filter).connect(g).connect(master);
    src.start();
    tone({ type: 'sine', freq: 140, to: 45, dur: 0.35, vol: 0.35 });
    for (let i = 0; i < 4; i++) tone({ type: 'square', freq: 1800 + Math.random() * 1500, dur: 0.03, vol: 0.04, delay: 0.12 + i * 0.07 + Math.random() * 0.05 });
  },
  /** Little devil cackle: "mwa-ha-ha". */
  devil() {
    [0, 0.14, 0.28].forEach((d, i) => {
      tone({ type: 'sawtooth', freq: 340 - i * 45, to: 250 - i * 40, dur: 0.12, vol: 0.13, delay: d });
      tone({ type: 'square', freq: 170 - i * 22, dur: 0.1, vol: 0.05, delay: d });
    });
  },
  devilDefeated() {
    tone({ type: 'sine', freq: 300, to: 1300, dur: 0.25, vol: 0.16 });
    [0, 4, 7, 12].forEach((s, i) => tone({ type: 'triangle', freq: NOTE(10 + s), dur: 0.12, vol: 0.16, delay: 0.12 + i * 0.06 }));
  },
  draw() {
    [0, 3, 0].forEach((s, i) => tone({ type: 'triangle', freq: NOTE(3 + s), dur: 0.25, vol: 0.2, delay: i * 0.2 }));
  },
  /** Someone lost their last cell (with 3-4 players the game goes on without them). */
  knockout() {
    [7, 3, 0, -5].forEach((s, i) => tone({ type: 'triangle', freq: NOTE(3 + s), dur: i === 3 ? 0.4 : 0.15, vol: 0.2, delay: i * 0.11 }));
  },
};

export function vibrate(pattern: number | number[]): void {
  if (!unlocked) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
}
