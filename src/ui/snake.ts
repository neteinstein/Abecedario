import { LETTERS, display, pickWord, spoken } from '../letters';
import type { Settings } from '../settings';
import { t } from '../i18n';
import { sfx, vibrate } from '../audio';
import { speak, stopSpeaking } from '../speech';
import type { Fx } from '../fx';
import { h, onPress, pulse } from './dom';
import { ICONS } from './icons';

export interface SnakeCallbacks {
  onHome(): void;
  onAgain(): void;
}

type Dir = 'up' | 'down' | 'left' | 'right';
interface Cell {
  x: number;
  y: number;
}
interface Food extends Cell {
  i: number;
}

const COLS = 12;
const ROWS = 12;
const STEP: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const ARROWS: Record<Dir, string> = { up: '▲', down: '▼', left: '◀', right: '▶' };
const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
};
const COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];
const CONFETTI = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#fff'];
const BODY = '#4ade80';
const BODY_DARK = '#16a34a';

/**
 * A canção do abecedário, uma nota por letra (a melodia tradicional do "Brilha, brilha,
 * estrelinha"): [semitons a partir do Lá 4, tempos].
 */
const SONG: [number, number][] = [
  [3, 1], [3, 1], [10, 1], [10, 1], [12, 1], [12, 1], [10, 2], // A B C D E F G
  [8, 1], [8, 1], [7, 1], [7, 1], [5, 1], [5, 1], [5, 1], [5, 1], [3, 2], // H … P
  [10, 1], [10, 1], [8, 2], [7, 1], [7, 1], [5, 2], // Q R S T U V
  [10, 2], [8, 1], [7, 2], [3, 3], // W X Y Z
];
const BEAT_MS = 560;
const POINTS_PER_LETTER = 10;
/** O recorde agora são pontos (antes eram letras): chave nova. */
const BEST_KEY = 'abecedario.snake.best-points';
/** O último nível tem o abecedário todo no tabuleiro. */
const MAX_LEVEL = 26;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const colorOf = (i: number) => COLORS[i % COLORS.length];

/** Tira os emojis de um texto antes de o dar à voz. */
const noEmoji = (s: string) => s.replace(/\s*\p{Extended_Pictographic}/gu, '').trim();

/** O recorde (pontos) fica guardado neste dispositivo. */
function loadBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(n: number): void {
  try {
    if (n > loadBest()) localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* sem armazenamento */
  }
}

/**
 * 🐍 Prémio por acertar todas as letras: a cobra come as letras por ordem alfabética e a
 * voz diz cada uma. Bater na parede ou na própria cauda acaba o jogo e mostra os pontos.
 *
 * Níveis: no nível 1 aparece uma letra de cada vez; no nível 2 aparecem 2 e é preciso
 * comê-las pela ordem certa (comer a errada também faz perder); no 3 aparecem 3, e assim
 * por diante até ao nível 26, com o abecedário todo no tabuleiro. Acabar um nível rebenta
 * bombas de confetis e canta o abecedário; ganhar o último mostra um troféu gigante.
 */
export class SnakeScreen {
  readonly el: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly wrap: HTMLElement;
  private readonly msg: HTMLElement;
  private readonly msgBig: HTMLElement;
  private readonly strip: HTMLElement[];
  private readonly nextEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly scoreEl: HTMLElement;

  private snake: Cell[] = [];
  private prev: Cell[] = [];
  private dir: Dir = 'right';
  private queue: Dir[] = [];
  /** As letras no tabuleiro (`i` é a posição no abecedário). */
  private foods: Food[] = [];
  private eaten = 0;
  private level = 1;
  private score = 0;
  /** Os pontos com que se começou este nível (para o tentar outra vez). */
  private levelStartScore = 0;
  private running = false;
  /** O nível acabou (bateu ou comeu tudo): a cobra já não se mexe. */
  private over = false;
  private dead = false;
  /** Muda a cada nível: as canções e esperas de um nível antigo param. */
  private run = 0;
  private overlay: HTMLElement | null = null;
  private timer = 0;
  private raf = 0;
  private lastTick = 0;
  private interval = 430;
  private size = 0;
  private dpr = 1;
  private swipe: { x: number; y: number; id: number } | null = null;
  private readonly onKey = (e: KeyboardEvent) => {
    const d = KEYS[e.key];
    if (!d) return;
    e.preventDefault();
    this.turn(d);
  };
  private readonly onResize = () => this.resize();

