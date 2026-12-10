/**
 * As sílabas com que se aprende a ler no 1.º ano em Portugal: consoante + vogal, pela ordem
 * em que as consoantes costumam ser ensinadas (p, t, l, d, m, v, c, n, r, b, g, j, f, s, z),
 * e depois os casos especiais (ce/ci, ge/gi, que/qui, gue/gui) e os dígrafos ch, nh e lh.
 *
 * Cada sílaba tem a mesma forma de uma letra (`Letter`), com `char` de 2 ou 3 letras ("PA",
 * "CHA"), por isso o jogo trata-as da mesma maneira: ouve e escolhe, ou diz a sílaba.
 * Só existem em português.
 */
import type { Example, Letter } from './letters';

/** Como a voz lê cada vogal numa sílaba solta: "pa pe pi po pu" lê-se "pá, pé, pi, pó, pu". */
const OPEN: Record<string, string> = { A: 'á', E: 'é', I: 'i', O: 'ó', U: 'u' };

/** Sílabas que soam igual a outra (escreve-se CE, ouve-se "sé"): valem como a mesma resposta. */
const SAME_SOUND: Record<string, string> = { CE: 'SE', CI: 'SI', GE: 'JE', GI: 'JI' };

/** Outras formas como o reconhecedor de voz pode escrever o início da sílaba. */
function spellings(onset: string, vowel: string): string[] {
  const v = vowel.toLowerCase();
  const front = v === 'e' || v === 'i';
  switch (onset) {
    case 'C': return front ? [`s${v}`] : [`k${v}`];
    case 'G': return front ? [`j${v}`] : [];
    case 'QU': return [`k${v}`];
    case 'GU': return [`gh${v}`];
    case 'CH': return [`x${v}`, `sh${v}`];
    default: return [];
  }
}

/** "Pato 🦆|Pavão 🦚" → lista de exemplos (o emoji é o que vem depois do último espaço). */
function w(list: string): Example[] {
  return list.split('|').map((item) => {
    const cut = item.trim().lastIndexOf(' ');
    return { word: item.slice(0, cut).trim(), emoji: item.slice(cut + 1).trim() };
  });
}

function syllable(char: string, list: string): Letter {
  const onset = char.slice(0, -1);
  const vowel = char.slice(-1);
  const say = onset.toLowerCase() + OPEN[vowel];
  const base = char.toLowerCase();
  const words = w(list);
  return {
    char,
    name: say,
    say,
    sound: SAME_SOUND[char],
    words,
    word: words[0].word,
    emoji: words[0].emoji,
    heard: [base, `${base}h`, ...spellings(onset, vowel)],
  };
}

/**
 * As palavras de exemplo têm a sílaba tal como se escreve, de preferência no início
 * (PA de Pato); nh e lh nunca começam palavras, por isso aparecem no meio (NHA de Aranha).
 */
