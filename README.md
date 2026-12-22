# cedarloom-cswap

[![Sponsor](https://img.shields.io/badge/Sponsor-eikelandin-db61a2?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/eikelandin)

A CedarLoom extension that gives CedarLoom your cswap accounts. Its accounts provider reads their usage and starts each worker on the account with the most room. Its controls sit on the built-in Accounts page of the CedarLoom app: switching to an account, turning it on or off, its own 5-hour limit, the global limits and model groups, signing in, and adding and removing accounts. It adds no tab of its own.

## Install

You need cswap 1.7 or later on your `PATH` and CedarLoom 0.62 or later. CedarLoom 0.60 and 0.61 start no worker on an extension's accounts provider.

```sh
cedarloom ext add https://github.com/CedarLoom/cedarloom-cswap.git
cedarloom ext approve cswap
cedarloom config set accounts.claude cswap/cswap
```

The last line makes CedarLoom read and pick accounts through cswap; the controls show on the rows of that provider only. `ext approve` shows the provider and every action and setting first. CedarLoom's approved catalog lists cswap: `cedarloom ext add cswap` installs the commit the catalog pins, and approving that commit takes one confirm.

## Quick start

Open Accounts in the CedarLoom app: each cswap account row carries `use` as its button, `turn-on` and `turn-off` as its on switch, `set-limit` and `reset-limit` in its Limits popover, and `login` and `remove` in its menu, and the page header holds the limit settings, `apply-limits`, `reset-weekly-limit`, `set-model-limits`, `add`, `add-login` and `add-key`. With no account in cswap yet, add the first one with `cswap add` or `cswap login` in a terminal, or with the command lines in the [usage guide](docs/usage.md).

## Docs

[Usage](docs/usage.md): the accounts provider, where each control sits, the command line, limits, turning accounts off, sign-in, adding and removing accounts, and the cswap commands it runs.

## License

MIT, see [LICENSE](LICENSE).