  constructor(private readonly s: Settings, private readonly fx: Fx, private readonly cb: SnakeCallbacks) {
    this.el = h('div', { class: 'screen snake' });

    const home = h('button', { class: 'round-btn', html: ICONS.home, attrs: { 'aria-label': t.menu } });
    home.addEventListener('click', () => {
      sfx.tap();
      this.cb.onHome();
    });

    this.strip = LETTERS.map((l, i) => {
      const sp = h('span', { class: 'ss-letter', text: this.show(l.char) });
      sp.style.setProperty('--lc', colorOf(i));
      return sp;
    });
    this.nextEl = h('span', { class: 'snake-next-letter' });
    this.titleEl = h('span', { class: 'snake-level' });
    this.scoreEl = h('span', { class: 'snake-score' });

    this.canvas = h('canvas', { class: 'snake-board' });
    this.ctx = this.canvas.getContext('2d')!;
    this.msgBig = h('div', { class: 'snake-msg-big' });
    this.msg = h('div', { class: 'snake-msg' },
      this.msgBig,
      h('div', { class: 'snake-msg-small', text: t.snakeHow }),
      h('div', { class: 'snake-msg-start', text: t.snakeStart }),
    );
    this.wrap = h('div', { class: 'snake-wrap' }, this.canvas, this.msg);

    const pad = h('div', { class: 'snake-pad' });
    for (const d of ['up', 'left', 'down', 'right'] as Dir[]) {
      const b = h('button', { class: `pad-btn pad-${d}`, text: ARROWS[d], attrs: { 'aria-label': t.dirs[d] } });
      onPress(b, () => {
        this.turn(d);
        pulse(b, 'pop', 200);
      });
      pad.append(b);
    }

    this.el.append(
      h('div', { class: 'topbar' },
        home,
        h('h2', { class: 'snake-title' }, h('span', { text: '🐍' }), this.titleEl, this.scoreEl),
        h('div', { class: 'snake-next' }, h('span', { text: t.snakeNext }), this.nextEl),
      ),
      h('div', { class: 'snake-strip' }, ...this.strip),
      this.wrap,
      pad,
    );

    // Deslizar o dedo no tabuleiro também vira a cobra.
    this.wrap.addEventListener('pointerdown', (e) => {
      this.swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
    });
    this.wrap.addEventListener('pointermove', (e) => {
      const sw = this.swipe;
      if (!sw || sw.id !== e.pointerId) return;
      const dx = e.clientX - sw.x;
      const dy = e.clientY - sw.y;
      if (Math.hypot(dx, dy) < 22) return;
      this.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      this.swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
    });
    const endSwipe = () => (this.swipe = null);
    this.wrap.addEventListener('pointerup', endSwipe);
    this.wrap.addEventListener('pointercancel', endSwipe);

    window.addEventListener('keydown', this.onKey);
    window.addEventListener('resize', this.onResize);
    this.reset();
  }

  /** Arranca (depois de o ecrã estar no DOM). */
  async start(): Promise<void> {
    this.resize();
    this.raf = requestAnimationFrame(this.frame);
    await this.startLevel(1, 0);
  }

