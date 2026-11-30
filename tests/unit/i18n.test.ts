import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from '../../src/game/config/characters';
import { LEVEL_ORDER } from '../../src/game/config/levels';
import { TRANSLATIONS, getLanguage, languageLocale, localizedVoice, setLanguage, t } from '../../src/game/utils/i18n';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../../src/game/utils/settings';

afterEach(() => setLanguage('pt'));

test('traduções: chaves únicas, textos completos e marcadores preservados em EN e ES', () => {
  assert.equal(new Set(TRANSLATIONS.map(([key]) => key)).size, TRANSLATIONS.length);
  const markers = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const [pt, en, es] of TRANSLATIONS) {
    assert.ok(en.trim() && es.trim(), pt);
    assert.deepEqual(markers(en), markers(pt), pt); assert.deepEqual(markers(es), markers(pt), pt);
  }
  const keys = new Set(TRANSLATIONS.map(([key]) => key));
  for (const level of LEVEL_ORDER) assert.ok(keys.has(level.name), level.name);
  for (const character of CHARACTERS) {
    assert.ok(keys.has(character.description), character.id);
    for (const line of Object.values(character.audio).flat()) if (line.text && line.text !== character.catchphrase) assert.ok(keys.has(line.text), line.text);
  }
});

test('idioma traduz com valores e mantém nomes e bordões sem alterar dados originais', () => {
  setLanguage('en'); assert.equal(getLanguage(), 'en'); assert.equal(languageLocale(), 'en-US');
  assert.equal(t('Jogar com {name}', { name: 'Bearded666' }), 'Play as Bearded666');
  assert.equal(t('FASE {n}/20', { n: 4 }), 'STAGE 4/20');
  const generic = { text: 'Na barba não!', file: 'original.mp3' };
  assert.deepEqual(localizedVoice(generic), { text: 'Not the beard!', lang: 'en-US' });
  assert.equal(generic.file, 'original.mp3');
  for (const character of CHARACTERS) if (character.catchphrase) {
    assert.equal(localizedVoice(character.audio.select[0]!, character.catchphrase), character.audio.select[0]);
  }
  setLanguage('es'); assert.equal(t('Configurações'), 'Configuración'); assert.equal(languageLocale(), 'es-ES');
  assert.equal(localizedVoice(generic).text, '¡La barba no!');
  setLanguage('pt'); assert.equal(t('Jogar com {name}', { name: 'Julio' }), 'Jogar com Julio');
});

test('idioma é salvo sem perder configurações e dados antigos continuam em português', () => {
  let saved = '{}'; const store = { getItem: () => saved, setItem: (_key: string, value: string) => { saved = value; } };
  assert.equal(loadSettings(store).language, 'pt');
  saveSettings({ ...DEFAULT_SETTINGS, language: 'es', playerName: 'Rob', characterId: 'bearded666' }, store);
  assert.equal(loadSettings(store).language, 'es'); assert.equal(loadSettings(store).playerName, 'Rob');
  saved = '{"language":"invalid","music":0.2}'; assert.equal(loadSettings(store).language, 'pt'); assert.equal(loadSettings(store).music, .2);
});
