# Architecture

The screen never talks to YouTube or gives orders to the TV. It talks to `Engine.exe`, in Blood, through JSON lines: the engine writes the state to its output and reads orders from its input.

| Package | Role | Network |
| --- | --- | --- |
| `packages/lounge` | Builds and reads the messages of YouTube on the TV | No |
| `packages/core` | Rules, history and totals | No |
| `packages/link` | Links and follows TVs, fetches titles and uses the remote | Yes |
| `apps/engine` | Puts it all together for the screen | Through `link` |
| `apps/terminal` | Command line for development | Through `link` |
| `apps/desktop` | Electron: dashboard, card, tray, preferences, thumbnails, search for TVs and updates | Thumbnails, home network and GitHub |
| `packages/motion` | Rabiola's scenes | No |

## Linking

| Way | Who finds the screen | Then |
| --- | --- | --- |
| Code | The person, typing it | The engine trades the code for the screen's permission |
| Network | `finder.cjs` looks for Samsung TVs in the private networks of the computer, then reads the screen id that YouTube announces through DIAL | The engine asks YouTube for the screen's permission |

The remote's permission is separate: a WebSocket to the TV, whose certificate is remembered in the first contact and checked in the next ones.

## Data

Everything is in `data/`, in JSON files: history, rules, TVs, permissions and preferences. The folder is chosen in this order:

1. the `PIPA_HOME` variable;
2. the root of the project, during development;
3. the folder beside the program, when it has `data/`;
4. `%APPDATA%\Pipa`.

## Updates

The new version is unpacked in `Pipa.new` and, with Pipa closed, `swap.ps1` renames the two folders. If anything fails, the previous one comes back.

## Interface

Dashboard and card use the Design System without changing components. The theme's colors are in `apps/desktop/src/app.css`, and every page uses `Layout.tsx`. A tap changes the screen at once; if the engine does not confirm, it goes back.
