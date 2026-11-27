# Arquitetura

```
teclado/toque/bot -> PlayerCommand -> Simulation.step() -> GameState (JSON) -> Renderer
                                              |
                                          GameEvent[] -> áudio, efeitos, banners
```

| Pasta (`src/game/`) | Responsabilidade |
|---|---|
| `config/` | Balanceamento, personagens, inimigos, fases, dificuldade |
| `entities/` | Comportamento de jogador, inimigos e chefão (sem DOM) |
| `systems/` | Simulação, física, combate, spawn, áudio, entrada |
| `events/` | Tipos de eventos de jogo |
| `render/` | Desenho em canvas, pixel art, parallax, HUD |
| `scenes/` | `App`: troca de cenas e laço principal |
| `ui/` | Menus em HTML/CSS |
| `types/`, `utils/` | Estado, comandos, RNG, preferências, bot de teste |

## Criar um inimigo
1. Acrescente o tipo em `EnemyKind` (`types/index.ts`).
2. Adicione os atributos em `config/enemies/index.ts`.
3. Escreva o comportamento em `entities/enemies/<nome>.ts` e registre em `BRAINS`.
4. Crie o sprite em `render/sprites.ts` e associe em `render/renderer.ts` (`sheets` e `drawEnemy`).
5. Use o novo tipo nos `spawns` da fase.

## Configurar uma fase
Copie `config/levels/level1.ts` (sólidos, plataformas, caixas, itens, seções com portões, spawns e arena),
registre em `config/levels/index.ts` e passe o `levelId` para `Simulation` (hoje `App.start` usa a padrão;
ainda não há tela de escolha de fase). Mantenha obstáculos com até ~40 px (o salto alcança ~60 px) e
`triggerX` cerca de 320 px antes do inimigo. Todas as fases usam o mesmo chefão.

## Dificuldade
`config/difficulty/` já tem fácil, normal e difícil; só o normal está disponível e não há seletor na interface.
Multiplicadores: vida, dano, velocidade, frequência de ataque e cura. Quantidade: campo `onlyOn` no spawn.

## Preparação para multiplayer
- Entidades com ID; estado puro e serializável; aleatoriedade com semente; passo fixo de 60 Hz.
- `step()` recebe um comando por jogador e aceita vários jogadores (testado com dois).
- Ainda falta: câmera, HUD e menus para vários jogadores, protocolo de rede, predição e reconciliação.
  O determinismo foi testado só dentro do mesmo motor JavaScript; planeje um servidor autoritativo.

## Decisões
- **Canvas 2D no lugar de Phaser:** sem acesso a pacotes. Como a simulação não depende do renderizador,
  uma migração para Phaser troca `render/`, `scenes/` e parte de `systems/audio` e `input`.
- Menus em HTML: responsivos e navegáveis por toque e teclado.
- Portões por seção garantem os 15 inimigos (3, 7, 5), ativados por zonas.
- Botão extra de agachar no celular e toque duplo para correr.
- Pool fixo de 96 projéteis e 220 partículas.
- Manifesto de assets: só se carrega o que existe, evitando erros 404.
- `?debug` na URL expõe `window.__game` para testes.
