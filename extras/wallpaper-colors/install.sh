#!/bin/bash
# Build and install the helper. "install.sh remove" takes it out again.
set -e
cd "$(dirname "$0")"; L=local.zen-wallpaper-colors; D="$HOME/Library/Application Support/zen-wallpaper-colors"; A="$HOME/Library/LaunchAgents/$L.plist"
launchctl bootout "gui/$(id -u)/$L" 2>/dev/null || true
if [ "$1" = remove ]; then rm -f "$A" "$D/wallpaper-colors" "$D/log.txt"; rmdir "$D" 2>/dev/null || true; echo removed; exit; fi
mkdir -p "$D" "$HOME/Library/LaunchAgents"; swiftc -O main.swift -o "$D/wallpaper-colors"
cat > "$A" <<X
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$L</string>
  <key>ProgramArguments</key><array><string>$D/wallpaper-colors</string></array>
  <key>Sockets</key><dict><key>colors</key><dict>
    <key>SockNodeName</key><string>127.0.0.1</string><key>SockServiceName</key><string>28998</string><key>SockFamily</key><string>IPv4</string>
  </dict></dict>
  <key>ProcessType</key><string>Background</string>
  <key>StandardOutPath</key><string>$D/log.txt</string>
  <key>StandardErrorPath</key><string>$D/log.txt</string>
</dict></plist>
X
plutil -lint "$A"; for i in 1 2 3; do launchctl bootstrap "gui/$(id -u)" "$A" 2>/dev/null && break; sleep 1; done
launchctl print "gui/$(id -u)/$L" >/dev/null && echo installed
