/**
 * O abecedário português (26 letras, com K, W e Y desde o Acordo Ortográfico de 1990),
 * o nome de cada letra em português de Portugal, uma palavra de exemplo e as formas
 * como o reconhecedor de voz costuma escrever o que a criança disse.
 */

export interface Letter {
  /** A letra em maiúscula. */
  char: string;
  /** Nome da letra como se lê em Portugal (é o texto enviado à voz do telemóvel). */
  name: string;
  /** Palavra de exemplo e o respetivo emoji. */
  word: string;
  emoji: string;
  /** O que o reconhecedor de voz pode escrever quando se diz esta letra (já normalizado). */
  heard: string[];
}

export const LETTERS: Letter[] = [
  { char: 'A', name: 'á', word: 'Abelha', emoji: '🐝', heard: ['a', 'ah', 'ha', 'aa'] },
  { char: 'B', name: 'bê', word: 'Bola', emoji: '⚽', heard: ['b', 'be', 'bem', 'bebe', 'beh'] },
  { char: 'C', name: 'cê', word: 'Cão', emoji: '🐶', heard: ['c', 'ce', 'se', 'sei', 'seh', 'cee'] },
  { char: 'D', name: 'dê', word: 'Dado', emoji: '🎲', heard: ['d', 'de', 'dei', 'deh'] },
  { char: 'E', name: 'é', word: 'Elefante', emoji: '🐘', heard: ['e', 'eh', 'he', 'ei'] },
  { char: 'F', name: 'efe', word: 'Foca', emoji: '🦭', heard: ['f', 'efe', 'ef', 'efi', 'e fe', 'fe'] },
  { char: 'G', name: 'guê', word: 'Gato', emoji: '🐱', heard: ['g', 'gue', 'ge', 'je', 'gay', 'guei'] },
  { char: 'H', name: 'agá', word: 'Hipopótamo', emoji: '🦛', heard: ['h', 'aga', 'a ga', 'haga', 'ah ga', 'agar'] },
  { char: 'I', name: 'i', word: 'Ilha', emoji: '🏝️', heard: ['i', 'ih', 'hi', 'ii'] },
  { char: 'J', name: 'jota', word: 'Joaninha', emoji: '🐞', heard: ['j', 'jota', 'iota', 'yota', 'jotta', 'chota'] },
  { char: 'K', name: 'capa', word: 'Kiwi', emoji: '🥝', heard: ['k', 'capa', 'kapa', 'ka', 'ca', 'kappa', 'cappa'] },
  { char: 'L', name: 'ele', word: 'Leão', emoji: '🦁', heard: ['l', 'ele', 'el', 'elle', 'eles', 'elo'] },
  { char: 'M', name: 'eme', word: 'Maçã', emoji: '🍎', heard: ['m', 'eme', 'em', 'emme', 'emi'] },
  { char: 'N', name: 'ene', word: 'Nuvem', emoji: '☁️', heard: ['n', 'ene', 'en', 'enne', 'eni'] },
  { char: 'O', name: 'ó', word: 'Ovo', emoji: '🥚', heard: ['o', 'oh', 'ho', 'oo'] },
  { char: 'P', name: 'pê', word: 'Peixe', emoji: '🐟', heard: ['p', 'pe', 'pei', 'peh'] },
  { char: 'Q', name: 'quê', word: 'Queijo', emoji: '🧀', heard: ['q', 'que', 'ke', 'quei', 'kei', 'quem'] },
  { char: 'R', name: 'erre', word: 'Rato', emoji: '🐭', heard: ['r', 'erre', 'ere', 'err', 'er', 'erri', 'herre'] },
  { char: 'S', name: 'esse', word: 'Sol', emoji: '☀️', heard: ['s', 'esse', 'ess', 'es', 'essa', 'essi', 'esses'] },
  { char: 'T', name: 'tê', word: 'Tartaruga', emoji: '🐢', heard: ['t', 'te', 'tei', 'teh', 'tem'] },
  { char: 'U', name: 'u', word: 'Uva', emoji: '🍇', heard: ['u', 'uh', 'hu', 'uu'] },
  { char: 'V', name: 'vê', word: 'Vaca', emoji: '🐮', heard: ['v', 've', 'ver', 'vem', 'vei', 'veh'] },
  { char: 'W', name: 'dâblio', word: 'Waffle', emoji: '🧇', heard: ['w', 'dablio', 'dabliu', 'dabliou', 'duplo ve', 'double u', 'dablhiu'] },
  { char: 'X', name: 'xis', word: 'Xadrez', emoji: '♟️', heard: ['x', 'xis', 'chis', 'shis', 'chiz', 'xiz', 'cheese', 'chiss'] },
  { char: 'Y', name: 'ípsilon', word: 'Ioiô', emoji: '🪀', heard: ['y', 'ipsilon', 'ipsilone', 'ipslon', 'ipsilom', 'i grego', 'upsilon'] },
  { char: 'Z', name: 'zê', word: 'Zebra', emoji: '🦓', heard: ['z', 'ze', 'zei', 'zeh', 'zed'] },
];

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export const byChar = (c: string): Letter => LETTERS.find((l) => l.char === c.toUpperCase())!;

