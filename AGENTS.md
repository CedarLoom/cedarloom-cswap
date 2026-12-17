# AGENTS.md

This repository holds the cswap extension of CedarLoom. Its manifest, `cedarloom-extension.json` at the root, arrives with the extension and follows the Extensions page of the CedarLoom docs.

## Rules

- Pull request titles follow Conventional Commits (`feat:`, `fix:`, `chore:` ...): main is squash-merged and release-please builds the changelog and the `vX.Y.Z` tag from them.
- Every action and reusable workflow is pinned to a full commit SHA with its version comment; each job gets the least `permissions` it needs.
- No em dashes or emojis in tracked text.
- Every file is MIT through `REUSE.toml`.
- The README, release notes and the extension's descriptions and views name no other tool or product than cswap and CedarLoom; attribution is only "Eike Landin maintains cedarloom-cswap".

## Release App

The job `release-please` in `.github/workflows/release.yml` opens the release pull request with a token of the release GitHub App when the variable `RELEASE_APP_CLIENT_ID` (organization or repository) holds the App's client ID; without it the job uses `GITHUB_TOKEN`, and a maintainer approves the check runs on the release pull request. The job reads the App's private key, the secret `RELEASE_APP_PRIVATE_KEY`, from the environment `release`, which only runs on `main`. One-time setup by an admin:

1. Settings, Environments: create the environment `release`, set its deployment branches to the branch `main` only, and add no required reviewers.
2. Add the secret `RELEASE_APP_PRIVATE_KEY`, the App's private key, to that environment.
3. Delete the repository secret `RELEASE_APP_PRIVATE_KEY` if there is one, and the organization secret of that name or this repository's access to it. An environment secret takes precedence over them but does not hide them: while they exist, every workflow run, including one of a branch that changes its workflow files, can read the key.
