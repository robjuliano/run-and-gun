import { defineCharacter } from './base';

/*
 * Personagens do grupo, desenhados a partir das fotos enviadas.
 * Nomes, atributos e falas são provisórios: ajuste à vontade.
 */
const DARK = { pants: '#23222c', shoes: '#0f0d12' };

export const ROB = defineCharacter({
  id: 'rob', name: 'Robson', catchphrase: 'Moda foca!', description: 'A barba chega meia hora antes dele.', voicePitch: 0.9,
  look: { ...DARK, skin: '#d9a07a', hair: '#1d1512', hairStyle: 'short', shirt: '#26242c', accent: '#d8d8d8', beard: { color: '#241814', length: 8 }, glasses: 'dark' },
});
export const JAQUES = defineCharacter({
  id: 'jaques', name: 'Jaques', catchphrase: 'Lo necesito!', description: 'Careca reluzente, barba de respeito.', voicePitch: 0.8, maxHealth: 120, walkSpeed: 80, runSpeed: 135,
  look: { ...DARK, skin: '#dfa583', hair: '#4a2c1c', hairStyle: 'bald', shirt: '#5f8a34', accent: '#1d2a14', emblem: '#17210f', sleeves: '#5a5560', beard: { color: '#6b4630', tip: '#a9a49c', length: 8 } },
});
// O bordão do Jaques é em espanhol.
for (const line of Object.values(JAQUES.audio).flat()) if (line.text === JAQUES.catchphrase) line.lang = 'es-ES';
export const JOSE = defineCharacter({
  id: 'jose', name: 'José', catchphrase: 'Bota fogo em tudo!', description: 'Cachos ao vento e moletom estiloso.', runSpeed: 155, maxHealth: 95,
  look: { ...DARK, skin: '#cf906a', hair: '#4b2f1c', hairStyle: 'curly', shirt: '#6e2a24', sleeves: '#6e2a24', accent: '#f08a1d', emblem: '#f08a1d', beard: { color: '#8a5326', tip: '#a98a6a', length: 6 } },
});
export const BRI = defineCharacter({
  id: 'bri', name: 'Aguiar', catchphrase: 'Como se fosse normal!', description: 'O porta-bandeira. Aguenta pancada.', voicePitch: 0.85, maxHealth: 125, walkSpeed: 78, runSpeed: 132,
  look: { ...DARK, skin: '#c98e6c', hair: '#6d625c', hairStyle: 'short', shirt: '#1f1d24', accent: '#e8e4da', emblem: '#d8d4cc', wide: true, cap: { color: '#a9a8a2', brim: '#23503a' }, beard: { color: '#8f8a86', tip: '#e4e0d8', length: 6 } },
});
export const HEROS = defineCharacter({
  id: 'heros', name: 'Heros', catchphrase: 'Nazarento você, né?', description: 'Óculos, boné e trilha sonora pesada.', damage: 11, fireCooldown: 0.19,
  look: { ...DARK, skin: '#d6a083', hair: '#4a3c34', hairStyle: 'short', shirt: '#2a2830', vest: '#4d6a8c', sleeves: '#4d6a8c', accent: '#d8d8d8', wide: true, cap: { color: '#8c8c92', brim: '#d5d2cc' }, beard: { color: '#5c4a40', tip: '#a8a29a', length: 8 }, glasses: 'clear' },
});
export const LEANDRO = defineCharacter({
  id: 'leandro', name: 'Leandro', catchphrase: 'Eu filmo de trás pra frente!', description: 'Elegância até no meio do tiroteio.', jumpForce: 355, maxHealth: 105,
  look: { ...DARK, skin: '#8a5538', hair: '#2a2426', hairStyle: 'short', shirt: '#eeeae6', vest: '#6a2436', accent: '#d9b45a', beard: { color: '#171214', length: 5 }, glasses: 'dark' },
});
export const TOOM = defineCharacter({
  id: 'toom', name: 'Toom', catchphrase: 'Adoro as véia, manda tudo pra cá!', description: 'Colete jeans cheio de patches e coturno.', fireCooldown: 0.17, damage: 10, maxHealth: 95,
  look: { ...DARK, skin: '#d79c78', hair: '#2e1e16', hairStyle: 'short', shirt: '#1c1a22', vest: '#43607f', sleeves: '#24222a', accent: '#e8a52e', emblem: '#d8342a', headband: '#2b3550', cap: { color: '#232c45', brim: '#171d30', patch: '#c9772e' }, beard: { color: '#3a2418', length: 4 } },
});
export const BABU = defineCharacter({
  id: 'babu', name: 'Babu', catchphrase: 'IA pra mim é lixo!', description: 'Boné, óculos redondos e opinião forte.', runSpeed: 150,
  look: { ...DARK, skin: '#c4845e', hair: '#1f1714', hairStyle: 'short', shirt: '#1b1920', accent: '#e8e4da', emblem: '#e8e4da', cap: { color: '#eeece8', brim: '#15161d', patch: '#15161d' }, glasses: 'clear', beard: { color: '#221a17', tip: '#6a625c', length: 7 } },
});
export const BORGES = defineCharacter({
  id: 'borges', name: 'Borges', catchphrase: 'Assa Fada!', description: 'Barba cheia e diálogo sempre à mão.', maxHealth: 115, walkSpeed: 82, runSpeed: 138,
  look: { ...DARK, skin: '#bd805a', hair: '#181214', hairStyle: 'short', shirt: '#17161b', accent: '#e6b92e', emblem: '#e6b92e', wide: true, cap: { color: '#dcdad6', brim: '#17161b' }, beard: { color: '#201a1a', tip: '#55504e', length: 6 } },
});

