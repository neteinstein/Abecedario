/**
 * O abecedário (26 letras; em português com K, W e Y desde o Acordo Ortográfico de 1990),
 * o nome de cada letra em português de Portugal, inglês e francês, uma palavra de exemplo
 * e as formas como o reconhecedor de voz costuma escrever o que a criança disse.
 */

export type Lang = 'pt' | 'en' | 'fr';

export interface Letter {
  /** A letra em maiúscula. */
  char: string;
  /** Nome da letra como se escreve (é o que aparece no ecrã). */
  name: string;
  /**
   * Como a voz do telemóvel a deve dizer, quando o nome escrito sai mal lido
   * (ex.: "ele" lê-se como o pronome, por isso dizemos "élê"; "á" sozinho lê-se
   * "a com acento agudo", por isso dizemos "áh"). Sem isto, a voz diz o `name`.
   */
  say?: string;
  /** Palavra de exemplo e o respetivo emoji. */
  word: string;
  emoji: string;
  /** O que o reconhecedor de voz pode escrever quando se diz esta letra (já normalizado). */
  heard: string[];
}

const PT: Letter[] = [
  { char: 'A', name: 'á', say: 'áh', word: 'Abelha', emoji: '🐝', heard: ['a', 'ah', 'ha', 'aa'] },
  { char: 'B', name: 'bê', word: 'Bola', emoji: '⚽', heard: ['b', 'be', 'bem', 'bebe', 'beh'] },
  { char: 'C', name: 'cê', word: 'Cão', emoji: '🐶', heard: ['c', 'ce', 'se', 'sei', 'seh', 'cee'] },
  { char: 'D', name: 'dê', word: 'Dado', emoji: '🎲', heard: ['d', 'de', 'dei', 'deh'] },
  { char: 'E', name: 'é', say: 'éh', word: 'Elefante', emoji: '🐘', heard: ['e', 'eh', 'he', 'ei'] },
  { char: 'F', name: 'efe', word: 'Foca', emoji: '🦭', heard: ['f', 'efe', 'ef', 'efi', 'e fe', 'fe'] },
  { char: 'G', name: 'guê', say: 'gué', word: 'Gato', emoji: '🐱', heard: ['g', 'gue', 'ge', 'je', 'gay', 'guei', 'jei'] },
  { char: 'H', name: 'agá', word: 'Hipopótamo', emoji: '🦛', heard: ['h', 'aga', 'a ga', 'haga', 'ah ga', 'agar'] },
  { char: 'I', name: 'i', word: 'Ilha', emoji: '🏝️', heard: ['i', 'ih', 'hi', 'ii'] },
  { char: 'J', name: 'jota', word: 'Joaninha', emoji: '🐞', heard: ['j', 'jota', 'iota', 'yota', 'jotta', 'chota'] },
  { char: 'K', name: 'capa', word: 'Kiwi', emoji: '🥝', heard: ['k', 'capa', 'kapa', 'ka', 'ca', 'kappa', 'cappa'] },
  { char: 'L', name: 'ele', say: 'élê', word: 'Leão', emoji: '🦁', heard: ['l', 'ele', 'el', 'elle', 'eles', 'elo', 'le', 'lei'] },
  { char: 'M', name: 'eme', say: 'éme', word: 'Maçã', emoji: '🍎', heard: ['m', 'eme', 'em', 'emme', 'emi', 'me', 'mei'] },
  { char: 'N', name: 'ene', say: 'éne', word: 'Nuvem', emoji: '☁️', heard: ['n', 'ene', 'en', 'enne', 'eni'] },
  { char: 'O', name: 'ó', say: 'óh', word: 'Ovo', emoji: '🥚', heard: ['o', 'oh', 'ho', 'oo'] },
  { char: 'P', name: 'pê', word: 'Peixe', emoji: '🐟', heard: ['p', 'pe', 'pei', 'peh'] },
  { char: 'Q', name: 'quê', word: 'Queijo', emoji: '🧀', heard: ['q', 'que', 'ke', 'quei', 'kei', 'quem'] },
  { char: 'R', name: 'erre', word: 'Rato', emoji: '🐭', heard: ['r', 'erre', 'ere', 'err', 'er', 'erri', 'herre'] },
  { char: 'S', name: 'esse', word: 'Sol', emoji: '☀️', heard: ['s', 'esse', 'ess', 'es', 'essa', 'essi', 'esses'] },
  { char: 'T', name: 'tê', word: 'Tartaruga', emoji: '🐢', heard: ['t', 'te', 'tei', 'teh', 'tem'] },
  { char: 'U', name: 'u', word: 'Uva', emoji: '🍇', heard: ['u', 'uh', 'hu', 'uu'] },
  { char: 'V', name: 'vê', word: 'Vaca', emoji: '🐮', heard: ['v', 've', 'ver', 'vem', 'vei', 'veh'] },
  { char: 'W', name: 'dâblio', word: 'Waffle', emoji: '🧇', heard: ['w', 'dablio', 'dabliu', 'dabliou', 'duplo ve', 'double u', 'dablhiu'] },
  { char: 'X', name: 'xis', word: 'Xadrez', emoji: '♟️', heard: ['x', 'xis', 'chis', 'shis', 'chiz', 'xiz', 'cheese', 'chiss'] },
  { char: 'Y', name: 'ípsilon', word: 'Yoga', emoji: '🧘', heard: ['y', 'ipsilon', 'ipsilone', 'ipslon', 'ipsilom', 'i grego', 'upsilon'] },
  { char: 'Z', name: 'zê', word: 'Zebra', emoji: '🦓', heard: ['z', 'ze', 'zei', 'zeh', 'zed'] },
];

