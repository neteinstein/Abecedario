import { Avatar } from '../avatar';
import { COLORS, applyColorVars } from '../colors';
import { LANGS, gameStrings, t } from '../i18n';
import { LETTER_SETS, byChar, pickWord, spoken } from '../letters';
import { SYLLABLE_SETS } from '../syllables';
import { clearHistory, hardestLetters, letterStats, loadHistory, type Session } from '../history';
import { sfx } from '../audio';
import { speak } from '../speech';
import { h, pulse } from './dom';
import { ICONS } from './icons';
import { letterChips } from './chips';

/** 📜 Histórico: as partidas jogadas neste dispositivo, com as letras certas e falhadas. */
export class HistoryScreen {
  readonly el: HTMLDivElement;
  private readonly body: HTMLElement;

  constructor(onBack: () => void) {
    this.el = h('div', { class: 'screen history' });
    const back = h('button', { class: 'round-btn', html: ICONS.chevL, attrs: { 'aria-label': t.menu } });
    back.addEventListener('click', () => {
      sfx.tap();
      onBack();
    });
    this.body = h('div', { class: 'history-body' });
    this.el.append(h('div', { class: 'topbar explore-bar' }, back, h('h2', { text: `📜 ${t.historyTitle}` }), h('span', { class: 'round-spacer' })), this.body);
    this.render();
  }

  private render(): void {
    const sessions = loadHistory();
    this.body.replaceChildren();
    if (!sessions.length) {
      this.body.append(h('p', { class: 'history-empty', text: t.historyEmpty }));
      return;
    }

    // Resumo: todas as letras, coloridas pela taxa de acerto, e as mais difíceis.
    const stats = new Map(letterStats(sessions).map((s) => [s.c, s]));
    const overview = h('div', { class: 'overview' }, ...LETTER_SETS[LETTER_SETS.length - 1].chars.map((c) => {
      const st = stats.get(c);
      const total = st ? st.ok + st.miss : 0;
      const ratio = total ? st!.ok / total : -1;
      const b = h('button', { class: 'ov-letter', html: `<span>${c}</span><small>${total ? `${st!.ok}/${total}` : '–'}</small>` });
      // de vermelho (0%) a verde (100%); cinzento se ainda não saiu
      b.style.setProperty('--hue', ratio < 0 ? '0' : String(Math.round(ratio * 120)));
      b.classList.toggle('unplayed', ratio < 0);
      b.addEventListener('click', () => {
        pulse(b, 'pop', 300);
        const l = byChar(c);
        void speak(`${t.asIn(spoken(l), pickWord(l).word)}.`);
      });
      return b;
    }));
    const hard = hardestLetters(sessions);
    // As sílabas para treinar só aparecem a quem já jogou com sílabas e falhou alguma.
    const hardSyllables = hardestLetters(sessions, 6, true);
    this.body.append(
      h('section', { class: 'panel' },
        overview,
        h('div', { class: 'row-label', text: t.hardest }),
        hard.length ? letterChips(hard.map((s) => ({ c: s.c, ok: false }))) : h('p', { class: 'note', text: t.hardestEmpty }),
        ...(hardSyllables.length
          ? [h('div', { class: 'row-label', text: gameStrings(true).hardest }), letterChips(hardSyllables.map((s) => ({ c: s.c, ok: false })))]
          : []),
      ),
    );

    for (const s of sessions) this.body.append(this.sessionCard(s));

    const clear = h('button', { class: 'btn', html: `${ICONS.close}<span>${t.clearHistory}</span>` });
    clear.addEventListener('click', () => this.confirmClear());
    this.body.append(h('p', { class: 'note', text: t.historyTip }), h('div', { class: 'dialog-btns' }, clear));
  }

  private sessionCard(s: Session): HTMLElement {
    const date = new Date(s.at).toLocaleString(t.dateLocale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const flag = LANGS.find((l) => l.id === s.lang)?.flag ?? '';
    const syllables = s.content === 'silabas';
    const tx = gameStrings(syllables);
    const set = (syllables ? SYLLABLE_SETS : LETTER_SETS)[s.letterSet];
    const players = s.players.map((p, i) => {
      const av = new Avatar(p.avatar);
      const ok = p.letters.filter((l) => l.ok).length;
      const row = h('div', { class: 'hs-player' },
        h('div', { class: 'hs-head' },
          h('div', { class: 'hs-avatar' }, av.el),
          h('div', { class: 'hs-name', text: s.players.length > 1 ? t.player(i + 1) : '' }),
          h('div', { class: 'hs-score', html: `<b>${p.score}</b> ${t.points} · <span class="ok">✓ ${ok}</span> <span class="miss">✗ ${p.letters.length - ok}</span>` }),
        ),
        letterChips(p.letters, 'upper', true),
      );
      applyColorVars(row, COLORS[p.color] ?? COLORS[0]);
      return row;
    });
    return h('section', { class: 'panel hs-card' },
      h('div', { class: 'hs-meta', text: `${date} · ${syllables ? '🧩 ' : ''}${tx.modeShort[s.mode]} · ${set ? `${set.emoji} ${tx.sets[s.letterSet]}` : ''} ${flag}` }),
      ...players,
    );
  }

  private confirmClear(): void {
    sfx.tap();
    const yes = h('button', { class: 'btn btn-danger', text: t.yes });
    const no = h('button', { class: 'btn btn-primary', text: t.no });
    const d = h('div', { class: 'dialog' }, h('div', { class: 'dialog-card' }, h('p', { text: t.confirmClear }), h('div', { class: 'dialog-btns' }, no, yes)));
    no.addEventListener('click', () => d.remove());
    yes.addEventListener('click', () => {
      clearHistory();
      d.remove();
      this.render();
    });
    this.el.append(d);
  }

  back(): boolean {
    const d = this.el.querySelector('.dialog');
    if (d) {
      d.remove();
      return true;
    }
    return false;
  }

  destroy(): void {
    this.el.remove();
  }
}
