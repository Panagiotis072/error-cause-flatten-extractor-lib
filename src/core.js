/**
 * Walks an error cause chain depth-first and returns a flat list of
 * { message, stack } objects. The root error is first, then its cause,
 * then the cause of that cause, and so on.
 *
 * The chain is followed via the standard `cause` property (ES2022).
 * A missing cause ends the walk. Cycles are detected and reported as
 * a single sentinel entry rather than looping forever.
 *
 * @param {unknown} error - Any value; typically an Error.
 * @returns {Array<{message: string, stack: string|null}>}
 */
export function flattenErrorCauses(error) {
  const result = [];
  const seen = new Set();
  let current = error;

  while (current !== undefined && current !== null) {
    if (seen.has(current)) {
      result.push({
        message: '[circular error cause detected]',
        stack: null,
      });
      break;
    }
    seen.add(current);

    result.push({
      message: messageOf(current),
      stack: stackOf(current),
    });

    current = causeOf(current);
  }

  return result;
}

/**
 * Renders the output of flattenErrorCauses as a single string.
 * Each entry is separated by a blank line. The message is always
 * present; the stack is appended when available.
 *
 * @param {Array<{message: string, stack: string|null}>} entries
 * @returns {string}
 */
export function formatFlattened(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('formatFlattened expects an array of entries');
  }
  return entries
    .map((entry) => {
      if (entry.stack) {
        return `${entry.message}\n${entry.stack}`;
      }
      return entry.message;
    })
    .join('\n\n');
}

/**
 * Extract a human-readable message from an arbitrary value.
 * Strings are used as-is; Error-like objects use their `message`
 * property; everything else is stringified.
 *
 * Why not just String(value)? Because Error.prototype.toString
 * prefixes the name ("Error: boom"), and we want the raw message
 * for structured display.
 */
function messageOf(value) {
  if (typeof value === 'string') {
    return value;
  }
  if (value && typeof value === 'object' && typeof value.message === 'string') {
    return value.message;
  }
  try {
    return String(value);
  } catch {
    return '[unstringifiable value]';
  }
}

/**
 * Extract a stack trace when one is present. Non-Error values and
 * objects lacking a string stack return null so the caller can
 * distinguish "no stack" from an empty string.
 */
function stackOf(value) {
  if (value && typeof value === 'object' && typeof value.stack === 'string') {
    return value.stack;
  }
  return null;
}

/**
 * Read the cause of a value. Only objects with a non-null cause are
 * followed; primitive values terminate the chain. This matches the
 * behavior of the `cause` option on the Error constructor, which
 * always stores an object or is absent.
 */
function causeOf(value) {
  if (value && typeof value === 'object' && 'cause' in value) {
    return value.cause;
  }
  return undefined;
}
