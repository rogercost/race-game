import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, formatDelta, formatDeltaShort } from '../src/hud.js';

test('formatTime renders m:ss.mmm with placeholders', () => {
  assert.equal(formatTime(0), '0:00.000');
  assert.equal(formatTime(35.26), '0:35.260');
  assert.equal(formatTime(38.64), '0:38.640');
  assert.equal(formatTime(59.999), '0:59.999');
  assert.equal(formatTime(61.5), '1:01.500');
  assert.equal(formatTime(125.007), '2:05.007');
  assert.equal(formatTime(null), '--:--.---');
  assert.equal(formatTime(undefined), '--:--.---');
  assert.equal(formatTime(NaN), '--:--.---');
  assert.equal(formatTime(-5), '0:00.000');
});

test('formatDelta uses a true minus sign, a plus sign and ± for ties', () => {
  assert.equal(formatDelta(-0.287), '−0.287');
  assert.equal(formatDelta(1.207), '+1.207');
  assert.equal(formatDelta(0), '±0.000');
  assert.equal(formatDelta(0.0004), '±0.000');
  assert.equal(formatDelta(-1.5), '−1.500');
  assert.equal(formatDelta(null), '');
});

test('formatDeltaShort compacts big gaps', () => {
  assert.equal(formatDeltaShort(-3.86), '−3.860');
  assert.equal(formatDeltaShort(7.34), '+7.340');
  assert.equal(formatDeltaShort(12.3456), '+12.3');
  assert.equal(formatDeltaShort(-10.04), '−10.0');
  assert.equal(formatDeltaShort(0), '±0.000');
  assert.equal(formatDeltaShort(undefined), '');
});
