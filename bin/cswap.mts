#!/usr/bin/env node
// The extension's one program: `cedarloom ext run cswap <name>` runs it with the command or action name, a row action's
// `{"row", "input"}` as the next argument, and the extension's settings as JSON on standard input. It prints one JSON
// answer; a refusal goes to standard error with exit status 1.
import { readFileSync } from 'node:fs';
import { runCswap } from '../lib/cswap.mts';
import { accounts, applyLimits, login, masked, resetLimit, type RowCall, setLimit, use } from '../lib/extension.mts';

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

// The JSON object a text holds, or the refusal naming what it was.
function objectOf(text: string, what: string): Record<string, unknown> {
  const value: unknown = JSON.parse(text);
  if (!isObject(value)) throw new Error(`${what} must be a JSON object`);
  return value;
}

const [name = '', call = '{}'] = process.argv.slice(2);
const rowCall = (): RowCall => objectOf(call, 'the row argument');
const NAMES: Record<string, () => Promise<unknown>> = {
  accounts: () => accounts(runCswap),
  use: () => use(runCswap, rowCall()),
  'set-limit': () => setLimit(runCswap, rowCall()),
  'reset-limit': () => resetLimit(runCswap, rowCall()),
  login: () => login(runCswap, rowCall()),
  'apply-limits': () => applyLimits(runCswap, objectOf(readFileSync(0, 'utf8').trim() || '{}', 'the settings')),
};

try {
  const answer = Object.hasOwn(NAMES, name) ? NAMES[name] : undefined;
  if (!answer) throw new Error(`cswap extension: no command ${name}`);
  process.stdout.write(`${JSON.stringify(await answer())}\n`);
} catch (error) {
  // The one way out of a refusal: no address in it, whatever cswap printed.
  process.stderr.write(`${masked(error instanceof Error ? error.message : String(error))}\n`);
  process.exitCode = 1;
}
