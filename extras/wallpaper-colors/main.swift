// Feeds Zen's sidebar a small picture of the current wallpaper's colours.
// Reads which wallpaper is chosen from macOS's own record, so it needs no
// Screen Recording permission. Answers only on 127.0.0.1.
//   wallpaper-colors                 run (started by launchd)
//   wallpaper-colors --once          print the chosen picture and its colours
//   options: --store FILE, --port N, --dark 0|1  (for tests)
import AppKit

signal(SIGPIPE, SIG_IGN)
let args = CommandLine.arguments
func opt(_ n: String) -> String? { args.firstIndex(of: n).flatMap { $0 + 1 < args.count ? args[$0 + 1] : nil } }
let support = NSHomeDirectory() + "/Library/Application Support/com.apple.wallpaper"
let store = opt("--store") ?? support + "/Store/Index.plist"
let pictures = "/System/Library/Desktop Pictures"
let fm = FileManager.default

func isDark() -> Bool {
    if let d = opt("--dark") { return d == "1" }
    CFPreferencesAppSynchronize(kCFPreferencesAnyApplication)
    return CFPreferencesCopyAppValue("AppleInterfaceStyle" as CFString, kCFPreferencesAnyApplication) as? String == "Dark"
}

/// The most recently used desktop choice in macOS's record.
func currentChoice() -> [String: Any]? {
    guard let d = fm.contents(atPath: store),
          let root = try? PropertyListSerialization.propertyList(from: d, format: nil) as? [String: Any] else { return nil }
    var best: (Date, [String: Any])?
    func walk(_ v: Any, _ key: String) {
        guard let m = v as? [String: Any], key != "Idle", key != "SystemDefault" else { return }
        if let c = m["Content"] as? [String: Any], let f = (c["Choices"] as? [[String: Any]])?.first {
            let t = (m["LastUse"] as? Date) ?? (m["LastSet"] as? Date) ?? .distantPast
            if best == nil || t > best!.0 { best = (t, f) }
        } else { for (k, x) in m { walk(x, k) } }
    }
    for k in ["Displays", "Spaces", "AllSpacesAndDisplays"] { if let v = root[k] { walk(v, k) } }
    if best == nil, let s = root["SystemDefault"] as? [String: Any] { for (k, x) in s { walk(x, k) } }
    return best?.1
}

func strings(_ v: Any) -> [String] {
    if let s = v as? String { return [s] }
    if let u = v as? URL { return [u.absoluteString] }
    if let a = v as? [Any] { return a.flatMap(strings) }
    if let m = v as? [String: Any] { return m.values.flatMap(strings) }
    if let d = v as? Data, let p = try? PropertyListSerialization.propertyList(from: d, format: nil) { return strings(p) }
    return []
}

func thumbnail(_ name: String, _ dark: Bool) -> String? {
    [name + (dark ? " Dark" : " Light"), name].flatMap { n in ["/.thumbnails/\(n).heic", "/\(n).heic"].map { pictures + $0 } }
        .first { fm.fileExists(atPath: $0) }
}

/// A picture to take the colours from, or a plain colour.
enum Source { case file(String), color([Double]) }
func findSource() -> Source? {
    let dark = isDark()
    if let c = currentChoice() {
        let provider = (c["Provider"] as? String ?? "").components(separatedBy: ".").last ?? ""
        if let d = c["Configuration"] as? Data, let p = try? PropertyListSerialization.propertyList(from: d, format: nil) {
            func comps(_ v: Any) -> [Double]? {
                guard let m = v as? [String: Any] else { return nil }
                if let a = m["components"] as? [NSNumber], a.count >= 3 { return a.prefix(3).map(\.doubleValue) }
                return m.values.lazy.compactMap(comps).first
            }
            if let k = comps(p) { return .color(k) }
        }
        for s in strings([c["Configuration"] ?? "", c["Files"] ?? ""]) {
            if UUID(uuidString: s) != nil {
                let f = support + "/aerials/thumbnails/\(s).png"
                if fm.fileExists(atPath: f) { return .file(f) }
            }
            let path = s.hasPrefix("file:") ? URL(string: s)?.path : (s.hasPrefix("/") ? s : nil)
            guard let path, path.contains(".") else { continue }
            let name = ((path as NSString).lastPathComponent as NSString).deletingPathExtension
            if path.hasPrefix("/System/"), let t = thumbnail(name, dark) { return .file(t) }
            if fm.isReadableFile(atPath: path) { return .file(path) }
        }
        if let t = thumbnail(provider.capitalized, dark) { return .file(t) }
    }
    if let s = NSScreen.main, let u = NSWorkspace.shared.desktopImageURL(for: s), fm.isReadableFile(atPath: u.path) { return .file(u.path) }
    return nil
}