  /** Começa (ou recomeça) um nível: cobra pequena no meio, à espera de uma seta. */
  private async startLevel(level: number, score: number): Promise<void> {
    const run = ++this.run;
    window.clearTimeout(this.timer);
    stopSpeaking();
    this.overlay?.remove();
    this.overlay = null;
    this.fx.clear();
    this.level = level;
    this.score = score;
    this.levelStartScore = score;
    this.running = false;
    this.over = false;
    this.reset();
    this.updateScore();
    const intro = level === 1 ? t.snakeIntro : t.snakeLevelIntro(level);
    this.msgBig.textContent = intro;
    this.msg.classList.remove('hidden');
    pulse(this.msg, 'pop', 400);
    // Só começa a andar quando se toca numa seta (com paredes, convém estar pronto).
    await speak(level === 1 ? intro : `${t.snakeLevel(level)}! ${intro}`);
    if (run === this.run && !this.dead && !this.running && !this.over) void speak(t.snakeStart);
  }

  private show(c: string): string {
    return display(c, this.s.letterCase === 'lower' ? 'lower' : 'upper');
  }

  private reset(): void {
    const y = Math.floor(ROWS / 2);
    this.snake = [{ x: 3, y }, { x: 2, y }, { x: 1, y }];
    this.prev = this.snake.map((c) => ({ ...c }));
    this.dir = 'right';
    this.queue = [];
    this.eaten = 0;
    this.foods = [];
    this.placeFoods();
    this.updateStrip();
  }

  private updateScore(): void {
    this.titleEl.textContent = t.snakeLevel(this.level);
    this.scoreEl.textContent = `⭐ ${this.score}`;
  }

  private go(): void {
    if (this.running || this.dead || this.over) return;
    this.running = true;
    this.msg.classList.add('hidden');
    this.lastTick = performance.now();
    this.schedule();
  }

  private schedule(): void {
    // Começa devagar e acelera um bocadinho a cada letra (e a cada nível).
    this.interval = Math.max(220, 430 - (this.level - 1) * 8 - this.eaten * 7);
    this.timer = window.setTimeout(() => this.tick(), this.interval);
  }

  private turn(d: Dir): void {
    if (this.dead || this.over) return;
    const last = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
    if (d !== last && d !== OPPOSITE[last] && this.queue.length < 2) this.queue.push(d);
    if (!this.running) this.go();
  }

  /** Põe no tabuleiro as próximas letras, até haver tantas como o número do nível. */
  private placeFoods(): void {
    const head = this.snake[0];
    const taken = (c: Cell) => this.snake.some((s) => same(s, c)) || this.foods.some((f) => same(f, c));
    let nextIdx = this.eaten + this.foods.length;
    while (this.foods.length < this.level && nextIdx < LETTERS.length) {
      const free: Cell[] = [];
      const near: Cell[] = [];
      for (let x = 0; x < COLS; x++)
        for (let y = 0; y < ROWS; y++) {
          const c = { x, y };
          if (taken(c)) continue;
          // Nem colada à cabeça nem logo à frente dela.
          if (Math.abs(x - head.x) + Math.abs(y - head.y) < 3) near.push(c);
          else free.push(c);
        }
      const pool = free.length ? free : near;
      if (!pool.length) break;
      const c = pool[Math.floor(Math.random() * pool.length)];
      this.foods.push({ ...c, i: nextIdx++ });
    }
  }

  private tick(): void {
    if (this.dead || !this.running) return;
    if (document.hidden) {
      this.schedule();
      return;
    }
    const next = this.queue.shift();
    if (next) this.dir = next;
    const head = this.snake[0];
    const st = STEP[this.dir];
    const nh = { x: head.x + st.x, y: head.y + st.y };
    if (nh.x < 0 || nh.y < 0 || nh.x >= COLS || nh.y >= ROWS) {
      void this.lose('wall');
      return;
    }
    const food = this.foods.find((f) => same(f, nh));
    // A ponta da cauda sai do sítio neste passo (a não ser que coma), por isso não conta.
    const body = food ? this.snake : this.snake.slice(0, -1);
    if (body.some((c) => same(c, nh))) {
      void this.lose('tail');
      return;
    }
    this.prev = this.snake.map((c) => ({ ...c }));
    this.snake.unshift(nh);
    if (!food) this.snake.pop();
    this.lastTick = performance.now();

    if (food && food.i !== this.eaten) {
      void this.lose('wrong', food.i);
      return;
    }
    if (food) this.eat(food);
    if (this.running) this.schedule();
  }

