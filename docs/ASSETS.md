# Recursos gráficos

Toda a arte atual é provisória, original e gerada por código. `npm run sprites` exporta modelos para
`docs/sprite-templates/`. Para substituir, salve o PNG (fundo transparente, mesmo layout) e refaça o build.

| Arquivo em `public/assets/` | Tamanho | Quadros |
|---|---|---|
| `characters/<id>.png` | 608×40 | 19 quadros 32×40, olhando para a direita |
| `characters/<id>-avatar.png` | 100×120 (proporção 5:6) | retrato da seleção; os 12 amigos usam recortes das fotos em pixel art, com fundo em faixas roxas |
| `enemies/melee.png` | 192×40 | 0-3 andar, 4 preparar, 5 golpe |
| `enemies/ranged.png` | 96×40 | parado, mirar, disparo |
| `bosses/boss.png` | 264×72 | 3 quadros 88×72 (normal, carregando, furioso), olhando para a esquerda |
| `tilesets/crate.png` | 22×22 | caixa |
| `tilesets/ground.png` | livre | textura repetida em chão e obstáculos |
| `effects/medkit.png` | 14×14 | item de vida |
| `backgrounds/far.png`, `mid.png`, `near.png` | largura livre × 270 | camadas de parallax |

Quadros do jogador: 0-1 parado, 2-5 andar, 6-9 correr, 10 salto, 11 agachado, 12-13 atirando,
14 atirando agachado, 15 dano, 16-18 morte. Outros tamanhos de quadro: ajuste `spriteSheet` e `animations`
do personagem (os pés ficam na base e no centro). O contorno claro só é aplicado aos sprites provisórios.
