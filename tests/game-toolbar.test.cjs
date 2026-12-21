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

const { ViewOperations } = require('../src/viewOperations.ts');

test('return to launcher waits for a resize, rejecting competing operations', async () => {
  const ops = new ViewOperations();
  let resolveResize;
  const calls = [];
  const resize = ops.resize(() => {
    calls.push('resize');
    return new Promise(resolve => { resolveResize = resolve; });
  });
  const close = ops.close(async () => { calls.push('close'); });
  assert.equal(ops.resize(async () => {}), null);
  assert.equal(ops.open(async () => {}), null);
  await Promise.resolve();
  assert.deepEqual(calls, ['resize']);
  resolveResize();
  await resize;
  await close;
  assert.deepEqual(calls, ['resize', 'close']);
  await ops.open(async () => { calls.push('reopen'); });
  assert.deepEqual(calls, ['resize', 'close', 'reopen']);
});

test('return remains possible after a failed resize', async () => {
  const ops = new ViewOperations();
  let closed = false;
  const resize = ops.resize(async () => { throw Error('resize failed'); });
  const close = ops.close(async () => { closed = true; });
  await assert.rejects(resize, /resize failed/);
  await close;
  assert.equal(closed, true);
});
