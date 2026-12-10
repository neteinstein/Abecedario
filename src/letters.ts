/**
 * O abecedário (26 letras; em português com K, W e Y desde o Acordo Ortográfico de 1990),
 * o nome de cada letra em português de Portugal, inglês e francês, palavras de exemplo
 * e as formas como o reconhecedor de voz costuma escrever o que a criança disse.
 *
 * As sílabas (`src/syllables.ts`) têm a mesma forma de uma letra, com `char` de 2 ou 3
 * letras ("PA", "CHA"): as funções daqui servem para as duas coisas.
 */
import { SYLLABLES, similarSyllables, soundsLike, syllableByChar } from './syllables';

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
  /** Palavras de exemplo (pelo menos 10), cada uma com o seu emoji; varia-se para a criança ver mais exemplos. */
  words: Example[];
  /** A primeira palavra de exemplo e o seu emoji (a que aparece no Explorar). */
  word: string;
  emoji: string;
  /** O que o reconhecedor de voz pode escrever quando se diz esta letra (já normalizado). */
  heard: string[];
  /**
   * Só nas sílabas que soam igual a outra (CE soa como SE): o `char` dessa outra. Quem diz
   * uma acerta a outra, e as duas nunca aparecem juntas no "ouve e escolhe".
   */
  sound?: string;
}

export interface Example {
  word: string;
  emoji: string;
}

/** "Abelha 🐝|Avião ✈️|…" → lista de exemplos (o emoji é o que vem depois do último espaço). */
function w(list: string): Example[] {
  return list.split('|').map((item) => {
    const cut = item.trim().lastIndexOf(' ');
    return { word: item.slice(0, cut).trim(), emoji: item.slice(cut + 1).trim() };
  });
}

const mk = (letters: Omit<Letter, 'word' | 'emoji'>[]): Letter[] =>
  letters.map((l) => ({ ...l, word: l.words[0].word, emoji: l.words[0].emoji }));

/** Uma palavra de exemplo ao acaso (evita repetir `avoid`, a última que saiu). */
export function pickWord(l: Letter, avoid?: string, rnd: () => number = Math.random): Example {
  const pool = l.words.length > 1 && avoid ? l.words.filter((x) => x.word !== avoid) : l.words;
  return pool[Math.floor(rnd() * pool.length)];
}

/**
 * Onde está a letra (ou a sílaba) na palavra, para a pôr a negrito: normalmente é no início,
 * mas em inglês e francês há palavras com X no meio (Fox, Taxi) e as sílabas com nh e lh
 * nunca começam palavras (Aranha, Abelha). Devolve -1 se não estiver.
 */
