import assert from 'node:assert/strict';
import {test} from 'node:test';
import {csvText} from './csv.js';

test('Excel gets the mark for Hindi and Telugu', () => {
  const bytes = Buffer.from(csvText([['శ్రీనివాస్', 'आर्यन']]));
  assert.equal(bytes.subarray(0, 3).toString('hex'), 'efbbbf');
  assert.equal(bytes.subarray(3).toString(), '"శ్రీనివాస్","आर्यन"');
});

test('a name is never a formula and never breaks a line', () => {
  assert.equal(csvText([['=1+1', ' +91', '-1', '@A1'], ['"a", b', null, 0, 'two\nlines']]),
    '\ufeff"\'=1+1","\' +91","\'-1","\'@A1"\r\n"""a"", b","","0","two\nlines"');
});
