# Development

## Setting up

Install [Blood](https://github.com/anomalyco/blood) 0.0.28, LLVM, the Visual Studio C++ tools and Node.js 24 or newer. Then, at the root:

```powershell
npm ci
npm run build
```

## Day to day

| Command | What for |
| --- | --- |
| `npm run dev` | Open the app with the `Engine.exe` at the root |
| `npm run check`, `npm test` | Check and test everything |
| `blood check`, `blood test` | Only the Blood part |
| `npm run build` | Build `Pipa\Pipa.exe` |
| `npm run release` | Build the same package as a version |
| `blood run terminal.main -- report NAME` | See what a linked TV says, changing nothing |

To keep your own data out of it, point `PIPA_HOME` to a test folder.

## Continuous integration

| File | When | What it does |
| --- | --- | --- |
| `tests.yml` | Every change | Checks and tests both parts |
| `release.yml` | `v*` tag on `main` | Tests, packs and publishes the stable version |
| `wiki.yml` | Change in `docs/wiki` on `main` | Copies it to the Wiki tab |

The Wiki tab needs a first page created on the site before the first copy.