const DATA: [string, string][] = [
  // ---- as primeiras consoantes
  ['PA', 'Pato 🦆|Palhaço 🤡|Papagaio 🦜|Pavão 🦚'],
  ['PE', 'Pera 🍐|Pé 🦶|Pena 🪶|Pepino 🥒|Pedra 🪨'],
  ['PI', 'Pizza 🍕|Piano 🎹|Pipoca 🍿|Pirata 🏴‍☠️|Pilha 🔋'],
  ['PO', 'Polícia 👮|Pónei 🐴|Pote 🍯'],
  ['PU', 'Puma 🐆|Pudim 🍮'],
  ['TA', 'Taça 🏆|Táxi 🚕|Tacho 🍲'],
  ['TE', 'Telefone ☎️|Tesoura ✂️|Televisão 📺|Teclado ⌨️'],
  ['TI', 'Tigre 🐯|Tijolo 🧱|Tiara 👑'],
  ['TO', 'Tomate 🍅|Toca 🕳️|Topo 🔝'],
  ['TU', 'Tubarão 🦈|Tulipa 🌷|Túnel 🚇'],
  ['LA', 'Laranja 🍊|Lagarto 🦎|Lagosta 🦞|Lápis ✏️|Lago 🏞️'],
  ['LE', 'Leão 🦁|Lego 🧱|Letra 🔤'],
  ['LI', 'Limão 🍋|Livro 📖|Lixo 🗑️'],
  ['LO', 'Lobo 🐺|Loja 🏪|Locomotiva 🚂'],
  ['LU', 'Lua 🌙|Luva 🧤|Lupa 🔍|Lula 🦑'],
  ['DA', 'Dado 🎲|Dama 💃|Data 📅'],
  ['DE', 'Dedo ☝️|Detetive 🕵️|Deserto 🏜️'],
  ['DI', 'Dinossauro 🦕|Diamante 💎|Dia ☀️|Dinheiro 💰'],
  ['DO', 'Doce 🍬|Donut 🍩'],
  ['DU', 'Duche 🚿|Duende 🧝|Duas ✌️'],
  ['MA', 'Maçã 🍎|Macaco 🐒|Mala 🧳|Mapa 🗺️|Mago 🧙'],
  ['ME', 'Melão 🍈|Melancia 🍉|Medalha 🏅|Menino 👦'],
  ['MI', 'Milho 🌽|Microfone 🎤|Minhoca 🪱'],
  ['MO', 'Mota 🏍️|Mochila 🎒|Morango 🍓|Moeda 🪙'],
  ['MU', 'Museu 🏛️|Música 🎵|Muro 🧱'],
  ['VA', 'Vaca 🐮|Vassoura 🧹|Vaso 🏺|Varinha 🪄'],
  ['VE', 'Vela 🕯️|Veado 🦌|Veleiro ⛵'],
  ['VI', 'Viola 🎸|Violino 🎻|Vila 🏘️'],
  ['VO', 'Voleibol 🏐|Vovó 👵|Voo ✈️'],
  ['VU', 'Vuvuzela 📯'],
  // ---- as seguintes (o C e o G só com a, o, u: ce/ci e ge/gi são casos especiais)
  ['CA', 'Casa 🏠|Cavalo 🐴|Camelo 🐫|Cama 🛏️|Caracol 🐌|Café ☕'],
  ['CO', 'Coelho 🐰|Coração ❤️|Cogumelo 🍄|Copo 🥛|Coruja 🦉|Coroa 👑|Cobra 🐍'],
  ['CU', 'Cubo 🧊|Cuco 🐦'],
  ['NA', 'Nariz 👃|Navio 🚢|Nadador 🏊|Natal 🎄|Nave 🛸'],
  ['NE', 'Neve ❄️|Nenúfar 🪷|Nevoeiro 🌫️'],
  ['NI', 'Ninho 🪺|Menina 👧|Animal 🐾'],
  ['NO', 'Nove 9️⃣|Novelo 🧶|Nota 🎵'],
  ['NU', 'Nuvem ☁️|Número 🔢'],
  ['RA', 'Rato 🐭|Raposa 🦊|Ramo 💐|Raquete 🎾|Rainha 👸'],
  ['RE', 'Relógio ⌚|Rede 🥅|Régua 📏|Rebuçado 🍬|Remo 🚣'],
  ['RI', 'Rinoceronte 🦏|Rio 🏞️|Riso 😄'],
  ['RO', 'Rosa 🌹|Robô 🤖|Roda 🛞|Rolo 🧻'],
  ['RU', 'Rua 🛣️|Rubi 💎|Rugido 🦁'],
  ['BA', 'Banana 🍌|Baleia 🐋|Balão 🎈|Batata 🥔'],
  ['BE', 'Bebé 👶|Besouro 🪲|Bebida 🥤'],
  ['BI', 'Bicicleta 🚲|Bife 🥩|Bigode 🥸|Bilhete 🎫'],
  ['BO', 'Bola ⚽|Bolo 🎂|Boneca 🪆|Bota 🥾|Bolacha 🍪|Boné 🧢'],
  ['BU', 'Búzio 🐚|Buraco 🕳️|Buzina 📯|Bule 🫖'],
  ['GA', 'Gato 🐱|Galinha 🐔|Galo 🐓|Gafanhoto 🦗|Gaveta 🗄️'],
  ['GO', 'Gorila 🦍|Golo 🥅|Gota 💧'],
  ['GU', 'Guloseima 🍭|Canguru 🦘|Agulha 🪡'],
  ['JA', 'Janela 🪟|Jacaré 🐊|Javali 🐗|Jarra 🏺'],
  ['JE', 'Berinjela 🍆|Objeto 📦|Hoje 📅'],
  ['JI', 'Jipe 🚙|Jiboia 🐍'],
  ['JO', 'Joaninha 🐞|Joelho 🦵|Jogo 🎮|Jóquei 🏇'],
  ['JU', 'Judo 🥋|Juba 🦁|Juiz 🧑‍⚖️'],
  ['FA', 'Fada 🧚|Faca 🔪|Fato 🤵|Fábrica 🏭|Família 👨‍👩‍👧'],
  ['FE', 'Feliz 😀|Febre 🤒|Ferida 🩹|Café ☕'],
  ['FI', 'Fita 🎀|Fio 🧵'],
  ['FO', 'Foca 🦭|Fogo 🔥|Foguetão 🚀|Folha 🍃|Foto 📷'],
  ['FU', 'Futebol ⚽|Fumo 💨|Furacão 🌀'],
  ['SA', 'Sapo 🐸|Sapato 👞|Salada 🥗|Saco 🛍️|Sabonete 🧼'],
  ['SE', 'Sete 7️⃣|Semáforo 🚦|Sereia 🧜‍♀️|Seta ➡️'],
  ['SI', 'Sino 🔔|Sirene 🚨|Sinal 🚸|Silêncio 🤫'],
  ['SO', 'Sopa 🍲|Sofá 🛋️|Soneca 😴'],
  ['SU', 'Sumo 🧃|Sushi 🍣|Suor 💦'],
  ['ZA', 'Fortaleza 🏰|Natureza 🌿|Tristeza 😢'],
  ['ZE', 'Zebra 🦓|Zero 0️⃣|Doze 🕛'],
  ['ZI', 'Zigue-zague 〰️|Cozinha 🍳|Vizinho 🏡|Buzina 📯'],
  ['ZO', 'Zoológico 🦒|Zorro 🦊|Zodíaco ♈'],
  ['ZU', 'Azulejo 🟦|Azulado 🔵'],
  // ---- casos especiais e dígrafos
  ['CE', 'Cenoura 🥕|Cereja 🍒|Cebola 🧅|Cereal 🥣'],
  ['CI', 'Cidade 🏙️|Cinema 🎬|Ciclista 🚴'],
  ['GE', 'Gelado 🍦|Gelo 🧊|Gémeos 👯|Gema 🍳'],
  ['GI', 'Girafa 🦒|Girassol 🌻|Ginásio 🏋️'],
  ['QUE', 'Queque 🧁|Raquete 🎾|Parque 🏞️|Pequeno 🤏'],
  ['QUI', 'Quilo ⚖️|Quivi 🥝|Esquilo 🐿️|Quiosque 🏪|Mosquito 🦟'],
  ['GUE', 'Foguetão 🚀|Guepardo 🐆|Zigue-zague 〰️|Foguete 🎆'],
  ['GUI', 'Guitarra 🎸|Guizo 🔔|Águia 🦅|Guia 🧭|Preguiça 🦥'],
  ['CHA', 'Chave 🔑|Chapéu 🎩|Chávena ☕|Chá 🍵'],
  ['CHE', 'Chefe 🧑‍🍳|Chegada 🏁|Bochecha 😊'],
  ['CHI', 'Chita 🐆|Chinelo 🩴|China 🇨🇳|Mochila 🎒'],
  ['CHO', 'Chocolate 🍫|Choro 😭|Cachorro 🐶|Bicho 🐛'],
  ['CHU', 'Chuva 🌧️|Chupa-chupa 🍭|Chuveiro 🚿|Churrasco 🍖'],
  ['NHA', 'Aranha 🕷️|Galinha 🐔|Joaninha 🐞|Montanha ⛰️|Rainha 👸|Unha 💅|Cozinha 🍳'],
  ['NHE', 'Amanhecer 🌅|Conhecer 🤝'],
  ['NHI', 'Companhia 👫'],
  ['NHO', 'Sonho 💭|Banho 🛁|Caminho 🛤️|Carinho 🤗|Passarinho 🐦|Ursinho 🧸|Ninho 🪺|Golfinho 🐬'],
  ['NHU', 'Nenhuma 🚫'],
  ['LHA', 'Abelha 🐝|Ilha 🏝️|Ovelha 🐑|Orelha 👂|Folha 🍃|Agulha 🪡|Medalha 🏅'],
  ['LHE', 'Bilhete 🎫|Talheres 🍴|Ramalhete 💐'],
  ['LHI', 'Coelhinho 🐰|Abelhinha 🐝|Velhinho 👴'],
  ['LHO', 'Olho 👁️|Coelho 🐰|Milho 🌽|Joelho 🦵|Espelho 🪞|Alho 🧄'],
  ['LHU', 'Orelhudo 🐰|Abelhudo 🧐'],
];

