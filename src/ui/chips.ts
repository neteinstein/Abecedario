import { byChar, display, pickWord, spoken, type LetterCase } from '../letters';
import type { LetterResult } from '../history';
import { speak } from '../speech';
import { t } from '../i18n';
import { h, pulse } from './dom';

/**
 * As letras de uma partida, pela ordem em que saíram: verdes as certas, vermelhas as
 * falhadas. Tocar numa diz o nome e a palavra de exemplo.
 */
export function letterChips(results: LetterResult[], letterCase: LetterCase = 'upper', small = false): HTMLElement {
  return h('div', { class: `letter-chips ${small ? 'small' : ''}` }, ...results.map((r, i) => {
    const l = byChar(r.c);
    const b = h('button', {
      class: `letter-chip ${r.ok ? 'ok' : 'miss'}`,
      text: display(r.c, letterCase),
      attrs: { 'aria-label': `${r.c} ${r.ok ? '✓' : '✗'}` },
    });
    b.style.setProperty('--k', String(i));
    b.addEventListener('click', () => {
      pulse(b, 'pop', 300);
      void speak(`${t.asIn(spoken(l), pickWord(l).word)}.`);
    });
    return b;
  }));
}
