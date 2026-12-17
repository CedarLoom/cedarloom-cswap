// The extension's commands and actions over cswap's JSON (`schemaVersion` 1). They read account numbers, states, usage
// windows and switch lines only: no address leaves this module, and an address in cswap's own error is masked.

/** Runs cswap with these arguments, without a shell, and resolves with its standard output. */
export type Run = (args: readonly string[]) => Promise<string>;

/** What `cedarloom ext run` hands a row action: its row key and, where it declares one, its input. */
export type RowCall = { readonly [key: string]: unknown };

type Json = Record<string, unknown>;
type Cell = string | boolean | null;

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const isPercent = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
const percent = (value: number): string => `${Number(value.toFixed(1))}%`;
// A limit as it was written, every digit kept.
const exact = (value: number): string => `${value}%`;
const SLOT = /^[1-9]\d{0,5}$/;

/** Hides every address in a text cswap printed. */
export const masked = (text: string): string => text.replace(/[^\s()<>]+@[^\s()<>]+\.[^\s()<>]+/g, '<address>');

// cswap's answer as an object of schemaVersion 1; its error envelope throws its message.
function payload(text: string, what: string): Json {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    throw new Error(`cswap ${what} printed no JSON`);
  }
  if (!isObject(doc) || doc['schemaVersion'] !== 1) throw new Error(`cswap ${what} printed another schemaVersion than 1`);
  const error = doc['error'];
  if (isObject(error)) throw new Error(masked(`cswap ${what}: ${String(error['message'])}`));
  return doc;
}

type Lines = { fiveHour: number; weekly: number | null };

// The global switch lines of `cswap config list --json`.
async function globalLines(run: Run): Promise<Lines> {
  const settings = payload(await run(['config', 'list', '--json']), 'config list')['settings'];
  if (!Array.isArray(settings)) throw new Error('cswap config list printed no settings');
  const value = (key: string): unknown => settings.find((s: unknown) => isObject(s) && s['key'] === key)?.['value'];
  const fiveHour = value('autoswitch.threshold');
  const weekly = value('autoswitch.weeklyThreshold') ?? null;
  if (!isPercent(fiveHour) || !(weekly === null || isPercent(weekly))) throw new Error('cswap config list printed no switch line from 0 to 100');
  return { fiveHour, weekly };
}

type Account = {
  number: number;
  active: boolean;
  off: boolean;
  status: string;
  signIn: boolean;
  own: number | null;
  five: number | null;
  week: number | null;
};

// A usage window's percent, or null without one.
const used = (window: unknown): number | null => (isObject(window) && isPercent(window['pct']) ? window['pct'] : null);

// Whether an account needs a new sign-in: cswap says its refresh token is dead, or its stored login has expired. An expired
// access token (`token_expired`) is not one: cswap refreshes it on a later pass.
const needsSignIn = (status: string, expires: unknown, now: number): boolean =>
  status === 'relogin_required' || (typeof expires === 'string' && Date.parse(expires) <= now);

// One account of `cswap list --json`, read without its address.
function accountOf(entry: unknown, now: number): Account {
  if (!isObject(entry)) throw new Error('cswap list printed an account that is no object');
  const { number, usageStatus: status } = entry;
  if (typeof number !== 'number' || !Number.isSafeInteger(number) || typeof status !== 'string') throw new Error('cswap list printed an account without number or usageStatus');
  const own = entry['threshold'] ?? null;
  if (!(own === null || isPercent(own))) throw new Error(`cswap list printed account ${String(entry['number'])} with a limit outside 0 to 100`);
  const usage = isObject(entry['usage']) ? entry['usage'] : {};
  return {
    number,
    active: entry['active'] === true,
    off: entry['disabled'] === true,
    status,
    signIn: needsSignIn(status, entry['loginExpiresAt'], now),
    own,
    five: used(usage['fiveHour']),
    week: used(usage['sevenDay']),
  };
}

async function listed(run: Run, now: number): Promise<Account[]> {
  const list = payload(await run(['list', '--json']), 'list')['accounts'];
  if (!Array.isArray(list)) throw new Error('cswap list printed no accounts');
  return list.map((entry) => accountOf(entry, now));
}

const COLUMNS = ['Account', 'Active', 'Status', '5-hour usage', 'Weekly usage', '5-hour limit', 'Sign-in'];

/**
 * The accounts view: one row per account with its 5-hour and weekly usage beside the line cswap switches away at, and its
 * own 5-hour limit or `uses global`. An account's 5-hour line is its own limit, else the global one; its weekly line is the
 * global weekly limit, else its 5-hour line, as cswap switches.
 */
export async function accounts(run: Run, now = Date.now()): Promise<{ columns: string[]; rows: Cell[][] }> {
  const [lines, all] = await Promise.all([globalLines(run), listed(run, now)]);
  const rows = all.map((a): Cell[] => {
    const fiveLine = a.own ?? lines.fiveHour;
    const weekLine = lines.weekly ?? fiveLine;
    return [
      String(a.number),
      a.active,
      a.off ? 'off' : a.status,
      a.five === null ? null : `${percent(a.five)} of ${percent(fiveLine)}`,
      a.week === null ? null : `${percent(a.week)} of ${percent(weekLine)}`,
      a.own === null ? 'uses global' : percent(a.own),
      a.signIn ? `needed: cswap login ${a.number}` : 'ok',
    ];
  });
  return { columns: COLUMNS, rows };
}

