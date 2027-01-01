# Installation

1. Download `Pipa-Setup.exe` from the [stable version](https://github.com/Antonio-B-Silva/Pipa/releases/latest).
2. Open it and follow the steps. It installs for your user only and does not ask for an administrator.
3. Open Pipa from the Start menu. Rabiola shows the [first steps](Instructions.md#the-first-time).

The program is not digitally signed yet, and Windows may warn you. Compare its SHA-256 with the `SHA256SUMS.txt` of the same version before going on.

To see the first steps again, use **Configurações > Geral > Primeiros passos > Rever** (Settings > General > First steps > See again). Nothing you saved changes.

## Portable version

`Pipa-windows-x64.zip` has the same program without installing. Extract the whole folder to a permanent place and open `Pipa\Pipa.exe`. The history, rules and TVs stay in the `data` folder beside it.

The installed version keeps them in `%APPDATA%\Pipa\data`. To move from the portable version to the installed one, quit Pipa and copy the content of one `data` folder to the other.

## Uninstalling

Use **Installed apps** in Windows. It asks whether to erase the history, rules and TVs as well. The answer is No unless you choose otherwise.

## Keeping it on

- Closing the window does not quit Pipa: it stays beside the clock. To quit, right-click the icon and choose **Sair** (Quit).
- Turn on **Abrir junto com o Windows** (Open with Windows) in **Configurações**. If you move the folder of the portable version, turn it on again.
- The rules only apply while the computer is on and awake.

## Updating

Turn on **Receber atualizações** (Receive updates) in the first steps or in **Configurações**. Pipa downloads each stable version from GitHub, checks it and swaps it. It is off until you ask.

By hand: open the new `Pipa-Setup.exe`, which closes Pipa and installs over it. In the portable version, quit Pipa and replace everything except the `data` folder.
