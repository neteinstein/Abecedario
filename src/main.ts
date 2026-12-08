import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './styles.css';
import { Fx } from './fx';
import { loadSettings } from './settings';
import { setSoundEnabled } from './audio';
import { setVoiceEnabled, stopListening, stopSpeaking } from './speech';
import { MenuScreen } from './ui/menu';
import { GameScreen } from './ui/game';
import { ExploreScreen } from './ui/explore';

interface Screen {
  el: HTMLElement;
  back(): boolean;
  destroy(): void;
}

const app = document.getElementById('app')!;
const settings = loadSettings();
setSoundEnabled(settings.sound);
setVoiceEnabled(settings.voice);

const fx = new Fx();
document.body.append(fx.canvas);
window.addEventListener('resize', () => fx.resize());

let screen: Screen | null = null;

function show(next: Screen): void {
  stopListening();
  stopSpeaking();
  fx.clear();
  screen?.destroy();
  screen = next;
  app.append(next.el);
}

function menu(): void {
  show(new MenuScreen(settings, { onPlay: play, onExplore: explore }));
}

function play(): void {
  const g = new GameScreen(settings, fx, { onHome: menu, onAgain: play });
  show(g);
  void g.start();
}

function explore(): void {
  show(new ExploreScreen(menu));
}

// Botão/gesto "voltar": dentro do jogo pausa; no explorar volta ao menu.
history.pushState(null, '', location.href);
window.addEventListener('popstate', () => {
  if (screen && !screen.back() && !(screen instanceof MenuScreen)) menu();
  history.pushState(null, '', location.href);
});

// Ao esconder a app (trocar de app, bloquear o ecrã) cala a voz e o microfone.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopListening();
    stopSpeaking();
  }
});

let last = performance.now();
function loop(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fx.update(dt);
  fx.draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}

menu();
