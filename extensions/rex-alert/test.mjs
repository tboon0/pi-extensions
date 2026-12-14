import assert from 'node:assert/strict';
import rexAlert from './index.ts';

Object.defineProperty(process, 'platform', { value: 'darwin' });
delete process.env.PI_SUBAGENT_TOKEN;
delete process.env.REX_BLOCK;
const calls = [], handlers = {};
const pi = {
  on(name, fn) { handlers[name] = fn; },
  async exec(cmd, args) { calls.push([cmd, ...args]); },
};
rexAlert(pi);
assert.deepEqual(handlers, {});
process.env.REX_BLOCK = 'block:test';
rexAlert(pi);
const ctx = { mode: 'tui', cwd: '/repo/test', isIdle: () => false };
const start = overrides => handlers.ui_prompt_start({ title: 'private' }, { ...ctx, ...overrides });
await start({ mode: 'rpc' });
await start({ isIdle: () => true });
assert.equal(calls.length, 0);
start();
start();
await handlers.ui_prompt_end();
const group = `pi-block:test-${process.pid}`;
assert.deepEqual(calls, [
  ['terminal-notifier', '-group', group, '-activate', 'com.superlogical.rex', '-title', 'Pi · test', '-message', 'Input required in Rex'],
  ['terminal-notifier', '-remove', group],
]);
await start();
await handlers.session_shutdown();
assert.equal(calls.length, 4);
assert.deepEqual(calls[3], calls[1]);
const status = [];
const stdout = process.stdout;
const write = stdout.write;
const tty = stdout.isTTY;
try {
  stdout.isTTY = true;
  stdout.write = data => status.push(data);
  handlers.tool_call({ toolName: 'ask_user_question', toolCallId: 'q' }, ctx);
  handlers.tool_execution_end({ toolCallId: 'other' });
  assert.equal(status.length, 1);
  handlers.tool_execution_end({ toolCallId: 'q', isError: true });
} finally {
  stdout.write = write;
  stdout.isTTY = tty;
}
assert.deepEqual(status, ['\x1b]7501;state=blocked:kind=question:app=pi\x1b\\', '\x1b]7501;state=working:app=pi\x1b\\']);
console.log('Rex alert tests passed');
