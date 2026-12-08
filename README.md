# Abc-dario 🔤

Jogo para aprender o **abecedário em português de Portugal**, colorido e com avatares (no estilo do [MathClash](https://github.com/neteinstein/mathclash)). Joga-se **sozinho ou a pares**, no telemóvel ou no computador.

▶ **Jogar:** https://abecedario.pedrovicente.pt/

## Modos

| Modo | Como funciona |
|---|---|
| 🔀 **Os dois** (por omissão) | Mistura os dois modos abaixo, alternando ronda a ronda. A pares joga-se à vez e cada um faz os dois tipos. |
| 👂 **Ouve e escolhe** | O jogo diz o nome de uma letra (“onde está o bê?”) e a criança toca na certa entre **6**. A pares é uma **corrida**: cada um na sua ponta do telemóvel, ganha quem tocar primeiro. |
| 🗣️ **Diz a letra** | Aparece uma letra e a criança diz o nome dela ao microfone (“bê”, “efe”, “agá”…). 3 tentativas, 💡 ajuda e ⏭️ saltar. A pares joga-se **à vez**. Se não houver microfone, um adulto confirma com “Disse bem!”. |
| 📖 **Explorar** | As 26 letras com uma palavra de exemplo (B de Bola ⚽). Toca para ouvir. |

| 📜 **Histórico** | As partidas jogadas **neste dispositivo**, com as letras certas (verde) e falhadas (vermelho) de cada jogador, um resumo por letra e as letras para treinar. |

Opções: só **vogais**, **A–M**, **N–Z** ou **todas**; **maiúsculas**, **minúsculas** ou as duas; partidas de **10, 20 ou 30 letras**. Cada letra certa vale 10 pontos (6 e 3 depois de erros) e 3 seguidas dão bónus 🔥. Acertos e erros têm sons e animações (✓/✗ gigantes, emojis, clarões, tremor). No fim aparecem as estrelas e todas as letras da partida: **verdes** as acertadas à primeira, **vermelhas** as falhadas (toca para ouvir).

**Línguas:** 🇵🇹 português de Portugal (principal), 🇬🇧 inglês e 🇫🇷 francês — muda-se no topo do menu. Muda os textos, a voz, o reconhecimento de voz, os nomes das letras e as palavras de exemplo.

## Voz sem IA nem chaves

Tudo usa a **Web Speech API** do próprio browser — no Android é a voz e o reconhecimento de voz do Google que já vêm no telemóvel:

- **falar**: `speechSynthesis` com uma voz `pt-PT` (ou `en-GB` / `fr-FR`);
- **ouvir**: `SpeechRecognition` na mesma língua, com várias alternativas comparadas com uma tabela de formas como cada letra pode ser ouvida (`src/letters.ts`).

Funciona melhor no **Chrome para Android**. O reconhecimento de voz do Chrome pode precisar de internet.

## Desenvolvimento

```bash
npm install
npm run dev     # servidor local
npm test        # testes (letras, reconhecimento, rondas)
npm run build   # site estático em dist/
```

O workflow **Deploy (GitHub Pages)** publica automaticamente cada push para `main` (Settings → Pages → Source: *GitHub Actions*), no domínio `abecedario.pedrovicente.pt` (CNAME no Cloudflare para `neteinstein.github.io`, sem proxy; domínio definido em Settings → Pages → Custom domain).
