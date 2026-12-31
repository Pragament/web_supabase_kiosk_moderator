import assert from 'node:assert/strict';
import {test} from 'node:test';
import {combineActivity, countTotals} from './activity.js';

const start = Date.parse('2026-12-30T05:00:00Z');
const row = (id, seconds, fields = {}) => ({
  id, timestamp: start + seconds * 1000, class_code: 'A', pc_name: 'PC-1', student_id: '7',
  student_session_id: 's1', process_name: 'web:example.org', ...fields,
});
const opened = (id, seconds, fields) => row(id, seconds, {action: 'OPENED', ...fields});
const ids = (rows) => rows.map(({id}) => id).sort();

test('one open in both tables is one row with the duration', () => {
  const rows = combineActivity([row('u1', 0.004, {usage_duration_seconds: 40})], [opened('a1', 0)]);
  assert.deepEqual(rows.map(({id, action, usage_duration_seconds}) => [id, action, usage_duration_seconds]),
    [['u1', 'OPENED', 40]]);
});

test('repeated visits stay separate, also a few seconds apart', () => {
  const rows = combineActivity([row('u1', 0.01), row('u2', 1.01), row('u3', 60)],
    [opened('a1', 0), opened('a2', 1), opened('a3', 60)]);
  assert.deepEqual(ids(rows), ['u1', 'u2', 'u3']);
});

test('an open without its usage row and blocked rows are kept', () => {
  const rows = combineActivity([row('u2', 2)],
    [opened('a1', 0), opened('a2', 2), row('b1', 2, {action: 'BLOCKED'})]);
  assert.deepEqual(ids(rows), ['a1', 'b1', 'u2']);
});

test('opens of other students, computers, classes and apps are not joined', () => {
  const others = [{student_session_id: 's2'}, {student_id: '8'}, {pc_name: 'PC-2'}, {class_code: 'B'},
    {process_name: 'notepad.exe'}];
  const rows = combineActivity([row('u1', 0)], others.map((fields, index) => opened(`a${index}`, 0, fields)));
  assert.equal(rows.length, 6);
});

test('without a daily report the numbers come from the list', () => {
  const totals = countTotals(combineActivity([row('u1', 0, {usage_duration_seconds: 40}), row('u2', 9)],
    [row('b1', 2, {action: 'BLOCKED'})]));
  assert.deepEqual(totals.map((item) => [item.total_usage_seconds, item.total_open_count, item.total_blocked_count]),
    [[40, 1, 0], [null, 1, 0], [null, 0, 1]]);
});
