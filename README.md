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

## Idiomas
O jogo oferece **Português, English e Español**. Escolha o idioma no menu principal ou em **Configurações → Idioma**.
A escolha é aplicada na hora e fica salva no navegador, sem alterar XP, fases, personagens ou pontuações.
Menus, controles de toque, avisos, HUD, nomes das fases, descrições e progresso são traduzidos. Os nomes dos
personagens e seus bordões originais são preservados. Falas genéricas e o aviso da barraca usam a voz do aparelho
no idioma selecionado quando disponível; os bordões mantêm suas gravações e idiomas próprios.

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
Na primeira fase podem cair até três barracas azuis e amarelas; nas demais, a quantidade e os intervalos variam.
Um aviso marca a queda: saia da área para evitar
20 de dano (na dificuldade normal). Ao pousar, a barraca anuncia **“Barraca Armada”** e fica no cenário por 18
segundos, sem causar mais dano ou bloquear a passagem. Na primeira fase, as quedas têm pelo menos 32 segundos de intervalo
e não começam durante o chefão.

Chegue perto e pressione **E** (ou **ENTRAR** no celular) para se abrigar e ouvir **“Assa Fadaaaaaa!”**.
Dentro dela, o personagem fica protegido e não atira. Pressione E, mova-se ou pule para sair.
Também é possível destruir a barraca com tiros: ela tem 30 de resistência. Se for destruída ou desaparecer,
quem estiver dentro sai automaticamente, com meio segundo de proteção.

## Campanha e níveis do jogador
São 20 fases, com cenários de cidade, floresta, deserto, porto e vulcão, de 15 a 54 inimigos e limites de
3 a 10 barracas por fase. O menu **Campanha** mostra cada mapa, inimigos, barracas, tempo-alvo e melhor pontuação.
Vencer libera a próxima fase; é possível repetir qualquer fase liberada e avançar pelo botão **Próxima fase**.

A pontuação máxima soma todos os inimigos, todas as caixas, o chefe e o bônus integral de tempo. Esse bônus é
mantido ao terminar dentro do tempo-alvo indicado e diminui depois dele. A máxima fica marcada por uma estrela.

Cada 10 pontos rendem 1 XP; a vitória soma mais 200 XP. Os níveis são:

| Nível | Requisito |
|---|---|
| Iniciante | 0 XP |
| Hopefull | 500 XP |
| Villan | 1.500 XP |
| MEMBER | 2.500 XP |
| Loyal | 3.500 XP |
| Schout | 7.000 XP |
| Master | 12.000 XP |
| Power beard | 20.000 XP |
| BEARD OF MAYHEM | Pontuação máxima em **todas as 20 fases** |

**BEARD OF MAYHEM nunca é liberado só por XP, vitórias ou repetição da mesma fase.** O menu de nível mostra
a evolução. XP, fases liberadas e máximas são salvos neste navegador (`fire-beard.progress.v1`), sem exigir
nome ou conexão ao ranking. O progresso começa nesta versão; partidas anteriores não são recuperadas.

## Berinjelas gigantes
Uma berinjela gigante pode cair após um aviso roxo. A queda e o contato no chão causam 30 de dano na dificuldade
normal. Quatro tiros de 10 de dano a destroem, tanto no ar quanto no chão. Destruir não dá pontos extras, mantendo
a máxima fixa por fase. A primeira fase tem até uma queda; a última, até cinco. No chão, ela desaparece após
sete segundos. O abrigo da barraca protege o jogador desse dano.

## Missões aéreas
Depois de vencer uma fase, **Próxima fase** leva a uma missão aérea antes do próximo mapa: são 19 rotas entre
as 20 fases. O avião é visto de cima, com tiros para o topo, inimigos e berinjelas entrando pela parte superior,
cenário com rolagem vertical e cinco paletas. As rotas finais têm mais inimigos e maior velocidade.

Enfrente as ondas por 30 segundos com 3 vidas e depois derrote a **Fortaleza Aérea**: só a destruição do chefe
libera o pouso. Ele tem barra de vida, entrada protegida, ataques anunciados, rajadas direcionadas e em leque,
e fica mais agressivo com metade da vida. Use WASD/setas para voar e Espaço para atirar; no celular, ▲/▼ e ◀/▶
movem o avião e FOGO dispara. ESC ou o botão de pausa interrompem a missão. Se for abatido, tente novamente
sem perder a vitória terrestre. Ao vencer, **Pousar e continuar** inicia a próxima fase com vida normal.

Frascos de **BALM Leave-in**, desenhados em pixel art com corpo âmbar, rótulo preto, faixas rosas e válvula,
descem pelo cenário. Cada coleta sobe um nível do tiro: **triplo → leque de cinco tiros → plasma com dano dobrado**.
A cadência aumenta a cada nível. As melhorias permanecem após dano, chegam no máximo a 3 e reiniciam em uma
nova tentativa. Frascos continuam aparecendo enquanto o nível máximo não foi alcançado, inclusive durante o chefe.