  /** Bateu na parede, na cauda ou comeu a letra errada: o jogo acaba e mostra os pontos. */
  private async lose(why: 'wall' | 'tail' | 'wrong', wrongIdx = -1): Promise<void> {
    const run = this.run;
    this.running = false;
    this.over = true;
    window.clearTimeout(this.timer);
    if (why !== 'wrong') this.prev = this.snake.map((c) => ({ ...c }));
    sfx.boing();
    sfx.wrong();
    vibrate([60, 40, 120]);
    pulse(this.wrap, 'shake', 450);
    const p = this.toScreen(this.snake[0]);
    this.fx.splat(p.x, p.y, '#ef4444', 12, 1.2);
    this.fx.emojis(p.x, p.y, why === 'wrong' ? ['❌', '😵'] : ['💥', '😵'], 3, 0.6);
    if (why === 'wrong') this.foods = this.foods.filter((f) => f.i !== wrongIdx);

    const best = loadBest();
    const record = this.score > best;
    if (record) saveBest(this.score);
    const right = LETTERS[this.eaten];
    const title = why === 'wall' ? t.snakeWall : why === 'tail' ? t.snakeBit : t.snakeWrong;
    const detail = why === 'wrong' ? t.snakeWrongWas(right.name) : t.snakeAte(this.eaten);
    const detailSpoken = why === 'wrong' ? t.snakeWrongWas(spoken(right)) : t.snakeAte(this.eaten);

    await sleep(900);
    if (this.dead || run !== this.run) return;
    sfx.sad();
    const row = LETTERS.slice(0, this.eaten).map((l, i) => {
      const sp = h('span', { class: 'song-chip sung', text: this.show(l.char) });
      sp.style.setProperty('--lc', colorOf(i));
      return sp;
    });
    const btns: HTMLButtonElement[] = [];
    if (this.level > 1) {
      const retry = h('button', { class: 'btn btn-primary', html: `${ICONS.again}<span>${t.snakeRetry(this.level)}</span>` });
      retry.addEventListener('click', () => {
        sfx.tap();
        void this.startLevel(this.level, this.levelStartScore);
      });
      const restart = h('button', { class: 'btn', html: `<span>🐍</span><span>${t.snakeFromStart}</span>` });
      restart.addEventListener('click', () => {
        sfx.tap();
        this.cb.onAgain();
      });
      btns.push(retry, restart);
    } else {
      const again = h('button', { class: 'btn btn-primary', html: `${ICONS.again}<span>${t.playAgain}</span>` });
      again.addEventListener('click', () => {
        sfx.tap();
        void this.startLevel(1, 0);
      });
      btns.push(again);
    }
    btns.push(this.homeBtn());
    this.showOverlay(h('div', { class: 'results snake-over' },
      h('div', { class: 'results-card' },
        h('h2', { class: 'results-title', text: `${why === 'wrong' ? '❌' : '💥'} ${title}` }),
        h('p', { class: 'snake-ate', text: detail }),
        h('div', { class: 'snake-points', html: `<b>${this.score}</b> ${t.points}` }),
        h('p', { class: 'snake-ate', text: `${t.snakeLevel(this.level)} · ${t.snakeAte(this.eaten)}` }),
        row.length ? h('div', { class: 'song-row' }, ...row) : null,
        h('p', { class: `snake-best ${record ? 'new' : ''}`, text: record ? t.snakeNewBest : t.snakeBest(best) }),
        h('div', { class: 'dialog-btns' }, ...btns),
      ),
    ));
    if (record && this.score > 0) this.fx.confetti(CONFETTI, 2000);
    const recordSaid = record && this.score > 0 ? ` ${noEmoji(t.snakeNewBest)}` : '';
    void speak(`${title} ${detailSpoken} ${t.youScored(this.score)}${recordSaid}`);
  }