export function letterIndex(word: string, char: string): number {
  const c = char.toLowerCase();
  const flat = [...word].map((ch) => ch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  for (let i = 0; i + c.length <= flat.length; i++) if (flat.slice(i, i + c.length).join('') === c) return i;
  return -1;
}

const PT: Letter[] = mk([
  { char: 'A', name: 'á', say: 'áh', words: w('Abelha 🐝|Avião ✈️|Árvore 🌳|Ananás 🍍|Aranha 🕷️|Anel 💍|Arco-íris 🌈|Ambulância 🚑|Abacate 🥑|Abóbora 🎃|Águia 🦅|Autocarro 🚌'), heard: ['a', 'ah', 'ha', 'aa'] },
  { char: 'B', name: 'bê', words: w('Bola ⚽|Banana 🍌|Baleia 🐋|Barco ⛵|Bicicleta 🚲|Borboleta 🦋|Bolo 🎂|Balão 🎈|Bebé 👶|Bombeiro 🧑‍🚒|Boneco de neve ⛄|Bolacha 🍪'), heard: ['b', 'be', 'bem', 'bebe', 'beh'] },
  { char: 'C', name: 'cê', words: w('Cão 🐶|Cavalo 🐴|Casa 🏠|Carro 🚗|Coelho 🐰|Cenoura 🥕|Coração ❤️|Camelo 🐫|Chapéu 🎩|Cereja 🍒|Caracol 🐌|Comboio 🚂'), heard: ['c', 'ce', 'se', 'sei', 'seh', 'cee'] },
  { char: 'D', name: 'dê', words: w('Dado 🎲|Dinossauro 🦕|Dente 🦷|Dragão 🐉|Diamante 💎|Dálmata 🐕|Doce 🍬|Dedo ☝️|Donut 🍩|Disco 💿|Dois 2️⃣|Dez 🔟'), heard: ['d', 'de', 'dei', 'deh'] },
  { char: 'E', name: 'é', say: 'éh', words: w('Elefante 🐘|Estrela ⭐|Escova de dentes 🪥|Esquilo 🐿️|Escola 🏫|Espada 🗡️|Escada 🪜|Envelope ✉️|Enfermeira 🧑‍⚕️|Esqui 🎿|Égua 🐎|Espiga de milho 🌽'), heard: ['e', 'eh', 'he', 'ei'] },
  { char: 'F', name: 'efe', words: w('Foca 🦭|Flor 🌸|Formiga 🐜|Fogo 🔥|Foguetão 🚀|Fada 🧚|Flamingo 🦩|Fantasma 👻|Floresta 🌲|Feijão 🫘|Futebol ⚽|Frango 🍗'), heard: ['f', 'efe', 'ef', 'efi', 'e fe', 'fe'] },
  { char: 'G', name: 'guê', say: 'guéh', words: w('Gato 🐱|Girafa 🦒|Galinha 🐔|Gelado 🍦|Guitarra 🎸|Golfinho 🐬|Garfo 🍴|Gorila 🦍|Galo 🐓|Guarda-chuva ☂️|Gelo 🧊|Gafanhoto 🦗'), heard: ['g', 'gue', 'ge', 'je', 'gay', 'guei', 'jei', 'ghe', 'gueh'] },
  { char: 'H', name: 'agá', words: w('Hipopótamo 🦛|Helicóptero 🚁|Hambúrguer 🍔|Hamster 🐹|Hospital 🏥|Herói 🦸|Hortelã 🌿|Hotel 🏨|Hóquei 🏒|Hora ⏰|Horta 🥕'), heard: ['h', 'aga', 'a ga', 'haga', 'ah ga', 'agar'] },
  { char: 'I', name: 'i', words: w('Ilha 🏝️|Igreja ⛪|Iogurte 🥛|Iate ⛵|Íman 🧲|Iguana 🦎|Ioiô 🪀|Inverno ❄️|Inseto 🐛|Impressora 🖨️|Isca 🪱'), heard: ['i', 'ih', 'hi', 'ii'] },
  { char: 'J', name: 'jota', words: w('Joaninha 🐞|Jacaré 🐊|Janela 🪟|Jardim 🌷|Jogo 🎮|Jipe 🚙|Jornal 📰|Joelho 🦵|Joia 💎|Javali 🐗|Judo 🥋|Jarra 🏺'), heard: ['j', 'jota', 'iota', 'yota', 'jotta', 'chota'] },
  { char: 'K', name: 'capa', words: w('Kiwi 🥝|Koala 🐨|Karaté 🥋|Kart 🏎️|Ketchup 🍅|Kebab 🥙|Kimono 👘|Karaoke 🎤|Kayak 🛶|Kit 🧰'), heard: ['k', 'capa', 'kapa', 'ka', 'ca', 'kappa', 'cappa'] },
  { char: 'L', name: 'ele', say: 'élê', words: w('Leão 🦁|Lua 🌙|Laranja 🍊|Limão 🍋|Lápis ✏️|Livro 📖|Lagarta 🐛|Lobo 🐺|Lagosta 🦞|Lâmpada 💡|Lagarto 🦎|Leite 🥛'), heard: ['l', 'ele', 'el', 'elle', 'eles', 'elo', 'le', 'lei'] },
  { char: 'M', name: 'eme', say: 'éme', words: w('Maçã 🍎|Macaco 🐒|Mão ✋|Mar 🌊|Melancia 🍉|Mota 🏍️|Morango 🍓|Mel 🍯|Médico 🧑‍⚕️|Mochila 🎒|Milho 🌽|Montanha ⛰️'), heard: ['m', 'eme', 'em', 'emme', 'emi', 'me', 'mei'] },
  { char: 'N', name: 'ene', say: 'éne', words: w('Nuvem ☁️|Navio 🚢|Nariz 👃|Neve ❄️|Ninho 🪺|Noite 🌃|Nota musical 🎵|Novelo 🧶|Nadador 🏊|Natal 🎄|Noz 🌰|Nove 9️⃣'), heard: ['n', 'ene', 'en', 'enne', 'eni'] },
  { char: 'O', name: 'ó', say: 'óh', words: w('Ovo 🥚|Ovelha 🐑|Olho 👁️|Óculos 👓|Orelha 👂|Onda 🌊|Ouro 🥇|Oito 8️⃣|Ostra 🦪|Orca 🐳|Ouriço 🦔|Ovni 🛸'), heard: ['o', 'oh', 'ho', 'oo'] },
  { char: 'P', name: 'pê', words: w('Peixe 🐟|Pato 🦆|Pinguim 🐧|Porco 🐷|Pão 🍞|Pera 🍐|Palhaço 🤡|Pizza 🍕|Piano 🎹|Polvo 🐙|Panda 🐼|Pipoca 🍿'), heard: ['p', 'pe', 'pei', 'peh'] },
  { char: 'Q', name: 'quê', words: w('Queijo 🧀|Quadrado 🟥|Quatro 4️⃣|Quinta 🚜|Queque 🧁|Quarto 🛏️|Quente 🥵|Quadro 🖼️|Quilo ⚖️|Quiosque 🏪'), heard: ['q', 'que', 'ke', 'quei', 'kei', 'quem'] },
  { char: 'R', name: 'erre', say: 'érre', words: w('Rato 🐭|Rã 🐸|Rosa 🌹|Relógio ⌚|Raposa 🦊|Robô 🤖|Rinoceronte 🦏|Rei 🤴|Rainha 👸|Raio ⚡|Rebuçado 🍬|Régua 📏'), heard: ['r', 'erre', 'ere', 'err', 'er', 'erri', 'herre'] },
  { char: 'S', name: 'esse', say: 'ésse', words: w('Sol ☀️|Sapo 🐸|Sapato 👞|Serpente 🐍|Sereia 🧜‍♀️|Sino 🔔|Sopa 🍲|Sumo 🧃|Sanduíche 🥪|Semáforo 🚦|Sete 7️⃣|Sal 🧂'), heard: ['s', 'esse', 'ess', 'es', 'essa', 'essi', 'esses'] },
  { char: 'T', name: 'tê', words: w('Tartaruga 🐢|Tigre 🐯|Tomate 🍅|Tambor 🥁|Telefone ☎️|Tesoura ✂️|Tubarão 🦈|Trator 🚜|Tenda ⛺|Três 3️⃣|Tulipa 🌷|Taça 🏆'), heard: ['t', 'te', 'tei', 'teh', 'tem'] },
  { char: 'U', name: 'u', say: 'uh', words: w('Uva 🍇|Urso 🐻|Unicórnio 🦄|Um 1️⃣|Unha 💅|Universo 🌌|Ursinho 🧸|Uniforme 👕|Ukulele 🪕|Urtiga 🌿'), heard: ['u', 'uh', 'hu', 'uu'] },
  { char: 'V', name: 'vê', words: w('Vaca 🐮|Vela 🕯️|Vulcão 🌋|Violino 🎻|Vassoura 🧹|Vento 🌬️|Verde 💚|Vampiro 🧛|Vestido 👗|Viola 🎸|Vinte 🔢'), heard: ['v', 've', 'ver', 'vem', 'vei', 'veh'] },
  { char: 'W', name: 'dâblio', words: w('Waffle 🧇|Wi-fi 📶|Windsurf 🏄|Wok 🥘|Wrap 🌯|Western 🤠|Walkie-talkie 📻|Webcam 📷|Watt 💡|Wasabi 🌿'), heard: ['w', 'dablio', 'dabliu', 'dabliou', 'duplo ve', 'double u', 'dablhiu'] },
  { char: 'X', name: 'xis', words: w('Xadrez ♟️|Xilofone 🎶|Xaile 🧣|Xerife 🤠|Xarope 🍯|Xixi 🚽|Xisto 🪨|Xi-coração 🤗|Xícara ☕|Xaputa 🐟'), heard: ['x', 'xis', 'chis', 'shis', 'chiz', 'xiz', 'cheese', 'chiss'] },
  { char: 'Y', name: 'ípsilon', words: w('Yoga 🧘|Yeti 🏔️|Yen 💴|Yak 🐃|Yakisoba 🍜|Yorkshire 🐕|Yin-yang ☯️|Yuzu 🍋|Yo-yo 🪀|Yukata 👘'), heard: ['y', 'ipsilon', 'ipsilone', 'ipslon', 'ipsilom', 'i grego', 'upsilon'] },
  { char: 'Z', name: 'zê', words: w('Zebra 🦓|Zero 0️⃣|Zangão 🐝|Zombie 🧟|Zigue-zague 〰️|Zoológico 🦒|Zorro 🦊|Zumba 💃|Zimbabué 🇿🇼|Zodíaco ♈'), heard: ['z', 'ze', 'zei', 'zeh', 'zed'] },
]);

const EN: Letter[] = mk([
  { char: 'A', name: 'A', words: w('Apple 🍎|Ant 🐜|Airplane ✈️|Alligator 🐊|Avocado 🥑|Astronaut 🧑‍🚀|Anchor ⚓|Arrow 🏹|Angel 👼|Axe 🪓|Ambulance 🚑'), heard: ['a', 'ay', 'hey', 'eh', 'aye aye'] },
  { char: 'B', name: 'B', words: w('Ball ⚽|Bear 🐻|Bee 🐝|Banana 🍌|Bus 🚌|Butterfly 🦋|Boat ⛵|Book 📖|Balloon 🎈|Bird 🐦|Bike 🚲|Bread 🍞'), heard: ['b', 'be', 'bee', 'bea'] },
  { char: 'C', name: 'C', words: w('Cat 🐱|Cake 🎂|Car 🚗|Cow 🐮|Carrot 🥕|Clock 🕐|Crab 🦀|Camel 🐫|Cookie 🍪|Crown 👑|Cheese 🧀|Castle 🏰'), heard: ['c', 'see', 'sea', 'si', 'cee'] },
  { char: 'D', name: 'D', words: w('Dog 🐶|Duck 🦆|Dinosaur 🦕|Dolphin 🐬|Drum 🥁|Door 🚪|Dragon 🐉|Doughnut 🍩|Doctor 🧑‍⚕️|Diamond 💎|Deer 🦌|Dice 🎲'), heard: ['d', 'dee', 'di'] },
  { char: 'E', name: 'E', words: w('Elephant 🐘|Egg 🥚|Eagle 🦅|Ear 👂|Earth 🌍|Eye 👁️|Envelope ✉️|Elf 🧝|Eight 8️⃣|Engine 🚂|Elevator 🛗'), heard: ['e', 'ee', 'ea'] },
  { char: 'F', name: 'F', words: w('Fish 🐟|Frog 🐸|Fox 🦊|Flower 🌸|Fire 🔥|Flag 🚩|Feather 🪶|Fork 🍴|Football ⚽|Fairy 🧚|Flamingo 🦩|Fries 🍟'), heard: ['f', 'ef', 'eff', 'efe'] },
  { char: 'G', name: 'G', words: w('Giraffe 🦒|Goat 🐐|Grapes 🍇|Guitar 🎸|Gift 🎁|Ghost 👻|Gorilla 🦍|Glasses 👓|Globe 🌍|Grasshopper 🦗|Glove 🧤|Gem 💎'), heard: ['g', 'gee', 'ji', 'jee'] },
  { char: 'H', name: 'H', words: w('House 🏠|Horse 🐴|Hat 🎩|Heart ❤️|Hippo 🦛|Hamburger 🍔|Helicopter 🚁|Hedgehog 🦔|Honey 🍯|Hammer 🔨|Hand ✋|Hen 🐔'), heard: ['h', 'aitch', 'age', 'haitch', 'eight'] },
  { char: 'I', name: 'I', words: w('Ice cream 🍦|Iguana 🦎|Insect 🐛|Island 🏝️|Ice 🧊|Ink 🖋️|Instrument 🎻|Invitation 💌|Idea 💡|Ice skate ⛸️'), heard: ['i', 'eye', 'aye', 'ai'] },
  { char: 'J', name: 'J', words: w('Juice 🧃|Jam 🍓|Jeans 👖|Jacket 🧥|Jaguar 🐆|Jet ✈️|Jigsaw 🧩|Juggler 🤹|Jeep 🚙|Joystick 🕹️|Jar 🫙|Jungle 🌴'), heard: ['j', 'jay', 'jey'] },
  { char: 'K', name: 'K', words: w('Kite 🪁|Kangaroo 🦘|Koala 🐨|Key 🔑|King 🤴|Kitten 🐱|Kiwi 🥝|Kettle 🫖|Kayak 🛶|Kiss 💋|Keyboard ⌨️'), heard: ['k', 'kay', 'okay', 'ok', 'kei'] },
  { char: 'L', name: 'L', words: w('Lion 🦁|Lemon 🍋|Leaf 🍃|Ladybird 🐞|Lamp 💡|Lizard 🦎|Lollipop 🍭|Lobster 🦞|Llama 🦙|Leg 🦵|Lock 🔒'), heard: ['l', 'el', 'elle', 'ell', 'hell'] },
  { char: 'M', name: 'M', words: w('Moon 🌙|Monkey 🐒|Mouse 🐭|Milk 🥛|Mushroom 🍄|Map 🗺️|Magnet 🧲|Mango 🥭|Mermaid 🧜‍♀️|Medal 🏅|Mountain ⛰️|Muffin 🧁'), heard: ['m', 'em', 'emm', 'um'] },
  { char: 'N', name: 'N', words: w('Nest 🪺|Nose 👃|Nut 🌰|Net 🥅|Necklace 📿|Needle 🪡|Nurse 🧑‍⚕️|Night 🌃|Nine 9️⃣|Newspaper 📰|Noodles 🍜'), heard: ['n', 'en', 'enn'] },
  { char: 'O', name: 'O', words: w('Orange 🍊|Owl 🦉|Octopus 🐙|Otter 🦦|Onion 🧅|Olive 🫒|Ocean 🌊|Oyster 🦪|One 1️⃣|Orangutan 🦧|Ogre 👹'), heard: ['o', 'oh', 'owe', 'ow'] },
  { char: 'P', name: 'P', words: w('Penguin 🐧|Pig 🐷|Pizza 🍕|Panda 🐼|Pear 🍐|Pumpkin 🎃|Parrot 🦜|Pencil ✏️|Piano 🎹|Popcorn 🍿|Peach 🍑|Pirate 🏴‍☠️'), heard: ['p', 'pee', 'pea', 'pe'] },
  { char: 'Q', name: 'Q', words: w('Queen 👑|Question ❓|Quiet 🤫|Quilt 🛏️|Quill 🪶|Quail 🐦|Quiz 📝|Quarter 🪙|Quartz 💎|Quack 🦆|Queue 🚶'), heard: ['q', 'queue', 'cue', 'kew', 'kyu'] },
  { char: 'R', name: 'R', words: w('Rabbit 🐰|Rainbow 🌈|Robot 🤖|Rocket 🚀|Ring 💍|Rose 🌹|Rhino 🦏|Rain 🌧️|Raccoon 🦝|Radio 📻|Rooster 🐓|Ruler 📏'), heard: ['r', 'are', 'ar', 'our'] },
  { char: 'S', name: 'S', words: w('Sun ☀️|Snake 🐍|Star ⭐|Strawberry 🍓|Sheep 🐑|Shark 🦈|Snail 🐌|Sock 🧦|Spider 🕷️|Snowman ⛄|Ship 🚢|Squirrel 🐿️'), heard: ['s', 'ess', 'es', 'as'] },
  { char: 'T', name: 'T', words: w('Tiger 🐯|Turtle 🐢|Tree 🌳|Train 🚂|Tomato 🍅|Tooth 🦷|Tent ⛺|Trumpet 🎺|Teddy bear 🧸|Tractor 🚜|Taxi 🚕|Tulip 🌷'), heard: ['t', 'tea', 'tee', 'ti'] },
  { char: 'U', name: 'U', words: w('Umbrella ☂️|Unicorn 🦄|UFO 🛸|Up ⬆️|Ukulele 🪕|Underwear 🩲|Universe 🌌|Upside down 🙃|Utensils 🍴|Uniform 👕'), heard: ['u', 'you', 'yu', 'ewe'] },
  { char: 'V', name: 'V', words: w('Violin 🎻|Van 🚐|Volcano 🌋|Vase 🏺|Vegetables 🥦|Vest 🦺|Village 🏘️|Vampire 🧛|Video camera 📹|Valentine 💌|Volleyball 🏐'), heard: ['v', 'vee', 've', 'vi'] },
  { char: 'W', name: 'W', words: w('Whale 🐳|Watermelon 🍉|Wolf 🐺|Window 🪟|Watch ⌚|Worm 🪱|Wheel 🛞|Witch 🧙|Wave 🌊|Web 🕸️|Wind 🌬️|Waffle 🧇'), heard: ['w', 'double u', 'double you', 'dubya', 'double'] },
  { char: 'X', name: 'X', words: w('Xylophone 🎶|X-ray 🩻|Fox 🦊|Box 📦|Taxi 🚕|Six 6️⃣|Ox 🐂|Saxophone 🎷|T-Rex 🦖|Mailbox 📫'), heard: ['x', 'ex', 'ecks', 'eggs'] },
  { char: 'Y', name: 'Y', words: w('Yo-yo 🪀|Yak 🐃|Yacht ⛵|Yarn 🧶|Yogurt 🥛|Yellow 💛|Yoga 🧘|Yawn 🥱|Yolk 🍳|Yeti 🏔️|Yam 🍠'), heard: ['y', 'why', 'wye', 'wai'] },
  { char: 'Z', name: 'Z', words: w('Zebra 🦓|Zoo 🦒|Zero 0️⃣|Zip 🤐|Zombie 🧟|Zigzag 〰️|Zucchini 🥒|Zap ⚡|Zoom 🔍|Zany 🤪'), heard: ['z', 'zed', 'zee', 'zad'] },
]);

const FR: Letter[] = mk([
  { char: 'A', name: 'a', words: w('Abeille 🐝|Avion ✈️|Arbre 🌳|Ananas 🍍|Araignée 🕷️|Arc-en-ciel 🌈|Ambulance 🚑|Avocat 🥑|Ancre ⚓|Aimant 🧲|Aigle 🦅|Ange 👼'), heard: ['a', 'ah', 'ha'] },
  { char: 'B', name: 'bé', words: w('Ballon 🎈|Banane 🍌|Baleine 🐋|Bateau ⛵|Bus 🚌|Beurre 🧈|Bébé 👶|Biscuit 🍪|Bougie 🕯️|Bonbon 🍬|Brosse à dents 🪥|Bonhomme de neige ⛄'), heard: ['b', 'be', 'bebe', 'bey'] },
  { char: 'C', name: 'cé', words: w('Chat 🐱|Chien 🐶|Cheval 🐴|Carotte 🥕|Cœur ❤️|Cerise 🍒|Chapeau 🎩|Château 🏰|Camion 🚚|Cochon 🐷|Crabe 🦀|Citron 🍋'), heard: ['c', 'ce', 'se', 'ces', 'c est', 'ses'] },
  { char: 'D', name: 'dé', words: w('Dauphin 🐬|Dinosaure 🦕|Dent 🦷|Dragon 🐉|Dé 🎲|Diamant 💎|Drapeau 🚩|Donut 🍩|Docteur 🧑‍⚕️|Dromadaire 🐪|Doigt ☝️|Douche 🚿'), heard: ['d', 'de', 'des', 'dey'] },
  { char: 'E', name: 'e', words: w('Éléphant 🐘|Étoile ⭐|Escargot 🐌|Écureuil 🐿️|École 🏫|Échelle 🪜|Enveloppe ✉️|Épée 🗡️|Église ⛪|Éclair ⚡|Eau 💧|Épi de maïs 🌽'), heard: ['e', 'euh', 'eux', 'oeuf'] },
  { char: 'F', name: 'effe', words: w('Fraise 🍓|Fleur 🌸|Feu 🔥|Fourmi 🐜|Fusée 🚀|Fée 🧚|Fantôme 👻|Flamant rose 🦩|Fromage 🧀|Forêt 🌲|Fourchette 🍴|Frites 🍟'), heard: ['f', 'effe', 'ef', 'eff'] },
  { char: 'G', name: 'gé', words: w('Girafe 🦒|Gâteau 🎂|Guitare 🎸|Gorille 🦍|Glace 🍦|Grenouille 🐸|Gant 🧤|Gland 🌰|Grue 🏗️|Genou 🦵|Globe 🌍|Grappe de raisin 🍇'), heard: ['g', 'ge', 'j ai', 'jai', 'geai'] },
  { char: 'H', name: 'ache', words: w('Hibou 🦉|Hélicoptère 🚁|Hamburger 🍔|Hamster 🐹|Hérisson 🦔|Hippopotame 🦛|Horloge 🕰️|Haricot 🫘|Hôpital 🏥|Hache 🪓|Hockey 🏒|Huître 🦪'), heard: ['h', 'ache', 'hache', 'hash', 'ash'] },
  { char: 'I', name: 'i', words: w('Île 🏝️|Insecte 🐛|Iguane 🦎|Imprimante 🖨️|Image 🖼️|Immeuble 🏢|Infirmière 🧑‍⚕️|Instrument 🎻|Invitation 💌|Idée 💡|Iceberg 🧊'), heard: ['i', 'y a', 'hi', 'ii'] },
  { char: 'J', name: 'ji', words: w('Jus 🧃|Jardin 🌷|Journal 📰|Jouet 🧸|Jongleur 🤹|Jambe 🦵|Jeu 🎮|Jaguar 🐆|Jean 👖|Jeep 🚙|Jonquille 🌼'), heard: ['j', 'ji', 'gi', 'gy', 'jee'] },
  { char: 'K', name: 'ka', words: w('Koala 🐨|Kiwi 🥝|Kangourou 🦘|Karaté 🥋|Kayak 🛶|Ketchup 🍅|Kimono 👘|Kebab 🥙|Kart 🏎️|Képi 🪖'), heard: ['k', 'ka', 'ca', 'cas', 'kas'] },
  { char: 'L', name: 'elle', words: w('Lion 🦁|Lune 🌙|Lapin 🐰|Livre 📖|Lait 🥛|Loup 🐺|Lézard 🦎|Lampe 💡|Licorne 🦄|Langouste 🦞|Lama 🦙|Lunettes 👓'), heard: ['l', 'elle', 'el', 'aile', 'ailes', 'elles'] },
  { char: 'M', name: 'emme', words: w('Maison 🏠|Mouton 🐑|Main ✋|Mer 🌊|Montagne ⛰️|Moto 🏍️|Miel 🍯|Melon 🍈|Médaille 🏅|Magicien 🪄|Marteau 🔨|Mouche 🪰'), heard: ['m', 'emme', 'aime', 'em', 'hem'] },
  { char: 'N', name: 'enne', words: w('Nuage ☁️|Nez 👃|Neige ❄️|Nid 🪺|Nuit 🌃|Note de musique 🎵|Noix 🌰|Neuf 9️⃣|Navire 🚢|Nageur 🏊|Nœud 🎀|Noël 🎄'), heard: ['n', 'enne', 'haine', 'en', 'aine'] },
  { char: 'O', name: 'o', words: w('Oiseau 🐦|Orange 🍊|Oignon 🧅|Olive 🫒|Ours 🐻|Oreille 👂|Orque 🐳|Ordinateur 💻|Os 🦴|Ovni 🛸|Otarie 🦭'), heard: ['o', 'oh', 'eau', 'au', 'ho'] },
  { char: 'P', name: 'pé', words: w('Poisson 🐟|Pomme 🍎|Pingouin 🐧|Panda 🐼|Papillon 🦋|Pizza 🍕|Poire 🍐|Piano 🎹|Pain 🍞|Pirate 🏴‍☠️|Poule 🐔|Parapluie ☂️'), heard: ['p', 'pe', 'pai', 'paix', 'pet'] },
  { char: 'Q', name: 'ku', words: w('Quille 🎳|Quatre 4️⃣|Quai 🚉|Quiche 🥧|Question ❓|Quartier de lune 🌓|Quinoa 🌾|Quatre-quarts 🍰|Quad 🏍️|Quiz 📝'), heard: ['q', 'ku', 'qu', 'cu', 'queue'] },
  { char: 'R', name: 'erre', say: 'érre', words: w('Robot 🤖|Renard 🦊|Rose 🌹|Requin 🦈|Raisin 🍇|Roi 🤴|Reine 👸|Rhinocéros 🦏|Rat 🐀|Raquette 🎾|Radio 📻|Règle 📏'), heard: ['r', 'erre', 'air', 'ere', 'aire', 'hair'] },
  { char: 'S', name: 'esse', say: 'ésse', words: w('Soleil ☀️|Serpent 🐍|Souris 🐭|Sapin 🎄|Sirène 🧜‍♀️|Singe 🐒|Sac 🎒|Salade 🥗|Sandwich 🥪|Sept 7️⃣|Seau 🪣|Sorcière 🧙'), heard: ['s', 'esse', 'es', 'est', 'ess'] },
  { char: 'T', name: 'té', words: w('Tortue 🐢|Tigre 🐯|Tomate 🍅|Train 🚂|Tambour 🥁|Téléphone ☎️|Taxi 🚕|Tente ⛺|Tracteur 🚜|Trompette 🎺|Tulipe 🌷|Tasse ☕'), heard: ['t', 'te', 'the', 'tes', 'tet'] },
  { char: 'U', name: 'u', words: w('Usine 🏭|Un 1️⃣|Univers 🌌|Uniforme 👕|Ukulélé 🪕|Ustensiles 🍴|Urgences 🚑|Urne 🗳️|Urubu 🦅|Ultraviolet 🌞'), heard: ['u', 'hu', 'hue', 'eu'] },
  { char: 'V', name: 'vé', words: w('Vache 🐮|Voiture 🚗|Vélo 🚲|Volcan 🌋|Violon 🎻|Valise 🧳|Vase 🏺|Vampire 🧛|Vent 🌬️|Ver de terre 🪱|Vert 💚|Village 🏘️'), heard: ['v', 've', 'vais', 'vay'] },
  { char: 'W', name: 'double vé', words: w('Wagon 🚃|Wapiti 🦌|Western 🤠|Wok 🥘|Wifi 📶|Week-end 📅|Water-polo 🤽|Walkie-talkie 📻|Windsurf 🏄|Wasabi 🌿'), heard: ['w', 'double ve', 'double v', 'doubleve', 'double'] },
  { char: 'X', name: 'ixe', words: w('Xylophone 🎶|Rayon X 🩻|Taxi 🚕|Boxe 🥊|Saxophone 🎷|Dix 🔟|Six 6️⃣|Deux 2️⃣|Bijoux 💍|Choux 🥬'), heard: ['x', 'ixe', 'ix', 'ics', 'iks'] },
  { char: 'Y', name: 'i grec', words: w('Yaourt 🥛|Yoga 🧘|Yo-yo 🪀|Yacht ⛵|Yeux 👀|Yéti 🏔️|Yack 🐃|Yen 💴|Yin-yang ☯️|Yourte ⛺'), heard: ['y', 'i grec', 'igrec', 'y grec', 'grec'] },
  { char: 'Z', name: 'zède', words: w('Zèbre 🦓|Zoo 🦒|Zéro 0️⃣|Zigzag 〰️|Zombie 🧟|Zeste 🍋|Zoom 🔍|Zumba 💃|Zodiaque ♈|Zébu 🐂'), heard: ['z', 'zede', 'zed', 'zaid', 'zedd'] },
]);

export const ALPHABETS: Record<Lang, Letter[]> = { pt: PT, en: EN, fr: FR };

/** O abecedário da língua em uso (muda com `setAlphabet`). */
export let LETTERS: Letter[] = PT;

export function setAlphabet(lang: Lang): void {
  LETTERS = ALPHABETS[lang];
}

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

/** A letra da língua em uso ou, com mais de uma letra ("PA"), a sílaba. */
export const byChar = (c: string): Letter => (c.length > 1 ? syllableByChar(c) : LETTERS.find((l) => l.char === c.toUpperCase()))!;

/** O som de uma letra ou sílaba: é o próprio `char`, menos nas sílabas que soam igual a outra. */
export const soundOf = (c: string): string => {
  const C = c.toUpperCase();
  return (C.length > 1 ? syllableByChar(C)?.sound : undefined) ?? C;
};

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
export function lettersIn(transcript: string, items: readonly Letter[] = LETTERS): string[] {
  const t = normalize(transcript);
  if (!t) return [];
  const words = t.split(' ');
  if (words.length > 3) return [];
  // Para cada letra: onde acaba a sua última ocorrência e o tamanho do que coincidiu
  // ("duplo vê" é W, não V: em empate ganha a coincidência mais comprida).
  const found: { char: string; end: number; len: number }[] = [];
  const padded = ` ${t} `;
  for (const l of items) {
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
 * Decide se a criança disse a letra (ou a sílaba) pedida. Recebe todas as alternativas do
 * reconhecedor: basta uma delas acabar no nome da letra certa. Nas sílabas conta o som:
 * quem diz "sé" acerta o CE, e quem lê "vô" acerta o VO mesmo que o reconhecedor escreva
 * "vou" (ver `soundsLike`). Só se diz que foi outra sílaba quando ela vem escrita tal e qual.
 */
export function judgeSpeech(alternatives: string[], target: string): SpeechVerdict {
  const T = target.toUpperCase();
  const syllable = T.length > 1;
  const items = syllable ? SYLLABLES : LETTERS;
  let firstOther: string | null = null;
  for (const alt of alternatives) {
    const found = lettersIn(alt, items);
    if ((found.length && soundOf(found[0]) === soundOf(T)) || saidUnaccented(alt, T) || (syllable && soundsLike(alt, T))) return { kind: 'correct' };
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
 * Com sílabas nunca saem duas que soam igual (CE e SE): só de ouvir não se distinguem.
 */
export function makeOptions(target: string, pool: readonly string[], n = 6, tricky = false, rnd: () => number = Math.random): string[] {
  const T = target.toUpperCase();
  const syllables = T.length > 1;
  const picked = new Set<string>([T]);
  const sounds = new Set<string>([soundOf(T)]);
  const add = (c: string): void => {
    if (sounds.has(soundOf(c))) return;
    picked.add(c);
    sounds.add(soundOf(c));
  };
  if (tricky) {
    for (const c of shuffle(syllables ? similarSyllables(T) : (LOOKALIKES[T] ?? '').split(''), rnd)) {
      if (picked.size >= Math.ceil(n / 2)) break;
      add(c);
    }
  }
  // Primeiro letras do conjunto em jogo, depois do alfabeto todo (as vogais só têm 5).
  for (const source of [pool, (syllables ? SYLLABLES : LETTERS).map((l) => l.char)]) {
    for (const c of shuffle(source, rnd)) {
      if (picked.size >= n) break;
      add(c);
    }
  }
  return shuffle([...picked], rnd);
}

export type LetterCase = 'upper' | 'lower' | 'mixed';

/** Mostra a letra em maiúscula, minúscula ou as duas ("Bb"); uma sílaba fica "PA", "pa" ou "Pa". */
export function display(c: string, mode: LetterCase): string {
  if (mode === 'upper') return c.toUpperCase();
  if (mode === 'lower') return c.toLowerCase();
  if (c.length > 1) return c[0].toUpperCase() + c.slice(1).toLowerCase();
  return c.toUpperCase() + c.toLowerCase();
}
