// Prints "<id> <x> <y> <w> <h> <title>" for each window of the named app (default Claude): the ones on screen first
// (the app keeps a hidden window the size of the main one, which shoots as a blank page), then largest first.
import CoreGraphics
import Foundation

let owner = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "Claude"
let list = CGWindowListCopyWindowInfo([.optionAll, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
let rows = list.compactMap { w -> (Int, CGRect, String, Bool)? in
    guard w[kCGWindowOwnerName as String] as? String == owner,
          w[kCGWindowLayer as String] as? Int == 0,
          let id = w[kCGWindowNumber as String] as? Int,
          let b = w[kCGWindowBounds as String] as? [String: CGFloat],
          let rect = CGRect(dictionaryRepresentation: b as CFDictionary),
          rect.width > 200, rect.height > 200 else { return nil }
    return (id, rect, w[kCGWindowName as String] as? String ?? "", w[kCGWindowIsOnscreen as String] as? Bool ?? false)
}
let area = { (r: CGRect) in r.width * r.height }
for (id, r, title, _) in rows.sorted(by: { $0.3 != $1.3 ? $0.3 : area($0.1) > area($1.1) }) {
    print(id, Int(r.minX), Int(r.minY), Int(r.width), Int(r.height), title)
}
