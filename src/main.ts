import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './styles.css';
import { Fx } from './fx';
import { loadSettings, playsSyllables } from './settings';
import { setSoundEnabled } from './audio';
import { canListen, setSpeechLang, setVoiceEnabled, speak, stopListening, stopSpeaking } from './speech';
import { microphoneAllowed, needsMicrophone } from './microphone';
import { setLang, speechLang, t } from './i18n';
import { MenuScreen } from './ui/menu';
import { GameScreen } from './ui/game';
import { ExploreScreen } from './ui/explore';
import { HistoryScreen } from './ui/history';
import { MicScreen } from './ui/mic';
import { SnakeScreen } from './ui/snake';
import { keepAwake } from './wakelock';

interface Screen {
  el: HTMLElement;
  back(): boolean;
  destroy(): void;
}

const app = document.getElementById('app')!;
const settings = loadSettings();
setSoundEnabled(settings.sound);
setVoiceEnabled(settings.voice);

function applyLang(): void {
  setLang(settings.lang);
  setSpeechLang(speechLang());
  document.title = 'Abecedário - Jogo Interactivo';
}
applyLang();

const fx = new Fx();
document.body.append(fx.canvas);
window.addEventListener('resize', () => fx.resize());

let screen: Screen | null = null;
/** Há uma versão nova do jogo à espera: entra da próxima vez que se volta ao menu. */
let updateReady = false;

function show(next: Screen): void {
  stopListening();
  stopSpeaking();
  fx.clear();
  keepAwake(false);
  screen?.destroy();
  screen = next;
  app.append(next.el);
}

function menu(): void {
  if (updateReady) {
    location.reload();
    return;
  }
  show(new MenuScreen(settings, {
    onPlay: () => void play(),
    onExplore: explore,
    onHistory: () => show(new HistoryScreen(menu)),
    onLang: () => {
      applyLang();
      menu();
      void speak(t.hello);
    },
  }));
}

/**
 * JOGAR! Uma partida que ouve a criança só começa com o microfone autorizado: pede-o primeiro e,
 * se for recusado, fica no erro (tentar outra vez ou menu) em vez de começar.
 */
async function play(): Promise<void> {
  if (!needsMicrophone(settings.mode, canListen()) || (await microphoneAllowed())) {
    startGame();
    return;
  }
  const mic = new MicScreen({ onGranted: startGame, onHome: menu }, playsSyllables(settings));
  show(mic);
  void mic.ask();
}

function startGame(): void {
  const g = new GameScreen(settings, fx, { onHome: menu, onAgain: () => void play(), onSnake: snake });
  show(g);
  // Ecrã sempre ligado enquanto se joga (inclui o ecrã final da partida).
  keepAwake(true);
  void g.start();
}

/** 🐍 Prémio: o jogo da cobra que come as letras por ordem. */
function snake(): void {
  const g = new SnakeScreen(settings, fx, { onHome: menu, onAgain: snake });
  show(g);
  keepAwake(true);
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
  const sw = navigator.serviceWorker;
  // A app instalada no telemóvel pode ficar dias aberta em segundo plano sem recarregar.
  // Quando uma versão nova fica activa, recarrega no menu — nunca a meio de uma partida.
  let controlled = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (!controlled) {
      controlled = true; // primeira instalação: esta página já é a versão actual
      return;
    }
    updateReady = true;
    if (screen instanceof MenuScreen) location.reload();
  });
  window.addEventListener('load', () => {
    sw.register('./sw.js')
      .then((reg) => {
        // Ao voltar à app, vê se há versão nova.
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) void reg.update().catch(() => undefined);
        });
      })
      .catch(() => undefined);
  });
}

menu();