  private homeBtn(): HTMLButtonElement {
    const home = h('button', { class: 'btn', html: `${ICONS.home}<span>${t.menu}</span>` });
    home.addEventListener('click', () => {
      sfx.tap();
      this.cb.onHome();
    });
    return home;
  }

  private showOverlay(o: HTMLElement): void {
    this.overlay?.remove();
    this.overlay = o;
    this.el.append(o);
  }

  private eat(food: Food): void {
    const i = this.eaten;
    const l = LETTERS[i];
    this.eaten++;
    this.foods = this.foods.filter((f) => f !== food);
    this.score += POINTS_PER_LETTER * this.level;
    this.updateScore();
    pulse(this.scoreEl, 'pop', 300);
    sfx.chomp(i);
    vibrate(25);
    void speak(spoken(l), 1);
    const p = this.toScreen(food);
    this.fx.stars(p.x, p.y, 8);
    this.fx.splat(p.x, p.y, colorOf(i), 10, 1.1);
    this.fx.emojis(p.x, p.y, [pickWord(l).emoji, '⭐'], 4, 0.7);
    this.updateStrip();
    pulse(this.strip[i], 'pop', 400);
    if (this.eaten >= LETTERS.length) {
      this.running = false;
      this.over = true;
      saveBest(this.score);
      void (this.level >= MAX_LEVEL ? this.wonGame() : this.levelDone());
    } else this.placeFoods();
  }

  private updateStrip(): void {
    this.strip.forEach((sp, k) => {
      sp.classList.toggle('eaten', k < this.eaten);
      sp.classList.toggle('next', k === this.eaten);
    });
    const next = LETTERS[this.eaten];
    this.nextEl.textContent = next ? this.show(next.char) : '🏆';
    if (next) this.nextEl.style.setProperty('--lc', colorOf(this.eaten));
  }

  // ------------------------------------------------------------------ desenho

  private resize(): void {
    if (!this.wrap.isConnected) return;
    const r = this.wrap.getBoundingClientRect();
    const size = Math.max(120, Math.floor(Math.min(r.width - 16, r.height - 8)));
    this.size = size;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.style.width = `${size}px`;
    this.canvas.style.height = `${size}px`;
    this.canvas.width = Math.round(size * this.dpr);
    this.canvas.height = Math.round(size * this.dpr);
  }

