# Troubleshooting

| What you see | What to do |
| --- | --- |
| **Desligada** (Off), with the TV on | Open YouTube on the TV. Pipa only sees it while it is open |
| **Parado** (Stopped): the engine does not open | An antivirus may have taken `Engine.exe` away, as the program is not signed yet. Restore it from the quarantine if you trust the download, or download Pipa again. It comes back by itself in up to 30 seconds |
| **Sem contato** (No contact) | Check the computer's internet. If it goes on, link the TV again |
| No TV found on the network | Check that it is on and on the same network. Guest networks and VPNs get in the way. The [code](YouTube-setup.md#find-the-code) always works |
| The TV denied, or never asks | On the TV: Settings > General > External Device Manager > Device Connection Manager > Device List. Allow Pipa and ask again |
| The blocked video does not stop | Check that the filter is not **Só gravar**. In the kids profile, check that the [remote is authorized](Kids-profile.md) |
| It stopped pausing in the kids profile | Open the TV's page. If it says that the TV did not obey, authorize again. A new address is found by itself while YouTube is open on the TV |
| YouTube did not recognize the code | It expired. Make another one on the TV |
| A blocked channel played | Some videos arrive without the channel's name. Block the video |
| Full screen does not go away | Press F11 |
| Windows warns about the program | It is not signed. Check the SHA-256 in [Installation](Installation.md) |

If it goes on, [report the bug](https://github.com/Antonio-B-Silva/Pipa/issues/new?template=bug.yml), without files from the `data` folder.