export const SYLLABLES: Letter[] = DATA.map(([char, list]) => syllable(char, list));

const BY_CHAR = new Map(SYLLABLES.map((s) => [s.char, s]));
export const syllableByChar = (c: string): Letter | undefined => BY_CHAR.get(c.toUpperCase());

/** "CHA" → "CH" (o que vem antes da vogal). */
export const onsetOf = (c: string): string => c.slice(0, -1).toUpperCase();
export const vowelOf = (c: string): string => c.slice(-1).toUpperCase();

const withOnsets = (onsets: string[]): string[] => SYLLABLES.filter((s) => onsets.includes(onsetOf(s.char))).map((s) => s.char);
const FIRST = withOnsets(['P', 'T', 'L', 'D', 'M', 'V']);
const SPECIAL = [...['CE', 'CI', 'GE', 'GI'], ...withOnsets(['QU', 'GU', 'CH', 'NH', 'LH'])];
const NEXT = withOnsets(['C', 'N', 'R', 'B', 'G', 'J', 'F', 'S', 'Z']).filter((c) => !SPECIAL.includes(c));

/** Conjuntos de sílabas para escolher no menu, do mais fácil ao mais difícil. */
export const SYLLABLE_SETS = [
  { id: 'first', emoji: '🐣', hint: 'pa ta la…', chars: FIRST },
  { id: 'next', emoji: '🙂', hint: 'ca na ra…', chars: NEXT },
  { id: 'special', emoji: '😎', hint: 'ce cha lha', chars: SPECIAL },
  { id: 'all', emoji: '🔥', hint: 'pa … lhu', chars: SYLLABLES.map((s) => s.char) },
] as const;