export const JULIO = defineCharacter({
  id: 'julio', name: 'Julio', catchphrase: 'Rank UP!', description: 'Cachos, óculos e barba longa: pronto para subir de nível.', voicePitch: 0.9,
  look: { ...DARK, skin: '#d7a07e', hair: '#493025', hairStyle: 'curly', shirt: '#24232b', sleeves: '#24232b', accent: '#ededeb', emblem: '#e33336', wide: true, glasses: 'clear', glassesFrame: '#151318', beard: { color: '#684a37', tip: '#b5b0a5', length: 8 } },
});

export const SEJONES = defineCharacter({
  id: 'sejones', name: 'Serjones', catchphrase: 'Berinjela é LIFE!', description: 'Boné para trás, regata e barba de respeito.',
  look: { ...DARK, skin: '#b88868', hair: '#252124', hairStyle: 'short', shirt: '#39363c', accent: '#b7b3b1', emblem: '#18161c', wide: true, cap: { color: '#232126', brim: '#141217', backward: true }, glasses: 'clear', glassesFrame: '#151318', beard: { color: '#30292a', tip: '#746c69', length: 6 } },
});

export const BEARDED666 = defineCharacter({
  id: 'bearded666', name: 'Bearded666', catchphrase: 'Swing that club, if you know what i mean!', description: 'Boina preta, couro e uma barba sem fim.', voicePitch: 0.85,
  look: { ...DARK, skin: '#c18b6c', hair: '#39291f', hairStyle: 'short', shirt: '#18151c', vest: '#242229', sleeves: '#242229', accent: '#c4c3c0', emblem: '#9b332d', cap: { color: '#1d1b20', brim: '#131116' }, glasses: 'dark', glassesFrame: '#c5c4c1', beard: { color: '#78512f', tip: '#9a926b', length: 8 } },
});
for (const line of Object.values(BEARDED666.audio).flat()) if (line.text === BEARDED666.catchphrase) line.lang = 'en-US';

export const MIKE = defineCharacter({
  id: 'mike', name: 'Mike Baguncinha', catchphrase: 'Sabores', description: 'Boné preto, moletom e um sorriso de quem chegou para a bagunça.',
  look: { ...DARK, skin: '#c28d69', hair: '#211a17', hairStyle: 'short', shirt: '#17161c', sleeves: '#17161c', accent: '#c2a367', emblem: '#c2a367', wide: true, cap: { color: '#18171d', brim: '#111016', patch: '#e2dfd5' }, beard: { color: '#211a17', length: 4 } },
});
