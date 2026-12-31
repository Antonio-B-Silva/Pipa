# Security

**Do not open a public issue for a security flaw.** Use a [private report](https://github.com/Antonio-B-Silva/Pipa/security/advisories/new) with the version, the steps and what the flaw allows.

Only the latest stable version receives fixes.

## Updates

Automatic updates are off by default. When on, Pipa downloads the stable version from this repository and checks its SHA-256 against the `SHA256SUMS.txt` of the same release. That catches a damaged download. It would not catch a tampered release, because the program is [not digitally signed yet](docs/CODE_SIGNING.md).

## What never to share

The `data/` folder keeps permissions that can control the TV, besides the history of the home. Do not send its files in issues or reports. If one leaked, remove the device in the TV's and YouTube's settings and link again.
