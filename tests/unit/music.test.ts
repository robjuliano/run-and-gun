import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, barAt, noteHz, parseLine, stepSeconds, type SongName } from '../../src/game/systems/audio/music';

test('música: todos os compassos têm 16 tempos e notas válidas', () => {
  for (const name of Object.keys(SONGS) as SongName[]) {
    for (const [i, bar] of SONGS[name].bars.entries()) {
      const where = `${name}, compasso ${i + 1}`;
      for (const drum of [bar.kick, bar.snare, bar.hat]) assert.equal(drum.length, 16, where);
      for (const e of parseLine(bar.gtr)) assert.match(e.token, /^[xO]\d*$/, where);
      for (const line of [bar.lead, bar.harm]) if (line) for (const e of parseLine(line)) assert.ok(noteHz(e.token) > 0, where);
      assert.ok(noteHz(bar.chord) > 0, where);
    }
  }
});

test('música: notas, durações e repetição', () => {
  assert.equal(Math.round(noteHz('A4')), 440);
  assert.equal(Math.round(noteHz('E2') * 100) / 100, 82.41);
  assert.equal(Math.round(noteHz('Bb4') * 100) / 100, 466.16);
  assert.equal(Math.round(noteHz('F#5') * 100) / 100, 739.99);
  assert.deepEqual(parseLine('x . x x O - - - . . . . x3 - . .').map((e) => [e.step, e.length, e.token]),
    [[0, 1, 'x'], [2, 1, 'x'], [3, 1, 'x'], [4, 4, 'O'], [12, 2, 'x3']]);
  assert.throws(() => parseLine('x x x'));
  assert.equal(stepSeconds('level'), 0.1);
  const { bars, loopFrom } = SONGS.level;
  assert.equal(barAt('level', 0), 0);
  assert.equal(barAt('level', bars.length * 16), loopFrom); // depois do fim, volta sem repetir a introdução
});
