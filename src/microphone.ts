/**
 * Autorização do microfone, pedida ao carregar em JOGAR! quando a partida vai ouvir a criança.
 * Na web é o browser que pergunta; dentro de uma app (como a GameBox) é a app que pede ao sistema.
 * Sem autorização a partida não começa: o jogo mostra o erro em vez de jogar sem ouvir.
 */
import type { Mode } from './settings';

export type MicPermission = 'granted' | 'denied';

/** A partida vai usar o microfone? Só se tiver rondas de dizer a letra e o browser souber ouvir. */
export const needsMicrophone = (mode: Mode, canListen: boolean): boolean => canListen && mode !== 'ouvir';

/** Já há autorização? Não pergunta nada; `false` também quando o browser não sabe dizer. */
export async function microphoneAllowed(nav: Navigator = navigator): Promise<boolean> {
  try {
    const status = await nav.permissions?.query({ name: 'microphone' as PermissionName });
    return status?.state === 'granted';
  } catch {
    return false;
  }
}

/**
 * Pede o microfone (o browser ou o sistema mostram o pedido) e larga-o logo a seguir: quem o usa
 * depois é o reconhecimento de voz. Sem forma de o pedir (browser antigo, página sem HTTPS) conta
 * como recusado.
 */
export async function requestMicrophone(nav: Navigator = navigator): Promise<MicPermission> {
  if (await microphoneAllowed(nav)) return 'granted';
  if (!nav.mediaDevices?.getUserMedia) return 'denied';
  try {
    const stream = await nav.mediaDevices.getUserMedia({ audio: true });
    for (const track of stream.getTracks()) track.stop();
    return 'granted';
  } catch {
    return 'denied';
  }
}
