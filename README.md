# Fire Beard

Run and gun 2D casual, jogável no navegador (computador e celular), com personagens do grupo.

> **Stack:** TypeScript + **Canvas 2D**. A especificação pedia Phaser 3, Vite e Vitest, mas o ambiente em que o MVP
> foi criado não permitia instalar pacotes. Foram usados esbuild (build), `node:test` (unitários) e Playwright
> (navegador). Veja "Decisões" em `docs/ARCHITECTURE.md`.

## Requisitos
Node.js 20 ou superior.

## Comandos
| Ação | Comando |
|---|---|
| Instalar dependências | `npm install` |
| Rodar localmente (http://localhost:5173) | `npm run dev` |
| Build de produção (`dist/`) | `npm run build` |
| Ver o build (http://localhost:4173) | `npm run preview` |
| Jogo em um único HTML (`dist-single/index.html`) | `npm run build:single` |
| Testes unitários | `npm test` |
| Testes no navegador (capturas em `test-results/`) | `npm run test:e2e` |
| Exportar sprites provisórios | `npm run sprites` |

Para os testes no navegador, instale o Chromium com `npx playwright install chromium`
(ou aponte `CHROME_PATH` para um Chrome instalado).

Observação: não há `package-lock.json`; o primeiro `npm install` o cria (faça commit dele).

## Controles
| Ação | Teclado | Toque |
|---|---|---|
| Mover | A/D ou setas | ◀ ▶ |
| Correr | Shift | toque duplo na direção |
| Pular | W ou ▲ | PULO |
| Agachar | S ou ▼ | ▼ |
| Entrar/sair da barraca | E | ENTRAR / SAIR (perto da barraca) |
| Atirar | Espaço | FOGO |
| Descer de plataforma | S + W | ▼ + PULO |
| Pausar | ESC | II |

## Barracas
Durante a fase podem cair até três barracas azuis e amarelas. Um aviso marca a queda: saia da área para evitar
20 de dano (na dificuldade normal). Ao pousar, a barraca anuncia **“Barraca Armada”** e fica no cenário por 18
segundos, sem causar mais dano ou bloquear a passagem. As quedas têm pelo menos 32 segundos de intervalo
e não começam durante o chefão.

Chegue perto e pressione **E** (ou **ENTRAR** no celular) para se abrigar e ouvir **“Assa Fadaaaaaa!”**.
Dentro dela, o personagem fica protegido e não atira. Pressione E, mova-se ou pule para sair.
Também é possível destruir a barraca com tiros: ela tem 30 de resistência. Se for destruída ou desaparecer,
quem estiver dentro sai automaticamente, com meio segundo de proteção.

## Ranking
Compartilhado entre todos que jogam no mesmo servidor. O jogador informa o nome uma vez (no fim da partida ou
no menu Ranking) e as partidas seguintes com pelo menos 1 ponto entram sozinhas. O servidor (`scripts/serve.mjs`,
rota `/api/ranking`) guarda as 100 melhores em `ranking.json`, ao lado da pasta servida (ou em `RANKING_FILE`),
e aceita um envio a cada 10 s por IP. Sem esse servidor (por exemplo, no HTML único ou num host estático), o jogo
funciona normalmente e o ranking aparece como indisponível. Para zerar o ranking, apague o `ranking.json`.

## Publicar
O conteúdo de `dist/` é um site estático com caminhos relativos: envie a pasta para GitHub Pages, Netlify,
Vercel, Cloudflare Pages ou qualquer servidor web. Abra por HTTP(S). Para abrir direto do arquivo ou enviar
a um amigo, use `npm run build:single`. Antes de publicar com a aparência e as vozes dos amigos, peça o OK de cada um.

## Guias
- [Arquitetura, novos inimigos, fases e dificuldade](docs/ARCHITECTURE.md)
- [Personagens](docs/CHARACTERS.md)
- [Áudio](docs/AUDIO.md)
- [Sprites e outros recursos](docs/ASSETS.md)
- [Roadmap](docs/ROADMAP.md)
