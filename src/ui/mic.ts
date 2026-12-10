import { sfx } from '../audio';
import { t } from '../i18n';
import { requestMicrophone } from '../microphone';
import { h } from './dom';
import { ICONS } from './icons';

export interface MicCallbacks {
  /** Há microfone: começa a partida. */
  onGranted(): void;
  onHome(): void;
}

/**
 * 🎤 Antes de uma partida que ouve a criança: pede o microfone e, se for recusado, mostra o erro
 * com "Tentar outra vez" e "Menu". A partida só começa com autorização.
 */
export class MicScreen {
  readonly el: HTMLDivElement;
  private readonly card: HTMLDivElement;
  private asking = false;

  constructor(private readonly cb: MicCallbacks) {
    this.el = h('div', { class: 'screen mic-screen' });
    this.card = h('div', { class: 'dialog-card mic-card', attrs: { role: 'alertdialog', 'aria-live': 'polite' } });
    this.el.append(h('div', { class: 'dialog' }, this.card));
  }

  /** Pede (ou volta a pedir) o microfone. */
  async ask(): Promise<void> {
    if (this.asking) return;
    this.asking = true;
    this.render('🎤', t.micAskTitle, t.micAsk);
    const result = await requestMicrophone();
    this.asking = false;
    if (!this.el.isConnected) return;
    if (result === 'granted') this.cb.onGranted();
    else this.showDenied();
  }

  private showDenied(): void {
    sfx.wrong();
    const retry = h('button', { class: 'btn btn-primary', html: `${ICONS.again}<span>${t.micRetry}</span>` });
    const home = h('button', { class: 'btn', html: `${ICONS.home}<span>${t.menu}</span>` });
    retry.addEventListener('click', () => {
      sfx.tap();
      void this.ask();
    });
    home.addEventListener('click', () => {
      sfx.tap();
      this.cb.onHome();
    });
    this.render('🚫', t.micDeniedTitle, t.micDenied, h('div', { class: 'dialog-btns' }, retry, home));
    retry.focus();
  }

  private render(emoji: string, title: string, text: string, ...extra: HTMLElement[]): void {
    this.card.replaceChildren(
      h('div', { class: 'mic-emoji', text: emoji, attrs: { 'aria-hidden': 'true' } }),
      h('h2', { text: title }),
      h('p', { text }),
      ...extra,
    );
  }

  /** Botão "voltar" do Android: volta ao menu. */
  back(): boolean {
    return false;
  }

  destroy(): void {
    this.el.remove();
  }
}
