import { Avatar, AVATAR_NAMES } from '../avatar';
import { COLORS, applyColorVars, type PlayerColor } from '../colors';
import { LETTER_SETS, byChar, display, judgeSpeech, makeOptions, makeRounds, shuffle } from '../letters';
import type { Settings, PlayerSetup } from '../settings';
import { sfx, vibrate } from '../audio';
import { canListen, listen, speak, stopListening, stopSpeaking } from '../speech';
import type { Fx } from '../fx';
import { h, onPress, pulse } from './dom';
import { ICONS } from './icons';

export interface GameCallbacks {
  onHome(): void;
  onAgain(): void;
}

interface Player {
  idx: number;
  setup: PlayerSetup;
  color: PlayerColor;
  avatar: Avatar;
  score: number;
  streak: number;
  bestStreak: number;
  right: number;
  played: number;
  missed: Set<string>;
  badge: HTMLElement;
  scoreEl: HTMLElement;
  /** Modo corrida: a metade do ecrã deste jogador e as suas 6 letras. */
  half?: HTMLElement;
  grid?: HTMLElement;
  tiles: HTMLButtonElement[];
}

/** Pontos por letra conforme os erros antes de acertar; 3 seguidas sem erros dão bónus. */
const POINTS = [10, 6, 3];
const STREAK_BONUS = 5;
const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

const PRAISE = ['Muito bem!', 'Boa!', 'Fantástico!', 'Isso mesmo!', 'Excelente!', 'Que bom!'];

export class GameScreen {
  readonly el: HTMLDivElement;
  private readonly players: Player[];
  private readonly rounds: string[];
  private readonly race: boolean;
  private readonly turns: boolean;
  private readonly pool: readonly string[];
  private i = -1;
  private target = '';
  private resolved = true;
  private mistakes = 0;
  private hintUsed = false;
  private locked = new Set<number>();
  private roundToken = 0;
  private paused = false;
  private ended = false;
  private listening = false;
  private unknowns = 0;
  private manual: boolean;

  // elementos
  private readonly progressFill: HTMLElement;
  private readonly progressText: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly reveal: HTMLElement;
  // modo "dizer"
  private letterCard?: HTMLElement;
  private letterName?: HTMLElement;
  private turnBanner?: HTMLElement;
  private feedback?: HTMLElement;
  private heard?: HTMLElement;
  private micBtn?: HTMLButtonElement;
  private manualRow?: HTMLElement;
  // modo "ouvir" sozinho
  private soloGrid?: HTMLElement;

  constructor(
    private readonly s: Settings,
    private readonly fx: Fx,
    private readonly cb: GameCallbacks,
  ) {
    this.race = s.mode === 'ouvir' && s.players === 2;
    this.turns = s.mode === 'dizer' && s.players === 2;
    this.manual = s.mode === 'dizer' && !canListen();
    this.pool = LETTER_SETS[s.letterSet].chars;
    this.rounds = makeRounds(this.pool, this.turns ? s.rounds * 2 : s.rounds);

    this.el = h('div', { class: `screen game mode-${s.mode} ${this.race ? 'race' : 'single'} ${this.turns ? 'turns' : ''}` });
    this.players = Array.from({ length: s.players }, (_, idx) => this.makePlayer(idx));

    // ---- barra de cima: sair, progresso, ouvir outra vez
    const home = h('button', { class: 'round-btn', html: ICONS.home, attrs: { 'aria-label': 'Sair' } });
    home.addEventListener('click', () => this.pause());
    this.progressFill = h('div', { class: 'progress-fill' });
    this.progressText = h('div', { class: 'progress-text' });
    const replay = h('button', { class: 'round-btn replay', html: ICONS.soundOn, attrs: { 'aria-label': 'Ouvir outra vez' } });
    replay.addEventListener('click', () => this.replay());
    replay.hidden = s.mode !== 'ouvir';
    const bar = h('div', { class: 'topbar' },
      home,
      h('div', { class: 'progress' }, this.progressFill, this.progressText),
      replay,
    );

    this.stage = h('div', { class: 'stage' });
    this.overlay = h('div', { class: 'overlay-host' });
    this.reveal = h('div', { class: 'reveal', attrs: { 'aria-live': 'polite' } });

    if (this.race) {
      const [p1, p2] = this.players;
      this.el.append(this.makeHalf(p2), h('div', { class: 'midbar' }, bar), this.makeHalf(p1));
    } else {
      const board = h('div', { class: 'scoreboard' }, ...this.players.map((p) => p.badge));
      this.el.append(bar, board, this.stage);
      if (s.mode === 'dizer') this.buildSayStage();
      else this.buildPickStage();
    }
    this.el.append(this.reveal, this.overlay);
  }

