import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { accounts, applyLimits, login, resetLimit, setLimit, use } from '../lib/extension.mts';
import { config, expiringList, LIST, notSwitched, switched } from './fixtures.mts';

// A cswap that answers each command line from `answers` and records it; an Error answer fails the call with its message.
const fake = (answers: Record<string, string | Error>) => {
  const ran: string[] = [];
  const run = async (args: readonly string[]): Promise<string> => {
    const line = args.join(' ');
    ran.push(line);
    const answer = answers[line];
    if (answer === undefined) throw new Error(`unexpected cswap ${line}`);
    if (answer instanceof Error) throw answer;
    return answer;
  };
  return { run, ran };
};

const READS = { 'list --json': LIST, 'config list --json': config(95, null) };

await test('accounts: one row per account with its usage beside its lines and its own limit, and no address', async () => {
  const { run } = fake(READS);
  const table = await accounts(run, Date.parse('2026-12-17T10:00:00Z'));
  assert.deepEqual(table, {
    columns: ['Account', 'Active', 'Status', '5-hour usage', 'Weekly usage', '5-hour limit', 'Sign-in'],
    rows: [
      ['1', true, 'ok', '42% of 80%', '61.5% of 80%', '80%', 'ok'],
      ['2', false, 'relogin_required', null, null, 'uses global', 'needed: cswap login 2'],
      ['3', false, 'off', '0% of 95%', '9% of 95%', 'uses global', 'ok'],
      ['4', false, 'token_expired', null, null, 'uses global', 'ok'],
    ],
  });
  assert.doesNotMatch(JSON.stringify(table), /@/);
});

await test('accounts: a set weekly limit is every account weekly line', async () => {
  const { run } = fake({ ...READS, 'config list --json': config(95, 90) });
  const { rows } = await accounts(run, Date.parse('2026-12-17T10:00:00Z'));
  assert.deepEqual(rows[0]?.slice(3, 5), ['42% of 80%', '61.5% of 90%']);
});

await test('use: switches to the row account and refuses one that is off or needs a sign-in before switching', async () => {
  const { run, ran } = fake({ ...READS, 'switch 1 --json': switched(1) });
  assert.deepEqual(await use(run, { row: '1' }), { done: 'Account 1 is the active account.' });
  assert.deepEqual(ran, ['list --json', 'switch 1 --json']);
  await assert.rejects(use(run, { row: '3' }), /account 3 is off/);
  await assert.rejects(use(run, { row: '2' }), /account 2 needs a new sign-in: run cswap login 2/);
  await assert.rejects(use(run, { row: '7' }), /cswap has no account 7/);
  assert.deepEqual(ran, ['list --json', 'switch 1 --json', 'list --json', 'list --json', 'list --json']);
});

await test('use: an account key other than a slot number never reaches cswap', async () => {
  const { run, ran } = fake(READS);
  await Promise.all(
    ['0', '-1', '1 --force', 'work@example.com', 0, -1, 1.5, null].map((row) => assert.rejects(use(run, { row }), /the row key must be an account number/)),
  );
  assert.deepEqual(ran, []);
});

await test('use: a switch that lands on another account fails', async () => {
  const { run } = fake({ ...READS, 'switch 1 --json': switched(4) });
  await assert.rejects(use(run, { row: '1' }), /cswap switched to account 4, not 1/);
});

await test('use: accepts a matching already-active response even when list saw the account inactive, and rejects other refusals', async () => {
  const { run } = fake({
    ...READS,
    'switch 4 --json': notSwitched(4, 'already-active', 'Already on Account-4 (spare@example.com)'),
    'switch 1 --json': notSwitched(1, 'blocked', 'Switch blocked (work@example.com)'),
  });
  assert.deepEqual(await use(run, { row: '4' }), { done: 'Account 4 is the active account.' });
  await assert.rejects(use(run, { row: '1' }), { message: 'cswap did not switch: Switch blocked (<address>)' });
  const wrongDest = fake({
    ...READS,
    'switch 4 --json': notSwitched(1, 'already-active', 'Already on Account-1 (work@example.com)'),
  });
  await assert.rejects(use(wrongDest.run, { row: '4' }), /cswap switched to account 1, not 4/);
});

await test('use: refuses an account whose stored login has expired at the given clock time', async () => {
  const { run, ran } = fake({
    'list --json': expiringList('2026-12-18T00:00:00Z'),
    'switch 1 --json': switched(1),
  });
  assert.deepEqual(await use(run, { row: '1' }, Date.parse('2026-12-17T23:59:59Z')), { done: 'Account 1 is the active account.' });
  await assert.rejects(use(run, { row: '1' }, Date.parse('2026-12-18T00:00:00Z')), /account 1 needs a new sign-in: run cswap login 1/);
  assert.deepEqual(ran, ['list --json', 'switch 1 --json', 'list --json']);
});