/**
 * Sílabas que se confundem com esta: a mesma consoante com outra vogal (pa/pe/pi) e a mesma
 * vogal com outra consoante (pa/ba/ta).
 */
export function similarSyllables(c: string): string[] {
  const C = c.toUpperCase();
  const onset = onsetOf(C);
  const vowel = vowelOf(C);
  return SYLLABLES.map((s) => s.char).filter((x) => x !== C && (onsetOf(x) === onset || vowelOf(x) === vowel));
}

// ------------------------------------------------------------------ ouvir uma sílaba

/**
 * O reconhecedor de voz escreve palavras a sério, não sílabas soltas: quem lê "vô" aparece
 * como "vou", "voz" ou "avô"; "tá" como "está"; "qui" como "aqui"; "pê" como a letra "P".
 * Por isso, além da tabela `heard`, reduz-se a palavra escrita ao seu som (consoante + vogal)
 * e vê-se se é o som da sílaba pedida. O que vem depois da vogal não conta: nem a consoante
 * do fim ("voz", "ver", "tem") nem a segunda vogal ("vou", "dia", "rua").
 */

const MARK = /[̀-ͯ]/g;
const strip = (s: string): string => s.replace(MARK, '');

/** Uma sílaba escrita (já em NFD): início, vogal, acento da vogal, outras vogais e fim. */
const SPOKEN =
  /^(ch|sh|nh|lh|rr|ss|ph|gh|qu(?=[ei])|gu(?=[ei])|q(?!u)|g(?!u[ei])|[bcdfjklmnprstvxz])([aeiou])([̀-ͯ]*)((?:[aeiouwy][̀-ͯ]*){0,2})([b-df-hj-np-tv-z]{0,2})$/;

