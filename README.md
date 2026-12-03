# error-cause-flatten-extractor-lib

Walks an error cause chain depth-first and returns a flat list of every message and stack trace in the chain.

```js
import { flattenErrorCauses, formatFlattened } from 'error-cause-flatten-extractor-lib';

const leaf = new Error('connection refused');
const middle = new Error('query failed', { cause: leaf });
const root = new Error('request failed', { cause: middle });

const entries = flattenErrorCauses(root);
// [
//   { message: 'request failed', stack: 'Error: request failed\n    at ...' },
//   { message: 'query failed',   stack: 'Error: query failed\n    at ...' },
//   { message: 'connection refused', stack: 'Error: connection refused\n    at ...' },
// ]

console.log(formatFlattened(entries));
```

## Why this exists

When an error is re-thrown with `{ cause: original }`, the original is hidden behind a property that most logging pipelines ignore. The result is a log line that says "request failed" and nothing about why. This library flattens the whole chain into an ordered array so you can log or render every layer without writing a recursive walker each time.

The trade-off is that it reads the standard `cause` property only. There is no support for the informal `originalError`, `innerError`, or `errors` conventions that some older libraries use. If you need those, adapt the chain before calling in.

## The awkward edge

A cause chain can be circular. `flattenErrorCauses` tracks visited objects with a `Set`; when it sees one twice it appends a single `[circular error cause detected]` entry and stops. Without that guard the loop would never terminate. The same guard means the extractor is safe to run on errors that were assembled by hand rather than thrown.

## API

`flattenErrorCauses(error)` returns an array of `{ message, stack }` objects, root first. `message` is always a string. `stack` is a string when the value has one and `null` otherwise, so you can tell "no stack" apart from an empty stack. `null` and `undefined` produce an empty array.

`formatFlattened(entries)` joins the entries into one string, separating each with a blank line. Entries without a stack contribute only their message. Passing anything that is not an array throws a `TypeError`.