// The account number a row key names, as text or as a number; anything else never reaches cswap.
function slotOf(row: unknown): string {
  const slot = typeof row === 'number' && Number.isSafeInteger(row) ? String(row) : row;
  if (typeof slot !== 'string' || !SLOT.test(slot)) throw new Error('the row key must be an account number');
  return slot;
}

// A limit in percent from 0 to 100; cswap checks its own narrower range.
function limitOf(value: unknown, name: string): number {
  if (!isPercent(value)) throw new Error(`${name} must be a number from 0 to 100`);
  return value;
}

// Runs a cswap command without --json: its error line, address masked, is the action's error.
async function command(run: Run, args: readonly string[]): Promise<void> {
  try {
    await run(args);
  } catch (error) {
    throw new Error(masked(error instanceof Error ? error.message : String(error)), { cause: error });
  }
}

/** Makes the row's account the active one; refuses one that is off or needs a new sign-in, as cswap would switch to it. */
export async function use(run: Run, { row }: RowCall, now = Date.now()): Promise<{ done: string }> {
  const slot = slotOf(row);
  const account = (await listed(run, now)).find((a) => String(a.number) === slot);
  if (!account) throw new Error(`cswap has no account ${slot}`);
  if (account.off) throw new Error(`account ${slot} is off: cswap enable ${slot} first`);
  if (account.signIn) throw new Error(`account ${slot} needs a new sign-in: run cswap login ${slot}`);
  const to = payload(await run(['switch', slot, '--json']), 'switch');
  const number = isObject(to['to']) ? to['to']['number'] : undefined;
  // cswap answers a switch to the active account, also one another process made active meanwhile, with already-active.
  if (to['switched'] !== true && to['reason'] !== 'already-active') throw new Error(masked(`cswap did not switch: ${String(to['message'])}`));
  if (String(number) !== slot) throw new Error(`cswap switched to account ${String(number)}, not ${slot}`);
  return { done: `Account ${slot} is the active account.` };
}

/** Sets the row's account's own 5-hour limit; cswap's range error is the action's error. */
export async function setLimit(run: Run, { row, input }: RowCall): Promise<{ done: string }> {
  const slot = slotOf(row);
  const limit = limitOf(input, 'the limit');
  await command(run, ['threshold', slot, String(limit)]);
  return { done: `Account ${slot} switches away at ${exact(limit)} of its 5-hour usage.` };
}

/** Clears the row's account's own limit: it uses the global one again. */
export async function resetLimit(run: Run, { row }: RowCall): Promise<{ done: string }> {
  const slot = slotOf(row);
  await command(run, ['threshold', slot, '--unset']);
  return { done: `Account ${slot} uses the global 5-hour limit.` };
}

/**
 * The command that signs in to the row's account again. A sign-in runs for minutes and reads a code from its terminal, past
 * what an extension process may do, so the action starts nothing.
 */
export async function login(_run: Run, { row }: RowCall): Promise<{ command: string; done: string }> {
  const slot = slotOf(row);
  return { command: `cswap login ${slot}`, done: `Run cswap login ${slot} in a terminal to sign in to account ${slot} again.` };
}

/** Writes the global limits stored in the extension's settings with `cswap config set`. */
export async function applyLimits(run: Run, settings: Json): Promise<{ done: string }> {
  const five = settings['five-hour-limit'];
  const weekly = settings['weekly-limit'];
  if (five === undefined && weekly === undefined) throw new Error('set five-hour-limit or weekly-limit first: cedarloom ext set cswap five-hour-limit 90');
  // Both are checked from 0 to 100 before either is written; cswap checks its own range as it writes each.
  const writes = [
    ...(five === undefined ? [] : [{ key: 'autoswitch.threshold', limit: limitOf(five, 'five-hour-limit'), of: 'the 5-hour usage' }]),
    ...(weekly === undefined ? [] : [{ key: 'autoswitch.weeklyThreshold', limit: limitOf(weekly, 'weekly-limit'), of: 'the weekly usage' }]),
  ];
  const lines = (done: typeof writes): string => done.map(({ limit, of }) => `${exact(limit)} of ${of}`).join(' and ');
  // One after the other: cswap keeps both in one settings file. A failed write names the one written before it.
  await writes.reduce(
    (before, write, at) =>
      before.then(() =>
        command(run, ['config', 'set', write.key, String(write.limit)]).catch((error: unknown) => {
          if (at === 0) throw error;
          throw new Error(`cswap now switches away at ${lines(writes.slice(0, at))}, but did not write ${write.key}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
        }),
      ),
    Promise.resolve(),
  );
  return { done: `cswap switches away at ${lines(writes)}.` };
}