/** Conjuntos de letras para escolher no menu (para os mais pequenos começarem só pelas vogais). */
export const LETTER_SETS = [
  { id: 'vogais', emoji: '🐣', label: 'Vogais', hint: 'A E I O U', chars: LETTERS.filter((l) => VOWELS.has(l.char)).map((l) => l.char) },
  { id: 'a-m', emoji: '🙂', label: 'A até M', hint: 'A B C … M', chars: LETTERS.slice(0, 13).map((l) => l.char) },
  { id: 'n-z', emoji: '😎', label: 'N até Z', hint: 'N O P … Z', chars: LETTERS.slice(13).map((l) => l.char) },
  { id: 'todas', emoji: '🔥', label: 'Todas', hint: 'A até Z', chars: LETTERS.map((l) => l.char) },
] as const;

/** Minúsculas, sem acentos nem pontuação, espaços simples. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Letras cujo nome aparece no texto. Só olha para frases curtas (até 3 palavras): uma
 * criança a dizer uma letra não faz discursos, e assim conversa de fundo não conta.
 * A letra da última palavra vem primeiro ("é o bê" → B antes de E e O).
 */
export function lettersIn(transcript: string): string[] {
  const t = normalize(transcript);
  if (!t) return [];
  const words = t.split(' ');
  if (words.length > 3) return [];
  // Para cada letra: onde acaba a sua última ocorrência e o tamanho do que coincidiu
  // ("duplo vê" é W, não V: em empate ganha a coincidência mais comprida).
  const found: { char: string; end: number; len: number }[] = [];
  const padded = ` ${t} `;
  for (const l of LETTERS) {
    let best = { end: -1, len: 0 };
    for (const alias of l.heard) {
      const i = padded.lastIndexOf(` ${alias} `);
      if (i < 0) continue;
      const end = i + alias.length;
      if (end > best.end || (end === best.end && alias.length > best.len)) best = { end, len: alias.length };
    }
    if (best.end >= 0) found.push({ char: l.char, ...best });
  }
  return found.sort((a, b) => b.end - a.end || b.len - a.len).map((f) => f.char);
}

export type SpeechVerdict = { kind: 'correct' } | { kind: 'wrong'; heard: string } | { kind: 'unknown'; text: string };

/**
 * Decide se a criança disse a letra pedida. Recebe todas as alternativas do reconhecedor:
 * basta uma delas acabar no nome da letra certa.
 */
export function judgeSpeech(alternatives: string[], target: string): SpeechVerdict {
  const T = target.toUpperCase();
  let firstOther: string | null = null;
  for (const alt of alternatives) {
    const found = lettersIn(alt);
    if (found[0] === T) return { kind: 'correct' };
    if (!firstOther && found.length) firstOther = found[0];
  }
  if (firstOther) return { kind: 'wrong', heard: firstOther };
  return { kind: 'unknown', text: alternatives[0] ?? '' };
}

/** Baralha uma cópia (Fisher–Yates). */
export function shuffle<T>(arr: readonly T[], rnd: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Sequência de letras para uma partida: percorre o conjunto baralhado (sem repetir até
 * esgotar) e nunca põe a mesma letra duas vezes seguidas.
 */
export function makeRounds(chars: readonly string[], count: number, rnd: () => number = Math.random): string[] {
  const out: string[] = [];
  while (out.length < count) {
    let bag = shuffle(chars, rnd);
    if (bag.length > 1 && bag[0] === out[out.length - 1]) bag = [...bag.slice(1), bag[0]];
    out.push(...bag);
  }
  return out.slice(0, count);
}

/** Letras parecidas que vale a pena mostrar juntas (confundem-se a ouvir ou a ver). */
const LOOKALIKES: Record<string, string> = {
  B: 'DPVE', D: 'BPTG', P: 'BDTQ', Q: 'OGPC', V: 'BWUY', W: 'VMU', M: 'NWE', N: 'MUH',
  C: 'GSOE', G: 'CQJ', S: 'CZX', Z: 'SXN', E: 'FIB', F: 'ESTP', I: 'JLY', J: 'GIL',
  O: 'QCU', U: 'VON', T: 'DPF', K: 'QCX', X: 'SKZ', Y: 'IVJ', R: 'PBA', L: 'IEJ', H: 'NAK', A: 'HER',
};

/**
 * As 6 hipóteses para "ouve e escolhe": a letra certa, algumas parecidas e o resto ao acaso.
 * As parecidas só entram ao fim de algumas rondas (`tricky`), para não frustrar no início.
 */
export function makeOptions(target: string, pool: readonly string[], n = 6, tricky = false, rnd: () => number = Math.random): string[] {
  const T = target.toUpperCase();
  const picked = new Set<string>([T]);
  if (tricky) {
    for (const c of shuffle((LOOKALIKES[T] ?? '').split(''), rnd)) {
      if (picked.size >= Math.ceil(n / 2)) break;
      picked.add(c);
    }
  }
  // Primeiro letras do conjunto em jogo, depois do alfabeto todo (as vogais só têm 5).
  for (const source of [pool, LETTERS.map((l) => l.char)]) {
    for (const c of shuffle(source, rnd)) {
      if (picked.size >= n) break;
      picked.add(c);
    }
  }
  return shuffle([...picked], rnd);
}

export type LetterCase = 'upper' | 'lower' | 'mixed';

/** Mostra a letra em maiúscula, minúscula ou as duas ("Bb"). */
export function display(c: string, mode: LetterCase): string {
  if (mode === 'upper') return c.toUpperCase();
  if (mode === 'lower') return c.toLowerCase();
  return c.toUpperCase() + c.toLowerCase();
}
