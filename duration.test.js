import assert from 'node:assert/strict';
import test from 'node:test';
import {formatDuration} from './duration.js';

test('durations are easy to read', () => {
  const expected = [[0, '0 s'], [45, '45 s'], [59, '59 s'], [59.6, '1 min'], [60, '1 min'], [119, '1 min'],
    [720, '12 min'], [3599, '59 min'], [3600, '1 h 0 min'], [19440, '5 h 24 min'], [90000, '25 h 0 min'],
    ['19440', '5 h 24 min'], [null, 'Unavailable'], [undefined, 'Unavailable']];
  for (const [seconds, text] of expected) assert.equal(formatDuration(seconds), text);
});
