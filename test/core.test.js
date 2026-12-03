import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flattenErrorCauses, formatFlattened } from '../src/index.js';

function makeError(message, cause) {
  const err = new Error(message);
  if (cause !== undefined) {
    err.cause = cause;
  }
  return err;
}

test('flattens a single error with no cause', () => {
  const err = makeError('root failure');
  const flat = flattenErrorCauses(err);
  assert.equal(flat.length, 1);
  assert.equal(flat[0].message, 'root failure');
  assert.equal(typeof flat[0].stack, 'string');
  assert.ok(flat[0].stack.includes('root failure'));
});

test('flattens a chain of errors depth-first', () => {
  const root = makeError('root', makeError('middle', makeError('leaf')));
  const flat = flattenErrorCauses(root);
  assert.deepEqual(
    flat.map((e) => e.message),
    ['root', 'middle', 'leaf']
  );
});

test('preserves stack traces for each entry', () => {
  const root = makeError('root', makeError('cause'));
  const flat = flattenErrorCauses(root);
  assert.equal(flat.length, 2);
  assert.ok(flat[0].stack.includes('root'));
  assert.ok(flat[1].stack.includes('cause'));
});

test('handles non-Error causes such as strings', () => {
  const root = makeError('root', 'plain string cause');
  const flat = flattenErrorCauses(root);
  assert.deepEqual(
    flat.map((e) => e.message),
    ['root', 'plain string cause']
  );
  assert.equal(flat[1].stack, null);
});

test('handles a chain that starts with a non-Error value', () => {
  const flat = flattenErrorCauses('just a string');
  assert.deepEqual(flat, [{ message: 'just a string', stack: null }]);
});

test('returns an empty array for null and undefined', () => {
  assert.deepEqual(flattenErrorCauses(null), []);
  assert.deepEqual(flattenErrorCauses(undefined), []);
});

test('detects a circular cause chain instead of looping forever', () => {
  const a = makeError('a');
  const b = makeError('b', a);
  a.cause = b;
  const flat = flattenErrorCauses(a);
  assert.deepEqual(
    flat.map((e) => e.message),
    ['a', 'b', '[circular error cause detected]']
  );
});

test('ignores a cause that is explicitly undefined', () => {
  const err = makeError('root');
  err.cause = undefined;
  const flat = flattenErrorCauses(err);
  assert.equal(flat.length, 1);
  assert.equal(flat[0].message, 'root');
});

test('formats entries with stacks separated by blank lines', () => {
  const entries = [
    { message: 'first', stack: 'stack one' },
    { message: 'second', stack: null },
  ];
  assert.equal(formatFlattened(entries), 'first\nstack one\n\nsecond');
});

test('formatFlattened rejects non-array input', () => {
  assert.throws(() => formatFlattened('nope'), TypeError);
});

test('formatFlattened on an empty list returns an empty string', () => {
  assert.equal(formatFlattened([]), '');
});
