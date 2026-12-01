import assert from 'node:assert/strict';
import { matchSelection } from './match.mjs';
import register, { unwrap } from './index.ts';

const whole = 'the résumé\r\n\r\n\t  code();';
assert.equal(matchSelection('he ré  \n  sumé\n\n  code()', [whole]), whole.slice(1, -1));
assert.equal(matchSelection('hello\nworld', ['hello  world']), 'hello  world');
for (const sources of [['hello world', 'hello\nworld'], ['hello world hello world'], ['other'], ['hello', 'world'], ['hello\n\nworld']]) {
  assert.equal(matchSelection('hello\nworld', sources), undefined);
}
assert.equal(matchSelection('a\na', ['aaa']), undefined);
assert.equal(matchSelection('hello\n\nworld', ['hello world']), undefined);
assert.equal(matchSelection('a\nb', ['ab', 'x'.repeat(8 * 1024 * 1024)]), undefined);

const secret = 'fixture-only';
const entry = (role, content) => ({type: 'message', message: {role, content}});
const selected = 'fixture-\nonly';
const ctx = {sessionManager: {getBranch: () => [
  entry('system', secret),
  entry('assistant', [{type: 'thinking', thinking: secret}, {type: 'text', text: secret}]),
  entry('user', selected), // Wrapped copy pasted back into the same session.
  entry('toolResult', [{type: 'text', text: secret}]),
]}};
const writes = [];
function run(reads, trimEdges = false) {
  const notice = unwrap(ctx, (cmd, value) => {
    if (cmd === 'pbcopy') return writes.push(value);
    if (!reads.length) throw Error(secret);
    return reads.shift();
  }, trimEdges);
  assert.ok(!notice.includes(secret) && !notice.includes(selected));
  return notice;
}
assert.match(run([selected, selected]), /Copied/);
assert.match(run([selected, 'different']), /changed/);
assert.match(run([]), /Could not/);
assert.match(run(['un\nmatched']), /No unique/);
const padded = `  ${selected}   \r\n`;
assert.match(run([padded]), /No unique/);
assert.match(run([padded, selected], true), /changed/); // Compare raw clipboard, not trimmed text.
assert.match(run([padded, padded], true), /Copied/);
assert.deepEqual(writes, [secret, secret]);
let command;
register({registerCommand(name, value) { assert.equal(name, 'unwrap'); command = value; }});
await command.handler('', {mode: 'rpc'}); // no clipboard or UI access
console.log('unwrap regression checks passed');