await test('set-limit: sets the account own 5-hour limit, checks 0 to 100 first and shows cswap range error', async () => {
  const { run, ran } = fake({
    'threshold 1 85.55': '',
    'threshold 1 20': new Error('Error: threshold must be between 40 and 99.9 (work@example.com)'),
  });
  assert.deepEqual(await setLimit(run, { row: '1', input: 85.55 }), { done: 'Account 1 switches away at 85.55% of its 5-hour usage.' });
  await assert.rejects(setLimit(run, { row: '1', input: 20 }), { message: 'Error: threshold must be between 40 and 99.9 (<address>)' });
  await Promise.all(
    [101, -1, '85', null].map((input) => assert.rejects(setLimit(run, { row: '1', input }), /the limit must be a number from 0 to 100/)),
  );
  assert.deepEqual(ran, ['threshold 1 85.55', 'threshold 1 20']);
});

await test('reset-limit: the account uses the global limit again, its row key a number or text', async () => {
  const { run, ran } = fake({ 'threshold 1 --unset': '' });
  assert.deepEqual(await resetLimit(run, { row: 1 }), { done: 'Account 1 uses the global 5-hour limit.' });
  assert.deepEqual(ran, ['threshold 1 --unset']);
});

await test('login: reports the command to run and starts nothing', async () => {
  const { run, ran } = fake({});
  assert.deepEqual(await login(run, { row: '2' }), { command: 'cswap login 2', done: 'Run cswap login 2 in a terminal to sign in to account 2 again.' });
  assert.deepEqual(ran, []);
});

await test('apply-limits: writes the stored global limits with cswap config set, and refuses when none is stored', async () => {
  const { run, ran } = fake({ 'config set autoswitch.threshold 90': '', 'config set autoswitch.weeklyThreshold 97.5': '' });
  assert.deepEqual(await applyLimits(run, { 'five-hour-limit': 90, 'weekly-limit': 97.5 }), {
    done: 'cswap switches away at 90% of the 5-hour usage and 97.5% of the weekly usage.',
  });
  assert.deepEqual(ran, ['config set autoswitch.threshold 90', 'config set autoswitch.weeklyThreshold 97.5']);
  await assert.rejects(applyLimits(run, {}), /set five-hour-limit or weekly-limit first/);
  await assert.rejects(applyLimits(run, { 'five-hour-limit': 120 }), /five-hour-limit must be a number from 0 to 100/);
});

await test('apply-limits: a refused second write names the limit already written', async () => {
  const { run } = fake({
    'config set autoswitch.threshold 90': '',
    'config set autoswitch.weeklyThreshold 45': new Error('Error: weeklyThreshold must be between 50 and 99.9'),
  });
  await assert.rejects(applyLimits(run, { 'five-hour-limit': 90, 'weekly-limit': 45 }), {
    message:
      'cswap now switches away at 90% of the 5-hour usage, but did not write autoswitch.weeklyThreshold: Error: weeklyThreshold must be between 50 and 99.9',
  });
});

await test('the command reads its row from its JSON argument and its settings from stdin, as cedarloom ext run passes them', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'cedarloom-cswap-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  // A cswap on PATH that records its arguments and prints the list.
  const log = join(dir, 'ran.log');
  const list = join(dir, 'list.json');
  writeFileSync(list, LIST);
  // A switch fails with a traceback whose last line names an address.
  const failed = 'echo Traceback >&2; echo "PermissionError: .config-1-work@example.com.json" >&2; exit 1';
  writeFileSync(join(dir, 'cswap'), `#!/bin/sh\necho "$*" >> "${log}"\n[ "$1" = list ] && cat "${list}"\n[ "$1" = switch ] && { ${failed}; }\nexit 0\n`);
  chmodSync(join(dir, 'cswap'), 0o755);
  const bin = fileURLToPath(new URL('../bin/cswap.mts', import.meta.url));
  const env = { PATH: `${dir}:${process.env['PATH'] ?? ''}`, HOME: dir };
  const reset = execFileSync(bin, ['reset-limit', '{"row":"1"}'], { env, input: '{}\n', encoding: 'utf8' });
  assert.deepEqual(JSON.parse(reset), { done: 'Account 1 uses the global 5-hour limit.' });
  const applied = execFileSync(bin, ['apply-limits'], { env, input: '{"five-hour-limit":90}\n', encoding: 'utf8' });
  assert.deepEqual(JSON.parse(applied), { done: 'cswap switches away at 90% of the 5-hour usage.' });
  const refused = spawnSync(bin, ['use', '{"row":"1 --force"}'], { env, input: '{}\n', encoding: 'utf8' });
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /the row key must be an account number/);
  const crashed = spawnSync(bin, ['use', '{"row":"1"}'], { env, input: '{}\n', encoding: 'utf8' });
  assert.equal(crashed.status, 1);
  assert.equal(crashed.stderr, 'PermissionError: <address>\n');
  for (const name of ['purge', 'constructor']) {
    const unknown = spawnSync(bin, [name], { env, input: '{}\n', encoding: 'utf8' });
    assert.equal(unknown.status, 1);
    assert.equal(unknown.stderr, `cswap extension: no command ${name}\n`);
  }
  assert.equal(
    readFileSync(log, 'utf8'),
    'threshold 1 --unset\nconfig set autoswitch.threshold 90\nlist --json\nswitch 1 --json\n',
  );
});
