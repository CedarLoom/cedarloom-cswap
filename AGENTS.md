# AGENTS.md

This repository holds the cswap extension of CedarLoom: `cedarloom-extension.json` is its manifest (the contract is the Extensions page of the CedarLoom docs), `bin/cswap.mts` the one program its actions run, `lib/extension.mts` what each does and `lib/cswap.mts` how cswap runs. CedarLoom runs the TypeScript directly: there is no build step.

## Commands

- `npm ci --ignore-scripts`: installs TypeScript, the Node.js typings, Oxlint and `oxlint-tsgolint`.
- `npm run typecheck`: checks that every tracked tsconfig meets the strict standard (`tsconfig-standard` of `@landinhaus/workflows`, a dev dependency pinned to a release of LandinHaus/workflows), then typechecks.
- `npm run lint`: Oxlint with type-aware rules and the size limits in `.oxlintrc.json`.
- `npm test`: the tests in `test/`, against a fake cswap.

CI runs these on Node.js 26 and 22.18.0, plus actionlint, `reuse lint`, zizmor and the em dash and emoji check, through `.github/workflows/checks.yml`.

## Rules

- Pull request titles follow Conventional Commits (`feat:`, `fix:`, `chore:` ...): main is squash-merged and release-please builds the changelog, the `vX.Y.Z` tag and the version in `cedarloom-extension.json` from them.
- Every action and reusable workflow is pinned to a full commit SHA with its version comment; each job gets the least `permissions` it needs.
- No em dashes or emojis in tracked text.
- Every file is MIT through `REUSE.toml`.
- An action that changes something says so in its description; the CedarLoom app asks before it runs one. No output names an account's address.
- Add a test only when it fails with the change reverted, hardcodes its expected values and runs at the layer that owns the behavior.
- The README, release notes and the extension's descriptions and views name no other tool or product than cswap and CedarLoom; attribution is only "Eike Landin maintains cedarloom-cswap".

## Release App

The job `release-please` in `.github/workflows/release.yml` opens the release pull request with a token of the release GitHub App when the variable `RELEASE_APP_CLIENT_ID` (organization or repository) holds the App's client ID; without it the job uses `GITHUB_TOKEN`, and a maintainer approves the check runs on the release pull request. The job reads the App's private key, the secret `RELEASE_APP_PRIVATE_KEY`, from the environment `release`, which only runs on `main`. One-time setup by an admin:

1. Settings, Environments: create the environment `release`, set its deployment branches to the branch `main` only, and add no required reviewers.
2. Add the secret `RELEASE_APP_PRIVATE_KEY`, the App's private key, to that environment.
3. Delete the repository secret `RELEASE_APP_PRIVATE_KEY` if there is one, and the organization secret of that name or this repository's access to it. An environment secret takes precedence over them but does not hide them: while they exist, every workflow run, including one of a branch that changes its workflow files, can read the key.

## CI deviations

- CI runs its pull request checks in `checks.yml` and the title check through `reusable-pr-title.yml` of CedarLoom/.github instead of calling the shared `gates.yml` of LandinHaus/workflows, as the CI checklist in LandinHaus/workflows [`docs/ci-conventions.md`](https://github.com/LandinHaus/workflows/blob/main/docs/ci-conventions.md) asks. [CedarLoom/.github#49](https://github.com/CedarLoom/.github/issues/49) moves them to `gates.yml` after the docs pass.