/// Eight colours, top to bottom.
let bands = 8
func colours(_ s: Source) -> [[Double]]? {
    switch s {
    case .color(let c): return Array(repeating: c.map { min(max($0, 0), 1) * 255 }, count: bands)
    case .file(let f):
        let o = [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceThumbnailMaxPixelSize: 160] as CFDictionary
        guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: f) as CFURL, nil),
              let im = CGImageSourceCreateThumbnailAtIndex(src, 0, o) else { return nil }
        let w = 32, h = bands * 4
        guard let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                                space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return nil }
        c.interpolationQuality = .high
        c.draw(im, in: CGRect(x: 0, y: 0, width: w, height: h))
        let p = c.data!.assumingMemoryBound(to: UInt8.self)
        return (0..<bands).map { b in
            var s = [0.0, 0, 0]
            for y in b * 4..<(b + 1) * 4 { for x in 0..<w { for k in 0..<3 { s[k] += Double(p[(y * w + x) * 4 + k]) } } }
            return s.map { $0 / Double(4 * w) }
        }
    }
}

func png(_ c: [[Double]]) -> Data {
    let w = 2, h = 512
    let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 3, hasAlpha: false,
                             isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: w * 3, bitsPerPixel: 24)!
    for y in 0..<h {
        let t = Double(y) / Double(h - 1) * Double(c.count - 1), i = min(Int(t), c.count - 2), f = t - Double(i), e = f * f * (3 - 2 * f)
        for x in 0..<w { for k in 0..<3 { r.bitmapData![(y * w + x) * 3 + k] = UInt8((c[i][k] + (c[i + 1][k] - c[i][k]) * e).rounded()) } }
    }
    return r.representation(using: .png, properties: [:])!
}

func describe(_ s: Source?) -> String { switch s { case .file(let f)?: return f; case .color(let c)?: return "colour \(c)"; case nil: return "none" } }
if args.contains("--once") {
    let s = findSource()
    print(describe(s))
    print((s.flatMap(colours) ?? []).map { "#" + $0.map { String(format: "%02x", Int($0.rounded())) }.joined() }.joined(separator: " "))
    exit(0)
}

// MARK: serving

let lock = NSLock()
var picture = Data(), version = 0, clients = 0
func refresh() {
    guard let s = findSource(), let c = colours(s) else { return }   // unreadable: keep the last colours
    let p = png(c)
    lock.lock(); defer { lock.unlock() }
    if p != picture { picture = p; version += 1; print("colours from", describe(s)); fflush(stdout) }
}