/** O som de um início de sílaba tal como se escreve: "c" antes de e/i soa "s", "qu" soa "k", "ch" soa "x". */
function onsetSound(written: string, vowel: string): string {
  const front = vowel === 'e' || vowel === 'i';
  switch (written) {
    case 'ch': case 'sh': case 'x': return 'x';
    case 'rr': return 'r';
    case 'ss': return 's';
    case 'ph': return 'f';
    case 'gh': case 'gu': return 'g';
    case 'qu': case 'q': case 'k': return 'k';
    case 'c': return front ? 's' : 'k';
    case 'g': return front ? 'j' : 'g';
    default: return written;
  }
}

/** O som de uma sílaba do jogo: "CE" e "SE" → "se", "QUI" → "ki", "CHA" → "xa", "GUE" → "ge". */
export function soundKey(c: string): string {
  const vowel = vowelOf(c).toLowerCase();
  return onsetSound(onsetOf(c).toLowerCase(), vowel) + vowel;
}

/**
 * Palavras átonas que não se leem como se escrevem: "do" lê-se [du] e "de" fica perto de [di].
 * Quem lê DU aparece escrito "do", por isso valem para as duas vogais. Com acento ("dó",
 * "dê") já não há dúvida.
 */
const WEAK_WORDS = new Set(['de', 'te', 'me', 'se', 'que', 'lhe', 'lhes', 'do', 'dos', 'no', 'nos', 'vos', 'lo', 'los', 'mo', 'to', 'lho', 'lhos', 'por']);
const WEAK: Record<string, string> = { e: 'i', o: 'u' };

/** O reconhecedor escreve o nome de uma letra como a própria letra ("pê" → "P")… */
const LETTER_NAMES: Record<string, string> = { b: 'bê', c: 'cê', d: 'dê', g: 'gê', h: 'agá', k: 'cá', p: 'pê', q: 'quê', t: 'tê', v: 'vê', x: 'xis', z: 'zê' };
/** …e os números por algarismos ("dez" → "10"). */
const DIGITS: Record<string, string> = { '2': 'dois', '6': 'seis', '10': 'dez', '100': 'cem', '1000': 'mil' };

interface Spoken {
  written: string;
  onset: string;
  vowels: string[];
  /** Acaba em sílaba tónica? (Só interessa quando é a última sílaba de uma palavra maior.) */
  stressed: boolean;
}

function parseSpoken(nfd: string): Spoken | null {
  const m = SPOKEN.exec(nfd);
  if (!m) return null;
  const [, written, vowel, marks, glides, coda] = m;
  const after = strip(glides);
  const vowels = [vowel];
  if (!marks && WEAK_WORDS.has(strip(nfd))) vowels.push(WEAK[vowel]);
  // "oo" à inglesa lê-se [u] ("zoo", "boo"); em português é "vô-o" ("voo").
  else if (!marks && vowel === 'o' && after === 'o') vowels.push('u');
  // Sem acento, as palavras acabadas em a(s), e(s), o(s), am, em, ens têm a força na penúltima.
  const weakEnd = /^s?$/.test(coda) ? 'aeo'.includes(vowel) : coda === 'm' ? 'ae'.includes(vowel) : coda === 'ns' && vowel === 'e';
  return { written, onset: onsetSound(written, vowel), vowels, stressed: !!marks || !!after || !weakEnd };
}

