# Privacy policy

Pipa has no account, no server of its own, no telemetry and no ads. Nobody who works on Pipa receives anything about you, your TVs or what plays on them.

## What stays on your computer

The `data` folder keeps the history (title, channel, link, time, minutes watched and profile), whether each video is a Short, its category and length, the thumbnails, the rules, the goals, the alerts with your own words, the preferences, the permissions of the TVs and, if you add one, your YouTube key, encrypted by Windows. The installed version keeps it in `%APPDATA%\Pipa\data`, and the portable version, beside the program. The history stays for as long as you choose, or until you erase it, in **Configurações > Dados** (Settings > Data). The uninstaller asks whether to erase it too. Reports are saved only when you ask, where you pick. They are yours from then on: neither Pipa nor its uninstaller erases them.

The history is about whoever watches the TV, children included. Tell the people at home that it exists.

## Who Pipa talks to

| With whom | When | What goes |
| --- | --- | --- |
| Your TVs, inside your network | When you search for TVs, link one or control it, and when a TV with the remote authorized is not where it was | The search asks every address of your home network whether it is a Samsung TV. The TV receives the name Pipa and the commands |
| YouTube (`www.youtube.com`, `i.ytimg.com`) | While a TV is linked, and to test the connection | The TV's link, the commands, and requests for the title and thumbnail of the videos, and for whether each one is a Short. Like any site, YouTube sees your internet address. [Google's privacy policy](https://policies.google.com/privacy) applies |
| Google (`www.googleapis.com`) | Only if you turn on parental controls and add a YouTube key | Your key and the ids of the videos in the history, to get their category and length. Google can tie them to the account that made the key |
| GitHub (`api.github.com`, `github.com`) | Only if you turn on automatic updates | A request for the latest version and its download. [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) applies |

## Turning it off

Unlink a TV in its page, in **TVs**, and Pipa stops following it. Automatic updates are off until you turn them on, in **Configurações** (Settings). Uninstalling removes the program.

Questions go in an [issue](https://github.com/Antonio-B-Silva/Pipa/issues), without personal data. For a security flaw, see [SECURITY.md](../SECURITY.md).
