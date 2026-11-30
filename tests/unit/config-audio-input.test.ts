import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, validateCharacter } from '../../src/game/config/characters';
import { GLOBAL_GAP, VoiceDirector } from '../../src/game/systems/audio/voiceDirector';
import { InputManager } from '../../src/game/systems/input/inputManager';
import { DEFAULT_SETTINGS, loadSettings } from '../../src/game/utils/settings';

test('todos os personagens são válidos e têm id único', () => {
  for (const c of CHARACTERS) assert.deepEqual(validateCharacter(c), [], c.id);
  assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, CHARACTERS.length);
});

test('validação aponta erros', () => {
  assert.ok(validateCharacter({ ...CHARACTERS[0]!, id: 'Com Espaço', maxHealth: 0 }).length >= 2);
});

test('falas aleatórias nunca repetem em sequência', () => {
  let t = 0;
  const director = new VoiceDirector(CHARACTERS[0]!.audio);
  let last = -1;
  for (let i = 0; i < 200; i++) {
    const choice = director.request('lowHealth', (t += 20))!;
    assert.notEqual(choice.index, last); last = choice.index;
  }
});

test('cooldown, sem sobreposição e prioridade', () => {
  const d = new VoiceDirector(CHARACTERS[0]!.audio, () => 0);
  assert.ok(d.request('damage', 10));
  assert.equal(d.request('damage', 10.5), null, 'cooldown');
  assert.equal(d.request('enemyDefeated', 10.5), null, 'não sobrepõe');
  assert.equal(d.request('death', 10.6)?.interrupt, true);
  assert.equal(d.request('enemyDefeated', 11.9 + GLOBAL_GAP / 2), null, 'intervalo mínimo');
});

test('evento sem arquivos não causa erro', () => {
  const d = new VoiceDirector({ ...CHARACTERS[0]!.audio, idle: [] });
  assert.equal(d.request('idle', 1), null);
});

test('aviso da barraca tem prioridade sobre falas comuns', () => {
  const d = new VoiceDirector(CHARACTERS[0]!.audio, () => 0);
  d.setDuration(10, 2, 4);
  assert.equal(d.request('damage', 10.5), null);
  assert.equal(d.request('lowHealth', 10.5), null);
  assert.equal(d.request('death', 10.5)?.interrupt, true);
});

test('movimento e tiro simultâneos; toque curto não se perde', () => {
  const input = new InputManager();
  input.press('right', 'a'); input.press('fire', 'b'); input.press('jump', 'c'); input.release('jump', 'c');
  assert.deepEqual(input.sample(), { left: false, right: true, jump: true, crouch: false, fire: true, run: false, interact: false });
  assert.equal(input.sample().jump, false);
});

test('toque duplo corre', () => {
  const input = new InputManager();
  input.touchPress('right', 't', 0); input.release('right', 't'); input.touchPress('right', 't', 150);
  assert.equal(input.sample().run, true);
  input.release('right', 't'); input.sample();
  assert.equal(input.sample().run, false);
});

test('configurações corrompidas voltam ao padrão', () => {
  assert.deepEqual(loadSettings({ getItem: () => '{x', setItem: () => {} }), DEFAULT_SETTINGS);
  assert.equal(loadSettings({ getItem: () => '{"music":9,"sfx":0.2}', setItem: () => {} }).sfx, 0.2);
});

test('cada bordão está nas falas do personagem certo', () => {
  const phrase = Object.fromEntries(CHARACTERS.map((c) => [c.id, c.audio.victory[0]!.text]));
  assert.equal(phrase.bri, 'Como se fosse normal!');
  assert.equal(phrase.jaques, 'Lo necesito!');
  assert.equal(phrase.jose, 'Bota fogo em tudo!');
  assert.equal(phrase.leandro, 'Eu filmo de trás pra frente!');
  assert.equal(phrase.rob, 'Moda foca!');
  assert.equal(phrase.borges, 'Assa Fada!');
  assert.equal(phrase.babu, 'IA pra mim é lixo!');
  assert.equal(phrase.heros, 'Nazarento você, né?');
  assert.equal(phrase.julio, 'Rank UP!');
  assert.equal(phrase.sejones, 'Berinjela é LIFE!');
  assert.equal(phrase.bearded666, 'Swing that club, if you know what i mean!');
  assert.equal(phrase.toom, 'Adoro as véia, manda tudo pra cá!');
  assert.equal(phrase.mike, 'Sabores');
});

test('bordão do Bearded666 usa inglês em todos os eventos de assinatura', () => {
  const character = CHARACTERS.find((c) => c.id === 'bearded666')!;
  for (const event of ['select', 'levelStart', 'victory', 'enemyDefeated'] as const) {
    assert.equal(character.audio[event][0]!.text, character.catchphrase);
    assert.equal(character.audio[event][0]!.lang, 'en-US');
  }
});