const EN: Letter[] = [
  { char: 'A', name: 'A', word: 'Apple', emoji: '🍎', heard: ['a', 'ay', 'hey', 'eh', 'aye aye'] },
  { char: 'B', name: 'B', word: 'Ball', emoji: '⚽', heard: ['b', 'be', 'bee', 'bea'] },
  { char: 'C', name: 'C', word: 'Cat', emoji: '🐱', heard: ['c', 'see', 'sea', 'si', 'cee'] },
  { char: 'D', name: 'D', word: 'Dog', emoji: '🐶', heard: ['d', 'dee', 'di'] },
  { char: 'E', name: 'E', word: 'Elephant', emoji: '🐘', heard: ['e', 'ee', 'ea'] },
  { char: 'F', name: 'F', word: 'Fish', emoji: '🐟', heard: ['f', 'ef', 'eff', 'efe'] },
  { char: 'G', name: 'G', word: 'Giraffe', emoji: '🦒', heard: ['g', 'gee', 'ji', 'jee'] },
  { char: 'H', name: 'H', word: 'House', emoji: '🏠', heard: ['h', 'aitch', 'age', 'haitch', 'eight'] },
  { char: 'I', name: 'I', word: 'Ice cream', emoji: '🍦', heard: ['i', 'eye', 'aye', 'ai'] },
  { char: 'J', name: 'J', word: 'Juice', emoji: '🧃', heard: ['j', 'jay', 'jey'] },
  { char: 'K', name: 'K', word: 'Kite', emoji: '🪁', heard: ['k', 'kay', 'okay', 'ok', 'kei'] },
  { char: 'L', name: 'L', word: 'Lion', emoji: '🦁', heard: ['l', 'el', 'elle', 'ell', 'hell'] },
  { char: 'M', name: 'M', word: 'Moon', emoji: '🌙', heard: ['m', 'em', 'emm', 'um'] },
  { char: 'N', name: 'N', word: 'Nest', emoji: '🪺', heard: ['n', 'en', 'enn'] },
  { char: 'O', name: 'O', word: 'Orange', emoji: '🍊', heard: ['o', 'oh', 'owe', 'ow'] },
  { char: 'P', name: 'P', word: 'Penguin', emoji: '🐧', heard: ['p', 'pee', 'pea', 'pe'] },
  { char: 'Q', name: 'Q', word: 'Queen', emoji: '👑', heard: ['q', 'queue', 'cue', 'kew', 'kyu'] },
  { char: 'R', name: 'R', word: 'Rabbit', emoji: '🐰', heard: ['r', 'are', 'ar', 'our'] },
  { char: 'S', name: 'S', word: 'Sun', emoji: '☀️', heard: ['s', 'ess', 'es', 'as'] },
  { char: 'T', name: 'T', word: 'Tiger', emoji: '🐯', heard: ['t', 'tea', 'tee', 'ti'] },
  { char: 'U', name: 'U', word: 'Umbrella', emoji: '☂️', heard: ['u', 'you', 'yu', 'ewe'] },
  { char: 'V', name: 'V', word: 'Violin', emoji: '🎻', heard: ['v', 'vee', 've', 'vi'] },
  { char: 'W', name: 'W', word: 'Whale', emoji: '🐳', heard: ['w', 'double u', 'double you', 'dubya', 'double'] },
  { char: 'X', name: 'X', word: 'Xylophone', emoji: '🎶', heard: ['x', 'ex', 'ecks', 'eggs'] },
  { char: 'Y', name: 'Y', word: 'Yo-yo', emoji: '🪀', heard: ['y', 'why', 'wye', 'wai'] },
  { char: 'Z', name: 'Z', word: 'Zebra', emoji: '🦓', heard: ['z', 'zed', 'zee', 'zad'] },
];