  // ------------------------------------------------------------------ construção

  private makePlayer(idx: number): Player {
    const setup = this.s.setups[idx];
    const color = COLORS[setup.color];
    const avatar = new Avatar(setup.avatar);
    const scoreEl = h('div', { class: 'score', text: '0' });
    const badge = h('div', { class: `badge p${idx + 1}` },
      h('div', { class: 'badge-avatar' }, avatar.el),
      h('div', { class: 'badge-info' },
        h('div', { class: 'badge-name', text: this.s.players === 2 ? `Jogador ${idx + 1}` : AVATAR_NAMES[setup.avatar] }),
        scoreEl,
      ),
    );
    applyColorVars(badge, color);
    return { idx, setup, color, avatar, score: 0, streak: 0, bestStreak: 0, right: 0, played: 0, missed: new Set(), badge, scoreEl, tiles: [] };
  }

  private makeHalf(p: Player): HTMLElement {
    const grid = h('div', { class: 'grid' });
    const half = h('section', { class: `half p${p.idx + 1}` }, p.badge, grid);
    applyColorVars(half, p.color);
    p.half = half;
    p.grid = grid;
    return half;
  }

  private buildPickStage(): void {
    const p = this.players[0];
    this.soloGrid = h('div', { class: 'grid' });
    p.grid = this.soloGrid;
    const ear = h('button', { class: 'listen-btn', html: `<span class="big-emoji">🔊</span><span>Ouvir outra vez</span>` });
    ear.addEventListener('click', () => this.replay());
    applyColorVars(this.stage, p.color);
    this.stage.append(h('div', { class: 'prompt' }, ear), this.soloGrid);
  }

  private buildSayStage(): void {
    this.turnBanner = h('div', { class: 'turn-banner' });
    this.letterCard = h('div', { class: 'letter-card' });
    this.letterName = h('div', { class: 'letter-name' });
    this.feedback = h('div', { class: 'feedback' });
    this.heard = h('div', { class: 'heard' });

    this.micBtn = h('button', { class: 'mic-btn', attrs: { 'aria-label': 'Falar' } });
    this.micBtn.addEventListener('click', () => {
      if (this.listening) stopListening();
      else void this.startListening();
    });

    const hint = h('button', { class: 'chip', html: '<span class="chip-emoji">💡</span><span>Ajuda</span>' });
    hint.addEventListener('click', () => this.hint());
    const skip = h('button', { class: 'chip', html: '<span class="chip-emoji">⏭️</span><span>Saltar</span>' });
    skip.addEventListener('click', () => {
      if (this.resolved) return;
      sfx.tap();
      void this.revealSay();
    });
    const ok = h('button', { class: 'judge judge-ok', html: '<span>✓</span> Disse bem!' });
    ok.addEventListener('click', () => {
      if (this.resolved) return;
      stopListening();
      void this.sayCorrect();
    });
    const no = h('button', { class: 'judge judge-no', html: '<span>✗</span> Ainda não' });
    no.addEventListener('click', () => {
      if (this.resolved) return;
      stopListening();
      sfx.wrong();
      void this.revealSay();
    });
    this.manualRow = h('div', { class: 'manual-row' }, ok, no);

    this.stage.append(
      this.turnBanner,
      h('div', { class: 'letter-wrap' }, this.letterCard, this.letterName),
      this.feedback,
      this.heard,
      this.micBtn,
      this.manualRow,
      h('div', { class: 'helpers' }, hint, skip),
    );
    this.setMic('idle');
  }

