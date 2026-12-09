import { LETTERS, VOWELS, pickWord, spoken } from '../letters';
import { sfx } from '../audio';
import { speak } from '../speech';
import { h, pulse } from './dom';
import { ICONS } from './icons';
import { t } from '../i18n';

const TILE_COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];

/** 📖 Explorar: o abecedário todo; tocar numa letra diz o nome e uma palavra. */
export class ExploreScreen {
  readonly el: HTMLDivElement;

  constructor(onBack: () => void) {
    this.el = h('div', { class: 'screen explore' });
    const back = h('button', { class: 'round-btn', html: ICONS.chevL, attrs: { 'aria-label': t.menu } });
    back.addEventListener('click', () => {
      sfx.tap();
      onBack();
    });
    const song = h('button', { class: 'chip', html: `<span class="chip-emoji">🎶</span><span>${t.sayAll}</span>` });
    const grid = h('div', { class: 'explore-grid' });
    const cards = LETTERS.map((l, i) => {
      const emoji = h('span', { class: 'ex-emoji', text: l.emoji });
      const word = h('span', { class: 'ex-word', text: l.word });
      const b = h('button', { class: `explore-card ${VOWELS.has(l.char) ? 'vowel' : ''}` },
        h('span', { class: 'ex-letter', html: `${l.char}<small>${l.char.toLowerCase()}</small>` }),
        emoji,
        word,
      );
      let shown = l.word;
      b.style.setProperty('--tc', TILE_COLORS[i % TILE_COLORS.length]);
      b.addEventListener('click', () => {
        sfx.tap();
        pulse(b, 'bounce', 600);
        // Cada toque mostra e diz outra palavra com esta letra.
        const ex = pickWord(l, shown);
        shown = ex.word;
        emoji.textContent = ex.emoji;
        word.textContent = ex.word;
        void speak(`${spoken(l)}. ${t.asIn(spoken(l), ex.word)}.`);
      });
      grid.append(b);
      return b;
    });

    let running = 0;
    song.addEventListener('click', async () => {
      const token = ++running;
      sfx.tap();
      sfx.abc();
      for (let i = 0; i < LETTERS.length; i++) {
        if (token !== running || !this.el.isConnected) return;
        cards[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        pulse(cards[i], 'bounce', 600);
        await speak(spoken(LETTERS[i]), 1);
      }
    });

    this.el.append(
      h('div', { class: 'topbar explore-bar' }, back, h('h2', { text: t.alphabet }), song),
      h('p', { class: 'explore-tip', text: t.exploreTip }),
      grid,
    );
  }

  back(): boolean {
    return false;
  }

  destroy(): void {
    this.el.remove();
  }
}