func send(_ fd: Int32, _ d: Data) -> Bool {
    d.withUnsafeBytes { b in
        var n = 0
        while n < b.count { let k = write(fd, b.baseAddress! + n, b.count - n); if k <= 0 { return false }; n += k }
        return true
    }
}
func serve(_ fd: Int32) {
    defer { close(fd); lock.lock(); clients -= 1; lock.unlock() }
    var tv = timeval(tv_sec: 5, tv_usec: 0)
    setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &tv, socklen_t(MemoryLayout<timeval>.size))
    setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &tv, socklen_t(MemoryLayout<timeval>.size))
    var buf = [UInt8](repeating: 0, count: 8192)
    let n = read(fd, &buf, buf.count)
    guard n > 0 else { return }
    let req = String(decoding: buf[0..<n], as: UTF8.self).lowercased()
    // Only Zen's own interface may ask: web pages send a cross-site mark or a referrer.
    guard req.hasPrefix("get /colors "), req.contains("\r\nhost: 127.0.0.1:"), !req.contains("\r\norigin:"), !req.contains("\r\nreferer:"),
          !req.contains("sec-fetch-site: cross-site"), !req.contains("sec-fetch-site: same-site") else {
        _ = send(fd, Data("HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".utf8)); return
    }
    guard send(fd, Data("HTTP/1.1 200 OK\r\nContent-Type: multipart/x-mixed-replace; boundary=next\r\nCache-Control: no-store\r\nCross-Origin-Resource-Policy: same-origin\r\nConnection: close\r\n\r\n--next\r\n".utf8)) else { return }
    var seen = 0
    while true {
        lock.lock(); let v = version, p = picture; lock.unlock()
        if v != seen {
            seen = v
            guard send(fd, Data("Content-Type: image/png\r\nContent-Length: \(p.count)\r\n\r\n".utf8) + p + Data("\r\n--next\r\n".utf8)) else { return }
        }
        var pf = pollfd(fd: fd, events: Int16(POLLIN), revents: 0)
        if poll(&pf, 1, 150) > 0, read(fd, &buf, buf.count) <= 0 { return }   // Zen closed it
    }
}

func listeners() -> [Int32] {
    if let p = opt("--port"), let port = UInt16(p) {
        let s = socket(AF_INET, SOCK_STREAM, 0); var on: Int32 = 1
        setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &on, 4)
        var a = sockaddr_in(); a.sin_family = sa_family_t(AF_INET); a.sin_port = port.bigEndian; a.sin_addr.s_addr = inet_addr("127.0.0.1")
        let ok = withUnsafePointer(to: &a) { $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { bind(s, $0, socklen_t(MemoryLayout<sockaddr_in>.size)) } }
        guard ok == 0, listen(s, 8) == 0 else { return [] }
        return [s]
    }
    typealias F = @convention(c) (UnsafePointer<CChar>, UnsafeMutablePointer<UnsafeMutablePointer<Int32>?>, UnsafeMutablePointer<Int>) -> Int32
    guard let sym = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "launch_activate_socket") else { return [] }
    var fds: UnsafeMutablePointer<Int32>?, n = 0
    guard unsafeBitCast(sym, to: F.self)("colors", &fds, &n) == 0, let fds else { return [] }
    return (0..<n).map { fds[$0] }
}

refresh()
let ls = listeners()
if ls.isEmpty { print("no socket"); exit(1) }
for l in ls {
    Thread.detachNewThread {
        while true {
            let fd = accept(l, nil, nil)
            if fd < 0 { usleep(200_000); continue }
            lock.lock(); let full = clients >= 8; if !full { clients += 1 }; lock.unlock()
            if full { close(fd); continue }
            Thread.detachNewThread { serve(fd) }
        }
    }
}
// Look again only when the record or the light/dark setting changed.
var stamp = "", idleSince = Date()
Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { _ in
    let m = (try? fm.attributesOfItem(atPath: store))?[.modificationDate] as? Date
    let u = NSScreen.main.flatMap { NSWorkspace.shared.desktopImageURL(for: $0) }?.path ?? ""
    let s = "\(m?.timeIntervalSince1970 ?? 0) \(isDark()) \(u)"
    if s != stamp { stamp = s; refresh() }
    // Zen is closed: stop. launchd starts this again when Zen next asks.
    lock.lock(); let n = clients; lock.unlock()
    if n > 0 { idleSince = Date() } else if opt("--port") == nil, Date().timeIntervalSince(idleSince) > 60 { exit(0) }
}
RunLoop.main.run()
