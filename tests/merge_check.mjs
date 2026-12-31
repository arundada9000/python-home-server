// Random edits by two people must always end as the same text. Run: node tests/merge_check.mjs
import { apply, compose, diff, transform, push } from '../web/js/textops.js';

let seed = 9;
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const LETTERS = ['a', 'b', '\n', '😀'];
const letter = () => LETTERS[Math.floor(random() * 4)];
const word = n => Array.from({ length: n }, letter).join('');
function edit(text) {
  const ops = [];
  for (const c of text) { const r = random(); if (r < 0.15) push(ops, letter()); push(ops, r > 0.8 ? -c.length : c.length); }
  if (random() < 0.4) push(ops, letter());
  return ops;
}
const ROUNDS = 20000;
for (let i = 0; i < ROUNDS; i++) {
  const text = word(Math.floor(random() * 12)), a = edit(text), b = edit(text), [a2, b2] = transform(a, b), both = apply(apply(text, a), b2);
  if (both !== apply(apply(text, b), a2)) throw new Error(`The two sides differ for ${JSON.stringify({ text, a, b })}`);
  if (apply(text, compose(a, b2)) !== both) throw new Error('Joining two edits changed the result');
  const other = word(5);
  if (apply(text, diff(text, other)) !== other) throw new Error('A difference did not rebuild the text');
}
console.log(`${ROUNDS} pairs of edits merged the same way on both sides.`);
