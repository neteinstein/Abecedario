import { Avatar, AVATAR_COUNT, AVATAR_NAMES } from '../avatar';
import { COLORS, applyColorVars } from '../colors';
import { LETTERS, LETTER_SETS, byChar } from '../letters';
import { CASES, ROUND_CHOICES, saveSettings, type Mode, type Settings } from '../settings';
import { isSoundEnabled, setSoundEnabled, sfx, unlockAudio } from '../audio';
import { canListen, setVoiceEnabled, speak } from '../speech';
import { h, pulse } from './dom';
import { ICONS } from './icons';

export interface MenuCallbacks {
  onPlay(): void;
  onExplore(): void;
}

interface SetupUi {
  root: HTMLElement;
  avatar: Avatar;
  name: HTMLElement;
  swatches: HTMLButtonElement[];
}

const MODES: { id: Mode; emoji: string; title: string; text: string }[] = [
  { id: 'ouvir', emoji: '👂', title: 'Ouve e escolhe', text: 'O jogo diz uma letra: toca na certa entre 6.' },
  { id: 'dizer', emoji: '🗣️', title: 'Diz a letra', text: 'Aparece uma letra: diz o nome dela em voz alta.' },
];

export class MenuScreen {
  readonly el: HTMLDivElement;
  private readonly modeBtns: HTMLButtonElement[];
  private readonly playerBtns: HTMLButtonElement[];
  private readonly setBtns: HTMLButtonElement[];
  private readonly caseBtns: HTMLButtonElement[];
  private readonly roundBtns: HTMLButtonElement[];
  private readonly setups: SetupUi[];
  private readonly soundBtn: HTMLButtonElement;
  private readonly voiceBtn: HTMLButtonElement;
  private readonly roundsLabel: HTMLElement;
  private readonly micNote: HTMLElement;

  constructor(
    private readonly s: Settings,
    private readonly cb: MenuCallbacks,
  ) {
    this.el = h('div', { class: 'screen menu' });
    this.el.append(this.makeBackground());
    const scroll = h('div', { class: 'menu-scroll' });
    this.el.append(scroll);

    // ---- logo
    const logo = h('h1', { class: 'logo', attrs: { 'aria-label': 'Abecedário' } });
    'Abecedário'.split('').forEach((ch, i) => {
      const sp = h('span', { text: ch });
      sp.style.setProperty('--i', String(i));
      logo.append(sp);
    });
    logo.addEventListener('click', () => {
      unlockAudio();
      sfx.abc();
      void speak(LETTERS.map((l) => l.name).join(', '), 1.05);
    });

    // ---- modo
    this.modeBtns = MODES.map((m) => {
      const b = h('button', { class: 'mode-card' },
        h('span', { class: 'mode-emoji', text: m.emoji }),
        h('span', { class: 'mode-title', text: m.title }),
        h('span', { class: 'mode-text', text: m.text }),
      );
      b.addEventListener('click', () => {
        this.s.mode = m.id;
        this.changed(b);
      });
      return b;
    });
    this.micNote = h('p', { class: 'note' });

    const explore = h('button', { class: 'chip explore-btn', html: `<span class="chip-emoji">📖</span><span>Explorar o abecedário</span>` });
    explore.addEventListener('click', () => {
      unlockAudio();
      sfx.tap();
      this.cb.onExplore();
    });

    // ---- jogadores
    this.playerBtns = ([1, 2] as const).map((n) => {
      const b = h('button', { class: 'seg', html: n === 1 ? '<span>👤</span> Sozinho' : '<span>👥</span> A pares' });
      b.addEventListener('click', () => {
        this.s.players = n;
        this.changed(b);
      });
      return b;
    });
    this.setups = [0, 1].map((i) => this.makeSetup(i));

    // ---- letras
    this.setBtns = LETTER_SETS.map((set, i) => {
      const b = h('button', { class: 'opt' },
        h('span', { class: 'opt-emoji', text: set.emoji }),
        h('span', { class: 'opt-label', text: set.label }),
        h('span', { class: 'opt-hint', text: set.hint }),
      );
      b.addEventListener('click', () => {
        this.s.letterSet = i;
        this.changed(b);
        // Diz as letras do conjunto (as primeiras, se forem muitas).
        void speak(set.chars.slice(0, 6).map((c) => byChar(c).name).join(', ') + (set.chars.length > 6 ? '…' : ''), 1.05);
      });
      return b;
    });
    this.caseBtns = CASES.map((c) => {
      const b = h('button', { class: 'seg seg-case', text: c.label, attrs: { 'aria-label': c.id === 'upper' ? 'Maiúsculas' : c.id === 'lower' ? 'Minúsculas' : 'Maiúsculas e minúsculas' } });
      b.addEventListener('click', () => {
        this.s.letterCase = c.id;
        this.changed(b);
      });
      return b;
    });
    this.roundBtns = ROUND_CHOICES.map((n) => {
      const b = h('button', { class: 'seg', text: String(n) });
      b.addEventListener('click', () => {
        this.s.rounds = n;
        this.changed(b);
      });
      return b;
    });
    this.roundsLabel = h('div', { class: 'row-label' });

    // ---- som e voz
    this.soundBtn = h('button', { class: 'chip icon-only', attrs: { 'aria-label': 'Efeitos sonoros' } });
    this.soundBtn.addEventListener('click', () => {
      this.s.sound = !this.s.sound;
      setSoundEnabled(this.s.sound);
      this.changed(this.soundBtn);
    });
    this.voiceBtn = h('button', { class: 'chip', attrs: { 'aria-label': 'Voz' } });
    this.voiceBtn.addEventListener('click', () => {
      this.s.voice = !this.s.voice;
      setVoiceEnabled(this.s.voice);
      this.changed(this.voiceBtn);
      if (this.s.voice) void speak('Olá!');
    });
    const helpBtn = h('button', { class: 'chip icon-only', html: ICONS.help, attrs: { 'aria-label': 'Como jogar' } });
    helpBtn.addEventListener('click', () => this.showHelp());

    const play = h('button', { class: 'play-btn', text: 'JOGAR!' });
    play.addEventListener('click', () => {
      unlockAudio();
      sfx.abc(4);
      this.el.classList.add('leaving');
      window.setTimeout(() => this.cb.onPlay(), 450);
    });

    scroll.append(
      h('header', { class: 'menu-head' },
        logo,
        h('div', { class: 'tagline', text: 'Aprende as letras a brincar!' }),
      ),
      h('section', { class: 'panel' },
        h('div', { class: 'row-label', text: 'Como queres jogar?' }),
        h('div', { class: 'modes' }, ...this.modeBtns),
        this.micNote,
      ),
      h('section', { class: 'panel' },
        h('div', { class: 'row-label', text: 'Quem joga?' }),
        h('div', { class: 'segs' }, ...this.playerBtns),
        h('div', { class: 'setups' }, ...this.setups.map((u) => u.root)),
      ),
      h('section', { class: 'panel' },
        h('div', { class: 'row-label', text: 'Que letras?' }),
        h('div', { class: 'opts' }, ...this.setBtns),
        h('div', { class: 'two-cols' },
          h('div', {}, h('div', { class: 'row-label', text: 'Como se escrevem' }), h('div', { class: 'segs' }, ...this.caseBtns)),
          h('div', {}, this.roundsLabel, h('div', { class: 'segs' }, ...this.roundBtns)),
        ),
      ),
      play,
      h('div', { class: 'menu-opts' }, explore, this.voiceBtn, this.soundBtn, helpBtn),
      h('p', { class: 'credits', html: 'Feito com ❤️ para os mais pequenos · <a href="https://github.com/neteinstein/Abecedario" target="_blank" rel="noopener">código</a>' }),
    );
    this.refresh();
  }

