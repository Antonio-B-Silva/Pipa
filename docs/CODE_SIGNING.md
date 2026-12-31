# Code signing policy

**Status:** releases are not signed yet. Pipa is preparing its request to [SignPath Foundation](https://signpath.org), which signs open source projects for free. Until it is approved, check the SHA-256 of the download as in [Installation](wiki/Installation.md).

This is what will apply to signed releases:

- **Who signs.** The certificate belongs to SignPath Foundation, so Windows shows it as the publisher.
- **What is signed.** `Pipa.exe`, `Engine.exe` and `Pipa-Setup.exe`, only from a `v*` tag on `main`, built by [`release.yml`](../.github/workflows/release.yml) from the code in this repository. Libraries from other projects keep the signature of their authors, if any.
- **Approval.** A person approves each release before it is signed. Nothing is signed automatically.

## Roles

| Role | Who |
| --- | --- |
| Author, reviewer and approver | [Antonio B. Silva](https://github.com/Antonio-B-Silva) |

Changes from anyone else go through a pull request and a review. Accounts with these roles use multi-factor authentication on GitHub and SignPath.

## Privacy

See the [privacy policy](PRIVACY.md).

## Reporting a problem

If a signed file looks wrong or does something it should not, [report it in private](https://github.com/Antonio-B-Silva/Pipa/security/advisories/new).
