import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observationX} from '../dist/native/observation-x.js';

const date = Date.UTC(2025, 0, 2);
const format = x => 'number:' + x;
const reading = (family, type, xValue, label = 'E1') =>
  observationX({family, labels: [{type}]}, {label, xValue}, format);

test('Flags on a time axis use UTC instead of a rounded epoch', () => {
  assert.equal(reading('flags', 'time', date), '2025-01-02 00:00 UTC');
  assert.equal(reading('flags', 'time', 0), '1970-01-01 00:00 UTC');
  assert.equal(reading('flags', 'time', date + 1050), '2025-01-02 00:00:01.050 UTC');
});

test('numeric X, absent coordinates and values outside the Date range', () => {
  assert.equal(reading('scatter', 'linear', date), format(date));
  assert.equal(reading('flags', 'linear', 0), format(0));
  assert.equal(reading('flags', 'time', undefined), '');
  assert.equal(reading('flags', 'time', 1e17), format(1e17));
});

for (const family of ['renko', 'pointandfigure']) {
  test(family + ' uses observation labels to disambiguate ordinal ticks', () => {
    assert.equal(reading(family, 'linear', date, '2025-01-02T00:00:00.000Z'), '2025-01-02 00:00 UTC');
    assert.equal(reading(family, 'linear', date, '17'), format(date));
  });
}
