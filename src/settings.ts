import { AVATAR_COUNT } from './avatar';
import { COLORS } from './colors';
import { LETTER_SETS, type Lang, type LetterCase } from './letters';
import { SYLLABLE_SETS } from './syllables';

/** 'ambos': cada ronda é umas vezes "ouve e escolhe", outras "diz a letra". */
export type Mode = 'ambos' | 'ouvir' | 'dizer';

/** Com o que se joga: as letras do abecedário ou as sílabas do 1.º ano (só em português). */
export type Content = 'letras' | 'silabas';

export interface PlayerSetup {
  avatar: number;
  color: number;
}

export interface Settings {
  lang: Lang;
  mode: Mode;
  content: Content;
  players: 1 | 2;
  letterSet: number;
  /** O conjunto de sílabas escolhido (índice em `SYLLABLE_SETS`). */
  syllableSet: number;
  letterCase: LetterCase;
  rounds: number;
  sound: boolean;
  voice: boolean;
  setups: [PlayerSetup, PlayerSetup];
}

export const ROUND_CHOICES = [10, 20, 30];
export const CASES: { id: LetterCase; label: string }[] = [
  { id: 'upper', label: 'ABC' },
  { id: 'lower', label: 'abc' },
  { id: 'mixed', label: 'Aa' },
];

const KEY = 'abecedario.settings.v1';

export function defaultSettings(): Settings {
  return {
    // Português é a língua principal; inglês e francês escolhem-se no menu.
    lang: 'pt',
    mode: 'ambos',
    content: 'letras',
    players: 1,
    letterSet: LETTER_SETS.length - 1,
    // As sílabas começam pelas primeiras consoantes que se aprendem (p, t, l, d, m, v).
    syllableSet: 0,
    letterCase: 'upper',
    rounds: 10,
    sound: true,
    voice: true,
    setups: [
      { avatar: 0, color: 0 },
      { avatar: 3, color: 1 },
    ],
  };
}

const inRange = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < max;

/** Lê as definições guardadas, corrigindo o que vier estragado ou de versões antigas. */
export function parseSettings(raw: string | null): Settings {
  const s = defaultSettings();
  if (!raw) return s;
  try {
    const o = JSON.parse(raw) as Partial<Settings>;
    if (o.lang === 'pt' || o.lang === 'en' || o.lang === 'fr') s.lang = o.lang;
    if (o.mode === 'dizer' || o.mode === 'ouvir' || o.mode === 'ambos') s.mode = o.mode;
    if (o.content === 'letras' || o.content === 'silabas') s.content = o.content;
    if (o.players === 1 || o.players === 2) s.players = o.players;
    if (inRange(o.letterSet, LETTER_SETS.length)) s.letterSet = o.letterSet;
    if (inRange(o.syllableSet, SYLLABLE_SETS.length)) s.syllableSet = o.syllableSet;
    if (CASES.some((c) => c.id === o.letterCase)) s.letterCase = o.letterCase!;
    if (typeof o.rounds === 'number' && ROUND_CHOICES.includes(o.rounds)) s.rounds = o.rounds;
    if (typeof o.sound === 'boolean') s.sound = o.sound;
    if (typeof o.voice === 'boolean') s.voice = o.voice;
    if (Array.isArray(o.setups))
      o.setups.slice(0, 2).forEach((p, i) => {
        if (inRange(p?.avatar, AVATAR_COUNT)) s.setups[i].avatar = p.avatar;
        if (inRange(p?.color, COLORS.length)) s.setups[i].color = p.color;
      });
    if (s.setups[0].color === s.setups[1].color) s.setups[1].color = (s.setups[0].color + 1) % COLORS.length;
  } catch {
    /* fica o que vem por omissão */
  }
  return s;
}

/** A partida é de sílabas? Só há sílabas em português: noutra língua joga-se com letras. */
export const playsSyllables = (s: Pick<Settings, 'content' | 'lang'>): boolean => s.content === 'silabas' && s.lang === 'pt';

export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* modo privado: não faz mal */
  }
}