  // ------------------------------------------------------------------ ciclo

  /** Arranca a partida (depois de o ecrã estar no DOM). */
  async start(): Promise<void> {
    this.updateProgress();
    if (this.race) {
      for (const p of this.players) this.renderTiles(p, []);
      await this.countdown();
    } else {
      // Abre com o som do abecedário: as primeiras letras do conjunto escolhido.
      sfx.abc(7);
      const first = this.pool.slice(0, 5).map((c) => byChar(c).name).join(', ');
      await speak(`${first}!`, 1);
      if (this.s.mode === 'ouvir') await speak('Ouve com atenção e toca na letra certa!');
      else await speak(this.manual ? 'Que letra é esta? Diz em voz alta!' : 'Que letra é esta? Diz em voz alta, para o microfone!');
    }
    if (!this.ended) this.nextRound();
  }

  private async countdown(): Promise<void> {
    // Contagem com o abecedário: A, B, C… Já!
    for (const n of ['A', 'B', 'C', 'Já!']) {
      if (this.ended) return;
      const c = h('div', { class: 'countdown', text: n });
      this.el.append(c);
      if (n === 'Já!') sfx.go();
      void speak(n === 'Já!' ? 'Já!' : byChar(n).name, 1.1);
      await sleep(800);
      c.remove();
    }
  }

  private nextRound(): void {
    if (this.ended) return;
    this.i++;
    this.roundToken++;
    this.hideReveal();
    if (this.i >= this.rounds.length) {
      void this.finish();
      return;
    }
    this.target = this.rounds[this.i];
    this.resolved = false;
    this.mistakes = 0;
    this.hintUsed = false;
    this.unknowns = 0;
    this.locked.clear();
    this.updateProgress();
    if (this.s.mode === 'ouvir') this.startPickRound();
    else void this.startSayRound();
  }

  private current(): Player {
    return this.turns ? this.players[this.i % 2] : this.players[0];
  }

  private updateProgress(): void {
    const total = this.rounds.length;
    const done = Math.max(0, Math.min(this.i, total));
    this.progressFill.style.width = `${(done / total) * 100}%`;
    this.progressText.textContent = `${Math.min(done + 1, total)} / ${total}`;
  }

  /** Espera que a voz acabe e mais um bocadinho, e passa à letra seguinte (se ainda for esta ronda). */
  private async advance(speech: Promise<void>, minMs: number): Promise<void> {
    const token = this.roundToken;
    await Promise.all([speech, sleep(minMs)]);
    await sleep(350);
    while (this.paused && !this.ended) await sleep(200);
    if (token === this.roundToken && !this.ended) this.nextRound();
  }

  // ------------------------------------------------------------------ 👂 ouve e escolhe

  private startPickRound(): void {
    const tricky = this.i >= 3 && this.pool.length > 5;
    const options = makeOptions(this.target, this.pool, 6, tricky);
    for (const p of this.players) {
      this.renderTiles(p, this.race ? shuffle(options) : options);
      p.avatar.setMood('idle');
    }
    this.prompt();
  }

  private prompt(): void {
    const n = byChar(this.target).name;
    void speak(pick([`Onde está o ${n}?`, `Toca no ${n}!`, `Encontra o ${n}!`, `Qual é o ${n}?`]));
  }

  private replay(): void {
    if (this.resolved || this.paused) return;
    sfx.tap();
    if (this.s.mode === 'ouvir') void speak(`O ${byChar(this.target).name}.`, 0.8);
  }

  private renderTiles(p: Player, letters: string[]): void {
    const grid = p.grid!;
    grid.replaceChildren();
    p.tiles = letters.map((c, k) => {
      const t = h('button', { class: 'tile', text: display(c, this.s.letterCase), attrs: { 'data-letter': c } });
      t.style.setProperty('--k', String(k));
      onPress(t, () => this.pickTile(p, c, t));
      grid.append(t);
      return t;
    });
    grid.classList.remove('locked');
  }