Outros produtos da [linha oficial GlueHair](https://produtos-para-barbearia.gluehair.com.br/produtos-para-barbearia/)
também viram bônus da missão aérea, com embalagens reinterpretadas em pixel art:

| Produto | Efeito no jogo |
|---|---|
| Beard Oil | Escudo que absorve um impacto, válido por até 10 segundos; não acumula cargas |
| After Shave | Recupera uma vida, respeitando o máximo de três; com vida cheia, rende os pontos da coleta |
| Barley Shampoo | Remove os tiros inimigos que estão na tela, preservando os tiros do jogador e os alvos |

Os bônus de apoio aparecem com intervalo mínimo de 12 segundos e continuam depois de alcançar plasma.
Com uma única vida, a próxima queda de apoio prioriza After Shave. Há no máximo dois produtos em queda
ao mesmo tempo. O HUD mostra o escudo e o tempo restante; cada coleta informa seu efeito. Escudo e efeitos
são reiniciados em cada tentativa, sem mudar o XP, ranking ou pontuação máxima terrestre.

O voo tem pontuação própria: 100 por avião, 150 por berinjela, 100 por frasco e 2.000 por chefe destruído. Essa pontuação aparece no resultado
da missão, sem adicionar XP ou alterar ranking, máximas e conquistas das 20 fases terrestres. A última fase
encerra a campanha sem uma nova missão aérea. Mapas já liberados continuam acessíveis pelo menu Campanha.

A logo original **GlueHair** aparece em placas nas fachadas urbanas, nos galpões das docas e nos telhados das
instalações industriais vistas do avião. As placas são raras, espaçadas e têm posições sorteadas de forma estável,
sem aparecer em toda fachada ou mudar de lugar entre quadros. Os cenários naturais permanecem sem placas. A imagem fica em
`public/assets/branding/gluehair.png`, incluída automaticamente no manifesto e no HTML único.

## Ranking
Compartilhado entre todos que jogam no mesmo servidor. O jogador informa o nome uma vez (no fim da partida ou
no menu Ranking) e as partidas seguintes com pelo menos 1 ponto entram sozinhas.

- **Geral (tela inicial):** melhores pontuações de todas as fases e dificuldades, incluindo registros antigos.
  Nenhum filtro é aplicado ao abrir. Cada marca recente identifica sua fase e dificuldade; o histórico é sinalizado.
  Cada jogador mostra seu nível atual e XP acumulado. O título BEARD OF MAYHEM aparece ao completar as 20 fases
  perfeitas em uma mesma dificuldade. Registros antigos sem XP mostram **Nível não registrado**, sem estimar pelo nome ou pontos.
- **Por fase:** as 10 melhores marcas, uma por jogador, com filtros opcionais de fase e dificuldade, recolhidos
  até o jogador abrir **Filtros**. A ordem considera
  pontos, vitória e menor tempo. Sua posição também aparece quando estiver fora das dez primeiras.
- **Campanha:** nível, XP acumulado, fases concluídas e fases perfeitas na dificuldade escolhida. A ordem prioriza
  fases perfeitas, fases concluídas, XP e soma das melhores pontuações. BEARD OF MAYHEM exige as 20 perfeitas
  nessa dificuldade; repetir uma fase apenas para ganhar XP não libera esse nível.
- **Detalhes:** personagem, resultado, data, pontos/máxima, tempo/tempo-alvo, abates, caixas, vida restante,
  tiros, acertos, precisão, dano recebido, cura, barracas e berinjelas destruídas e XP da partida.

O perfil online é identificado por um cookie privado deste navegador; nomes iguais não juntam jogadores.
Limpar o cookie ou mudar de navegador cria outro perfil. O XP online soma partidas enviadas nas três dificuldades,
enquanto conquistas e melhores marcas ficam separadas por dificuldade. Reenviar a mesma partida após uma falha
não duplica XP. O progresso local da campanha continua independente e preservado.

O ranking online começa a contabilizar as novas partidas enviadas. As pontuações antigas ficam no filtro
**Histórico anterior**, sem atribuir fases, XP ou estatísticas que não foram registradas. Na migração, o arquivo
original recebe uma cópia `.v1-backup`.

O servidor (`scripts/serve.mjs`, rota `/api/ranking`) guarda os perfis em `ranking.json`, ao lado da pasta servida
(ou em `RANKING_FILE`), e aceita um novo envio a cada 10 s por IP. O build gera `assets/ranking-catalog.json`
com as regras reais de fases e personagens, usadas pelo servidor para conferir pontuação e calcular XP e perfeição.
Sem esse servidor (por exemplo, no HTML único ou num host estático), o jogo funciona normalmente e o ranking
aparece como indisponível. Para zerar o ranking online, apague o `ranking.json`.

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
