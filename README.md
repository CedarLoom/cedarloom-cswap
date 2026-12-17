# cedarloom-cswap

[![Sponsor](https://img.shields.io/badge/Sponsor-eikelandin-db61a2?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/eikelandin)

A CedarLoom extension for the accounts cswap manages. Its accounts view shows each account's 5-hour and weekly usage beside the limit cswap switches away at, its own 5-hour limit, and whether it needs a new sign-in. From the view you switch to an account, set or clear its own limit, and write the global limits. It runs only as the child processes `cedarloom ext run` starts, and the CedarLoom app draws the view from the JSON they print.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/accounts-dark.png">
  <img alt="The accounts view in the CedarLoom app: four accounts with their usage, limits, sign-in state and row actions, from sample data." src="docs/images/accounts-light.png">
</picture>

## Install

You need cswap 1.7 or later on your `PATH` and a CedarLoom whose extensions take row actions.

```sh
cedarloom ext add https://github.com/CedarLoom/cedarloom-cswap.git
cedarloom ext approve cswap
```

`ext approve` shows every command, action and setting first. Once the extension is in CedarLoom's approved catalog, `cedarloom ext add cswap` installs the reviewed commit and approves it with one confirm.

## Use

In the CedarLoom app, the extension's view sits under Extensions. Each row carries its actions, and the app asks before it runs one. From the command line:

| What | Command |
|---|---|
| The accounts | `cedarloom ext run cswap accounts` |
| Make account 2 the active one | `cedarloom ext run cswap use --row '"2"'` |
| Account 2 switches away at 85% of its 5-hour usage | `cedarloom ext run cswap set-limit --row '"2"' --input 85` |
| Account 2 uses the global limit again | `cedarloom ext run cswap reset-limit --row '"2"'` |
| The command that signs in to account 2 again | `cedarloom ext run cswap login --row '"2"'` |
| The global limits | `cedarloom ext set cswap five-hour-limit 90`, `cedarloom ext set cswap weekly-limit 95`, then `cedarloom ext run cswap apply-limits` |

Limits are percents. The extension refuses a value outside 0 to 100 before cswap runs; cswap itself takes 40 to 99.9 for a 5-hour limit and 50 to 99.9 for the weekly one, and its error is the action's error.

An account's own limit replaces the global 5-hour limit only. Its weekly line is the global weekly limit, or its 5-hour line while no weekly limit is set, as cswap switches.

A sign-in runs for minutes and reads a code in its terminal, longer than an extension process may run, so `login` only names the command: run `cswap login N` in a terminal.

## What it runs

Only these cswap commands, without a shell: `list --json`, `config list --json`, `switch N --json`, `threshold N PCT`, `threshold N --unset`, `config set autoswitch.threshold PCT` and `config set autoswitch.weeklyThreshold PCT`. It reads account numbers, states, usage and limits; no output names an account's address, and an address in cswap's own error is masked.

## License

MIT, see [LICENSE](LICENSE).
