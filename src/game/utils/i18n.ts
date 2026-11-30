import type { VoiceLine } from '../config/characters/types';

export const LANGUAGES = ['pt', 'en', 'es'] as const;
export type Language = typeof LANGUAGES[number];
let current: Language = 'pt';
export const getLanguage = (): Language => current;
export const languageLocale = (): string => ({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' })[current];
export function setLanguage(language: Language): void { current = LANGUAGES.includes(language) ? language : 'pt'; }

/** Português é a referência. Os mesmos marcadores nomeados existem nos três idiomas. */
export const TRANSLATIONS: [string, string, string][] = [
  ['Run and gun entre amigos', 'Run and gun with friends', 'Run and gun entre amigos'],
  ['Jogador: {name}', 'Player: {name}', 'Jugador: {name}'],
  ['Jogar · Fase {n}', 'Play · Stage {n}', 'Jugar · Fase {n}'],
  ['Campanha · 20 fases', 'Campaign · 20 stages', 'Campaña · 20 fases'],
  ['Selecionar personagem', 'Choose character', 'Elegir personaje'],
  ['Nível: {name}', 'Rank: {name}', 'Rango: {name}'],
  ['Ranking', 'Leaderboard', 'Clasificación'], ['Configurações', 'Settings', 'Configuración'], ['Controles', 'Controls', 'Controles'],
  ['Idioma', 'Language', 'Idioma'], ['Voltar', 'Back', 'Volver'], ['← Voltar', '← Back', '← Volver'],
  ['Iniciante', 'Beginner', 'Principiante'], ['Título máximo conquistado!', 'Highest rank achieved!', '¡Rango máximo alcanzado!'],
  ['{n}/20 fases com pontuação máxima para BEARD OF MAYHEM', '{n}/20 perfect stages toward BEARD OF MAYHEM', '{n}/20 fases perfectas para BEARD OF MAYHEM'],
  ['{xp} XP · faltam {remaining} XP para {rank}', '{xp} XP · {remaining} XP to {rank}', '{xp} XP · faltan {remaining} XP para {rank}'],
  ['RANK UP!', 'RANK UP!', '¡SUBES DE RANGO!'], ['PONTUAÇÃO MÁXIMA!', 'PERFECT SCORE!', '¡PUNTUACIÓN MÁXIMA!'],
  ['Sua jornada', 'Your journey', 'Tu recorrido'],
  ['10 pontos = 1 XP · vitória = +200 XP. Progresso salvo neste navegador.', '10 points = 1 XP · victory = +200 XP. Progress saved in this browser.', '10 puntos = 1 XP · victoria = +200 XP. Progreso guardado en este navegador.'],
  ['Pontuação máxima em {n}/20 fases. BEARD OF MAYHEM exige as 20, independentemente do XP.', 'Perfect scores on {n}/20 stages. BEARD OF MAYHEM requires all 20, regardless of XP.', 'Puntuación máxima en {n}/20 fases. BEARD OF MAYHEM exige las 20, sin importar el XP.'],
  ['Máxima nas 20 fases', 'Perfect scores on all 20 stages', 'Puntuación máxima en las 20 fases'],
  ['{wins}/20 vitórias · {perfect}/20 pontuações máximas', '{wins}/20 victories · {perfect}/20 perfect scores', '{wins}/20 victorias · {perfect}/20 puntuaciones máximas'],
  ['Vença para liberar a próxima. Para a máxima: todos os inimigos e caixas, chefe derrotado dentro do tempo-alvo.', 'Win to unlock the next stage. For a perfect score: defeat every enemy, destroy every crate and beat the boss within the target time.', 'Gana para desbloquear la siguiente fase. Para la máxima: elimina a todos los enemigos, destruye todas las cajas y vence al jefe dentro del tiempo objetivo.'],
  ['Jogar fase', 'Play stage', 'Jugar fase'], ['Vença a fase {n}', 'Beat stage {n}', 'Supera la fase {n}'],
  ['FASE {n}', 'STAGE {n}', 'FASE {n}'], ['★ MÁXIMA', '★ PERFECT', '★ MÁXIMA'], ['✔ CONCLUÍDA', '✔ COMPLETE', '✔ COMPLETADA'],
  ['LIBERADA', 'UNLOCKED', 'DESBLOQUEADA'], ['BLOQUEADA', 'LOCKED', 'BLOQUEADA'],
  ['{enemies} inimigos · até {tents} barracas', '{enemies} enemies · up to {tents} tents', '{enemies} enemigos · hasta {tents} tiendas'],
  ['Melhor: {score} / {max}', 'Best: {score} / {max}', 'Mejor: {score} / {max}'], ['Tempo-alvo: {time}', 'Target time: {time}', 'Tiempo objetivo: {time}'],
  ['✔ Selecionado', '✔ Selected', '✔ Elegido'], ['Selecionar', 'Select', 'Elegir'], ['Retrato de {name}', 'Portrait of {name}', 'Retrato de {name}'],
  ['Vida {hp} · Dano {damage}', 'Health {hp} · Damage {damage}', 'Salud {hp} · Daño {damage}'], ['Vel. {speed}', 'Speed {speed}', 'Vel. {speed}'],
  ['Escolha seu personagem', 'Choose your character', 'Elige tu personaje'], ['{n} personagens · Escolha e entre na ação', '{n} characters · Choose and jump into action', '{n} personajes · Elige y entra en acción'],
  ['Selecionado: ', 'Selected: ', 'Elegido: '], ['Jogar com {name}', 'Play as {name}', 'Jugar con {name}'],
  ['Balões de fala: {value}', 'Speech bubbles: {value}', 'Bocadillos: {value}'], ['SIM', 'YES', 'SÍ'], ['NÃO', 'NO', 'NO'],
  ['Voz: {style}', 'Voice: {style}', 'Voz: {style}'], ['FINA (engraçada)', 'HIGH (funny)', 'AGUDA (divertida)'], ['NORMAL', 'NORMAL', 'NORMAL'],
  ['Música', 'Music', 'Música'], ['Efeitos', 'Effects', 'Efectos'], ['Vozes', 'Voices', 'Voces'], ['Dificuldade: {name}', 'Difficulty: {name}', 'Dificultad: {name}'],
  ['Fácil', 'Easy', 'Fácil'], ['Normal', 'Normal', 'Normal'], ['Difícil', 'Hard', 'Difícil'],
  ['Ação', 'Action', 'Acción'], ['Teclado', 'Keyboard', 'Teclado'], ['Toque', 'Touch', 'Táctil'], ['Mover', 'Move', 'Mover'],
  ['Correr', 'Run', 'Correr'], ['toque 2x', 'double tap', 'doble toque'], ['Pular', 'Jump', 'Saltar'], ['PULO', 'JUMP', 'SALTO'],
  ['Agachar', 'Crouch', 'Agacharse'], ['Atirar', 'Shoot', 'Disparar'], ['Espaço', 'Space', 'Espacio'], ['FOGO', 'FIRE', 'FUEGO'],
  ['Barraca: entrar/sair', 'Tent: enter/exit', 'Tienda: entrar/salir'], ['ENTRAR / SAIR', 'ENTER / EXIT', 'ENTRAR / SALIR'],
  ['Pausar', 'Pause', 'Pausar'], ['Descer', 'Drop down', 'Bajar'], ['Tiro rosa baixo: pule. Tiro alto: agache.', 'Low pink shot: jump. High shot: crouch.', 'Disparo rosa bajo: salta. Disparo alto: agáchate.'],
  ['Seu nome', 'Your name', 'Tu nombre'], ['Nome no ranking', 'Leaderboard name', 'Nombre en la clasificación'],
  ['Jogando como {name}. Partidas com pontos entram sozinhas.', 'Playing as {name}. Scored runs are submitted automatically.', 'Jugando como {name}. Las partidas con puntos se envían automáticamente.'],
  ['Salve seu nome e jogue: partidas com pontos entram no ranking.', 'Save your name and play: scored runs enter the leaderboard.', 'Guarda tu nombre y juega: las partidas con puntos entran en la clasificación.'],
  ['Salvar', 'Save', 'Guardar'], ['Carregando...', 'Loading...', 'Cargando...'],
  ['Você ficou em {n}º lugar!', 'You placed #{n}!', '¡Terminaste en el puesto {n}!'], ['Dessa vez não entrou no ranking.', 'This run did not make the leaderboard.', 'Esta partida no entró en la clasificación.'],
  ['Nome', 'Name', 'Nombre'], ['Personagem', 'Character', 'Personaje'], ['Pontos', 'Score', 'Puntos'], ['Tempo', 'Time', 'Tiempo'],
  ['Ninguém no ranking ainda. Seja o primeiro!', 'No scores yet. Be the first!', 'Todavía no hay puntuaciones. ¡Sé el primero!'],
  ['Pausa', 'Paused', 'Pausa'], ['Continuar', 'Resume', 'Continuar'], ['Reiniciar fase', 'Restart stage', 'Reiniciar fase'], ['Voltar ao menu', 'Main menu', 'Menú principal'],
  ['Pontuação / máxima', 'Score / maximum', 'Puntuación / máxima'], ['Inimigos derrotados', 'Enemies defeated', 'Enemigos derrotados'],
  ['VITÓRIA!', 'VICTORY!', '¡VICTORIA!'], ['VOCÊ CAIU', 'YOU FELL', 'HAS CAÍDO'], ['Próxima fase →', 'Next stage →', 'Siguiente fase →'],
  ['Entrar no ranking', 'Join leaderboard', 'Entrar en la clasificación'], ['Enviando para o ranking...', 'Submitting score...', 'Enviando puntuación...'],
  ['Diga seu nome para salvar esta partida no ranking.', 'Enter your name to submit this run.', 'Escribe tu nombre para guardar esta partida.'],
  ['✔ Nome salvo: {name}. Agora jogue e faça pontos para aparecer aqui.', '✔ Name saved: {name}. Play and score points to appear here.', '✔ Nombre guardado: {name}. Juega y consigue puntos para aparecer aquí.'],
  ['Jogar novamente', 'Play again', 'Jugar de nuevo'], ['Tentar novamente', 'Try again', 'Reintentar'],
  ['Ranking indisponível agora (sem conexão com o servidor).', 'Leaderboard unavailable (no server connection).', 'Clasificación no disponible (sin conexión al servidor).'],
  ['Faça pelo menos 1 ponto para entrar no ranking.', 'Score at least 1 point to join the leaderboard.', 'Consigue al menos 1 punto para entrar en la clasificación.'],
  ['Não deu para salvar no ranking. Tente novamente mais tarde.', 'Could not save your score. Please try again later.', 'No se pudo guardar la puntuación. Inténtalo más tarde.'],
  ['CHEFÃO!', 'BOSS!', '¡JEFE!'], ['ÁREA LIMPA!', 'AREA CLEAR!', '¡ZONA DESPEJADA!'], ['ELE FICOU BRAVO!', 'NOW HE IS ANGRY!', '¡AHORA ESTÁ FURIOSO!'],
  ['SAIR', 'EXIT', 'SALIR'], ['ENTRAR', 'ENTER', 'ENTRAR'], ['Sair da barraca', 'Exit tent', 'Salir de la tienda'], ['Entrar na barraca', 'Enter tent', 'Entrar en la tienda'],
  ['Área do jogo', 'Game area', 'Área de juego'], ['Esquerda', 'Left', 'Izquierda'], ['Direita', 'Right', 'Derecha'],
  ['Gire o aparelho para a horizontal', 'Rotate your device to landscape', 'Gira el dispositivo a horizontal'], ['Jogar assim mesmo', 'Play anyway', 'Jugar de todos modos'],
  ['E ou movimento: sair', 'E or move: exit', 'E o moverse: salir'], ['E: entrar · tiros: destruir', 'E: enter · shoot to destroy', 'E: entrar · dispara para destruir'],
  ['LIMPE A ÁREA!', 'CLEAR THE AREA!', '¡DESPEJA LA ZONA!'], ['AVANCE ▶', 'MOVE ON ▶', 'AVANZA ▶'],
  ['! RAJADA !', '! VOLLEY !', '¡ RÁFAGA !'], ['! BOMBAS !', '! BOMBS !', '¡ BOMBAS !'], ['▼ BARRACA! ▼', '▼ TENT! ▼', '▼ ¡TIENDA! ▼'],
  ['ABRIGADO', 'SHELTERED', 'A CUBIERTO'], ['▼ BERINJELA! ▼', '▼ EGGPLANT! ▼', '▼ ¡BERENJENA! ▼'],
  ['VIDA', 'HEALTH', 'SALUD'], ['PONTOS {n}', 'SCORE {n}', 'PUNTOS {n}'], ['ABATES {kills}/{total}', 'KILLS {kills}/{total}', 'BAJAS {kills}/{total}'],
  ['TEMPO {time}', 'TIME {time}', 'TIEMPO {time}'], ['FASE {n}/20', 'STAGE {n}/20', 'FASE {n}/20'], ['TRATOR DO SÍNDICO', 'THE SUPERINTENDENT’S TRACTOR', 'TRACTOR DEL ADMINISTRADOR'],
  [' — FURIOSO!', ' — ENRAGED!', ' — ¡FURIOSO!'], ['+{n} VIDA', '+{n} HEALTH', '+{n} SALUD'], ['Barraca Armada', 'Tent Deployed', 'Tienda montada'],
  ['A barba chega meia hora antes dele.', 'His beard arrives half an hour before he does.', 'Su barba llega media hora antes que él.'],
  ['Careca reluzente, barba de respeito.', 'Shiny head, mighty beard.', 'Calva brillante, barba imponente.'],
  ['Cachos ao vento e moletom estiloso.', 'Windblown curls and a stylish hoodie.', 'Rizos al viento y una sudadera con estilo.'],
  ['O porta-bandeira. Aguenta pancada.', 'The standard-bearer. Built to take a hit.', 'El abanderado. Aguanta los golpes.'],
  ['Óculos, boné e trilha sonora pesada.', 'Glasses, a cap and a heavy soundtrack.', 'Gafas, gorra y una banda sonora pesada.'],
  ['Elegância até no meio do tiroteio.', 'Style, even in a firefight.', 'Elegancia incluso en pleno tiroteo.'],
  ['Colete jeans cheio de patches e coturno.', 'Patch-covered denim vest and combat boots.', 'Chaleco vaquero con parches y botas militares.'],
  ['Boné, óculos redondos e opinião forte.', 'Cap, round glasses and strong opinions.', 'Gorra, gafas redondas y opiniones firmes.'],
  ['Barba cheia e diálogo sempre à mão.', 'A full beard and always ready to talk.', 'Barba abundante y siempre dispuesto a hablar.'],
  ['Cachos, óculos e barba longa: pronto para subir de nível.', 'Curls, glasses and a long beard: ready to rank up.', 'Rizos, gafas y barba larga: listo para subir de rango.'],
  ['Boné para trás, regata e barba de respeito.', 'Backwards cap, tank top and a mighty beard.', 'Gorra hacia atrás, camiseta de tirantes y barba imponente.'],
  ['Boina preta, couro e uma barba sem fim.', 'Black flat cap, leather and an endless beard.', 'Boina negra, cuero y una barba interminable.'],
  ['Boné preto, moletom e um sorriso de quem chegou para a bagunça.', 'Black cap, hoodie and a smile ready for mischief.', 'Gorra negra, sudadera y una sonrisa lista para armar lío.'],
  ['Voluntário da quebrada. Chegou atrasado, mas chegou armado de coragem.', 'The neighborhood volunteer. Late to the party, but armed with courage.', 'El voluntario del barrio. Llegó tarde, pero armado de valor.'],
  ['Centro da Quebrada', 'Neighborhood Center', 'Centro del barrio'], ['Bosque dos Barbados', 'Bearded Woods', 'Bosque de los barbudos'],
  ['Dunas da Discórdia', 'Dunes of Discord', 'Dunas de la discordia'], ['Porto Sem Lei', 'Lawless Harbor', 'Puerto sin ley'], ['Forja de Fogo', 'Fire Forge', 'Forja de fuego'],
  ['Bairro do Caos', 'Chaos District', 'Barrio del caos'], ['Floresta Sombria', 'Dark Forest', 'Bosque sombrío'], ['Estrada da Poeira', 'Dust Road', 'Camino del polvo'],
  ['Docas da Meia-Noite', 'Midnight Docks', 'Muelles de medianoche'], ['Vale das Cinzas', 'Ash Valley', 'Valle de las cenizas'], ['Cidade Sitiada', 'Besieged City', 'Ciudad sitiada'],
  ['Trilha dos Exilados', 'Exiles’ Trail', 'Sendero de los exiliados'], ['Deserto de Aço', 'Steel Desert', 'Desierto de acero'], ['Estaleiro Abandonado', 'Abandoned Shipyard', 'Astillero abandonado'],
  ['Cratera Vermelha', 'Red Crater', 'Cráter rojo'], ['Última Quebrada', 'Last Neighborhood', 'Último barrio'], ['Selva dos Renegados', 'Renegades’ Jungle', 'Selva de los renegados'],
  ['Tempestade de Areia', 'Sandstorm', 'Tormenta de arena'], ['Porto dos Condenados', 'Harbor of the Damned', 'Puerto de los condenados'], ['Fortaleza do Mayhem', 'Mayhem Fortress', 'Fortaleza del Mayhem'],
  ['Bora!', 'Let’s go!', '¡Vamos!'], ['Deixa comigo!', 'Leave it to me!', '¡Déjamelo a mí!'], ['Partiu quebrada!', 'Let’s hit the streets!', '¡Vamos al barrio!'], ['Hoje tem!', 'It’s on today!', '¡Hoy toca!'],
  ['Toma!', 'Take that!', '¡Toma!'], ['Segura essa!', 'Catch this!', '¡Atrapa esto!'], ['Ai!', 'Ow!', '¡Ay!'], ['Aí não!', 'Not there!', '¡Ahí no!'], ['Na barba não!', 'Not the beard!', '¡La barba no!'],
  ['Um a menos!', 'One down!', '¡Uno menos!'], ['Chora!', 'Cry about it!', '¡A llorar!'], ['Próximo!', 'Next!', '¡Siguiente!'], ['Tô só o pó...', 'I’m running on fumes...', 'Estoy hecho polvo...'],
  ['Cadê a coxinha?', 'Where’s my snack?', '¿Dónde está mi merienda?'], ['Ih, rapaz...', 'Uh-oh...', 'Uy, vaya...'], ['É o chefe!', 'It’s the boss!', '¡Es el jefe!'],
  ['Fui de base...', 'I’m done for...', 'He caído...'], ['Cuidem da minha barba...', 'Take care of my beard...', 'Cuidad de mi barba...'], ['É CAMPEÃO!', 'CHAMPION!', '¡CAMPEÓN!'],
  ['Fácil demais!', 'Too easy!', '¡Demasiado fácil!'], ['Vai ficar parado?', 'Just going to stand there?', '¿Te vas a quedar quieto?'], ['Dormiu no controle?', 'Asleep at the controls?', '¿Te dormiste con el mando?'],
];

const dictionary = new Map(TRANSLATIONS.map(([pt, en, es]) => [pt, { en, es }]));
export function t(source: string, values: Record<string, string | number> = {}): string {
  const template = current === 'pt' ? source : dictionary.get(source)?.[current] ?? source;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}

export function localizedVoice(line: VoiceLine, catchphrase?: string): VoiceLine {
  if (current === 'pt' || !line.text || line.text === catchphrase || !dictionary.has(line.text)) return line;
  return { text: t(line.text), lang: languageLocale() };
}
