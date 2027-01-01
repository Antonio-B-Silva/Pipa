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

The remote's permission is separate: a WebSocket to the TV, whose certificate is remembered in the first contact and checked in the next ones. Samsung TVs may share that certificate, so it does not tell one from another. When a TV comes on, or does not obey, `remotes.cjs` compares the id of its YouTube screen with the linked one and, if it is not there, looks for it in the network.

## From the TV to the screen

Nobody asks "did anything change?" over and over. Each part tells the next:

1. YouTube holds the engine's request open and answers when the TV does something.
2. `link.follower` puts it in a channel, and the engine writes a line to its output at once.
3. `engine.cjs` emits the line. `history.cjs` keeps the viewings and emits what changed in them.
4. The windows get only that, and update what they already had.

The engine still looks at its files every 5 seconds, because a TV that went quiet says nothing. Each TV's rules are read again when it speaks or, at most, every 10 seconds, and every 2 in the first 15 of a video. No news in that time is normal; after a minute of silence the session is opened again, in case it was lost.

`shorts.cjs` listens to the history and asks YouTube, one video at a time, whether it is a Short. `categories.cjs` does the same for category and length, 50 at a time, if there is a key. `goals.cjs` measures the goals, asks Windows to tell about them and sends the engine the list of what to hold: a TV, a profile, a video, or all of them. The engine only obeys the list, which it empties when it starts and when it ends. `alerts.cjs` looks for sensitive words and for days far from the usual, and only tells. Their sums are `src/goals.ts` and `src/alerts.ts`, the same files the screen uses, which the build also compiles to `dist/main`.

`reports.cjs` saves the files where the person picks. The screen makes the text of the spreadsheets, with `src/report.ts`. For the PDF, a window that nobody sees opens the same page as the preview, says when it is drawn and goes to paper.

## Data

Everything is in `data/`.

| File | What | Who writes |
| --- | --- | --- |
| `pipa.db` | The whole history, in SQLite: `videos` and `viewings` | `history.cjs` |
| `recent.json` | The latest 300 viewings, for "previous" and for what replaces a blocked video | The engine |
| `holds.json` | What the goals pause now | The engine |
| `rules.json`, `tvs.json`, `remotes.json` | Rules, TVs and permissions | The engine |
| `live.json` | What is on now, so that two programs never follow the same TV | The engine |
| `preferences.json` | Appearance and choices of the screen | `prefs.cjs` |
| `youtube.key` | The YouTube key, encrypted with `safeStorage` | `categories.cjs` |
| `thumbnails/` | Cache of thumbnails | `thumbnails.cjs` |

SQLite comes with Electron. The engine does not need it: it tells each viewing as it happens, and again the latest ones when it starts, so nothing is lost if the screen was closed.

The folder is chosen in this order:

1. the `PIPA_HOME` variable;
2. the root of the project, during development;
3. the folder beside the program, when it has `data/`;
4. `%APPDATA%\Pipa`.

## Updates

The new version is unpacked in `Pipa.new` and, with Pipa closed, `swap.ps1` renames the two folders. If anything fails, the previous one comes back.

## Interface

Dashboard and card use the Design System without changing components. The theme's colors are in `apps/desktop/src/app.css`, and every page uses `Layout.tsx`. A tap changes the screen at once; if the engine does not confirm, it goes back.
