// zenrc: settings for Zen Browser. Zen reads this file every time it starts.
// To undo: delete this file, then reset the settings below in about:config.

// Required: lets Zen load chrome/userChrome.css
user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);

// Layout the styling is designed for
user_pref("zen.view.use-single-toolbar", false);     // slim address bar above the page; delete this line to choose the layout in Zen
user_pref("zen.view.sidebar-expanded", true);        // sidebar shows tab names
user_pref("zen.view.show-newtab-button-top", true);
user_pref("zen.urlbar.replace-newtab", true);        // new tab opens the command bar
user_pref("zen.urlbar.behavior", "float");
user_pref("browser.urlbar.maxRichResults", 8);
user_pref("browser.ctrlTab.sortByRecentlyUsed", true); // Control+Tab popup with previews
user_pref("browser.swipe.navigation-icon-start-position", -44); // swipe arrow slides in from the edge
user_pref("zen.widget.mac.mono-window-controls", false); // macOS: red, yellow and green window buttons

// Find in page (Cmd+F or Ctrl+F)
user_pref("accessibility.typeaheadfind.prefillwithselection", true); // starts with the text you highlighted on the page
user_pref("findbar.highlightAll", true);             // highlights every match, and marks them on the scrollbar
user_pref("layout.testing.overlay-scrollbars.always-visible", true); // keeps the scrollbar, and so those marks, visible

// Optional: remove the // at the start of a line to turn it on
// user_pref("zenrc.hide-mute-icon", true);         // no mute icon on muted tabs
// user_pref("zen.pinned-tab-manager.close-shortcut-behavior", "reset-unload-switch"); // closing a pinned tab resets and unloads it
// user_pref("zen.workspaces.continue-where-left-off", true);
