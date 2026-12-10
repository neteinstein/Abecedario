import { describe, expect, it } from 'vitest';
import { hardestLetters, letterStats, parseHistory, type Session } from '../src/history';

const session = (at: number, letters: [string, boolean][]): Session => ({
  at,
  mode: 'ouvir',
  lang: 'pt',
  content: 'letras',
  letterSet: 3,
  players: [{ avatar: 0, color: 0, score: 10, letters: letters.map(([c, ok]) => ({ c, ok })) }],
});

describe('histórico', () => {
  it('lê o que foi guardado, mais recente primeiro', () => {
    const raw = JSON.stringify([session(1, [['A', true]]), session(5, [['B', false]])]);
    const h = parseHistory(raw);
    expect(h.map((s) => s.at)).toEqual([5, 1]);
    expect(h[0].players[0].letters).toEqual([{ c: 'B', ok: false }]);
  });

  it('ignora lixo sem rebentar', () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory('{')).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
    const h = parseHistory(JSON.stringify([{ at: 1, players: [{ letters: [{ c: 'b', ok: 1 }, { c: 'C', ok: true }] }] }, 7, null]));
    expect(h).toHaveLength(1);
    expect(h[0].players[0].letters).toEqual([{ c: 'C', ok: true }]);
  });

  it('conta certas e falhadas por letra e aponta as mais difíceis', () => {
    const h = [session(1, [['A', true], ['B', false], ['B', true]]), session(2, [['C', false], ['A', true]])];
    expect(letterStats(h)).toEqual([
      { c: 'A', ok: 2, miss: 0 },
      { c: 'B', ok: 1, miss: 1 },
      { c: 'C', ok: 0, miss: 1 },
    ]);
    expect(hardestLetters(h).map((s) => s.c)).toEqual(['C', 'B']);
  });
});
