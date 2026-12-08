# Abecedário 🔤

Jogo para aprender o **abecedário em português de Portugal**, colorido e com avatares (no estilo do [MathClash](https://github.com/neteinstein/mathclash)). Joga-se **sozinho ou a pares**, no telemóvel ou no computador.

▶ **Jogar:** https://neteinstein.github.io/abecedario/

## Modos

| Modo | Como funciona |
|---|---|
| 👂 **Ouve e escolhe** | O jogo diz o nome de uma letra (“onde está o bê?”) e a criança toca na certa entre **6**. A pares é uma **corrida**: cada um na sua ponta do telemóvel, ganha quem tocar primeiro. |
| 🗣️ **Diz a letra** | Aparece uma letra e a criança diz o nome dela ao microfone (“bê”, “efe”, “agá”…). 3 tentativas, 💡 ajuda e ⏭️ saltar. A pares joga-se **à vez**. Se não houver microfone, um adulto confirma com “Disse bem!”. |
| 📖 **Explorar** | As 26 letras com uma palavra de exemplo (B de Bola ⚽). Toca para ouvir. |

Opções: só **vogais**, **A–M**, **N–Z** ou **todas**; **maiúsculas**, **minúsculas** ou as duas; número de letras por partida. Cada letra certa vale 10 pontos (6 e 3 depois de erros) e 3 seguidas dão bónus 🔥. No fim aparecem as estrelas e as letras para treinar.

## Voz sem IA nem chaves

Tudo usa a **Web Speech API** do próprio browser — no Android é a voz e o reconhecimento de voz do Google que já vêm no telemóvel:

- **falar**: `speechSynthesis` com uma voz `pt-PT`;
- **ouvir**: `SpeechRecognition` em `pt-PT`, com várias alternativas comparadas com uma tabela de formas como cada letra pode ser ouvida (`src/letters.ts`).

Funciona melhor no **Chrome para Android**. O reconhecimento de voz do Chrome pode precisar de internet.

## Desenvolvimento

```bash
npm install
npm run dev     # servidor local
npm test        # testes (letras, reconhecimento, rondas)
npm run build   # site estático em dist/
```

O workflow **Deploy (GitHub Pages)** publica automaticamente cada push para `main` (Settings → Pages → Source: *GitHub Actions*).
