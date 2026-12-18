// Runs cswap from PATH without a shell: a command within the 30 seconds `cedarloom ext run` gives a process, or a spawned
// one for the long-running actions.
import { execFile, spawn } from 'node:child_process';
import { lastError, type Run } from './extension.mts';
import type { Spawn } from './sign-in.mts';

// Every cswap call of one runner ends by this time, so two calls in a row still finish before CedarLoom stops the process.
const BUDGET_MS = 25_000;
const MAX_OUTPUT_BYTES = 1024 * 1024;

/** A runner whose calls all end within 25 seconds of its creation; with --json, cswap's error envelope on standard output is the answer. */
export const cswapRunner = (): Run => {
  const deadline = Date.now() + BUDGET_MS;
  return (args) =>
    new Promise((resolve, reject) => {
      const past = new Error(`cswap ${args[0] ?? ''} ran past the ${BUDGET_MS / 1000} seconds the extension has`);
      const left = deadline - Date.now();
      // A call with no time left never starts, so a switch or a write is not killed halfway.
      if (left <= 0) return reject(past);
      execFile('cswap', args, { shell: false, timeout: left, maxBuffer: MAX_OUTPUT_BYTES, encoding: 'utf8', windowsHide: true }, (error, stdout, stderr) => {
        if (error === null || (args.at(-1) === '--json' && typeof error.code === 'number' && stdout.trim() !== '')) resolve(stdout);
        else if (error.code === 'ENOENT') reject(new Error('cswap is not on PATH'));
        else if (error.killed) reject(past);
        else reject(new Error(lastError(stderr) || `cswap ${args[0] ?? ''} failed`));
      });
    });
};

/** The runner of an action within the 30 seconds of one process. */
export const runCswap: Run = cswapRunner();

/** Starts cswap with these arguments, without a shell, its standard streams piped. */
export const spawnCswap: Spawn = (args) => spawn('cswap', args, { shell: false, stdio: 'pipe', windowsHide: true });
