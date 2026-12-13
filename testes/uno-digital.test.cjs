'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { UnoDigital } = require('../src/eletronica/uno-digital.cjs');

test('firmware turns D13 output on', () => {
  const uno = new UnoDigital([0xe200, 0xb904, 0xb905, 0xcfff]);
  assert.equal(uno.step(3).cycles, 3);
  assert.deepEqual(uno.readPin(13), { mode: 'High', level: 1 });
});
test('input D2 changes the PIN register', () => {
  const uno = new UnoDigital([0xcfff]);
  uno.driveInput(2, true);
  assert.equal(uno.readPin(2).level, 1);
  uno.driveInput(2, false);
  assert.equal(uno.readPin(2).level, 0);
});
test('bounded execution of endless loop', () => {
  const uno = new UnoDigital([0xcfff]);
  assert.deepEqual(uno.step(10), { executed: 10, pc: 0, cycles: 20, virtualSeconds: 20 / 16000000, halted: false });
});
test('program stops at end of supplied words', () => {
  const uno = new UnoDigital([0]);
  assert.equal(uno.step(10).executed, 1);
  assert.equal(uno.step().halted, true);
});
test('invalid firmware, pin, input and step are rejected', () => {
  assert.throws(() => new UnoDigital([65536]), RangeError);
  const uno = new UnoDigital([0]);
  assert.throws(() => uno.readPin(20), RangeError);
  assert.throws(() => uno.driveInput(0, 1), TypeError);
  assert.throws(() => uno.step(100001), RangeError);
});
test('reject external drive on configured output', () => {
  const uno = new UnoDigital([0xe200, 0xb904, 0xb905]);
  uno.step(3);
  assert.throws(() => uno.driveInput(13, false), /output pin/);
});
