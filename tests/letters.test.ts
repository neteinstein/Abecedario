import { describe, expect, it } from 'vitest';
import { LETTERS, LETTER_SETS, judgeSpeech, lettersIn, makeOptions, makeRounds, normalize } from '../src/letters';

describe('abecedário', () => {
  it('tem as 26 letras por ordem', () => {
    expect(LETTERS.map((l) => l.char).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  });

  it('cada palavra de exemplo começa pela sua letra (ou som, no Y)', () => {
    for (const l of LETTERS) if (l.char !== 'Y') expect(normalize(l.word)[0]).toBe(l.char.toLowerCase());
  });

  it('nenhuma forma ouvida pertence a duas letras', () => {
    const seen = new Map<string, string>();
    for (const l of LETTERS)
      for (const h of l.heard) {
        expect(seen.get(h), `"${h}" em ${l.char} e ${seen.get(h)}`).toBeUndefined();
        seen.set(h, l.char);
        expect(normalize(h)).toBe(h);
      }
  });

  it('o próprio nome de cada letra é reconhecido', () => {
    for (const l of LETTERS) {
      expect(judgeSpeech([l.name], l.char)).toEqual({ kind: 'correct' });
      expect(judgeSpeech([l.char], l.char)).toEqual({ kind: 'correct' });
      expect(judgeSpeech([l.char.toLowerCase() + '.'], l.char)).toEqual({ kind: 'correct' });
    }
  });
});

describe('reconhecimento de voz', () => {
  it('aceita variações típicas do reconhecedor', () => {
    expect(judgeSpeech(['Bê'], 'B').kind).toBe('correct');
    expect(judgeSpeech(['efe'], 'F').kind).toBe('correct');
    expect(judgeSpeech(['agá'], 'H').kind).toBe('correct');
    expect(judgeSpeech(['é o bê'], 'B').kind).toBe('correct');
    expect(judgeSpeech(['letra Z'], 'Z').kind).toBe('correct');
    expect(judgeSpeech(['duplo vê'], 'W').kind).toBe('correct');
    expect(judgeSpeech(['i grego'], 'Y').kind).toBe('correct');
  });

  it('basta uma das alternativas estar certa', () => {
    expect(judgeSpeech(['bem', 'vê', 'v'], 'V').kind).toBe('correct');
  });

  it('diz que letra ouviu quando erra', () => {
    expect(judgeSpeech(['dê'], 'B')).toEqual({ kind: 'wrong', heard: 'D' });
    expect(judgeSpeech(['esse'], 'C')).toEqual({ kind: 'wrong', heard: 'S' });
  });

  it('ignora o que não percebe e frases compridas', () => {
    expect(judgeSpeech(['banana'], 'B').kind).toBe('unknown');
    expect(judgeSpeech(['hoje vamos a casa da avó'], 'A').kind).toBe('unknown');
    expect(lettersIn('')).toEqual([]);
  });
});

describe('rondas e hipóteses', () => {
  it('não repete a mesma letra seguida e usa só o conjunto', () => {
    const vowels = LETTER_SETS[0].chars;
    for (let k = 0; k < 50; k++) {
      const r = makeRounds(vowels, 20);
      expect(r).toHaveLength(20);
      for (let i = 1; i < r.length; i++) expect(r[i]).not.toBe(r[i - 1]);
      for (const c of r) expect(vowels).toContain(c);
    }
  });

  it('dá 6 hipóteses diferentes com a certa lá dentro', () => {
    for (const set of LETTER_SETS)
      for (const c of set.chars)
        for (const tricky of [false, true]) {
          const o = makeOptions(c, set.chars, 6, tricky);
          expect(o).toHaveLength(6);
          expect(new Set(o).size).toBe(6);
          expect(o).toContain(c);
        }
  });
});
