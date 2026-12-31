# Contributing

1. For something big, open an [idea](https://github.com/Antonio-B-Silva/Pipa/issues/new?template=idea.yml) first and agree on the way.
2. Branch from `sandbox` and open the pull request to `sandbox`.
3. Run `npm run check` and `npm test`.

## Branches

| Branch | What for |
| --- | --- |
| `sandbox` | Development |
| `preview` | Validation, ideally with a real TV |
| `main` | Stable version |

## Code rules

- **English everywhere** in code, docs and commits. Only the text on the screen is in Portuguese, until there is translation.
- **Rules without network in `packages/core`.** Every new rule comes with a test.
- **Interface only with the Design System.** Use the `@antoniobsilva/ui` components unmodified and the layout in `apps/desktop/src/board/Layout.tsx`.
- **No dead code.** What is no longer used leaves in the same pull request.
- **No real data.** No `data/`, TV codes, network addresses or history, not even in tests and screenshots.
- **Commit messages** as `type: what changes`, like `fix: keep the block after playing again`. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `ci`, `chore`.

## Publishing a version

1. Update the version (`npm version 0.2.0 --no-git-tag-version -w @pipa/desktop`) and `CHANGELOG.md`.
2. Promote from `preview` to `main`.
3. Tag it on `main`: `git tag v0.2.0` and `git push origin v0.2.0`.

GitHub tests, packs and publishes. If the tag does not match the version, nothing is published. Whoever turned automatic updates on receives it.

## Wiki

The wiki is written in `docs/wiki/`, except the changelog, which is `CHANGELOG.md`. Both are copied to the Wiki tab when they reach `main`. Do not edit the tab directly: the next copy overwrites it.
