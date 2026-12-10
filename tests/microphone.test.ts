import { describe, expect, it, vi } from 'vitest';
import { microphoneAllowed, needsMicrophone, requestMicrophone } from '../src/microphone';

/** Um `navigator` de mentira: autorização já dada ou não, e um getUserMedia que aceita ou recusa. */
function fakeNavigator(opts: { state?: PermissionState; queryThrows?: boolean; media?: 'ok' | 'denied' | 'none' }) {
  const stop = vi.fn();
  const getUserMedia = vi.fn(() =>
    opts.media === 'denied'
      ? Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
      : Promise.resolve({ getTracks: () => [{ stop }, { stop }] }),
  );
  const nav = {
    permissions:
      opts.state || opts.queryThrows
        ? { query: vi.fn(() => (opts.queryThrows ? Promise.reject(new TypeError('microphone')) : Promise.resolve({ state: opts.state }))) }
        : undefined,
    mediaDevices: opts.media === 'none' ? undefined : { getUserMedia },
  } as unknown as Navigator;
  return { nav, getUserMedia, stop };
}

describe('microfone', () => {
  it('só é preciso quando a partida tem rondas de dizer e o browser sabe ouvir', () => {
    expect(needsMicrophone('dizer', true)).toBe(true);
    expect(needsMicrophone('ambos', true)).toBe(true);
    expect(needsMicrophone('ouvir', true)).toBe(false);
    // Sem reconhecimento de voz o jogo usa o "Disse bem!" de um adulto: não pede o microfone.
    expect(needsMicrophone('dizer', false)).toBe(false);
  });

  it('com autorização já dada não volta a pedir', async () => {
    const { nav, getUserMedia } = fakeNavigator({ state: 'granted', media: 'ok' });
    expect(await microphoneAllowed(nav)).toBe(true);
    expect(await requestMicrophone(nav)).toBe('granted');
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('pede o microfone e larga-o logo a seguir', async () => {
    const { nav, getUserMedia, stop } = fakeNavigator({ state: 'prompt', media: 'ok' });
    expect(await requestMicrophone(nav)).toBe('granted');
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it('recusado é recusado', async () => {
    const { nav } = fakeNavigator({ state: 'prompt', media: 'denied' });
    expect(await requestMicrophone(nav)).toBe('denied');
  });

  it('pede mesmo quando o browser não sabe consultar a autorização', async () => {
    const { nav, getUserMedia } = fakeNavigator({ queryThrows: true, media: 'ok' });
    expect(await microphoneAllowed(nav)).toBe(false);
    expect(await requestMicrophone(nav)).toBe('granted');
    expect(getUserMedia).toHaveBeenCalled();
  });

  it('sem forma de pedir o microfone conta como recusado', async () => {
    const { nav } = fakeNavigator({ media: 'none' });
    expect(await requestMicrophone(nav)).toBe('denied');
  });
});
