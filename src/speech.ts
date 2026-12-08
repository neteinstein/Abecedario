/**
 * Voz do próprio telemóvel / browser, sem serviços pagos nem chaves:
 *  - falar: Web Speech API `speechSynthesis` com uma voz pt-PT (no Android é a voz do Google);
 *  - ouvir: `SpeechRecognition` (no Chrome do Android usa o reconhecimento de voz do sistema).
 */

let LANG = 'pt-PT';

// ------------------------------------------------------------------ falar

let voice: SpeechSynthesisVoice | null = null;
let voicesReady = false;
let voiceOn = true;

function pickVoice(): void {
  const synth = window.speechSynthesis;
  if (!synth) return;
  const voices = synth.getVoices();
  if (!voices.length) return;
  voicesReady = true;
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  const full = LANG.toLowerCase();
  const base = full.slice(0, 2);
  voice =
    voices.find((v) => norm(v.lang) === full && /google|natural|online/i.test(v.name)) ??
    voices.find((v) => norm(v.lang) === full) ??
    voices.find((v) => norm(v.lang).startsWith(base)) ??
    null;
}

/** Muda a língua da voz e do microfone (ex.: "pt-PT", "en-GB", "fr-FR"). */
export function setSpeechLang(bcp47: string): void {
  LANG = bcp47;
  voicesReady = false;
  voice = null;
  pickVoice();
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export const canSpeak = (): boolean => typeof window !== 'undefined' && !!window.speechSynthesis;

/** Há uma voz para a língua escolhida? (Sem ela o browser lê com a voz por omissão.) */
export const hasVoiceForLang = (): boolean => {
  if (!voicesReady) pickVoice();
  return !!voice;
};

export function setVoiceEnabled(on: boolean): void {
  voiceOn = on;
  if (!on) stopSpeaking();
}

export function stopSpeaking(): void {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* nada */
  }
}

let speakToken = 0;

/**
 * Diz o texto e resolve quando acabar (ou ao fim de um tempo máximo: há Androids que
 * nunca disparam o `end`). Cancela o que estiver a ser dito.
 */
export function speak(text: string, rate = 0.9): Promise<void> {
  const synth = window.speechSynthesis;
  if (!synth || !voiceOn || !text) return Promise.resolve();
  const token = ++speakToken;
  synth.cancel();
  if (!voicesReady) pickVoice();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang ?? LANG;
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 1.1;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, 1200 + text.length * 110);
    u.onend = finish;
    u.onerror = finish;
    // Chrome às vezes fica "pausado" depois de um cancel(); resume() desbloqueia.
    synth.resume();
    synth.speak(u);
    if (token !== speakToken) finish();
  });
}

// ------------------------------------------------------------------ ouvir

interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [i: number]: RecognitionAlternative;
}
interface RecognitionEvent {
  readonly resultIndex: number;
  readonly results: { readonly length: number; [i: number]: RecognitionResult };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const canListen = (): boolean => typeof window !== 'undefined' && !!recognitionCtor();

export type ListenResult =
  | { ok: true; alternatives: string[] }
  | { ok: false; reason: 'no-speech' | 'denied' | 'network' | 'aborted' | 'unsupported' | 'error' };

let current: Recognition | null = null;

/** Pára de ouvir (o `listen` em curso resolve com `aborted`). */
export function stopListening(): void {
  try {
    current?.abort();
  } catch {
    /* nada */
  }
  current = null;
}

/**
 * Ouve uma frase curta. `onInterim` recebe o que vai sendo percebido, para mostrar no ecrã.
 * Resolve com todas as alternativas do resultado final (ou do último parcial).
 */
export function listen(onInterim?: (text: string) => void, maxMs = 7000): Promise<ListenResult> {
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.resolve({ ok: false, reason: 'unsupported' });
  stopListening();
  stopSpeaking();
  const rec = new Ctor();
  current = rec;
  rec.lang = LANG;
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 5;

  return new Promise((resolve) => {
    let settled = false;
    let lastAlternatives: string[] = [];
    let error: ListenResult | null = null;
    const finish = (r: ListenResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (current === rec) current = null;
      resolve(r);
    };
    const timer = window.setTimeout(() => {
      try {
        rec.stop();
      } catch {
        /* nada */
      }
      window.setTimeout(() => finish(lastAlternatives.length ? { ok: true, alternatives: lastAlternatives } : { ok: false, reason: 'no-speech' }), 600);
    }, maxMs);

    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const alts: string[] = [];
        for (let k = 0; k < res.length; k++) if (res[k]?.transcript) alts.push(res[k].transcript.trim());
        if (!alts.length) continue;
        lastAlternatives = alts;
        onInterim?.(alts[0]);
        if (res.isFinal) {
          try {
            rec.stop();
          } catch {
            /* nada */
          }
          finish({ ok: true, alternatives: alts });
          return;
        }
      }
    };
    rec.onerror = (e) => {
      const map: Record<string, ListenResult> = {
        'no-speech': { ok: false, reason: 'no-speech' },
        'not-allowed': { ok: false, reason: 'denied' },
        'service-not-allowed': { ok: false, reason: 'denied' },
        'audio-capture': { ok: false, reason: 'denied' },
        network: { ok: false, reason: 'network' },
        aborted: { ok: false, reason: 'aborted' },
      };
      error = map[e.error] ?? { ok: false, reason: 'error' };
    };
    rec.onend = () => {
      if (lastAlternatives.length) finish({ ok: true, alternatives: lastAlternatives });
      else finish(error ?? { ok: false, reason: 'no-speech' });
    };
    try {
      rec.start();
    } catch {
      finish({ ok: false, reason: 'error' });
    }
  });
}
