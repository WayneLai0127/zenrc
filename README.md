<p align="center"><img src="images/icon.png" width="160" alt="Three balanced stones in front of a pale circle"></p>
<h1 align="center">zenrc</h1>
<p align="center">A love letter to Arc, written in <a href="https://zen-browser.app">Zen Browser</a>.<br><sub>zen + arc, minus the a. Say "zen-arc".</sub></p>

![zenrc in light mode](images/light.png)

## For everyone who misses Arc

Arc made a browser feel like a place you wanted to be. The sidebar that kept your day in order, the command bar that was always one shortcut away, the page resting quietly in its frame: someone cared about every one of those details, and it showed.

Arc said goodbye in December 2026. zenrc is a small thank-you to it, and a way to keep some of that feeling close, in a browser that is still growing. Thank you, Arc, for showing us how lovely a browser could be.

## What it changes

- **Quiet sidebar** with roomier rows, a soft tint of your space's color at the top, and the selected tab as a small raised card
- **Page as a sheet** with its slim address bar on top, rounded where it meets the sidebar
- **Command bar** (new tab): centered, soft highlight, even icons, quieter addresses
- **Find bar** that floats at the top right and shows its extra options when you point at it
- **Control+Tab popup** with rounded previews and small icons
- **Swipe back and forward** arrow that is larger and turns solid once you have swiped far enough
- **Small notices**, such as "Copied current URL", with readable text
- **Light and dark mode**, following your system
- **Window in front or behind**: the sidebar fades when you switch to another app, and on macOS the window buttons are red, yellow and green while Zen is in front
- **Private windows** are near-black, so you can tell them apart at a glance
- **Long addresses** go back to showing their start when you leave the address bar
- **Automatic tab cleanup**, as in Arc: old tabs close themselves and wait in a searchable list (optional)

<table>
  <tr>
    <th width="50%">Dark mode</th>
    <th width="50%">Command bar</th>
  </tr>
  <tr>
    <td width="50%"><img src="images/dark.png" width="390" alt="Dark mode"></td>
    <td width="50%"><img src="images/command-bar.png" width="390" alt="Command bar"></td>
  </tr>
  <tr>
    <th width="50%">Find bar</th>
    <th width="50%">A tint for each space</th>
  </tr>
  <tr>
    <td width="50%"><img src="images/find-bar.png" width="390" alt="Find bar"></td>
    <td width="50%"><img src="images/space-color.png" width="390" alt="The sidebar tinted by a peach-colored space"></td>
  </tr>
</table>

## Install

1. In Zen, open `about:support` and find **Profile Folder**. Click the button beside it to open the folder.
2. Quit Zen.
3. Copy the `chrome` folder and `user.js` from this project into the profile folder.
   **If you already have a `chrome/userChrome.css` or `user.js`, back it up and add these contents to yours instead of replacing it.**
4. Open Zen again.

## Adjust

In `chrome/userChrome.css`:

| Setting | What it does |
|---|---|
| `--side` | Sidebar color. Set twice: once for light mode, once for dark mode. |
| `--popup` | Color of the command bar, find bar and notices. Also set twice. |
| `--dawn-c` | How colorful the tint at the top is. `0` turns it off. Also set twice. |
| `--sheet-radius` | How round the page's corners are. |
| `--tab-on`, `--tab-on-edge` | Color of the selected tab, and its outline and shadow. Also set for dark mode and for when another app is in front. |
| `--away-side`, `--away-content` | Sidebar color, and how strong its contents look, while another app is in front. |

The tint comes from the main color you pick for the space in Zen's theme editor. It is always kept pale, and a gray space gets a gray tint.

zenrc puts the address bar above the page every time Zen starts. To keep it in the sidebar, delete the `zen.view.use-single-toolbar` line from `user.js`, then choose the layout in Zen's settings. The page's sheet styling only applies with the address bar on top.

If you mute sites by default, you can hide the mute icon on tabs: in `about:config`, create the boolean `zenrc.hide-mute-icon` and set it to `true`.

Restart Zen after changing the CSS file.

## Optional: automatic tab cleanup

![Tab Cleanup, with old tabs about to close and closed tabs below](images/tab-cleanup.png)

One of the best things about Arc was that yesterday's tabs were gone in the morning. Tab Cleanup brings that to Zen. It closes unpinned tabs you have not looked at for 12 hours (or 24 hours, 7 days or 30 days) and lists them, so you can search and reopen them.

1. Download [`tab-cleanup-1.0.0.xpi`](https://github.com/WayneLai0127/zenrc/raw/main/extras/tab-cleanup/tab-cleanup-1.0.0.xpi). Zen should offer to install it. If it saves the file instead, open `about:addons`, click the gear and choose **Install Add-on From File**.
2. Click **Tab Cleanup** in Zen's extensions menu. It starts as a preview: it shows what it would close, and closes nothing until you switch it on.

It never closes pinned tabs, folders, groups, split views, tabs playing sound, or tabs where it finds text you may not have saved. It cannot recognize unsaved work on every site, so pin the tabs that matter.

It asks for access to all websites because it looks for unsaved text in a page before closing it. The list stays on your computer and nothing is sent anywhere. Tabs showing local files stay open unless you allow the add-on to access local files.

The file is signed by Mozilla, and its code is in `extras/tab-cleanup`. It does not update by itself.

## Optional: unread count on the Gmail tab

`extras/gmail-unread-count.user.js` names the Gmail tab "Gmail (3)". It counts unread mail in Primary, plus Forums mail that arrived since you last looked at Forums. Install it with a userscript manager such as Violentmonkey. It reads the counts from Gmail in your own browser and sends nothing anywhere else. The Forums part recognizes Gmail in English and Chinese only.

## Uninstall

If you installed the wallpaper helper from an earlier version, run its `install.sh remove` first. It is no longer part of zenrc, but you can still find it in the project's history. Remove Tab Cleanup in `about:addons` if you added it. Then quit Zen and remove the files you copied. Settings from `user.js` stay in Zen until you reset them in `about:config`.

## Compatibility

Made and tested with Zen 1.28b on macOS. Windows and Linux are untested. It relies on Zen's internal layout, so a Zen update can break parts of it. It works best with the sidebar expanded.

## About

An unofficial project, not affiliated with or endorsed by Zen Browser, The Browser Company (Arc), Mozilla or Google. It is inspired by Arc and contains none of its code or artwork. The icon is original. Licensed under the [MIT License](LICENSE).
