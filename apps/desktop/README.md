# @pipa/desktop

Electron and React, only for the screen. `Engine.exe`, in Blood (`apps/engine`), is what talks to the TV and blocks. The two exchange JSON lines. The history is in SQLite, in `electron/history.cjs`.

| Part | What it is |
| --- | --- |
| `electron/main.cjs` | Windows, tray and the orders from the screen |
| `electron/engine.cjs` | Starts the engine and talks to it |
| `electron/history.cjs`, `shorts.cjs`, `categories.cjs` | The history, and what YouTube tells about its videos |
| `electron/goals.cjs` | Measures the goals, tells through Windows and says what the engine holds, with the sums of `src/goals.ts` |
| `electron/reports.cjs` | Saves the reports: writes the spreadsheets and prints the PDF from a hidden window |
| `electron/alerts.cjs` | Tells through Windows about sensitive words and abrupt changes, with the sums of `src/alerts.ts` |
| `electron/finder.cjs` | Finds the TVs on the home network |
| `electron/remotes.cjs` | Finds a TV whose address changed, and tells when one does not obey |
| `electron/updates.cjs`, `electron/swap.ps1` | New versions, for those who asked |
| `electron/prefs.cjs`, `place.cjs`, `thumbnails.cjs` | Preferences, card position and thumbnails |
| `src/state.ts` | What both windows know, answering a tap at once |
| `src/rules.ts`, `src/stats.ts`, `src/habits.ts`, `src/goals.ts`, `src/alerts.ts`, `src/report.ts`, `src/tv.ts` | Rules, totals, habits, goals, alerts, reports and TV states, without a screen |
| `src/card/` | The tray card |
| `src/report/` | The report, for the preview and for the paper |
| `src/board/` | The dashboard. Every page uses `Layout.tsx`, and settings go in its `TabPages` and `Rows`; `FirstSteps.tsx` and `ConnectTv.tsx` are the first run |

It uses `@antoniobsilva/ui`, `icons` and `brand` unmodified. `src/app.css` only changes the colors of the Papaya theme. Magenta is the original one.
