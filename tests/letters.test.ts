import { describe, expect, it } from 'vitest';
import { ALPHABETS, LETTERS, LETTER_SETS, byChar, judgeSpeech, letterIndex, lettersIn, pickWord, makeOptions, makeRounds, normalize, setAlphabet, spoken, type Lang } from '../src/letters';

describe('abecedário', () => {
  it('tem as 26 letras por ordem', () => {
    expect(LETTERS.map((l) => l.char).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  });

  it('cada palavra de exemplo começa pela sua letra', () => {
    for (const l of LETTERS) expect(normalize(l.word)[0]).toBe(l.char.toLowerCase());
  });

  for (const lang of ['pt', 'en', 'fr'] as Lang[]) {
    describe(lang, () => {
      const letters = ALPHABETS[lang];
      it('tem as 26 letras por ordem', () => {
        expect(letters.map((l) => l.char).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
      });

      it('nenhuma forma ouvida pertence a duas letras', () => {
        const seen = new Map<string, string>();
        for (const l of letters)
          for (const h of l.heard) {
            expect(seen.get(h), `"${h}" em ${l.char} e ${seen.get(h)}`).toBeUndefined();
            seen.set(h, l.char);
            expect(normalize(h)).toBe(h);
          }
      });

      it('o próprio nome de cada letra é reconhecido', () => {
        setAlphabet(lang);
        try {
          for (const l of letters) {
            expect(judgeSpeech([l.name], l.char), `${lang} ${l.name}`).toEqual({ kind: 'correct' });
            expect(judgeSpeech([l.char], l.char)).toEqual({ kind: 'correct' });
            expect(judgeSpeech([l.char.toLowerCase() + '.'], l.char)).toEqual({ kind: 'correct' });
          }
        } finally {
          setAlphabet('pt');
        }
      });

      it('cada palavra de exemplo começa pela sua letra', () => {
        for (const l of letters) expect(normalize(l.word)[0]).toBe(l.char.toLowerCase());
      });

      it('cada letra tem pelo menos 10 palavras diferentes, todas com a letra e um emoji', () => {
        for (const l of letters) {
          expect(l.words.length, `${lang} ${l.char}`).toBeGreaterThanOrEqual(10);
          expect(new Set(l.words.map((x) => x.word)).size, `${lang} ${l.char} repetidas`).toBe(l.words.length);
          for (const x of l.words) {
            expect(x.word, `${lang} ${l.char}`).not.toBe('');
            expect(x.emoji, `${lang} ${x.word}`).toMatch(/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u);
            // Em inglês e francês há poucas palavras começadas por X: vale ter o X no meio (Fox, Taxi).
            const n = normalize(x.word);
            if (l.char === 'X' && lang !== 'pt') expect(n.includes('x'), `${lang} ${x.word}`).toBe(true);
            else expect(n[0], `${lang} ${x.word}`).toBe(l.char.toLowerCase());
            expect(letterIndex(x.word, l.char), `${lang} ${x.word}`).toBeGreaterThanOrEqual(0);
          }
        }
      });
    });
  }

  it('reconhece em inglês e francês', () => {
    setAlphabet('en');
    expect(judgeSpeech(['bee'], 'B').kind).toBe('correct');
    expect(judgeSpeech(['double you'], 'W').kind).toBe('correct');
    expect(judgeSpeech(['why'], 'Y').kind).toBe('correct');
    setAlphabet('fr');
    expect(judgeSpeech(['bé'], 'B').kind).toBe('correct');
    expect(judgeSpeech(['i grec'], 'Y').kind).toBe('correct');
    expect(judgeSpeech(['zède'], 'Z').kind).toBe('correct');
    setAlphabet('pt');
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

  it('"e" e "o" sem acento leem-se [i] e [u] em Portugal', () => {
    // A criança diz "i" e o reconhecedor escreve "e" (a palavra "e" lê-se [i]).
    expect(judgeSpeech(['e'], 'I').kind).toBe('correct');
    expect(judgeSpeech(['E.'], 'I').kind).toBe('correct');
    expect(judgeSpeech(['é o e'], 'I').kind).toBe('correct');
    expect(judgeSpeech(['o'], 'U').kind).toBe('correct');
    // Com acento é mesmo o E / o O.
    expect(judgeSpeech(['é'], 'I')).toEqual({ kind: 'wrong', heard: 'E' });
    expect(judgeSpeech(['é'], 'I')).toEqual({ kind: 'wrong', heard: 'E' });
    expect(judgeSpeech(['ó'], 'U')).toEqual({ kind: 'wrong', heard: 'O' });
    // O E e o O continuam a ser reconhecidos, e as outras letras não mudam.
    expect(judgeSpeech(['e'], 'E').kind).toBe('correct');
    expect(judgeSpeech(['é'], 'E').kind).toBe('correct');
    expect(judgeSpeech(['o'], 'O').kind).toBe('correct');
    expect(judgeSpeech(['e'], 'B')).toEqual({ kind: 'wrong', heard: 'E' });
    // Frases compridas continuam a não contar.
    expect(judgeSpeech(['vamos ao parque e'], 'I').kind).toBe('unknown');
  });

  it('a regra do "e"/"o" é só para português', () => {
    setAlphabet('en');
    expect(judgeSpeech(['e'], 'I')).toEqual({ kind: 'wrong', heard: 'E' });
    setAlphabet('fr');
    expect(judgeSpeech(['e'], 'I')).toEqual({ kind: 'wrong', heard: 'E' });
    setAlphabet('pt');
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

describe('nome dito pela voz', () => {
  it('nomes ditos com outra grafia para a voz não os ler mal', () => {
    expect(spoken(byChar('L'))).toBe('élê');
    expect(spoken(byChar('M'))).toBe('éme');
    expect(spoken(byChar('N'))).toBe('éne');
    expect(spoken(byChar('E'))).toBe('éh');
    expect(spoken(byChar('A'))).toBe('áh');
    expect(spoken(byChar('O'))).toBe('óh');
    expect(spoken(byChar('G'))).toBe('guéh');
    expect(spoken(byChar('R'))).toBe('érre');
    expect(spoken(byChar('S'))).toBe('ésse');
    expect(spoken(byChar('U'))).toBe('uh');
    expect(byChar('L').name).toBe('ele');
  });

  it('quem repete o que a voz disse acerta', () => {
    for (const l of LETTERS) expect(judgeSpeech([spoken(l)], l.char), l.char).toEqual({ kind: 'correct' });
    expect(judgeSpeech(['lê'], 'L')).toEqual({ kind: 'correct' });
  });
});

describe('palavras de exemplo', () => {
  it('pickWord varia e não repete a última', () => {
    const l = byChar('B');
    for (let k = 0; k < 50; k++) expect(pickWord(l, 'Bola').word).not.toBe('Bola');
    const seen = new Set(Array.from({ length: 200 }, () => pickWord(l).word));
    expect(seen.size).toBeGreaterThan(5);
  });
});
