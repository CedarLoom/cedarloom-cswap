# cedarloom-cswap

[![Sponsor](https://img.shields.io/badge/Sponsor-eikelandin-db61a2?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/eikelandin)

A CedarLoom extension that puts cswap's controls on the built-in Accounts page of the CedarLoom app: switching to an account, its own 5-hour limit, the global limits, and the command that signs an account in again. It adds no tab of its own.

## Install

You need cswap 1.7 or later on your `PATH` and CedarLoom 0.50.0 or later, whose app has the Accounts page.

```sh
cedarloom ext add https://github.com/CedarLoom/cedarloom-cswap.git
cedarloom ext approve cswap
```

`ext approve` shows every action and setting first. CedarLoom's approved catalog lists cswap: `cedarloom ext add cswap` installs the commit the catalog pins, and approving that commit takes one confirm.

## Quick start

Open Accounts in the CedarLoom app: each cswap account row carries the `use`, `set-limit`, `reset-limit` and `login` actions, and the page header holds the limit settings and `apply-limits`.

## Docs

[Usage](docs/usage.md): where each control sits, the command line, limits, sign-in, and the cswap commands it runs.

## License

MIT, see [LICENSE](LICENSE).