  private pickTile(p: Player, c: string, tile: HTMLButtonElement): void {
    if (this.resolved || this.paused || this.locked.has(p.idx) || tile.classList.contains('wrong')) return;
    if (c === this.target) {
      this.resolved = true;
      tile.classList.add('right');
      const pts = this.award(p, this.race ? 0 : this.mistakes, tile);
      for (const q of this.players) if (q !== p) q.avatar.react('shock', null, 1200);
      const l = byChar(this.target);
      this.showReveal(p, pts);
      void this.advance(speak(`${l.name}! ${pick(PRAISE)} ${l.name}, de ${l.word}.`), 1400);
      return;
    }
    // errou
    tile.classList.add('wrong');
    tile.disabled = true;
    sfx.wrong();
    vibrate(120);
    p.avatar.react('sad', 'shake', 900);
    p.streak = 0;
    p.missed.add(this.target);
    const wrongName = byChar(c).name;
    const name = byChar(this.target).name;
    if (this.race) {
      void speak(wrongName);
      this.locked.add(p.idx);
      p.grid!.classList.add('locked');
      if (this.locked.size === this.players.length) {
        this.resolved = true;
        this.markAnswer();
        for (const q of this.players) q.played++;
        const l = byChar(this.target);
        this.showReveal(null, 0);
        void this.advance(speak(`Era o ${l.name}, de ${l.word}.`), 1800);
      }
      return;
    }
    this.mistakes++;
    if (this.mistakes >= 3) {
      this.resolved = true;
      p.played++;
      this.markAnswer();
      const l = byChar(this.target);
      this.showReveal(null, 0);
      void this.advance(speak(`É este! O ${l.name}, de ${l.word}.`), 1800);
    } else {
      void speak(`Esse é o ${wrongName}. Procura o ${name}!`);
    }
  }

  /** Mostra onde estava a letra certa. */
  private markAnswer(): void {
    for (const p of this.players) for (const t of p.tiles) if (t.dataset.letter === this.target) t.classList.add('answer');
  }

  // ------------------------------------------------------------------ 🗣️ diz a letra

  private async startSayRound(): Promise<void> {
    const p = this.current();
    const token = this.roundToken;
    for (const q of this.players) {
      q.badge.classList.toggle('active', q === p);
      q.avatar.setMood('idle');
    }
    applyColorVars(this.stage, p.color);
    const card = this.letterCard!;
    card.textContent = display(this.target, this.s.letterCase);
    card.classList.remove('flip-in');
    void card.offsetWidth;
    card.classList.add('flip-in');
    this.letterName!.textContent = '';
    this.letterName!.classList.remove('shown');
    this.heard!.textContent = '';
    this.setFeedback(this.manual ? 'Diz a letra em voz alta. Um adulto confirma!' : 'Que letra é esta?');
    this.manualRow!.classList.toggle('big', this.manual);
    this.setMic(this.manual ? 'off' : 'idle');

    if (this.turns) {
      this.turnBanner!.textContent = `Vez do Jogador ${p.idx + 1}`;
      applyColorVars(this.turnBanner!, p.color);
      pulse(this.turnBanner!, 'pop', 400);
      p.avatar.react('happy', 'jump');
      await speak(`Vez do jogador ${p.idx + 1}!`);
    } else await sleep(400);
    if (token === this.roundToken && !this.manual && !this.paused) void this.startListening();
  }

  private setMic(state: 'idle' | 'listening' | 'off'): void {
    const b = this.micBtn;
    if (!b) return;
    b.hidden = state === 'off';
    b.classList.toggle('listening', state === 'listening');
    b.innerHTML = state === 'listening'
      ? '<span class="big-emoji">👂</span><span>A ouvir…</span>'
      : '<span class="big-emoji">🎤</span><span>Toca e diz a letra</span>';
  }

  private setFeedback(text: string, kind: '' | 'good' | 'bad' = ''): void {
    const f = this.feedback!;
    f.textContent = text;
    f.className = `feedback ${kind}`;
  }

