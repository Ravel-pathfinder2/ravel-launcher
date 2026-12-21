const test = require('node:test');
const assert = require('node:assert/strict');
const { toolbarResizeTarget } = require('../src/gameToolbar.ts');

test('auto-hide keeps a compact bar visible while away and expands on hover', () => {
  assert.equal(toolbarResizeTarget(true, false, false, false), true);
  assert.equal(toolbarResizeTarget(true, true, false, true), false);
  assert.equal(toolbarResizeTarget(true, false, false, true), null);
});

test('pinning and keyboard focus prevent collapse', () => {
  assert.equal(toolbarResizeTarget(false, false, false, true), false);
  assert.equal(toolbarResizeTarget(true, false, true, false), null);
  assert.equal(toolbarResizeTarget(true, false, true, true), false);
  assert.equal(toolbarResizeTarget(false, false, false, false), null);
});
