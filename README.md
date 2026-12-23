<p align="center"><img src="images/icon.png" width="160" alt="Three balanced stones in front of a pale circle"></p>
<h1 align="center">zenrc</h1>
<p align="center">A love letter to Arc, written in <a href="https://zen-browser.app">Zen Browser</a>.<br><sub>zen + arc, minus the a. Say "zen-arc".</sub></p>

![zenrc in light mode](images/light.png)

## For everyone who misses Arc

Arc made a browser feel like a place you wanted to be. The sidebar that kept your day in order, the command bar that was always one shortcut away, the page resting quietly in its frame: someone cared about every one of those details, and it showed.

Arc said goodbye in December 2026. zenrc is a small thank-you to it, and a way to keep some of that feeling close, in a browser that is still growing. Thank you, Arc, for showing us how lovely a browser could be.

## What it changes

- **Quiet sidebar** in one solid color, with roomier rows
- **Page as a sheet** with its slim address bar on top, rounded where it meets the sidebar
- **Command bar** (new tab): centered, soft highlight, even icons, quieter addresses
- **Find bar** that floats at the top right and shows its extra options when you point at it
- **Control+Tab popup** with rounded previews and small icons
- **Swipe back and forward** arrow that is larger and turns solid once you have swiped far enough
- **Small notices**, such as "Copied current URL", with readable text
- **Light and dark mode**, following your system
- **Wallpaper colors** glowing softly at the top and bottom of the sidebar (optional, macOS)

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
    <th width="50%">Wallpaper colors (optional)</th>
  </tr>
  <tr>
    <td width="50%"><img src="images/find-bar.png" width="390" alt="Find bar"></td>
    <td width="50%"><img src="images/wallpaper-colors.png" width="390" alt="Wallpaper colors at the top and bottom"></td>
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
| `--side` | Sidebar color: light mode first, dark mode second. |
| `--popup` | Color of the command bar, find bar and notices. |
| `--sheet-radius` | How round the page's corners are. |

The colors you pick in Zen's own theme editor no longer show in the sidebar.

If you mute sites by default, you can hide the mute icon on tabs: in `about:config`, create the boolean `zenrc.hide-mute-icon` and set it to `true`.

Restart Zen after changing the CSS file.

## Optional: wallpaper colors (macOS)

A small helper reads which wallpaper you chose and sends its colors to the sidebar, so they change along with the wallpaper.

1. Run `extras/wallpaper-colors/install.sh` in Terminal. It builds the helper on your Mac, which needs Apple's Command Line Tools (`xcode-select --install`).
2. In `about:config`, create the boolean `zenrc.wallpaper-colors` and set it to `true`.

The helper runs only while Zen is open. It answers only on your own Mac (`127.0.0.1:28998`), refuses requests from web pages, sends nothing online, and does not need the Screen Recording permission. If your wallpaper is a photo in Desktop, Documents or Downloads, macOS may ask to let it read that folder.

To adjust it, change `--glow`, `--top` and `--bottom` in `chrome/userChrome.css`. To remove it, run `extras/wallpaper-colors/install.sh remove`.

## Optional: unread count on the Gmail tab

`extras/gmail-unread-count.user.js` names the Gmail tab "Gmail (3)". It counts unread mail in Primary, plus Forums mail that arrived since you last looked at Forums. Install it with a userscript manager such as Violentmonkey. It reads the counts from Gmail in your own browser and sends nothing anywhere else. The Forums part recognizes Gmail in English and Chinese only.

## Uninstall

If you installed the wallpaper helper, run `extras/wallpaper-colors/install.sh remove` first. Then quit Zen and remove the files you copied. Settings from `user.js` stay in Zen until you reset them in `about:config`.

## Compatibility

Made and tested with Zen 1.27.1b on macOS. Windows and Linux are untested. It relies on Zen's internal layout, so a Zen update can break parts of it. It works best with the sidebar expanded.

## About

An unofficial project, not affiliated with or endorsed by Zen Browser, The Browser Company (Arc), Mozilla or Google. It is inspired by Arc and contains none of its code or artwork. The icon is original. Licensed under the [MIT License](LICENSE).
