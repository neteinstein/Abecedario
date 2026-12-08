// Mantém o ecrã ligado durante o jogo (Screen Wake Lock API).
// O browser larga o bloqueio sempre que a página fica escondida, por isso volta a pedi-lo quando ela regressa.

interface Sentinel {
  released: boolean;
  release(): Promise<void>;
}
type WakeLockNavigator = Navigator & { wakeLock?: { request(type: 'screen'): Promise<Sentinel> } };

let wanted = false;
let sentinel: Sentinel | null = null;
let pending: Promise<void> | null = null;

async function acquire(): Promise<void> {
  const api = (navigator as WakeLockNavigator).wakeLock;
  if (!api || document.hidden || (sentinel && !sentinel.released)) return;
  if (pending) return pending;
  pending = (async () => {
    try {
      const lock = await api.request('screen');
      // The match may have ended while the request was in flight.
      if (wanted) sentinel = lock;
      else await lock.release();
    } catch {
      /* not allowed (battery saver, iframe policy…): the screen may sleep */
    } finally {
      pending = null;
    }
  })();
  return pending;
}

export function keepAwake(on: boolean): void {
  wanted = on;
  if (on) {
    void acquire();
    return;
  }
  const lock = sentinel;
  sentinel = null;
  lock?.release().catch(() => undefined);
}

document.addEventListener('visibilitychange', () => {
  if (wanted && !document.hidden) void acquire();
});