const FR: Letter[] = [
  { char: 'A', name: 'a', word: 'Abeille', emoji: '🐝', heard: ['a', 'ah', 'ha'] },
  { char: 'B', name: 'bé', word: 'Ballon', emoji: '🎈', heard: ['b', 'be', 'bebe', 'bey'] },
  { char: 'C', name: 'cé', word: 'Chat', emoji: '🐱', heard: ['c', 'ce', 'se', 'ces', 'c est', 'ses'] },
  { char: 'D', name: 'dé', word: 'Dauphin', emoji: '🐬', heard: ['d', 'de', 'des', 'dey'] },
  { char: 'E', name: 'e', word: 'Éléphant', emoji: '🐘', heard: ['e', 'euh', 'eux', 'oeuf'] },
  { char: 'F', name: 'effe', word: 'Fraise', emoji: '🍓', heard: ['f', 'effe', 'ef', 'eff'] },
  { char: 'G', name: 'gé', word: 'Girafe', emoji: '🦒', heard: ['g', 'ge', 'j ai', 'jai', 'geai'] },
  { char: 'H', name: 'ache', word: 'Hibou', emoji: '🦉', heard: ['h', 'ache', 'hache', 'hash', 'ash'] },
  { char: 'I', name: 'i', word: 'Île', emoji: '🏝️', heard: ['i', 'y a', 'hi', 'ii'] },
  { char: 'J', name: 'ji', word: 'Jus', emoji: '🧃', heard: ['j', 'ji', 'gi', 'gy', 'jee'] },
  { char: 'K', name: 'ka', word: 'Koala', emoji: '🐨', heard: ['k', 'ka', 'ca', 'cas', 'kas'] },
  { char: 'L', name: 'elle', word: 'Lion', emoji: '🦁', heard: ['l', 'elle', 'el', 'aile', 'ailes', 'elles'] },
  { char: 'M', name: 'emme', word: 'Maison', emoji: '🏠', heard: ['m', 'emme', 'aime', 'em', 'hem'] },
  { char: 'N', name: 'enne', word: 'Nuage', emoji: '☁️', heard: ['n', 'enne', 'haine', 'en', 'aine'] },
  { char: 'O', name: 'o', word: 'Oiseau', emoji: '🐦', heard: ['o', 'oh', 'eau', 'au', 'ho'] },
  { char: 'P', name: 'pé', word: 'Poisson', emoji: '🐟', heard: ['p', 'pe', 'pai', 'paix', 'pet'] },
  { char: 'Q', name: 'ku', word: 'Quille', emoji: '🎳', heard: ['q', 'ku', 'qu', 'cu', 'queue'] },
  { char: 'R', name: 'erre', word: 'Robot', emoji: '🤖', heard: ['r', 'erre', 'air', 'ere', 'aire', 'hair'] },
  { char: 'S', name: 'esse', word: 'Soleil', emoji: '☀️', heard: ['s', 'esse', 'es', 'est', 'ess'] },
  { char: 'T', name: 'té', word: 'Tortue', emoji: '🐢', heard: ['t', 'te', 'the', 'tes', 'tet'] },
  { char: 'U', name: 'u', word: 'Usine', emoji: '🏭', heard: ['u', 'hu', 'hue', 'eu'] },
  { char: 'V', name: 'vé', word: 'Vache', emoji: '🐮', heard: ['v', 've', 'vais', 'vay'] },
  { char: 'W', name: 'double vé', word: 'Wagon', emoji: '🚃', heard: ['w', 'double ve', 'double v', 'doubleve', 'double'] },
  { char: 'X', name: 'ixe', word: 'Xylophone', emoji: '🎶', heard: ['x', 'ixe', 'ix', 'ics', 'iks'] },
  { char: 'Y', name: 'i grec', word: 'Yaourt', emoji: '🥛', heard: ['y', 'i grec', 'igrec', 'y grec', 'grec'] },
  { char: 'Z', name: 'zède', word: 'Zèbre', emoji: '🦓', heard: ['z', 'zede', 'zed', 'zaid', 'zedd'] },
];

