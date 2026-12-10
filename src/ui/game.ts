import { Avatar, AVATAR_NAMES } from '../avatar';
import { COLORS, applyColorVars, type PlayerColor } from '../colors';
import { LETTER_SETS, byChar, display, judgeSpeech, letterIndex, makeOptions, makeRounds, pickWord, shuffle, spoken, type Example } from '../letters';
import { SYLLABLE_SETS } from '../syllables';
import { playsSyllables, type Settings, type PlayerSetup } from '../settings';
import { addSession, type LetterResult } from '../history';
import { gameStrings, type Strings } from '../i18n';
import { sfx, vibrate } from '../audio';
import { canListen, listen, speak, stopListening, stopSpeaking } from '../speech';
import type { Fx } from '../fx';
import { h, onPress, pulse } from './dom';
import { ICONS } from './icons';
import { letterChips } from './chips';

/** Os textos da partida em curso: os das letras ou os das sílabas (escolhidos ao criar o ecrã). */
let t: Strings = gameStrings(false);

export interface GameCallbacks {
  onHome(): void;
  onAgain(): void;
  /** Prémio por acertar todas as letras: o jogo da cobra. */
  onSnake(): void;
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
  /** Cada letra que este jogador jogou: verde se acertou à primeira, vermelho se falhou. */
  results: LetterResult[];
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
/** Quanto dura o som de falha (boing + erro): a voz só fala depois dele. */
const FAIL_SOUND_MS = 400;
const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const PARTY = ['🌟', '🎉', '⭐', '✨', '🥳'];

/** "Bola" → "<b>B</b>ola"; "Fox" (X) → "Fo<b>x</b>"; "Aranha" (NHA) → "Ara<b>nha</b>". */
function boldLetter(word: string, char: string): string {
  const chars = [...word];
  const i = Math.max(0, letterIndex(word, char));
  const end = i + char.length;
  return `${chars.slice(0, i).join('')}<b>${chars.slice(i, end).join('')}</b>${chars.slice(end).join('')}`;
}

export class GameScreen {
  readonly el: HTMLDivElement;
  private readonly players: Player[];
  private readonly rounds: string[];
  private readonly race: boolean;
  private readonly turns: boolean;
  /** Joga-se com sílabas ("PA", "CHA") em vez de letras. */
  private readonly syllables: boolean;
  private readonly pool: readonly string[];
  private i = -1;
  private target = '';
  /** A palavra de exemplo desta ronda (varia de ronda para ronda). */
  private ex: Example = { word: '', emoji: '' };
  /** A última palavra que saiu para cada letra, para não repetir logo. */
  private readonly lastWord = new Map<string, string>();
  private resolved = true;
  private mistakes = 0;
  private hintUsed = false;
  private locked = new Set<number>();
  private roundToken = 0;
  private paused = false;
  private ended = false;
  private listening = false;
  private unknowns = 0;
  /** Carregou no 🎤 enquanto já ouvia: recomeça a ouvir em vez de parar. */
  private relisten = false;
  /** Erros de rede seguidos do reconhecimento de voz; ao 2.º passa a confirmar um adulto. */
  private netErrors = 0;
  private micBroken = false;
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
  // modo "ouvir" (fora da corrida)
  private soloGrid?: HTMLElement;
  private readonly pickBox = h('div', { class: 'pick-box' });
  private readonly sayBox = h('div', { class: 'say-box' });
  private replayBtn!: HTMLButtonElement;

