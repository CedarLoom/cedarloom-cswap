# Usage

cedarloom-cswap adds no tab of its own. CedarLoom's built-in Accounts page lists every account cswap manages, with its usage, limits and sign-in state, and the extension mounts its controls there:

- **On each cswap row** (`accounts.row`, shown on rows whose provider is `cswap`): `use`, `set-limit`, `reset-limit` and `login`. The row's key is the account number cswap gives it, never an address.
- **In the Accounts page header** (`accounts.header`): `apply-limits`, shown while a cswap row is on the page, and the `five-hour-limit` and `weekly-limit` settings, shown always, since a setting takes no `when`.

The app asks before it runs an action.

## From the command line

| What | Command |
|---|---|
| Make account 2 the active one | `cedarloom ext run cswap use --row '"2"'` |
| Account 2 switches away at 85% of its 5-hour usage | `cedarloom ext run cswap set-limit --row '"2"' --input 85` |
| Account 2 uses the global limit again | `cedarloom ext run cswap reset-limit --row '"2"'` |
| The command that signs in to account 2 again | `cedarloom ext run cswap login --row '"2"'` |
| The global limits | `cedarloom ext set cswap five-hour-limit 90`, `cedarloom ext set cswap weekly-limit 95`, then `cedarloom ext run cswap apply-limits` |

`cedarloom accounts` lists the accounts with their numbers.

## Limits

Limits are percents. The extension refuses a value outside 0 to 100 before cswap runs; cswap itself takes 40 to 99.9 for a 5-hour limit and 50 to 99.9 for the weekly one, and its error is the action's error.

An account's own limit replaces the global 5-hour limit only. Its weekly line is the global weekly limit, or its 5-hour line while no weekly limit is set, as cswap switches.

## Sign-in

A sign-in runs for minutes and reads a code in its terminal, longer than an extension process may run, so `login` only names the command: run `cswap login N` in a terminal.

## What it runs

Only these cswap commands, without a shell: `list --json`, `switch N --json`, `threshold N PCT`, `threshold N --unset`, `config set autoswitch.threshold PCT` and `config set autoswitch.weeklyThreshold PCT`. It reads account numbers and states; no output names an account's address, and an address in cswap's own error is masked.