  private makeBackground(): HTMLElement {
    const bg = h('div', { class: 'letters-bg', attrs: { 'aria-hidden': 'true' } });
    const chars = 'AaBbCçDdEéFfGgHhIiJjKkLlMmNnOóPpQqRrSsTtUuVvWwXxYyZz';
    for (let i = 0; i < 20; i++) {
      const sp = h('span', { text: chars[(i * 7) % chars.length] });
      sp.style.left = `${(i * 37) % 100}%`;
      sp.style.setProperty('--dur', `${14 + ((i * 7) % 11)}s`);
      sp.style.setProperty('--delay', `${-((i * 3.3) % 14)}s`);
      sp.style.setProperty('--size', `${24 + ((i * 13) % 40)}px`);
      bg.append(sp);
    }
    return bg;
  }

  private makeSetup(i: number): SetupUi {
    const setup = this.s.setups[i];
    const root = h('div', { class: 'setup' });
    const avatar = new Avatar(setup.avatar);
    const name = h('div', { class: 'avatar-name' });
    const change = (d: number) => {
      setup.avatar = (setup.avatar + d + AVATAR_COUNT) % AVATAR_COUNT;
      avatar.setVariant(setup.avatar);
      avatar.react('happy', 'jump');
      sfx.tap();
      this.save();
      this.refresh();
    };
    const prev = h('button', { class: 'arrow', html: ICONS.chevL, attrs: { 'aria-label': 'Avatar anterior' } });
    const next = h('button', { class: 'arrow', html: ICONS.chevR, attrs: { 'aria-label': 'Avatar seguinte' } });
    prev.addEventListener('click', () => change(-1));
    next.addEventListener('click', () => change(1));
    avatar.el.addEventListener('click', () => change(1));
    avatar.el.setAttribute('role', 'button');
    avatar.el.setAttribute('aria-label', 'Mudar avatar');

    const swatches = COLORS.map((c, ci) => {
      const b = h('button', { class: 'swatch', attrs: { 'aria-label': c.name } });
      b.style.setProperty('--sw', c.main);
      b.addEventListener('click', () => {
        const other = this.s.setups[1 - i];
        if (this.s.players === 2 && other.color === ci) {
          pulse(b, 'nope', 400);
          return;
        }
        setup.color = ci;
        avatar.react('happy', 'squish');
        sfx.tap();
        this.save();
        this.refresh();
      });
      return b;
    });
    root.append(
      h('div', { class: 'setup-title', text: `Jogador ${i + 1}` }),
      h('div', { class: 'setup-avatar' }, prev, avatar.el, next),
      name,
      h('div', { class: 'swatches' }, ...swatches),
    );
    return { root, avatar, name, swatches };
  }

