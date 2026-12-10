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
