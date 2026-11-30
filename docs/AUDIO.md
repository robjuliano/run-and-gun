# Áudio

Sem arquivos, efeitos e música são sintetizados. As falas usam a **voz do próprio aparelho** (Web Speech API),
em pt-BR (o bordão do Jaques em es-ES), com o tom ajustado por `voicePitch`. O timbre varia entre aparelhos e
não imita a pessoa. Se o navegador não tiver essa função ou o idioma, toca um "balbucio" sintetizado.
Um arquivo gravado sempre tem prioridade.

## Voz Fina
Ligada por padrão (Configurações > Voz). A voz do aparelho e as gravações ficam agudas e rápidas, e há gritos
sintetizados (`systems/audio/scream.ts`) ao levar dano, morrer e vencer. Os gritos não dependem de voz do aparelho.
Um arquivo gravado substitui o grito naquele evento. Escolha NORMAL para desligar.

## Vozes
Coloque em `public/assets/audio/voices/<id>/<evento>-<n>.mp3`, por exemplo `voices/rob/victory-1.mp3`.

| Evento | Prefixo do arquivo |
|---|---|
| Seleção | `select` |
| Início da fase | `level-start` |
| Disparo | `shoot` |
| Dano | `damage` |
| Inimigo derrotado | `enemy-defeated` |
| Pouca vida | `low-health` |
| Chefão | `boss` |
| Morte | `death` |
| Vitória | `victory` |
| Inatividade (10 s) | `idle` |

A quantidade de arquivos acompanha a quantidade de textos do evento (`texts` no personagem): três textos
significam `-1`, `-2` e `-3`. Para usar outro formato ou nome, ajuste o campo `file` na configuração.
Depois, rode `npm run build` (ou reinicie o `npm run dev`).

## Gerar vozes genéricas
Em um computador com internet e Python:

```bash
python -m pip install edge-tts
npm install
npm run vozes
npm run build:single
```

`npm run vozes -- --listar` mostra o que será criado. Para trocar por uma gravação real, substitua o MP3.
O `edge-tts` é um pacote de terceiros que usa o serviço de voz da Microsoft; confira os termos de uso antes de publicar.

## Música e efeitos
Sem arquivo, a música é uma trilha rock/metal chiptune sintetizada em `systems/audio/music.ts` (fase a 150 BPM,
chefão a 180 BPM): guitarra distorcida, baixo, guitarra solo e bateria. As músicas ficam escritas como texto
(compassos de 16 semicolcheias, notação explicada no topo do arquivo), fáceis de editar. Um arquivo gravado
substitui a trilha sintetizada:

- `audio/music/level.mp3` e `audio/music/boss.mp3`
- `audio/sfx/<nome>.mp3`: `shoot`, `enemyShot`, `jump`, `hit`, `hurt`, `explosion`, `pickup`, `gate`, `ui`

Música e efeitos aceitam `.mp3`, `.ogg`, `.wav` ou `.m4a` (`.mp3` e `.wav` são os mais compatíveis).

## Controle de excesso
O pouso das barracas toca `public/assets/audio/announcer/tent-landed.mp3` com a frase **“Barraca Armada”**.
Esse aviso usa o volume de vozes e tem prioridade sobre falas comuns; sem o arquivo, usa a voz do aparelho.
Entrar na barraca toca `public/assets/audio/announcer/tent-entered.mp3`, com **“Assa Fadaaaaaa!”**, seguindo o mesmo volume e prioridade.
Para recriar o MP3: `python -m edge_tts --voice=pt-BR-AntonioNeural --text="Barraca Armada" --write-media=public/assets/audio/announcer/tent-landed.mp3`.

`systems/audio/voiceDirector.ts`: sorteio sem repetir a última fala, intervalo e chance por evento, uma fala
por vez, interrupção só por evento mais importante. Volumes de música, efeitos e vozes ficam em Configurações.
Navegadores liberam áudio somente após o primeiro toque ou tecla.