export const ALPHABETS: Record<Lang, Letter[]> = { pt: PT, en: EN, fr: FR };

/** O abecedário da língua em uso (muda com `setAlphabet`). */
export let LETTERS: Letter[] = PT;

export function setAlphabet(lang: Lang): void {
  LETTERS = ALPHABETS[lang];
}

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export const byChar = (c: string): Letter => LETTERS.find((l) => l.char === c.toUpperCase())!;

/** O nome da letra tal como é enviado à voz (pode diferir do que se escreve no ecrã). */
export const spoken = (l: Letter): string => l.say ?? l.name;

/** Conjuntos de letras para escolher no menu (para os mais pequenos começarem só pelas vogais). */
const AZ = PT.map((l) => l.char);
export const LETTER_SETS = [
  { id: 'vowels', emoji: '🐣', hint: 'A E I O U', chars: AZ.filter((c) => VOWELS.has(c)) },
  { id: 'a-m', emoji: '🙂', hint: 'A B C … M', chars: AZ.slice(0, 13) },
  { id: 'n-z', emoji: '😎', hint: 'N O P … Z', chars: AZ.slice(13) },
  { id: 'all', emoji: '🔥', hint: 'A – Z', chars: AZ },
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

/**
 * Em Portugal as palavras "e" e "o", sem acento, leem-se [i] e [u] ("pão e água", "o gato").
 * Por isso o reconhecedor escreve muitas vezes "e" quando a criança diz I, e "o" quando diz U.
 * Só "é" e "ó", com acento, são mesmo o E e o O.
 */
const PT_UNACCENTED: Record<string, string> = { I: 'e', U: 'o' };

/** Pediu-se o I (ou o U) e a frase curta acaba em "e" (ou "o") escrito sem acento? */
function saidUnaccented(transcript: string, target: string): boolean {
  const bare = LETTERS === PT ? PT_UNACCENTED[target] : undefined;
  if (!bare) return false;
  const words = transcript.normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return words.length > 0 && words.length <= 3 && words[words.length - 1] === bare;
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
    if (found[0] === T || saidUnaccented(alt, T)) return { kind: 'correct' };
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