  constructor(
    private readonly s: Settings,
    private readonly fx: Fx,
    private readonly cb: GameCallbacks,
  ) {
    // A pares: "ouve e escolhe" é uma corrida; "diz a letra" e "os dois" jogam-se à vez.
    this.race = s.mode === 'ouvir' && s.players === 2;
    this.turns = s.mode !== 'ouvir' && s.players === 2;
    this.manual = !canListen();
    this.syllables = playsSyllables(s);
    t = gameStrings(this.syllables);
    this.pool = this.syllables ? SYLLABLE_SETS[s.syllableSet].chars : LETTER_SETS[s.letterSet].chars;
    this.rounds = makeRounds(this.pool, this.turns ? s.rounds * 2 : s.rounds);

    this.el = h('div', { class: `screen game mode-${s.mode} ${this.race ? 'race' : 'single'} ${this.turns ? 'turns' : ''} ${this.syllables ? 'syllables' : ''}` });
    this.players = Array.from({ length: s.players }, (_, idx) => this.makePlayer(idx));

    // ---- barra de cima: sair, progresso, ouvir outra vez
    const home = h('button', { class: 'round-btn', html: ICONS.home, attrs: { 'aria-label': t.exit } });
    home.addEventListener('click', () => this.pause());
    this.progressFill = h('div', { class: 'progress-fill' });
    this.progressText = h('div', { class: 'progress-text' });
    const replay = h('button', { class: 'round-btn replay', html: ICONS.soundOn, attrs: { 'aria-label': t.listenAgain } });
    replay.addEventListener('click', () => this.replay());
    replay.hidden = s.mode === 'dizer';
    this.replayBtn = replay;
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
      this.turnBanner = h('div', { class: 'turn-banner' });
      this.stage.append(this.turnBanner, this.pickBox, this.sayBox);
      if (s.mode !== 'dizer') this.buildPickStage();
      if (s.mode !== 'ouvir') this.buildSayStage();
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
        h('div', { class: 'badge-name', text: this.s.players === 2 ? t.player(idx + 1) : AVATAR_NAMES[setup.avatar] }),
        scoreEl,
      ),
    );
    applyColorVars(badge, color);
    return { idx, setup, color, avatar, score: 0, streak: 0, bestStreak: 0, right: 0, played: 0, results: [], badge, scoreEl, tiles: [] };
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
    // Uma só grelha, partilhada à vez pelos jogadores (fora da corrida).
    this.soloGrid = h('div', { class: 'grid' });
    for (const p of this.players) p.grid = this.soloGrid;
    const ear = h('button', { class: 'listen-btn', html: `<span class="big-emoji">🔊</span><span>${t.listenAgain}</span>` });
    ear.addEventListener('click', () => this.replay());
    applyColorVars(this.stage, this.players[0].color);
    this.pickBox.append(h('div', { class: 'prompt' }, ear), this.soloGrid);
  }

  private buildSayStage(): void {
    this.letterCard = h('div', { class: 'letter-card' });
    this.letterName = h('div', { class: 'letter-name' });
    this.feedback = h('div', { class: 'feedback' });
    this.heard = h('div', { class: 'heard' });

    this.micBtn = h('button', { class: 'mic-btn', attrs: { 'aria-label': t.tapAndSay } });
    // O 🎤 quer dizer sempre "ouve-me agora": se já estava a ouvir, recomeça (não pára).
    this.micBtn.addEventListener('click', () => {
      if (this.listening) {
        this.relisten = true;
        stopListening();
      } else void this.startListening();
    });

    const hint = h('button', { class: 'chip', html: `<span class="chip-emoji">💡</span><span>${t.hint}</span>` });
    hint.addEventListener('click', () => this.hint());
    const skip = h('button', { class: 'chip', html: `<span class="chip-emoji">⏭️</span><span>${t.skip}</span>` });
    skip.addEventListener('click', () => {
      if (this.resolved) return;
      sfx.tap();
      void this.revealSay();
    });
    const ok = h('button', { class: 'judge judge-ok', html: `<span>✓</span> ${t.saidRight}` });
    ok.addEventListener('click', () => {
      if (this.resolved) return;
      stopListening();
      void this.sayCorrect();
    });
    const no = h('button', { class: 'judge judge-no', html: `<span>✗</span> ${t.notYet}` });
    no.addEventListener('click', () => {
      if (this.resolved) return;
      stopListening();
      void this.revealSay();
    });
    this.manualRow = h('div', { class: 'manual-row' }, ok, no);

    this.sayBox.append(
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
    // Começa só com a contagem 3, 2, 1 (sem frases), em todos os modos.
    if (this.race) for (const p of this.players) this.renderTiles(p, []);
    await this.countdown();
    if (!this.ended) this.nextRound();
  }

  private async countdown(): Promise<void> {
    // Contagem 3, 2, 1 — só números, para não se confundir com as letras do jogo.
    for (const n of ['3', '2', '1']) {
      if (this.ended) return;
      const c = h('div', { class: 'countdown', text: n });
      this.el.append(c);
      if (n === '1') sfx.go();
      else sfx.count();
      void speak(n, 1.1);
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
    this.ex = pickWord(byChar(this.target), this.lastWord.get(this.target));
    this.lastWord.set(this.target, this.ex.word);
    this.resolved = false;
    this.mistakes = 0;
    this.hintUsed = false;
    this.unknowns = 0;
    this.locked.clear();
    this.updateProgress();
    if (this.kind() === 'ouvir') void this.startPickRound();
    else void this.startSayRound();
  }

  /**
   * O tipo desta ronda. Em "os dois" alterna-se; a pares, cada jogador faz os dois tipos
   * (o jogador 1 ouve, o 2 ouve, o 1 diz, o 2 diz…).
   */
  private kind(): 'ouvir' | 'dizer' {
    if (this.s.mode !== 'ambos') return this.s.mode;
    const step = this.turns ? Math.floor(this.i / 2) : this.i;
    return step % 2 === 0 ? 'ouvir' : 'dizer';
  }

  /** Mostra a parte do ecrã deste tipo de ronda e de quem é a vez. */
  private async beginTurn(): Promise<void> {
    const kind = this.kind();
    this.pickBox.hidden = kind !== 'ouvir';
    this.sayBox.hidden = kind !== 'dizer';
    this.replayBtn.hidden = kind !== 'ouvir';
    const p = this.current();
    for (const q of this.players) {
      q.badge.classList.toggle('active', q === p);
      q.avatar.setMood('idle');
    }
    applyColorVars(this.stage, p.color);
    if (!this.turns) return;
    this.turnBanner!.textContent = t.turnOf(p.idx + 1);
    applyColorVars(this.turnBanner!, p.color);
    pulse(this.turnBanner!, 'pop', 400);
    p.avatar.react('happy', 'jump');
    await speak(t.turnOfSpoken(p.idx + 1));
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

  private async startPickRound(): Promise<void> {
    const token = this.roundToken;
    const tricky = this.i >= 3 && this.pool.length > 5;
    const options = makeOptions(this.target, this.pool, 6, tricky);
    if (this.race) {
      for (const p of this.players) {
        this.renderTiles(p, shuffle(options));
        p.avatar.setMood('idle');
      }
    } else {
      this.soloGrid!.replaceChildren();
      await this.beginTurn();
      if (token !== this.roundToken || this.ended) return;
      this.renderTiles(this.current(), options);
    }
    // Diz logo a letra; o botão 🔊 serve para a ouvir outra vez.
    this.prompt();
  }

  /** Pergunta pela letra desta ronda ("Onde está o bê?"). */
  private prompt(): void {
    if (this.resolved || this.paused || this.ended) return;
    void speak(pick(t.prompts(spoken(byChar(this.target)))));
  }

  /** Carregou no botão de som: repete a letra, devagar. */
  private replay(): void {
    if (this.resolved || this.paused || this.kind() !== 'ouvir') return;
    sfx.tap();
    void speak(t.theLetter(spoken(byChar(this.target))), 0.8);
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
      void this.advance(speak(t.rightSpoken(spoken(l), this.ex.word)), 1400);
      return;
    }
    // errou
    tile.classList.add('wrong');
    tile.disabled = true;
    this.failFx(p, tile);
    p.streak = 0;
    // Uma letra conta como falhada logo ao primeiro erro (só uma vez por ronda).
    if (this.race || this.mistakes === 0) p.results.push({ c: this.target, ok: false });
    const wrongName = spoken(byChar(c));
    if (this.race) {
      this.locked.add(p.idx);
      p.grid!.classList.add('locked');
      if (this.locked.size === this.players.length) {
        this.resolved = true;
        this.markAnswer();
        for (const q of this.players) q.played++;
        const l = byChar(this.target);
        this.showReveal(null, 0);
        sfx.sad();
        void this.advance(speak(t.wasIt(spoken(l), this.ex.word)), 1800);
      } else void this.sayWrongLetter(wrongName);
      return;
    }
    this.mistakes++;
    if (this.mistakes >= 3) {
      this.resolved = true;
      p.played++;
      this.markAnswer();
      const l = byChar(this.target);
      this.showReveal(null, 0);
      sfx.sad();
      void this.advance(speak(t.itsThis(spoken(l), this.ex.word)), 1800);
    } else {
      void this.sayWrongLetter(wrongName);
    }
  }

  /**
   * Depois de uma falha: primeiro o som de falha (já tocado em `failFx`), depois só "Letra X".
   * Não diz nada se entretanto a ronda acabou ou o jogo está em pausa. Devolve se falou.
   */
  private async sayWrongLetter(name: string): Promise<boolean> {
    const token = this.roundToken;
    await sleep(FAIL_SOUND_MS);
    if (token !== this.roundToken || this.resolved || this.paused || this.ended) return false;
    await speak(t.wrongLetter(name));
    return true;
  }

  /** Mostra onde estava a letra certa. */
  private markAnswer(): void {
    for (const p of this.players) for (const t of p.tiles) if (t.dataset.letter === this.target) t.classList.add('answer');
  }

  // ------------------------------------------------------------------ 🗣️ diz a letra

  private async startSayRound(): Promise<void> {
    const token = this.roundToken;
    const card = this.letterCard!;
    card.textContent = display(this.target, this.s.letterCase);
    card.classList.remove('flip-in');
    void card.offsetWidth;
    card.classList.add('flip-in');
    this.letterName!.textContent = '';
    this.letterName!.classList.remove('shown');
    this.heard!.textContent = '';
    this.setFeedback(this.manual || this.micBroken ? t.sayOutLoudAdult : t.whatLetter);
    this.manualRow!.classList.toggle('big', this.manual || this.micBroken);
    this.setMic(this.manual ? 'off' : 'idle');

    if (this.turns) await this.beginTurn();
    else {
      await this.beginTurn();
      await sleep(400);
    }
    // Com o reconhecimento avariado não começa a ouvir sozinho (o 🎤 continua lá para tentar).
    if (token === this.roundToken && !this.manual && !this.micBroken && !this.paused) void this.startListening();
  }

  private setMic(state: 'idle' | 'listening' | 'off'): void {
    const b = this.micBtn;
    if (!b) return;
    b.hidden = state === 'off';
    b.classList.toggle('listening', state === 'listening');
    b.innerHTML = state === 'listening'
      ? `<span class="big-emoji">👂</span><span>${t.listening}</span>`
      : `<span class="big-emoji">🎤</span><span>${t.tapAndSay}</span>`;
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
    const relisten = this.relisten;
    this.relisten = false;
    if (token !== this.roundToken || this.resolved || this.ended) return;
    this.setMic('idle');
    if (this.paused) return;
    if (!res.ok && res.reason === 'aborted' && relisten) {
      void this.startListening();
      return;
    }
    if (res.ok && this.micBroken) {
      this.micBroken = false;
      this.manualRow!.classList.remove('big');
    }
    if (res.ok) this.netErrors = 0;

    if (!res.ok) {
      if (res.reason === 'denied' || res.reason === 'unsupported') {
        this.manual = true;
        this.setMic('off');
        this.manualRow!.classList.add('big');
        this.setFeedback(t.noMicAccess, 'bad');
      } else if (res.reason === 'network') {
        // Às vezes é só um soluço: tenta mais uma vez sozinho antes de desistir.
        if (++this.netErrors === 1) {
          this.setFeedback(t.micRetrying);
          await sleep(700);
          if (token === this.roundToken && !this.resolved && !this.paused && !this.ended) void this.startListening();
          return;
        }
        this.micBroken = true;
        this.manualRow!.classList.add('big');
        this.setFeedback(t.micNeedsNet, 'bad');
      } else if (res.reason !== 'aborted') {
        this.setFeedback(t.tapMic);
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
      this.setFeedback(t.didntGet, 'bad');
      p.avatar.react('shock', null, 900);
      if (this.unknowns <= 2) {
        await speak(t.didntGetSpoken);
        if (token === this.roundToken) void this.startListening();
      } else this.setFeedback(t.didntGetTap);
      return;
    }
    // disse outra letra
    if (this.mistakes === 0 && !this.hintUsed) p.results.push({ c: this.target, ok: false });
    this.mistakes++;
    p.streak = 0;
    this.failFx(p, this.letterCard!);
    pulse(this.letterCard!, 'shake', 450);
    const heard = byChar(verdict.heard);
    if (this.mistakes >= 3) {
      void this.revealSay();
      return;
    }
    this.setFeedback(t.thatIs(heard.name), 'bad');
    if ((await this.sayWrongLetter(spoken(heard))) && token === this.roundToken) void this.startListening();
  }

  private hint(): void {
    if (this.resolved || this.paused) return;
    sfx.tap();
    stopListening();
    if (!this.hintUsed && this.mistakes === 0) this.current().results.push({ c: this.target, ok: false });
    this.hintUsed = true;
    const token = this.roundToken;
    const l = byChar(this.target);
    this.letterName!.textContent = l.name;
    this.letterName!.classList.add('shown');
    this.setFeedback(t.nowYou);
    void speak(t.hintSpoken(spoken(l))).then(() => {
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
    this.setFeedback(`${pick(t.praise)} +${pts}`, 'good');
    this.showReveal(p, pts);
    await this.advance(speak(t.rightSpoken(spoken(l), this.ex.word)), 1400);
  }

  private async revealSay(): Promise<void> {
    if (this.resolved) return;
    this.resolved = true;
    stopListening();
    this.setMic('off');
    const p = this.current();
    p.played++;
    p.streak = 0;
    if (this.mistakes === 0 && !this.hintUsed) p.results.push({ c: this.target, ok: false });
    p.avatar.react('sad', 'shake', 1500);
    sfx.sad();
    this.flash('bad');
    const l = byChar(this.target);
    this.letterName!.textContent = l.name;
    this.letterName!.classList.add('shown');
    this.setFeedback(t.thisIs(l.name));
    this.showReveal(null, 0);
    await this.advance(speak(t.thisIsSpoken(spoken(l), this.ex.word)), 2000);
  }

  // ------------------------------------------------------------------ pontos e efeitos

  /** Dá os pontos de uma letra certa e faz a festa. Devolve os pontos ganhos. */
  private award(p: Player, mistakes: number, at: HTMLElement): number {
    p.played++;
    p.right++;
    if (mistakes === 0) {
      p.streak++;
      p.results.push({ c: this.target, ok: true });
    } else p.streak = 0;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
    let pts = POINTS[Math.min(mistakes, POINTS.length - 1)];
    const bonus = p.streak >= 3;
    if (bonus) pts += STREAK_BONUS;
    p.score += pts;
    p.scoreEl.textContent = String(p.score);
    pulse(p.scoreEl, 'pop', 350);
    sfx.yay(p.streak);
    vibrate(30);
    p.avatar.react('happy', p.streak >= 3 ? 'spin' : 'jump', 1100);
    const r = at.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    this.fx.stars(x, y, bonus ? 14 : 10);
    this.fx.splat(x, y, p.color.main, 12, 1.3);
    this.fx.ring(x, y, '#86efac', Math.max(r.width, r.height));
    this.fx.emojis(x, y, [...PARTY, this.ex.emoji], bonus ? 14 : 9, bonus ? 1.2 : 1);
    this.flash('good', p);
    this.stamp('✓', 'good', p);
    this.floatText(p, `+${pts}${bonus ? ' 🔥' : ''}`);
    return pts;
  }

  /** Efeitos de erro: "boing", tremor, flash vermelho e um ✗ grande. */
  private failFx(p: Player, at: HTMLElement): void {
    sfx.boing();
    sfx.wrong();
    vibrate([60, 40, 90]);
    p.avatar.react('sad', 'shake', 1000);
    const r = at.getBoundingClientRect();
    this.fx.splat(r.left + r.width / 2, r.top + r.height / 2, '#ef4444', 8, 0.9);
    this.flash('bad', p);
    this.stamp('✗', 'bad', p);
    this.floatText(p, pick(t.oops));
    pulse(this.race && p.half ? p.half : this.stage, 'quake', 450);
  }

  /** Clarão verde ou vermelho (só na metade do jogador, na corrida). */
  private flash(kind: 'good' | 'bad', p?: Player): void {
    const f = h('div', { class: `flash ${kind}` });
    (this.race && p?.half ? p.half : this.el).append(f);
    window.setTimeout(() => f.remove(), 600);
  }

  /** Carimbo ✓ / ✗ grande que aparece e desaparece. */
  private stamp(text: string, kind: 'good' | 'bad', p?: Player): void {
    const st = h('div', { class: `stamp ${kind}`, text });
    (this.race && p?.half ? p.half : this.el).append(st);
    window.setTimeout(() => st.remove(), 800);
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
        h('div', { class: 'reveal-emoji', text: this.ex.emoji }),
        h('div', { class: 'reveal-word', html: boldLetter(this.ex.word, l.char) }),
        winner && this.race ? h('div', { class: 'reveal-who', text: `${t.player(winner.idx + 1)} +${pts}` }) : null,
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
    const resume = h('button', { class: 'btn btn-primary', html: `${ICONS.play}<span>${t.resume}</span>` });
    const quit = h('button', { class: 'btn', html: `${ICONS.home}<span>${t.exit}</span>` });
    const card = h('div', { class: 'dialog' },
      h('div', { class: 'dialog-card' },
        h('h2', { text: t.pause }),
        h('p', { text: t.wantToQuit }),
        h('div', { class: 'dialog-btns' }, resume, quit),
      ),
    );
    resume.addEventListener('click', () => {
      card.remove();
      this.paused = false;
      sfx.tap();
      if (this.resolved) return;
      if (this.kind() === 'ouvir') this.prompt();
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
    if (ps.length === 1) title = t.resultTitles[stars(ps[0])];
    else if (tie) title = t.tie;
    else title = t.winner(winners[0].idx + 1);

    // Guarda a partida no histórico deste dispositivo.
    addSession({
      at: Date.now(),
      mode: this.s.mode,
      lang: this.s.lang,
      content: this.syllables ? 'silabas' : 'letras',
      letterSet: this.syllables ? this.s.syllableSet : this.s.letterSet,
      players: ps.map((p) => ({ avatar: p.setup.avatar, color: p.setup.color, score: p.score, letters: p.results })),
    });

    const cards = ps.map((p) => {
      const av = new Avatar(p.setup.avatar);
      const won = ps.length === 1 ? stars(p) >= 2 : winners.includes(p);
      av.setMood(won ? 'win' : 'idle');
      const n = stars(p);
      const ok = p.results.filter((r) => r.ok).length;
      const miss = p.results.length - ok;
      const card = h('div', { class: `result-player ${won ? 'won' : ''}` },
        h('div', { class: 'result-avatar' }, av.el),
        h('div', { class: 'result-name', text: ps.length === 2 ? t.player(p.idx + 1) : AVATAR_NAMES[p.setup.avatar] }),
        h('div', { class: 'result-score', html: `<b>${p.score}</b> ${t.points}` }),
        h('div', { class: 'stars', text: '★'.repeat(n) + '☆'.repeat(3 - n), attrs: { 'aria-label': t.stars(n) } }),
        h('div', { class: 'result-stats', html: `<span class="ok">✓ ${t.rightCount(ok)}</span> · <span class="miss">✗ ${t.wrongCount(miss)}</span>${p.bestStreak >= 3 ? ` · ${t.inARow(p.bestStreak)}` : ''}` }),
        letterChips(p.results, this.s.letterCase, ps.length === 2),
      );
      applyColorVars(card, p.color);
      return card;
    });

    const again = h('button', { class: 'btn btn-primary', html: `${ICONS.again}<span>${t.playAgain}</span>` });
    const home = h('button', { class: 'btn', html: `${ICONS.home}<span>${t.menu}</span>` });
    again.addEventListener('click', () => {
      sfx.tap();
      this.cb.onAgain();
    });
    home.addEventListener('click', () => {
      sfx.tap();
      this.cb.onHome();
    });

    // Prémio: quem acertou todas as letras à primeira (todas verdes) pode jogar à cobra.
    const perRound = this.turns ? this.rounds.length / 2 : this.rounds.length;
    const perfect = ps.some((p) => p.right >= perRound && p.results.length > 0 && p.results.every((r) => r.ok));
    let prize: HTMLElement | null = null;
    if (perfect) {
      const snake = h('button', { class: 'btn prize-btn', html: `<span class="prize-emoji">🐍</span><span>${t.prizeBtn}</span>` });
      snake.addEventListener('click', () => {
        sfx.tap();
        this.cb.onSnake();
      });
      // Em baixo, grande e sempre à vista (mesmo com o cartão a fazer scroll): é o botão
      // mais provável de ser carregado. "Jogar outra vez" deixa de ser o principal.
      prize = h('div', { class: 'prize' }, h('div', { class: 'prize-text', text: t.prizeText }), snake);
      again.classList.remove('btn-primary');
    }

    const screen = h('div', { class: 'results' },
      h('div', { class: `results-card ${perfect ? 'has-prize' : ''}` },
        h('h2', { class: 'results-title', text: title }),
        h('div', { class: 'result-players' }, ...cards),
        h('p', { class: 'legend', text: t.lettersLegend }),
        h('div', { class: 'dialog-btns' }, again, home),
        prize,
      ),
    );
    this.overlay.append(screen);
    sfx.abc();
    this.fx.confetti(ps.flatMap((p) => [p.color.main, p.color.light]).concat('#facc15'), 3500);
    await sleep(3600);
    if (!this.el.isConnected) return;
    const said = ps.length === 1 ? `${title} ${t.youScored(ps[0].score)}` : title;
    void speak(perfect ? `${said} ${t.prizeSpoken}` : said);
  }

  destroy(): void {
    this.ended = true;
    this.roundToken++;
    stopListening();
    stopSpeaking();
    this.el.remove();
  }
}
