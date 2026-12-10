import { describe, expect, it } from 'vitest';
import { byChar, display, judgeSpeech, letterIndex, makeOptions, makeRounds, normalize, soundOf, spoken } from '../src/letters';
import { SYLLABLES, SYLLABLE_SETS, similarSyllables, soundKey, soundsLike } from '../src/syllables';
import { defaultSettings, parseSettings, playsSyllables } from '../src/settings';
import { hardestLetters, parseHistory } from '../src/history';

describe('sílabas', () => {
  it('são consoante(s) + vogal, sem repetições', () => {
    const chars = SYLLABLES.map((s) => s.char);
    expect(new Set(chars).size).toBe(chars.length);
    for (const c of chars) expect(c).toMatch(/^(?:[BCDFGJLMNPRSTVZ]|QU|GU|CH|NH|LH)[AEIOU]$/);
  });

  it('tem as famílias do 1.º ano completas (pa pe pi po pu…)', () => {
    for (const onset of ['P', 'T', 'L', 'D', 'M', 'V', 'N', 'R', 'B', 'J', 'F', 'S', 'Z', 'CH', 'NH', 'LH'])
      for (const v of 'AEIOU') expect(byChar(onset + v), onset + v).toBeDefined();
    for (const c of ['CA', 'CO', 'CU', 'CE', 'CI', 'GA', 'GO', 'GU', 'GE', 'GI', 'QUE', 'QUI', 'GUE', 'GUI']) expect(byChar(c), c).toBeDefined();
  });

  it('cada palavra de exemplo tem a sílaba e um emoji', () => {
    for (const s of SYLLABLES) {
      expect(s.words.length, s.char).toBeGreaterThanOrEqual(1);
      expect(new Set(s.words.map((x) => x.word)).size, `${s.char} repetidas`).toBe(s.words.length);
      for (const x of s.words) {
        expect(x.emoji, x.word).toMatch(/\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u);
        expect(normalize(x.word).replace(/ /g, ''), `${s.char} ${x.word}`).toContain(s.char.toLowerCase());
        expect(letterIndex(x.word, s.char), `${s.char} ${x.word}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('a sílaba pode estar no meio da palavra (nh e lh nunca a começam)', () => {
    expect(letterIndex('Pato', 'PA')).toBe(0);
    expect(letterIndex('Aranha', 'NHA')).toBe(3);
    expect(letterIndex('Águia', 'GUI')).toBe(1);
    expect(letterIndex('Bola', 'PA')).toBe(-1);
    expect(letterIndex('Fox', 'X')).toBe(2);
  });

  it('a voz lê as vogais abertas: pá, pé, pi, pó, pu', () => {
    expect(['PA', 'PE', 'PI', 'PO', 'PU'].map((c) => spoken(byChar(c)))).toEqual(['pá', 'pé', 'pi', 'pó', 'pu']);
    expect(spoken(byChar('CHA'))).toBe('chá');
    expect(spoken(byChar('QUE'))).toBe('qué');
  });

  it('mostra-se em maiúsculas, minúsculas ou com a primeira maiúscula', () => {
    expect(display('PA', 'upper')).toBe('PA');
    expect(display('PA', 'lower')).toBe('pa');
    expect(display('CHA', 'mixed')).toBe('Cha');
    expect(display('B', 'mixed')).toBe('Bb');
  });

  it('os conjuntos não se repetem e juntos dão todas', () => {
    const [first, next, special, all] = SYLLABLE_SETS.map((s) => s.chars);
    expect([...first, ...next, ...special].sort()).toEqual([...all].sort());
    expect(all).toHaveLength(SYLLABLES.length);
    expect(first).toContain('PA');
    expect(next).toContain('CA');
    expect(next).not.toContain('CE');
    expect(special).toContain('CE');
    expect(special).toContain('LHO');
  });
});

describe('dizer a sílaba', () => {
  it('quem repete o que a voz disse acerta', () => {
    for (const s of SYLLABLES) {
      expect(judgeSpeech([spoken(s)], s.char), s.char).toEqual({ kind: 'correct' });
      expect(judgeSpeech([s.char.toLowerCase() + '.'], s.char), s.char).toEqual({ kind: 'correct' });
    }
  });

  it('aceita outras grafias do reconhecedor', () => {
    expect(judgeSpeech(['Pá'], 'PA').kind).toBe('correct');
    expect(judgeSpeech(['é o pé'], 'PE').kind).toBe('correct');
    expect(judgeSpeech(['ka'], 'CA').kind).toBe('correct');
    expect(judgeSpeech(['xá'], 'CHA').kind).toBe('correct');
    expect(judgeSpeech(['ki'], 'QUI').kind).toBe('correct');
    expect(judgeSpeech(['bah', 'pá'], 'PA').kind).toBe('correct');
  });

  it('sílabas que soam igual valem o mesmo: "sé" acerta o CE', () => {
    expect(soundOf('CE')).toBe(soundOf('SE'));
    expect(judgeSpeech(['sé'], 'CE').kind).toBe('correct');
    expect(judgeSpeech(['cê'], 'SE').kind).toBe('correct');
    expect(judgeSpeech(['ji'], 'GI').kind).toBe('correct');
    expect(judgeSpeech(['gi'], 'JI').kind).toBe('correct');
  });

  it('nenhuma forma ouvida pertence a duas sílabas com sons diferentes', () => {
    const seen = new Map<string, string>();
    for (const s of SYLLABLES)
      for (const h of s.heard) {
        const other = seen.get(h);
        if (other) expect(soundOf(other), `"${h}" em ${s.char} e ${other}`).toBe(soundOf(s.char));
        seen.set(h, s.char);
        expect(normalize(h)).toBe(h);
      }
  });

  it('diz que sílaba ouviu quando erra, e ignora o resto', () => {
    expect(judgeSpeech(['tá'], 'PA')).toEqual({ kind: 'wrong', heard: 'TA' });
    expect(judgeSpeech(['pi'], 'PA')).toEqual({ kind: 'wrong', heard: 'PI' });
    expect(judgeSpeech(['banana'], 'BA').kind).toBe('unknown');
    // O nome de uma letra não é uma sílaba (e vice-versa).
    expect(judgeSpeech(['efe'], 'FA').kind).toBe('unknown');
    expect(judgeSpeech(['pá'], 'P').kind).toBe('unknown');
  });
});

describe('o reconhecedor escreve palavras, não sílabas', () => {
  const ok = (target: string, ...heard: string[]) => {
    for (const h of heard) expect(judgeSpeech([h], target), `${target} ← "${h}"`).toEqual({ kind: 'correct' });
  };

  it('quem lê "vô" acerta o VO, mesmo escrito "vou"', () => {
    ok('VO', 'vou', 'Vou.', 'vô', 'vó', 'voz', 'vós', 'voo', 'avó', 'avô', 'vovó', 'o vô', 'é o vou');
  });

  it('o que vem depois da vogal não conta', () => {
    ok('TA', 'tá', 'tal', 'tão');
    ok('TE', 'tem', 'ter', 'teu');
    ok('SO', 'só', 'sou', 'sol', 'som');
    ok('DO', 'dó', 'dou', 'dor', 'dói');
    ok('BO', 'bom', 'boa', 'boi');
    ok('DI', 'dia', 'diz');
    ok('MI', 'mim', 'mil');
    ok('RU', 'rua');
    ok('LU', 'lua', 'luz');
    ok('PA', 'paz', 'par', 'pai');
    ok('CHO', 'show', 'xô');
    ok('GA', 'gás');
    ok('JA', 'já');
  });

  it('uma sílaba solta soa ao fim de uma palavra aguda', () => {
    ok('TA', 'está');
    ok('TE', 'até');
    ok('LA', 'olá');
    ok('FE', 'café');
    ok('QUI', 'aqui');
    ok('CE', 'você');
    ok('ZE', 'José', 'Zé');
    ok('PA', 'papá', 'papa');
    ok('BE', 'bebé');
    ok('CHI', 'xixi');
    // Mas não ao fim de uma palavra com a força noutra sílaba, nem a uma palavra comprida.
    expect(judgeSpeech(['gata'], 'TA').kind).toBe('unknown');
    expect(judgeSpeech(['casa'], 'SA').kind).toBe('unknown');
    expect(judgeSpeech(['água'], 'GU').kind).toBe('unknown');
    expect(judgeSpeech(['pato'], 'PA').kind).toBe('unknown');
    expect(judgeSpeech(['abacate'], 'TE').kind).toBe('unknown');
  });

  it('nh e lh só aparecem no fim de palavras', () => {
    ok('NHA', 'nha', 'minha', 'linha');
    ok('NHO', 'ninho', 'sonho');
    ok('LHA', 'lha', 'ilha', 'olha', 'lia');
    ok('LHO', 'lho', 'olho', 'milho');
    ok('LHE', 'lhe', 'lhes');
    ok('LHU', 'olho');
  });

  it('letras e algarismos: "pê" vem escrito "P" e "dez" vem "10"', () => {
    ok('PE', 'P', 'p.');
    ok('TE', 'T');
    ok('DE', 'D', '10', 'dez');
    ok('CE', 'C');
    ok('SE', 'C', '6');
    ok('GE', 'G');
    ok('GUE', 'G');
    ok('QUE', 'Q');
    ok('GA', 'H', 'agá');
    ok('MI', '1000');
  });

  it('"do" lê-se [du] e "de" quase [di]: valem para as duas vogais', () => {
    ok('DU', 'do', 'Do.');
    ok('DO', 'do');
    ok('NU', 'no', 'nu', 'num');
    ok('DI', 'de');
    ok('DE', 'de', 'dê');
    ok('QUI', 'que');
    ok('PU', 'por');
    // Com acento já não há dúvida: é mesmo a outra sílaba.
    expect(judgeSpeech(['dó'], 'DU')).toEqual({ kind: 'wrong', heard: 'DO' });
    expect(judgeSpeech(['dê'], 'DI')).toEqual({ kind: 'wrong', heard: 'DE' });
    expect(judgeSpeech(['pó'], 'PU')).toEqual({ kind: 'wrong', heard: 'PO' });
  });

  it('um palavrão tapado ("c*") conta para o CU', () => {
    ok('CU', 'cu', 'c*');
    expect(judgeSpeech(['p***'], 'PU').kind).toBe('unknown');
  });

  it('outra consoante ou outra vogal continua a não contar', () => {
    expect(judgeSpeech(['vá'], 'VO')).toEqual({ kind: 'wrong', heard: 'VA' });
    expect(judgeSpeech(['vai'], 'VO').kind).toBe('unknown');
    expect(judgeSpeech(['bom'], 'VO').kind).toBe('unknown');
    expect(judgeSpeech(['dou'], 'TO').kind).toBe('unknown');
    expect(judgeSpeech(['sou'], 'ZO').kind).toBe('unknown');
    expect(judgeSpeech(['que'], 'CA')).toEqual({ kind: 'wrong', heard: 'QUE' });
    expect(judgeSpeech(['quem'], 'CA').kind).toBe('unknown');
    expect(judgeSpeech(['hoje vamos à praia e vou'], 'VO').kind).toBe('unknown');
    expect(soundsLike('', 'VO')).toBe(false);
  });

  it('basta uma alternativa soar bem, venha em que ordem vier', () => {
    expect(judgeSpeech(['bo', 'vou'], 'VO').kind).toBe('correct');
    expect(judgeSpeech(['vou', 'bo'], 'VO').kind).toBe('correct');
  });

  it('o som de cada sílaba bate com as que soam igual, e com as formas da tabela', () => {
    for (const a of SYLLABLES) {
      for (const b of SYLLABLES) expect(soundKey(a.char) === soundKey(b.char), `${a.char} ${b.char}`).toBe(soundOf(a.char) === soundOf(b.char));
      for (const h of [...a.heard, spoken(a)]) expect(soundsLike(h, a.char), `${a.char} ← "${h}"`).toBe(true);
    }
  });

  it('as letras não mudam: "vou" não é o V', () => {
    expect(judgeSpeech(['vou'], 'V').kind).toBe('unknown');
  });
});

describe('ouvir e escolher a sílaba', () => {
  it('dá 6 hipóteses diferentes, com a certa e sem duas que soem igual', () => {
    for (const set of SYLLABLE_SETS)
      for (const c of set.chars)
        for (const tricky of [false, true]) {
          const o = makeOptions(c, set.chars, 6, tricky);
          expect(o).toHaveLength(6);
          expect(o).toContain(c);
          expect(new Set(o.map(soundOf)).size, o.join(' ')).toBe(6);
          for (const x of o) expect(x.length).toBeGreaterThan(1);
        }
  });

  it('as parecidas têm a mesma consoante ou a mesma vogal', () => {
    expect(similarSyllables('PA')).toEqual(expect.arrayContaining(['PE', 'PI', 'PO', 'PU', 'BA', 'TA']));
    expect(similarSyllables('PA')).not.toContain('PA');
    expect(similarSyllables('PA')).not.toContain('TE');
  });

  it('as rondas usam só o conjunto escolhido', () => {
    const first = SYLLABLE_SETS[0].chars;
    const r = makeRounds(first, 20);
    for (let i = 1; i < r.length; i++) expect(r[i]).not.toBe(r[i - 1]);
    for (const c of r) expect(first).toContain(c);
  });
});

describe('opções e histórico com sílabas', () => {
  it('guarda a escolha, e só há sílabas em português', () => {
    expect(defaultSettings().content).toBe('letras');
    const s = parseSettings(JSON.stringify({ content: 'silabas', syllableSet: 2, lang: 'pt' }));
    expect(s.content).toBe('silabas');
    expect(s.syllableSet).toBe(2);
    expect(playsSyllables(s)).toBe(true);
    expect(playsSyllables({ ...s, lang: 'en' })).toBe(false);
    expect(parseSettings(JSON.stringify({ content: 'x', syllableSet: 99 })).syllableSet).toBe(0);
  });

  it('o histórico aceita sílabas e separa-as das letras', () => {
    const h = parseHistory(JSON.stringify([
      { at: 2, content: 'silabas', players: [{ letters: [{ c: 'PA', ok: false }, { c: 'CHA', ok: true }, { c: 'ABCD', ok: true }] }] },
      { at: 1, players: [{ letters: [{ c: 'B', ok: false }] }] },
    ]));
    expect(h[0].content).toBe('silabas');
    expect(h[0].players[0].letters).toEqual([{ c: 'PA', ok: false }, { c: 'CHA', ok: true }]);
    expect(h[1].content).toBe('letras');
    expect(hardestLetters(h).map((s) => s.c)).toEqual(['B']);
    expect(hardestLetters(h, 6, true).map((s) => s.c)).toEqual(['PA']);
  });
});