  private changed(btn: HTMLElement): void {
    unlockAudio();
    sfx.tap();
    pulse(btn, 'pop', 300);
    // Em pares as cores têm de ser diferentes.
    if (this.s.setups[0].color === this.s.setups[1].color) this.s.setups[1].color = (this.s.setups[0].color + 1) % COLORS.length;
    this.save();
    this.refresh();
  }

  private save(): void {
    saveSettings(this.s);
  }

  private refresh(): void {
    const s = this.s;
    this.modeBtns.forEach((b, i) => b.classList.toggle('selected', MODES[i].id === s.mode));
    this.playerBtns.forEach((b, i) => b.classList.toggle('selected', i + 1 === s.players));
    this.setBtns.forEach((b, i) => b.classList.toggle('selected', i === s.letterSet));
    this.caseBtns.forEach((b, i) => b.classList.toggle('selected', CASES[i].id === s.letterCase));
    this.roundBtns.forEach((b, i) => b.classList.toggle('selected', ROUND_CHOICES[i] === s.rounds));
    this.roundsLabel.textContent = s.players === 2 && s.mode === 'dizer' ? 'Letras (cada um)' : 'Quantas letras';

    this.setups.forEach((u, i) => {
      const setup = s.setups[i];
      u.root.hidden = i >= s.players;
      applyColorVars(u.root, COLORS[setup.color]);
      u.name.textContent = AVATAR_NAMES[setup.avatar];
      const taken = s.players === 2 ? s.setups[1 - i].color : -1;
      u.swatches.forEach((b, ci) => {
        b.classList.toggle('selected', ci === setup.color);
        b.classList.toggle('taken', ci === taken);
      });
    });
    this.el.classList.toggle('pairs', s.players === 2);

    let note = '';
    if (s.mode === 'dizer') {
      if (!canListen()) note = 'Este browser não consegue ouvir o microfone: um adulto confirma se a criança disse bem. (No Android usa o Chrome.)';
      else if (s.players === 2) note = 'A pares jogam à vez: cada um diz a sua letra.';
      else note = 'Usa o microfone do telemóvel (dá autorização quando o browser pedir).';
    } else if (s.players === 2) note = 'A pares é uma corrida: quem tocar primeiro na letra certa ganha os pontos!';
    this.micNote.textContent = note;
    this.micNote.hidden = !note;

    this.soundBtn.innerHTML = isSoundEnabled() ? ICONS.soundOn : ICONS.soundOff;
    this.voiceBtn.innerHTML = `<span class="chip-emoji">${s.voice ? '🗣️' : '🤐'}</span><span>${s.voice ? 'Voz ligada' : 'Voz desligada'}</span>`;
  }

  /** Botão "voltar" do Android: fecha a ajuda se estiver aberta. */
  back(): boolean {
    const help = this.el.querySelector('.help');
    if (help) {
      help.remove();
      return true;
    }
    return false;
  }

  private showHelp(): void {
    sfx.tap();
    const close = h('button', { class: 'btn btn-primary', html: `${ICONS.close}<span>Percebi!</span>` });
    const help = h('div', { class: 'help' },
      h('div', { class: 'help-card' },
        h('h2', { text: 'Como jogar' }),
        h('ol', {},
          h('li', { html: 'Escolhe o teu <b>avatar</b> (toca nele para mudar) e a tua <b>cor</b>.' }),
          h('li', { html: '<b>👂 Ouve e escolhe</b>: o jogo diz o nome de uma letra e tu tocas na certa entre <b>6</b>. Toca em 🔊 para ouvir outra vez.' }),
          h('li', { html: '<b>🗣️ Diz a letra</b>: aparece uma letra e tu dizes o nome dela ao microfone (por exemplo <b>“bê”</b> ou <b>“efe”</b>). Tens 3 tentativas; 💡 diz-te a resposta.' }),
          h('li', { html: 'Cada letra certa vale <b>10 pontos</b>, e 3 certas seguidas dão <b>bónus</b> 🔥.' }),
          h('li', { html: '<b>A pares</b>: no 👂 é uma corrida (o jogador 2 fica do lado de lá do telemóvel); no 🗣️ joga-se à vez.' }),
          h('li', { html: 'Começa pelas <b>vogais</b> 🐣 e vai juntando letras. Em <b>📖 Explorar</b> ouves todas as letras com uma palavra de exemplo.' }),
        ),
        h('p', { class: 'help-tip', text: 'A voz e o microfone são os do próprio telemóvel: não é preciso criar conta nem pagar nada. Se o microfone não perceber bem, um adulto pode tocar em “Disse bem!”.' }),
        close,
      ),
    );
    close.addEventListener('click', () => help.remove());
    help.addEventListener('click', (e) => {
      if (e.target === help) help.remove();
    });
    this.el.append(help);
  }

  destroy(): void {
    this.el.remove();
  }
}