  private async startListening(): Promise<void> {
    if (this.resolved || this.listening || this.manual || this.paused || this.ended) return;
    const token = this.roundToken;
    this.listening = true;
    this.setMic('listening');
    this.heard!.textContent = '';
    const res = await listen((t) => {
      if (token === this.roundToken) this.heard!.textContent = `“${t}”`;
    });
    this.listening = false;
    if (token !== this.roundToken || this.resolved || this.ended) return;
    this.setMic('idle');
    if (this.paused) return;

    if (!res.ok) {
      if (res.reason === 'denied' || res.reason === 'unsupported') {
        this.manual = true;
        this.setMic('off');
        this.manualRow!.classList.add('big');
        this.setFeedback('Sem acesso ao microfone: diz a letra e um adulto confirma.', 'bad');
      } else if (res.reason === 'network') {
        this.setFeedback('O microfone precisa de internet. Tenta outra vez, ou um adulto confirma.', 'bad');
      } else if (res.reason !== 'aborted') {
        this.setFeedback('Toca no 🎤 e diz a letra!');
      }
      return;
    }

    const verdict = judgeSpeech(res.alternatives, this.target);
    if (verdict.kind === 'correct') {
      void this.sayCorrect();
      return;
    }
    const p = this.current();
    if (verdict.kind === 'unknown') {
      this.unknowns++;
      this.setFeedback('Não percebi… diz outra vez!', 'bad');
      p.avatar.react('shock', null, 900);
      if (this.unknowns <= 2) {
        await speak('Não percebi. Diz outra vez!');
        if (token === this.roundToken) void this.startListening();
      } else this.setFeedback('Não percebi. Toca no 🎤 para tentar outra vez, ou pede ajuda 💡');
      return;
    }
    // disse outra letra
    this.mistakes++;
    p.streak = 0;
    sfx.wrong();
    vibrate(120);
    p.avatar.react('sad', 'shake', 900);
    pulse(this.letterCard!, 'shake', 450);
    const heardName = byChar(verdict.heard).name;
    if (this.mistakes >= 3) {
      void this.revealSay();
      return;
    }
    this.setFeedback(`Isso é o “${heardName}”. Tenta outra vez!`, 'bad');
    await speak(`Hmm, isso é o ${heardName}. Tenta outra vez!`);
    if (token === this.roundToken) void this.startListening();
  }

  private hint(): void {
    if (this.resolved || this.paused) return;
    sfx.tap();
    stopListening();
    this.hintUsed = true;
    const token = this.roundToken;
    const l = byChar(this.target);
    this.letterName!.textContent = l.name;
    this.letterName!.classList.add('shown');
    this.setFeedback('Agora diz tu!');
    void speak(`É o ${l.name}. Agora diz tu!`).then(() => {
      if (token === this.roundToken) void this.startListening();
    });
  }

  private async sayCorrect(): Promise<void> {
    if (this.resolved) return;
    this.resolved = true;
    stopListening();
    this.setMic('off');
    const p = this.current();
    const pts = this.award(p, this.hintUsed ? 2 : this.mistakes, this.letterCard!);
    const l = byChar(this.target);
    this.letterName!.textContent = l.name;
    this.letterName!.classList.add('shown');
    this.letterCard!.classList.add('good');
    window.setTimeout(() => this.letterCard?.classList.remove('good'), 900);
    this.setFeedback(`${pick(PRAISE)} +${pts}`, 'good');
    this.showReveal(p, pts);
    await this.advance(speak(`${pick(PRAISE)} É o ${l.name}, de ${l.word}.`), 1400);
  }

  private async revealSay(): Promise<void> {
    if (this.resolved) return;
    this.resolved = true;
    stopListening();
    this.setMic('off');
    const p = this.current();
    p.played++;
    p.streak = 0;
    p.missed.add(this.target);
    p.avatar.react('sad', null, 1500);
    const l = byChar(this.target);
    this.letterName!.textContent = l.name;
    this.letterName!.classList.add('shown');
    this.setFeedback(`Esta é o “${l.name}”.`);
    this.showReveal(null, 0);
    await this.advance(speak(`Esta letra é o ${l.name}, de ${l.word}. Vamos à próxima!`), 2000);
  }

