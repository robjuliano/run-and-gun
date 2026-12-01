import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasBrandSign } from '../../src/game/render/branding';

test('GlueHair: placas raras, espaçadas e estáveis nos mesmos locais, inclusive com rolagem negativa', () => {
  const lots = Array.from({ length: 700 }, (_, i) => i - 350);
  const marked = lots.filter(hasBrandSign);
  assert.ok(marked.length >= 90 && marked.length <= 110, 'cerca de um em sete locais recebe placa');
  for (let i = 1; i < marked.length; i++) assert.ok(marked[i]! - marked[i - 1]! >= 5, 'não há placas vizinhas');
  assert.deepEqual(lots.filter(hasBrandSign), marked, 'as placas não mudam entre quadros');
});