  private toScreen(c: Cell): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    const cs = r.width / COLS;
    return { x: r.left + (c.x + 0.5) * cs, y: r.top + (c.y + 0.5) * cs };
  }

  private readonly frame = (now: number) => {
    if (this.dead) return;
    this.draw(now);
    this.raf = requestAnimationFrame(this.frame);
  };

  private draw(now: number): void {
    const { ctx, size } = this;
    if (!size) return;
    const cs = size / COLS;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // tabuleiro aos quadradinhos
    for (let x = 0; x < COLS; x++)
      for (let y = 0; y < ROWS; y++) {
        ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.12)';
        ctx.fillRect(x * cs, y * cs, cs, cs);
      }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // as letras para comer, a saltitar
    for (const f of this.foods) {
      const bob = Math.sin(now / 220 + f.i) * 0.06;
      const fx = (f.x + 0.5) * cs;
      const fy = (f.y + 0.5) * cs;
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(fx, fy, cs * (0.56 + bob), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colorOf(f.i);
      ctx.beginPath();
      ctx.arc(fx, fy, cs * (0.46 + bob), 0, Math.PI * 2);
      ctx.fill();
      this.letter(this.show(LETTERS[f.i].char), fx, fy, cs * 0.62);
    }

    // a cobra (desliza de uma casa para a outra entre passos)
    const k = this.running ? Math.min(1, (now - this.lastTick) / this.interval) : 1;
    const pos = (i: number) => {
      const c = this.snake[i];
      const p = this.prev[i] ?? this.prev[this.prev.length - 1] ?? c;
      // Ao atravessar a parede não desliza (salta para o outro lado).
      if (Math.abs(c.x - p.x) > 1 || Math.abs(c.y - p.y) > 1) return { x: (c.x + 0.5) * cs, y: (c.y + 0.5) * cs };
      return { x: (p.x + (c.x - p.x) * k + 0.5) * cs, y: (p.y + (c.y - p.y) * k + 0.5) * cs };
    };
    const n = this.snake.length;
    for (let i = n - 1; i >= 1; i--) {
      const { x, y } = pos(i);
      // Os segmentos logo atrás da cabeça levam as letras comidas, por ordem: A, B, C…
      const li = i - 1 < this.eaten ? i - 1 : -1;
      ctx.fillStyle = li >= 0 ? colorOf(li) : i % 2 ? BODY : BODY_DARK;
      ctx.beginPath();
      ctx.arc(x, y, cs * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (li >= 0) this.letter(this.show(LETTERS[li].char), x, y, cs * 0.55);
    }
    this.head(pos(0), cs, now);
  }

  private letter(text: string, x: number, y: number, px: number): void {
    const { ctx } = this;
    ctx.font = `700 ${px}px Fredoka, system-ui, sans-serif`;
    ctx.lineWidth = Math.max(2, px / 8);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.strokeText(text, x, y + px * 0.04);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, x, y + px * 0.04);
  }

  private head(p: { x: number; y: number }, cs: number, now: number): void {
    const { ctx } = this;
    const st = STEP[this.dir];
    // língua de vez em quando
    if (Math.floor(now / 700) % 3 === 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = Math.max(2, cs * 0.07);
      ctx.beginPath();
      ctx.moveTo(p.x + st.x * cs * 0.45, p.y + st.y * cs * 0.45);
      ctx.lineTo(p.x + st.x * cs * 0.75, p.y + st.y * cs * 0.75);
      ctx.stroke();
    }
    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.arc(p.x, p.y, cs * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = BODY_DARK;
    ctx.lineWidth = 3;
    ctx.stroke();
    // olhos a olhar para onde vai
    const side = { x: -st.y, y: st.x };
    for (const s of [-1, 1]) {
      const ex = p.x + st.x * cs * 0.18 + side.x * s * cs * 0.22;
      const ey = p.y + st.y * cs * 0.18 + side.y * s * cs * 0.22;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex, ey, cs * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a1240';
      ctx.beginPath();
      ctx.arc(ex + st.x * cs * 0.05, ey + st.y * cs * 0.05, cs * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }
    // bochechas
    ctx.fillStyle = 'rgba(236,72,153,0.45)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(p.x - st.x * cs * 0.12 + side.x * s * cs * 0.34, p.y - st.y * cs * 0.12 + side.y * s * cs * 0.34, cs * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ------------------------------------------------------------------ vitória

  /** Comeu o abecedário todo neste nível: bombas de confetis, a canção e o nível seguinte. */
  private async levelDone(): Promise<void> {
    const run = this.run;
    const level = this.level;
    window.clearTimeout(this.timer);
    sfx.win();
    void speak(`${t.snakeLevelDone(level)} ${t.snakeDone}`);
    this.fx.confetti(CONFETTI, 9000);
    for (let i = 0; i < 6; i++) {
      if (this.dead || run !== this.run) return;
      this.bomb();
      await sleep(380);
    }
    await sleep(700);
    if (this.dead || run !== this.run) return;

    // A canção: cada letra aparece grande enquanto se canta. O botão do nível seguinte
    // aparece logo, para quem não quiser esperar pelo fim.
    const big = h('div', { class: 'song-letter' });
    const row = LETTERS.map((l, i) => {
      const sp = h('span', { class: 'song-chip', text: this.show(l.char) });
      sp.style.setProperty('--lc', colorOf(i));
      return sp;
    });
    const next = h('button', { class: 'btn btn-primary next-level', html: `<span>${t.snakeLevel(level + 1)}</span>${ICONS.play}` });
    next.addEventListener('click', () => {
      sfx.tap();
      void this.startLevel(level + 1, this.score);
    });
    const title = h('h2', { class: 'song-title', text: `🎉 ${t.snakeLevelDone(level)}` });
    this.showOverlay(h('div', { class: 'snake-song' },
      h('div', { class: 'song-card' },
        title,
        h('div', { class: 'snake-points small', html: `<b>${this.score}</b> ${t.points}` }),
        big,
        h('div', { class: 'song-row' }, ...row),
        h('div', { class: 'dialog-btns song-btns' }, next, this.homeBtn()),
      ),
    ));
    await speak(t.snakeSing);
    if (this.dead || run !== this.run) return;
    title.textContent = `🎶 ${t.snakeSing}`;
    await sleep(300);

    for (let i = 0; i < LETTERS.length; i++) {
      if (this.dead || run !== this.run) return;
      const [semi, beats] = SONG[i];
      const l = LETTERS[i];
      big.textContent = display(l.char, 'mixed');
      big.style.setProperty('--lc', colorOf(i));
      pulse(big, 'sing', Math.min(500, beats * BEAT_MS));
      row[i].classList.add('sung');
      pulse(row[i], 'pop', 300);
      sfx.note(semi + 12, (beats * BEAT_MS * 0.92) / 1000);
      void speak(spoken(l), 1.15);
      if (i % 7 === 6) this.bomb(false);
      await sleep(beats * BEAT_MS);
    }
    if (this.dead || run !== this.run) return;
    big.textContent = '🏆';
    big.style.setProperty('--lc', '#facc15');
    pulse(big, 'sing', 600);
    title.textContent = `🎉 ${t.snakeLevelDone(level)}`;
    for (let i = 0; i < 4; i++) window.setTimeout(() => !this.dead && run === this.run && this.bomb(), i * 250);
    sfx.win();
    pulse(next, 'pop', 400);
    void speak(t.snakeNextLevelSpoken(level + 1));
  }

  /** Ganhou o último nível (o abecedário todo de uma vez): troféu gigante. */
  private async wonGame(): Promise<void> {
    const run = this.run;
    window.clearTimeout(this.timer);
    sfx.win();
    this.fx.confetti(CONFETTI, 12000);
    const again = h('button', { class: 'btn btn-primary', html: `${ICONS.again}<span>${t.playAgain}</span>` });
    again.addEventListener('click', () => {
      sfx.tap();
      this.cb.onAgain();
    });
    this.showOverlay(h('div', { class: 'snake-song snake-won' },
      h('div', { class: 'won-trophy', text: '🏆' }),
      h('h2', { class: 'won-title', text: t.snakeWonGame }),
      h('div', { class: 'snake-points', html: `<b>${this.score}</b> ${t.points}` }),
      h('div', { class: 'dialog-btns' }, again, this.homeBtn()),
    ));
    void speak(`${t.snakeWonGame} ${t.youScored(this.score)}`);
    for (let i = 0; i < 10; i++) {
      if (this.dead || run !== this.run) return;
      this.bomb();
      await sleep(400);
    }
  }

  /** Uma bomba de confetis num sítio ao acaso do ecrã. */
  private bomb(loud = true): void {
    const w = window.innerWidth;
    const hgt = window.innerHeight;
    const x = w * (0.15 + Math.random() * 0.7);
    const y = hgt * (0.15 + Math.random() * 0.5);
    this.fx.burst(x, y, CONFETTI, loud ? 80 : 50);
    this.fx.emojis(x, y, ['🎉', '🎊', '⭐', '✨'], loud ? 5 : 3, 0.8);
    if (loud) {
      sfx.boom();
      vibrate(50);
    }
  }

  back(): boolean {
    return false;
  }

  destroy(): void {
    this.dead = true;
    this.running = false;
    window.clearTimeout(this.timer);
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('resize', this.onResize);
    stopSpeaking();
    this.el.remove();
  }
}