  // ------------------------------------------------------------------ pontos e efeitos

  /** Dá os pontos de uma letra certa e faz a festa. Devolve os pontos ganhos. */
  private award(p: Player, mistakes: number, at: HTMLElement): number {
    p.played++;
    p.right++;
    if (mistakes === 0) p.streak++;
    else {
      p.streak = 0;
      p.missed.add(this.target);
    }
    p.bestStreak = Math.max(p.bestStreak, p.streak);
    let pts = POINTS[Math.min(mistakes, POINTS.length - 1)];
    const bonus = p.streak >= 3;
    if (bonus) pts += STREAK_BONUS;
    p.score += pts;
    p.scoreEl.textContent = String(p.score);
    pulse(p.scoreEl, 'pop', 350);
    sfx.correct(p.streak);
    vibrate(30);
    p.avatar.react('happy', p.streak >= 3 ? 'spin' : 'jump', 1100);
    const r = at.getBoundingClientRect();
    this.fx.stars(r.left + r.width / 2, r.top + r.height / 2, bonus ? 12 : 8);
    this.fx.splat(r.left + r.width / 2, r.top + r.height / 2, p.color.main, 10, 1.2);
    this.floatText(p, `+${pts}${bonus ? ' 🔥' : ''}`);
    return pts;
  }

  private floatText(p: Player, text: string): void {
    const f = h('div', { class: 'float', text });
    p.badge.append(f);
    window.setTimeout(() => f.remove(), 1100);
  }

  /** Cartão "B de Bola ⚽" no meio do ecrã. */
  private showReveal(winner: Player | null, pts: number): void {
    const l = byChar(this.target);
    this.reveal.replaceChildren(
      h('div', { class: 'reveal-card' },
        h('div', { class: 'reveal-letter', text: display(l.char, 'mixed') }),
        h('div', { class: 'reveal-emoji', text: l.emoji }),
        h('div', { class: 'reveal-word', html: `<b>${l.word[0]}</b>${l.word.slice(1)}` }),
        winner && this.race ? h('div', { class: 'reveal-who', text: `Jogador ${winner.idx + 1} +${pts}` }) : null,
      ),
    );
    if (winner) applyColorVars(this.reveal, winner.color);
    else this.reveal.style.removeProperty('--c');
    this.reveal.classList.add('shown');
  }

  private hideReveal(): void {
    this.reveal.classList.remove('shown');
  }

  // ------------------------------------------------------------------ pausa e fim

  private pause(): void {
    if (this.paused || this.ended) return;
    sfx.tap();
    this.paused = true;
    stopListening();
    stopSpeaking();
    const resume = h('button', { class: 'btn btn-primary', html: `${ICONS.play}<span>Continuar</span>` });
    const quit = h('button', { class: 'btn', html: `${ICONS.home}<span>Sair</span>` });
    const card = h('div', { class: 'dialog' },
      h('div', { class: 'dialog-card' },
        h('h2', { text: 'Pausa' }),
        h('p', { text: 'Queres sair do jogo?' }),
        h('div', { class: 'dialog-btns' }, resume, quit),
      ),
    );
    resume.addEventListener('click', () => {
      card.remove();
      this.paused = false;
      sfx.tap();
      if (this.resolved) return;
      if (this.s.mode === 'ouvir') this.prompt();
      else if (!this.manual) void this.startListening();
    });
    quit.addEventListener('click', () => {
      sfx.tap();
      this.cb.onHome();
    });
    this.overlay.append(card);
  }

  /** Botão "voltar" do Android. */
  back(): boolean {
    const d = this.overlay.querySelector('.dialog');
    if (d) {
      (d.querySelector('.btn-primary') as HTMLButtonElement | null)?.click();
      return true;
    }
    if (this.ended) return false;
    this.pause();
    return true;
  }

