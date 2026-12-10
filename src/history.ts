/**
 * Histórico de partidas, guardado só neste dispositivo (localStorage):
 * para cada jogador, que letras acertou e falhou.
 */
import type { Lang } from './letters';
import type { Content, Mode } from './settings';

export interface LetterResult {
  /** A letra (maiúscula) ou, numa partida de sílabas, a sílaba ("PA", "CHA"). */
  c: string;
  /** Acertou (mesmo que à segunda ou terceira)? */
  ok: boolean;
}

export interface SessionPlayer {
  avatar: number;
  color: number;
  score: number;
  letters: LetterResult[];
}

export interface Session {
  /** Quando acabou (ms desde 1970). */
  at: number;
  mode: Mode;
  lang: Lang;
  /** Partida de letras ou de sílabas (as partidas antigas são todas de letras). */
  content: Content;
  /** O conjunto jogado: índice em `LETTER_SETS` ou, nas sílabas, em `SYLLABLE_SETS`. */
  letterSet: number;
  players: SessionPlayer[];
}

const KEY = 'abecedario.history.v1';
/** Partidas guardadas no máximo (as mais antigas saem). */
export const MAX_SESSIONS = 200;

const isLetter = (x: unknown): x is LetterResult =>
  !!x && typeof (x as LetterResult).c === 'string' && /^[A-Z]{1,3}$/.test((x as LetterResult).c) && typeof (x as LetterResult).ok === 'boolean';

/** Lê o histórico, deitando fora o que vier estragado. Mais recentes primeiro. */
export function parseHistory(raw: string | null): Session[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .filter((s): s is Session => !!s && typeof s.at === 'number' && Array.isArray(s.players))
      .map((s) => ({
        at: s.at,
        mode: s.mode === 'dizer' || s.mode === 'ambos' ? s.mode : 'ouvir',
        lang: s.lang === 'en' || s.lang === 'fr' ? s.lang : 'pt',
        content: s.content === 'silabas' ? 'silabas' : 'letras',
        letterSet: typeof s.letterSet === 'number' ? s.letterSet : 0,
        players: s.players.map((p) => ({
          avatar: Number(p?.avatar) || 0,
          color: Number(p?.color) || 0,
          score: Number(p?.score) || 0,
          letters: Array.isArray(p?.letters) ? p.letters.filter(isLetter) : [],
        })),
      }) as Session)
      .sort((a, b) => b.at - a.at)
      .slice(0, MAX_SESSIONS);
  } catch {
    return [];
  }
}

export function loadHistory(): Session[] {
  try {
    return parseHistory(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function addSession(s: Session): void {
  const list = [s, ...loadHistory()].slice(0, MAX_SESSIONS);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* sem espaço / modo privado */
  }
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nada */
  }
}

export interface LetterStat {
  c: string;
  ok: number;
  miss: number;
}

/** Certas e falhadas por letra, em todas as partidas. */
export function letterStats(sessions: Session[]): LetterStat[] {
  const map = new Map<string, LetterStat>();
  for (const s of sessions)
    for (const p of s.players)
      for (const l of p.letters) {
        const st = map.get(l.c) ?? { c: l.c, ok: 0, miss: 0 };
        if (l.ok) st.ok++;
        else st.miss++;
        map.set(l.c, st);
      }
  return [...map.values()].sort((a, b) => a.c.localeCompare(b.c));
}

/**
 * As letras mais falhadas (pela proporção de falhas, depois pelo número); com `syllables`,
 * as sílabas mais falhadas.
 */
export function hardestLetters(sessions: Session[], n = 6, syllables = false): LetterStat[] {
  return letterStats(sessions)
    .filter((s) => s.miss > 0 && s.c.length > 1 === syllables)
    .sort((a, b) => b.miss / (b.ok + b.miss) - a.miss / (a.ok + a.miss) || b.miss - a.miss)
    .slice(0, n);
}