/** Os sons de sílaba (ver `soundKey`) que uma palavra escrita pelo reconhecedor pode ser. */
function soundsOfWord(word: string): Set<string> {
  const out = new Set<string>();
  const add = (s: Spoken | null, onset = s?.onset): void => s?.vowels.forEach((v) => out.add(onset + v));
  // A letra G tem dois nomes: "gê" e "guê".
  if (word === 'g') out.add('ge');
  const nfd = (DIGITS[word] ?? LETTER_NAMES[word] ?? word).normalize('NFD').replace(/ç/g, 'ss').replace(/[^a-z̀-ͯ]/g, '');
  const plain = strip(nfd);

  // A palavra é uma sílaba só: "vou", "voz", "dia", "show".
  const whole = parseSpoken(nfd);
  add(whole);
  // "lia" e "nia" soam quase a "lha" e "nha", que nunca começam palavras.
  const second = plain[2];
  if (whole && (whole.written === 'l' || whole.written === 'n') && whole.vowels[0] === 'i' && second && 'aeou'.includes(second)) out.add(`${whole.written}h${second}`);

  // A sílaba dita duas vezes: "papa", "coco", "xixi".
  const half = plain.length / 2;
  if (half >= 2 && plain.slice(0, half) === plain.slice(half)) add(parseSpoken(plain.slice(half)));

  // A última sílaba de uma palavra de duas: uma sílaba solta soa ao fim de uma palavra aguda
  // ("avó", "está", "aqui", "café"). nh e lh só existem assim, mesmo sem força ("minha", "olho").
  for (let i = 1; i < nfd.length; i++) {
    if (/[̀-ͯ]/.test(nfd[i])) continue;
    const before = nfd.slice(0, i);
    const start = strip(before);
    if (!/^[^aeiou]*[aeiou]+[^aeiou]*$/.test(start)) continue;
    const last = parseSpoken(nfd.slice(i));
    if (!last) continue;
    // Um "s" entre vogais soa "z": "José" acaba em "zé".
    const onset = last.written === 's' && /[aeiou]$/.test(start) ? 'z' : last.onset;
    const stressed = last.stressed && !/[̀-̂]/.test(before);
    if (stressed) add(last, onset);
    else if (onset === 'nh' || onset === 'lh') {
      add(last, onset);
      // No fim de uma palavra, "o" sem força lê-se [u] e "e" quase [i] ("olho", "molhe").
      const weak = WEAK[last.vowels[0]];
      if (weak) out.add(onset + weak);
    }
  }
  return out;
}

/**
 * O que o reconhecedor escreveu soa à sílaba pedida? Como nas letras, só olha para frases
 * curtas (até 3 palavras) e para a última palavra ("é o vô" → "vô").
 */
export function soundsLike(transcript: string, target: string): boolean {
  const words = transcript
    .normalize('NFC')
    .toLowerCase()
    .split(/[\s\-–—]+/)
    .map((x) => x.replace(/[^\p{L}\p{N}*]/gu, ''))
    .filter(Boolean);
  if (!words.length || words.length > 3) return false;
  const last = words[words.length - 1];
  const T = target.toUpperCase();
  // Um palavrão tapado pelo reconhecedor ("c*" quando se lê CU): conta se a letra e o tamanho baterem.
  if (/^\p{L}\*+$/u.test(last)) return last.length === T.length && last[0] === T[0].toLowerCase();
  return soundsOfWord(last.replace(/\*/g, '')).has(soundKey(T));
}
