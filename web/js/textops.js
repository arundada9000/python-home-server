// The same merging rules as textops.py. Positive number: keep. Negative: delete. Text: insert.
const isText = o => typeof o === 'string';
export function push(ops, op) {
  if (op === 0 || op === '') return ops;
  const z = ops.length - 1, last = ops[z];
  if (ops.length && isText(op) && isText(last)) ops[z] += op;
  else if (ops.length && !isText(op) && !isText(last) && op > 0 === last > 0) ops[z] += op;
  else if (ops.length && isText(op) && !isText(last) && last < 0) { if (isText(ops[z - 1])) ops[z - 1] += op; else ops.splice(z, 0, op); }
  else ops.push(op);
  return ops;
}
export const baseLength = ops => ops.reduce((n, o) => n + (isText(o) ? 0 : Math.abs(o)), 0);
export function apply(text, ops) {
  if (baseLength(ops) !== text.length) throw new Error('operation does not fit the document');
  let out = '', i = 0;
  for (const o of ops) if (isText(o)) out += o; else { if (o > 0) out += text.slice(i, i + o); i += Math.abs(o); }
  return out;
}
export function transform(a, b) {
  if (baseLength(a) !== baseLength(b)) throw new Error('operations start from different documents');
  const a2 = [], b2 = []; let i = 0, j = 0, x = a[i++], y = b[j++];
  while (x !== undefined || y !== undefined) {
    if (isText(x)) { push(a2, x); push(b2, x.length); x = a[i++]; continue; }
    if (isText(y)) { push(a2, y.length); push(b2, y); y = b[j++]; continue; }
    const n = Math.min(Math.abs(x), Math.abs(y));
    if (x > 0 && y > 0) { push(a2, n); push(b2, n); } else if (x < 0 && y > 0) push(a2, -n); else if (x > 0 && y < 0) push(b2, -n);
    x = (x > 0 ? x - n : x + n) || a[i++]; y = (y > 0 ? y - n : y + n) || b[j++];
  }
  return [a2, b2];
}
/** Join two edits made one after the other into one. */
export function compose(a, b) {
  const out = []; let i = 0, j = 0, x = a[i++], y = b[j++];
  while (x !== undefined || y !== undefined) {
    if (!isText(x) && x < 0) { push(out, x); x = a[i++]; continue; }
    if (isText(y)) { push(out, y); y = b[j++]; continue; }
    if (x === undefined || y === undefined) throw new Error('operations do not follow each other');
    const lx = isText(x) ? x.length : x, n = Math.min(lx, Math.abs(y));
    if (isText(x)) { if (y > 0) push(out, x.slice(0, n)); x = x.slice(n) || a[i++]; } else { push(out, y > 0 ? n : -n); x = x - n || a[i++]; }
    y = (y > 0 ? y - n : y + n) || b[j++];
  }
  return out;
}
/** The smallest single edit that turns one text into another. */
export function diff(from, to) {
  let s = 0, e = 0; const max = Math.min(from.length, to.length);
  while (s < max && from[s] === to[s]) s++;
  while (e < max - s && from[from.length - 1 - e] === to[to.length - 1 - e]) e++;
  const ops = [];
  push(ops, s); push(ops, to.slice(s, to.length - e)); push(ops, -(from.length - e - s)); push(ops, e);
  return ops;
}
/** Where a caret ends up after someone else's edit. */
export function shift(pos, ops) {
  let i = 0, out = pos;
  for (const o of ops) {
    if (isText(o)) { if (i < pos) out += o.length; } else { if (o < 0 && i < pos) out -= Math.min(-o, pos - i); i += Math.abs(o); }
    if (i > pos) break;
  }
  return out;
}
