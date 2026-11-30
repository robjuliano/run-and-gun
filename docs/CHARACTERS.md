# Personagens

![Prévia](personagens.png)

Os retratos da tela de seleção vêm das fotos enviadas (`public/assets/characters/*-avatar.png`); apague o arquivo para voltar ao retrato desenhado por código.

Há 13 personagens do grupo (`config/characters/friends.ts`) e o genérico Zé Novato (`rookie.ts`).
Descrições e atributos são **provisórios**.

| Personagem | ID (usado nos arquivos) | Bordão |
|---|---|---|
| Robson | `rob` | Moda foca! |
| Jaques | `jaques` | Lo necesito! |
| José | `jose` | Bota fogo em tudo! |
| Aguiar | `bri` | Como se fosse normal! |
| Leandro | `leandro` | Eu filmo de trás pra frente! |
| Heros | `heros` | Nazarento você, né? |
| Toom | `toom` | Adoro as véia, manda tudo pra cá! |
| Babu | `babu` | IA pra mim é lixo! |
| Borges | `borges` | Assa Fada! |
| Julio | `julio` | Rank UP! |
| Serjones | `sejones` | Berinjela é LIFE! |
| Bearded666 | `bearded666` | Swing that club, if you know what i mean! |
| Mike Baguncinha | `mike` | Sabores |

O bordão do Bearded666 usa voz em inglês (`en-US`); as demais falas usam os textos padrão em português.

O campo `catchphrase` vira a fala de seleção (`select-1`), início (`level-start-1`) e vitória (`victory-1`)
e a primeira fala de inimigo derrotado (`enemy-defeated-1`). As demais falas são provisórias. O visual foi desenhado a partir das fotos
(boné, cabelo, barba, óculos, roupas). Na foto em preto e branco (Heros), as cores foram escolhidas.
Calças e sapatos que não apareciam nas fotos também são suposições.

## Adicionar um personagem
```ts
export const NOVO = defineCharacter({
  id: 'novo',                      // minúsculas, números e hífen
  name: 'Novo', description: 'Frase curta.',
  maxHealth: 110,                  // opcionais: walkSpeed, runSpeed, jumpForce, damage, fireCooldown, voicePitch
  look: { skin: '#d9a07a', hair: '#222222', hairStyle: 'short', shirt: '#335577', pants: '#222233',
          shoes: '#111111', accent: '#ffcc00', beard: { color: '#222222', length: 4 } },
  texts: { victory: ['Bordão 1', 'Bordão 2'] },   // eventos omitidos usam o texto padrão
});
```
Inclua em `CHARACTERS` (`config/characters/index.ts`) e rode `npm test`, que valida a configuração.
Nenhuma lógica central precisa mudar.

As cores do sprite do Serjones foram escolhidas a partir da foto em preto e branco.

`look` aceita `cap` (`backward: true` para boné para trás), `beard` (`length` de 0 a 8, `tip` para pontas grisalhas), `glasses` (`clear`/`dark`), `glassesFrame` (cor da armação),
`vest`, `sleeves`, `emblem`, `headband` e `wide`.

Para controlar animações, quadros ou caminhos, escreva o objeto `CharacterConfig` completo.
O campo `special` (habilidade) é só configuração: ainda não há efeito no jogo.
