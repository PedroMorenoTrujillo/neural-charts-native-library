import test from 'node:test';
import assert from 'node:assert/strict';
import {NativeChartSession} from '../dist/library/index.js';
import {planChartData} from '../dist/native/data-planning.js';

test('destroying during a drag ends scrubbing without a final callback or pending work', () => {
  const {scene} = planChartData({
    type: 'line', axes: {x: {type: 'linear'}, y: {type: 'linear'}},
    series: [{id: 's', name: 'S', data: [{id: 'a', x: 0, y: 1}, {id: 'b', x: 1, y: 2}]}],
  }, [], {width: 350, height: 240});
  const [a, b] = scene.observations;
  let pending, canceled = 0, events = 0;
  const session = new NativeChartSession(scene, {
    request(callback) { pending = callback; return 42; },
    cancel(id) { assert.equal(id, 42); canceled++; },
  }, {allowed: () => false, selection: () => assert.fail('unexpected haptic')}, () => events++);
  session.step('first');
  session.begin(a.x, a.y);
  session.move(b.x, b.y);
  assert.equal(session.snapshot.scrubbing, true);
  const count = events;
  session.destroy();
  session.destroy();
  pending();
  session.end(true);
  session.step('last');
  assert.equal(canceled, 1);
  assert.equal(events, count);
  assert.deepEqual(session.snapshot, {active: null, selected: null, scrubbing: false});
});
