// Runs cswap from PATH without a shell, within the 30 seconds `cedarloom ext run` gives a process.
import { execFile } from 'node:child_process';
import type { Run } from './extension.mts';

// Every cswap call of one process ends by this time, so two calls in a row still finish before CedarLoom stops the process.
const BUDGET_MS = 25_000;
const DEADLINE = Date.now() + BUDGET_MS;
const MAX_OUTPUT_BYTES = 1024 * 1024;

/** cswap's last `Error:` line, else its last line of standard error. */
const lastError = (stderr: string): string | undefined =>
  [...stderr.matchAll(/^\s*(Error:.*\S)/gm)].at(-1)?.[1] ?? stderr.trim().split('\n').at(-1) ?? undefined;

/** Resolves with cswap's standard output; with --json, its error envelope on standard output is the answer. */
export const runCswap: Run = (args) =>
  new Promise((resolve, reject) => {
    const past = new Error(`cswap ${args[0] ?? ''} ran past the ${BUDGET_MS / 1000} seconds the extension has`);
    const left = DEADLINE - Date.now();
    // A call with no time left never starts, so a switch or a write is not killed halfway.
    if (left <= 0) return reject(past);
    execFile('cswap', args, { shell: false, timeout: left, maxBuffer: MAX_OUTPUT_BYTES, encoding: 'utf8', windowsHide: true }, (error, stdout, stderr) => {
      if (error === null || (args.at(-1) === '--json' && typeof error.code === 'number' && stdout.trim() !== '')) resolve(stdout);
      else if (error.code === 'ENOENT') reject(new Error('cswap is not on PATH'));
      else if (error.killed) reject(past);
      else reject(new Error(lastError(stderr) || `cswap ${args[0] ?? ''} failed`));
    });
  });
