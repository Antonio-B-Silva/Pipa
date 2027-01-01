# Changelog

Versions follow [semantic versioning](https://semver.org).

## 0.9.1 (not published yet)

- When the router gives a TV another address, Pipa finds it by itself. Before, pausing in the kids profile stopped working until someone authorized the TV again.
- When the TV does not obey in the kids profile, Pipa now says so, through Windows and on the TV's page. Before, it failed in silence.

## 0.9.0 (2026-12-31)

- Reports, a new tab of the parental controls. Pick the TV, the profile and the period: today, this week or month, the last ones, 7, 30 or 90 days, or the whole history.
- A PDF to read or print, with the time per day, the hours, the channels, how each goal went and the alerts. The list of videos is optional. The tab shows it before you save.
- Two spreadsheets in CSV: one line for each time a video played, and one for each day or week of each goal.
- Pipa asks where to save each file, and sends nothing anywhere.

## 0.8.0 (2026-12-31)

- Alerts, a new tab of the parental controls, off until you turn them on. They tell and block nothing.
- Sensitive words in the title or in the name of the channel. Pipa suggests 73, in six topics, and each can be removed. You can also add your own.
- Abrupt changes: twice the usual time, an hour when the TV is not usually on, or almost only new channels. Each profile of each TV is compared with its own last 28 days.
- Alerts use the same notices from Windows as the goals. Notices that come together now appear one after the other. Before, only the last one could be seen.

## 0.7.0 (2026-12-31)

- Goals can pause the TV. Each has its own switch, off by default: the time is over, the Shorts cap, the hour before bed, a 10 minute break, a repeated video, or anything that is not educational while the educational part is missing.
- **Liberar hoje** lets a goal go until 6 in the morning. Closing Pipa also lets every TV go.
- A goal says when it cannot pause a TV: its filter only records, or the kids profile has no permission for the remote.
- Blocks, swaps and pauses reach the TV sooner. Pipa took 10 seconds without news for a lost connection, and then missed what the TV did for about 5 seconds.
- A time under a minute fits inside the ring charts.

## 0.6.0 (2026-12-31)

- Goals, a new tab of the parental controls: a limit per day or per week, a cap on Shorts, screens off before bed, breaks, a share of educational videos and no repeats. Each for every TV or one, and for every profile or one. They measure and block nothing.
- Each goal has a progress bar, what is left and on how many of the last 7 days it was kept.
- A funnel with how much of the time followed what was agreed.
- A notice from Windows when a limit is near and when it is over. A click on it opens the goals.
- The flow chart of Shorts and videos takes the whole width, and the step under the pointer is the one that lights up.
- Channels marked as educational, for those without a YouTube key.

## 0.5.0 (2026-12-31)

- Parental controls: an optional page with sessions, agreed hours, new channels, themes, pace, repeated videos and blocked attempts, by hour, day, week, month or quarter. Each metric can be hidden.
- Shorts and videos in a flow chart, with how much of each video was watched. A click opens those videos.
- Categories of the videos, with a YouTube key of your own. Optional.
- Videos: filters by part watched and by period, the percentage watched and how many are left in the list.
- Settings in tabs, each with a single list, instead of a grid of cards. The page of each TV follows the same layout.
- Header, lists, first steps and the connection notice follow the page templates of the Design System. The button that collapses the sidebar moved to the top.

## 0.4.0 (2026-12-31)

- The history is now an SQLite database, `data/pipa.db`. The first start brings in the old `history.json` and then removes it. Versions before 0.4.0 cannot read the new file.
- Shorts are told apart from videos: in the lists, in the filters and in the time of each. Videos already in the history are checked too, little by little.
- Settings > Data: how long to keep the history, clear the cache, erase the history or start over.
- The screen changes the moment the TV does. Before, the engine read its files again more than twice a second.
- The tips of the card's buttons appear beside them, whole. They were far away and cut.
- The title and channel of a video seen lately are not asked from YouTube again.

## 0.3.0 (2026-12-31)

- TV picker at the top of the sidebar, for one TV or all of them.
- First steps with pictures: three looks (light, dark and easy to read) and the four filters.
- The window only appears when the screen is ready, at its final size, instead of flickering while it adjusts. It also never opens larger than the display.
- Rabiola's welcome now uses Motion instead of GSAP, so everything that ships with the app is open source.
- Privacy policy and code signing policy.

## 0.2.0 (2026-12-31)

- Windows installer, `Pipa-Setup.exe`: Start menu, optional desktop shortcut and a proper uninstall that asks before erasing the history. The zip stays as the portable version.
- README logo readable in any GitHub theme.

## 0.1.0 (2026-12-31)

First version.

- History per TV and profile, with thumbnail, link, time and minutes watched.
- Rules per channel and per video: allow, block and swap.
- Filter per TV and a master switch for all of them.
- Dashboard and a card in the Windows tray.
- First steps with Rabiola: appearance, TV, filter and startup.
- Linking a TV on the screen: searching the network or typing the TV's code.
- Appearance and accessibility: theme, colors, geometry, density, text, contrast, motion and full screen.
- Opening with Windows.
- Automatic updates for those who turn them on.
