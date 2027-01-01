<a id="top"></a>

<div align="center">
  <img src="packages/brand/signature-card.svg" alt="Pipa" width="320">
  <p>Know what's on the TV. Decide what stays.</p>
  <p>
    <a href="docs/wiki/Home.md"><strong>Explore the docs »</strong></a><br><br>
    <a href="#download">Download</a> ·
    <a href="https://github.com/Antonio-B-Silva/Pipa/issues/new?template=bug.yml">Report a bug</a> ·
    <a href="https://github.com/Antonio-B-Silva/Pipa/issues/new?template=idea.yml">Suggest an idea</a>
  </p>
</div>

<div align="center">

[![Tests](https://img.shields.io/github/actions/workflow/status/Antonio-B-Silva/Pipa/tests.yml?branch=main&style=for-the-badge&label=tests)](https://github.com/Antonio-B-Silva/Pipa/actions/workflows/tests.yml)
[![Version](https://img.shields.io/github/v/release/Antonio-B-Silva/Pipa?style=for-the-badge&label=version)](https://github.com/Antonio-B-Silva/Pipa/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-FF5A1A?style=for-the-badge)](LICENSE)

</div>

![Pipa's dashboard with the video playing on the TV and the week's screen time](docs/screenshots/home.png)

<details>
  <summary>Table of contents</summary>

- [About](#about)
- [Download](#download)
- [First steps](#first-steps)
- [Which TVs work](#which-tvs-work)
- [Screenshots](#screenshots)
- [Repository](#repository)
- [Development](#development)
- [Project status](#project-status)
- [Privacy](#privacy)
- [Code signing policy](#code-signing-policy)
- [Contributing](#contributing)
- [Author](#author)
- [License](#license)

</details>

## About

Limiting YouTube on a TV usually depends on the account or profile open on it. Pipa follows the TV instead: it records what played and applies your rules in any profile, from your computer. "Pipa" is Portuguese for kite, and Rabiola, its tail, is the mascot.

- History per TV, with title, channel, link, time, minutes watched and profile (kids or regular).
- Shorts and videos told apart, with how much of each was watched.
- Optional [parental controls](docs/wiki/Parental-controls.md): sessions, agreed hours, new channels, pace and more.
- [Goals](docs/wiki/Parental-controls.md#goals) agreed at home, such as an hour a day or 30% educational, with progress, a notice from Windows and, if you turn it on, a pause on the TV.
- [Alerts](docs/wiki/Parental-controls.md#alerts) about sensitive words in the titles and about days far from the usual.
- [Reports](docs/wiki/Parental-controls.md#reports) in PDF and CSV, per TV and period, with the goals.
- You choose how long the history stays, and can erase it or start over.
- Rules per channel and per video: allow, block or swap for another video.
- One TV or all of them, from the picker at the top of the sidebar.
- Four filters per TV: record only, filter, allowed only and stop everything.
- A master switch that overrides every TV and later gives each one its own filter back.
- A card beside the Windows clock with what is playing and its controls.
- Light and dark themes, Papaya and Magenta colors, geometry, density, text size, contrast, motion and full screen.
- Automatic updates, only if you ask for them.

The interface is in Brazilian Portuguese for now. Code and docs are in English.

## Download

**[Download the installer for Windows (64-bit)](https://github.com/Antonio-B-Silva/Pipa/releases/latest/download/Pipa-Setup.exe)** · [Portable zip](https://github.com/Antonio-B-Silva/Pipa/releases/latest/download/Pipa-windows-x64.zip) · [All versions](https://github.com/Antonio-B-Silva/Pipa/releases)

Open `Pipa-Setup.exe` and follow the first steps on the screen. It installs for your user only, without asking for an administrator, and leaves through Windows' **Installed apps** like any other program.

The program is [not digitally signed yet](docs/CODE_SIGNING.md), so Windows may warn you the first time and some antivirus programs may quarantine its engine ([what to do](docs/wiki/Troubleshooting.md)). To check the file, compare this result with the `SHA256SUMS.txt` of the same version:

```powershell
Get-FileHash .\Pipa-Setup.exe -Algorithm SHA256
```

## First steps

Rabiola welcomes you and helps you choose how Pipa looks, link a TV and pick its filter. There are two ways to link a TV, and neither needs a command line:

- **Search the network.** Pipa finds the Samsung TVs that are on, and the TV asks whether to allow it.
- **Type the code** the TV shows in **YouTube > Settings > Link with TV code**.

The computer has to stay on for the rules to apply. Closing the window does not quit Pipa: it stays beside the clock. See [how to set up YouTube on the TV](docs/wiki/YouTube-setup.md).

## Linking a TV, step by step

[![The first access in ten numbered steps, from opening Pipa to seeing the TV on the dashboard](docs/media/first-access.gif)](docs/media/first-access.mp4)

A one-minute walkthrough with captions in Portuguese. Click it to open the video and pause at any step. The app's screens are real; the TV is simulated.

## Which TVs work

Pipa is made for Samsung TVs and monitors, the only ones it was tested on. Linking by code uses YouTube's own connection, so it should also work on other TVs with the YouTube app, but nobody has tried it yet. Searching the network and pausing in the kids profile only work on Samsung. See the [features](docs/wiki/Features.md#which-tvs-work).

## Screenshots

| First steps | Link a TV |
| --- | --- |
| ![Rabiola welcoming whoever opens Pipa for the first time](docs/screenshots/first-steps.png) | ![Search the network or type the TV's code](docs/screenshots/link-tv.png) |
| **Choosing the look** | **Choosing the filter** |
| ![Three looks: light, dark and easy to read](docs/screenshots/looks.png) | ![Four filters, each with a drawing of what happens on the TV](docs/screenshots/filters.png) |
| **Videos** | **Rules** |
| ![Videos with time, TV, profile and rule](docs/screenshots/videos.png) | ![Rules per channel](docs/screenshots/rules.png) |
| **TVs** | **Master switch** |
| ![State and filter of each TV](docs/screenshots/tvs.png) | ![Master switch set to stop everything](docs/screenshots/master-switch.png) |
| **Parental controls** | **Settings** |
| ![Parental controls with the flow from Shorts and videos to how much of each was watched](docs/screenshots/parental.png) | ![Settings in tabs, with how long the history stays and the ways to erase it](docs/screenshots/settings.png) |
| **Goals** | **How much followed them** |
| ![Goals with a progress bar, what is left and how the last 7 days went](docs/screenshots/goals.png) | ![Funnel from the time watched to the time within the hours, the limit, without repeats and educational](docs/screenshots/funnel.png) |
| **Alerts** | **Sensitive words** |
| ![Alerts with the videos that have a sensitive word, which word it was and how many times each played](docs/screenshots/alerts.png) | ![Suggested words by topic, each of which can be removed, and a field for your own](docs/screenshots/words.png) |
| **Reports** | **The PDF** |
| ![Reports with the files to save and what goes in the PDF](docs/screenshots/reports.png) | ![First pages of the PDF, with the time per day, the hours, the channels and the goals](docs/screenshots/report-pdf.png) |
| **Dark theme** | **Magenta colors** |
| ![Dashboard in the dark theme](docs/screenshots/home-dark.png) | ![Dashboard in Magenta](docs/screenshots/home-magenta.png) |

| Tray card | When something is stopped | Appearance and accessibility |
| --- | --- | --- |
| <img src="docs/screenshots/card.png" alt="Card with the video that is playing" width="250"> | <img src="docs/screenshots/card-stopped.png" alt="Card with Rabiola over the stopped video" width="250"> | <img src="docs/screenshots/appearance.png" alt="Appearance and accessibility options" width="520"> |

TVs, times and history in the images are made up.

## Repository

One repository, with the programs in `apps/` and what they share in `packages/`.

| Folder | What it is | Built with |
| --- | --- | --- |
| [`apps/desktop`](apps/desktop) | Dashboard, card and tray | [Electron](https://www.electronjs.org), [React](https://react.dev), [`@antoniobsilva/ui`](https://www.npmjs.com/package/@antoniobsilva/ui) |
| [`apps/engine`](apps/engine) | The process behind the screen: follows TVs and applies rules | [Blood](https://github.com/anomalyco/blood) |
| [`apps/terminal`](apps/terminal) | Command line, to diagnose during development | Blood |
| [`packages/lounge`](packages/lounge) | YouTube's TV protocol, independent from Pipa | Blood |
| [`packages/link`](packages/link) | Network: linking, following and controlling the TV | Blood |
| [`packages/core`](packages/core) | Rules, history and totals, with no network and no screen | Blood |
| [`packages/motion`](packages/motion) | Rabiola's scenes, live in the app and filmed for the docs | [Motion](https://motion.dev), [Remotion](https://www.remotion.dev) |
| [`packages/brand`](packages/brand) | Logo, mascot and icon | SVG |

```mermaid
flowchart LR
  TV[TV with YouTube] <-->|Lounge, over the internet| link
  TV <-->|Remote, over the home network| link
  lounge --> link
  link --> engine
  core[core: rules and totals] --> engine
  engine <-->|JSON lines| desktop[desktop: Electron]
  engine --> data[(data/)]
```

## Development

You need Windows 10 or 11, Blood 0.0.28, LLVM, the Visual Studio C++ tools and Node.js 24 or newer.

```powershell
git clone https://github.com/Antonio-B-Silva/Pipa.git
cd Pipa
npm ci
npm run build
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Opens the app with the `Engine.exe` of the last build |
| `npm run check` | Checks types, in Blood and TypeScript |
| `npm test` | Runs every test |
| `npm run build` | Builds `Pipa\Pipa.exe` |
| `npm run release` | Checks, tests and makes the installer and the zip, in `release\` |

The same checks run on every change. A `v*` tag on `main` tests, builds and publishes the stable version.

## Project status

| Area | Status |
| --- | --- |
| Linking by code and recording the history | Tested on a Samsung TV |
| Pausing in the kids profile, through the TV's remote | Tested on a Samsung TV, from the command line |
| Searching the network and linking without a code | Tested with a simulated TV; a real one is still missing |
| Blocking, swapping and master switch in the dashboard | Tested with simulated data; a real TV is still missing |
| Goals, their notices and the pause on the TV | Tested with a simulated TV; a real one is still missing |
| Alerts and their notices | Tested with simulated data; a real TV is still missing |
| Reports in PDF and CSV | Tested on a real computer, opened in a spreadsheet |
| Finding a TV whose address changed | The search was tested on a Samsung TV; the whole path, with simulated data |
| Swapping a video in the kids profile | Not possible: the TV only accepts play and pause |

Pipa pauses or swaps after the video starts, so the first seconds may play. It is a helping hand and does not replace an adult being there. See the [roadmap](docs/wiki/Roadmap.md).

## Privacy

History, rules and TV permissions stay in the `data` folder, on your computer. There is no account, server or telemetry. Pipa talks to YouTube and to the TVs at home, and to GitHub only when you ask for updates. Read the [privacy policy](docs/PRIVACY.md).

Pipa is independent and not affiliated with YouTube, Google or Samsung. It uses a protocol that is not officially documented and may change.

## Code signing policy

Releases are not signed yet. The [code signing policy](docs/CODE_SIGNING.md) says what will be signed, by whom and how it is approved.

## Contributing

Develop in `sandbox`, validate in `preview` and promote only approved versions to `main`. Read the [contributing guide](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).

## Author

Made by [Antonio B. Silva](https://antoniobsilva.com.br). See [how to get in touch](docs/wiki/Author-and-contact.md).

## License

[MIT](LICENSE). Everything that ships with the app is open source. [Remotion](https://www.remotion.dev/license) has its own license: it only films the docs and does not ship with the app.

<p align="right">(<a href="#top">back to top</a>)</p>