  private async finish(): Promise<void> {
    this.ended = true;
    this.resolved = true;
    stopListening();
    const ps = this.players;
    const maxScore = Math.max(...ps.map((p) => p.score));
    const winners = ps.filter((p) => p.score === maxScore);
    const tie = ps.length === 2 && winners.length === 2;

    const stars = (p: Player) => {
      const per = this.race ? this.rounds.length / 2 : this.turns ? this.rounds.length / 2 : this.rounds.length;
      const ratio = p.score / (POINTS[0] * Math.max(1, per));
      return ratio >= 0.85 ? 3 : ratio >= 0.55 ? 2 : ratio >= 0.25 ? 1 : 0;
    };

    let title: string;
    if (ps.length === 1) title = ['Continua a treinar!', 'Boa!', 'Muito bem!', 'Fantástico!'][stars(ps[0])];
    else if (tie) title = 'Empate! Os dois são campeões!';
    else title = `Ganhou o Jogador ${winners[0].idx + 1}!`;

    const cards = ps.map((p) => {
      const av = new Avatar(p.setup.avatar);
      const won = ps.length === 1 ? stars(p) >= 2 : winners.includes(p);
      av.setMood(won ? 'win' : 'idle');
      const n = stars(p);
      const card = h('div', { class: `result-player ${won ? 'won' : ''}` },
        h('div', { class: 'result-avatar' }, av.el),
        h('div', { class: 'result-name', text: ps.length === 2 ? `Jogador ${p.idx + 1}` : AVATAR_NAMES[p.setup.avatar] }),
        h('div', { class: 'result-score', html: `<b>${p.score}</b> pontos` }),
        h('div', { class: 'stars', text: '★'.repeat(n) + '☆'.repeat(3 - n), attrs: { 'aria-label': `${n} estrelas` } }),
        h('div', { class: 'result-stats', text: `${p.right} certas${p.bestStreak >= 3 ? ` · 🔥 ${p.bestStreak} seguidas` : ''}` }),
      );
      applyColorVars(card, p.color);
      return card;
    });

    const missed = [...new Set(ps.flatMap((p) => [...p.missed]))].sort();
    const practice = missed.length
      ? h('div', { class: 'practice' },
          h('div', { class: 'row-label', text: 'Para treinar (toca para ouvir):' }),
          h('div', { class: 'practice-letters' }, ...missed.map((c) => {
            const l = byChar(c);
            const b = h('button', { class: 'practice-letter', html: `<span>${display(c, this.s.letterCase)}</span><small>${l.emoji}</small>` });
            b.addEventListener('click', () => {
              pulse(b, 'pop', 300);
              void speak(`${l.name}, de ${l.word}.`);
            });
            return b;
          })),
        )
      : h('p', { class: 'perfect', text: 'Acertaste todas à primeira! 🌟' });

    const again = h('button', { class: 'btn btn-primary', html: `${ICONS.again}<span>Jogar outra vez</span>` });
    const home = h('button', { class: 'btn', html: `${ICONS.home}<span>Menu</span>` });
    again.addEventListener('click', () => {
      sfx.tap();
      this.cb.onAgain();
    });
    home.addEventListener('click', () => {
      sfx.tap();
      this.cb.onHome();
    });

    const screen = h('div', { class: 'results' },
      h('div', { class: 'results-card' },
        h('h2', { class: 'results-title', text: title }),
        h('div', { class: 'result-players' }, ...cards),
        practice,
        h('div', { class: 'dialog-btns' }, again, home),
      ),
    );
    this.overlay.append(screen);
    sfx.abc();
    this.fx.confetti(ps.flatMap((p) => [p.color.main, p.color.light]).concat('#facc15'), 3500);
    await sleep(3600);
    if (!this.el.isConnected) return;
    void speak(ps.length === 1 ? `${title} Fizeste ${ps[0].score} pontos.` : title);
  }

  destroy(): void {
    this.ended = true;
    this.roundToken++;
    stopListening();
    stopSpeaking();
    this.el.remove();
  }
}
