# cedarloom-cswap

[![Sponsor](https://img.shields.io/badge/Sponsor-eikelandin-db61a2?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/eikelandin)

A CedarLoom extension that puts cswap's controls on the built-in Accounts page of the CedarLoom app: switching to an account, turning it on or off, its own 5-hour limit, the global limits and model groups, signing in, and adding and removing accounts. It adds no tab of its own.

## Install

You need cswap 1.7 or later on your `PATH` and a CedarLoom whose app runs long-running actions, masks a reply marked `writeOnly` and places row actions by their `role`; an older `cedarloom ext add` refuses the manifest.

```sh
cedarloom ext add https://github.com/CedarLoom/cedarloom-cswap.git
cedarloom ext approve cswap
```

`ext approve` shows every action and setting first. CedarLoom's approved catalog lists cswap: `cedarloom ext add cswap` installs the commit the catalog pins, and approving that commit takes one confirm.

## Quick start

Open Accounts in the CedarLoom app: each cswap account row carries `use` as its button, `turn-on` and `turn-off` as its on switch, `set-limit` and `reset-limit` in its Limits popover, and `login` and `remove` in its menu, and the page header holds the limit settings, `apply-limits`, `reset-weekly-limit`, `set-model-limits`, `add`, `add-login` and `add-key`. These show where the app lists cswap as the accounts provider; until it does, add the first account with `cswap add` or `cswap login` in a terminal, or with the command lines in the [usage guide](docs/usage.md).

## Docs

[Usage](docs/usage.md): where each control sits, the command line, limits, turning accounts off, sign-in, adding and removing accounts, and the cswap commands it runs.

## License

MIT, see [LICENSE](LICENSE).
