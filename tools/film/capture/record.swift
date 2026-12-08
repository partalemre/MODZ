// record <title-substring | window id> <seconds> <out.mp4> [--fps 60]
// Records one on-screen window of the Claude app alone (ScreenCaptureKit window filter, no pointer) to an H.264 mp4
// at the window's pixel size. SCK only sends a frame when the window changes, so a clock-driven tick writes the
// latest frame into every slot: the file has a steady fps timeline and real-time duration.
import AppKit
import AVFoundation
import CoreMedia
import Foundation
import ScreenCaptureKit

let args = CommandLine.arguments
func fail(_ msg: String) -> Never { FileHandle.standardError.write((msg + "\n").data(using: .utf8)!); exit(1) }
guard args.count >= 4, let seconds = Double(args[2]), seconds > 0 else {
    fail("usage: record <title-substring> <seconds> <out.mp4> [--fps 60]")
}
let needle = args[1], outURL = URL(fileURLWithPath: args[3])
var fps = 60
if let i = args.firstIndex(of: "--fps"), i + 1 < args.count, let f = Int(args[i + 1]), f > 0 { fps = f }
let bitsPerPixelFrame = 0.3 // ~45 Mbps at 1800x1400@60: visually lossless for UI

func videoSettings(width: Int, height: Int, fps: Int) -> [String: Any] {
    let highProfile = AVVideoProfileLevelH264HighAutoLevel
    let rec709 = AVVideoColorPrimaries_ITU_R_709_2
    let tf709 = AVVideoTransferFunction_ITU_R_709_2
    let matrix709 = AVVideoYCbCrMatrix_ITU_R_709_2
    var compression = [String: Any]()
    compression[AVVideoAverageBitRateKey] = Int(Double(width * height * fps) * bitsPerPixelFrame)
    compression[AVVideoProfileLevelKey] = highProfile
    compression[AVVideoExpectedSourceFrameRateKey] = fps
    compression[AVVideoMaxKeyFrameIntervalKey] = fps
    var color = [String: Any]()
    color[AVVideoColorPrimariesKey] = rec709
    color[AVVideoTransferFunctionKey] = tf709
    color[AVVideoYCbCrMatrixKey] = matrix709
    var s = [String: Any]()
    s[AVVideoCodecKey] = AVVideoCodecType.h264
    s[AVVideoWidthKey] = width
    s[AVVideoHeightKey] = height
    s[AVVideoCompressionPropertiesKey] = compression
    s[AVVideoColorPropertiesKey] = color
    return s
}

final class Recorder: NSObject, SCStreamOutput {
    let queue = DispatchQueue(label: "record")
    let writer: AVAssetWriter, input: AVAssetWriterInput, adaptor: AVAssetWriterInputPixelBufferAdaptor
    let fps: Int, total: Int, partURL: URL, finalURL: URL
    var elapsed: Double = 0
    var latest: CVPixelBuffer?, start: CFAbsoluteTime = 0, written = 0, fresh = 0, unique = 0, timer: DispatchSourceTimer?
    private var lastWrittenFresh = 0
    let done = DispatchSemaphore(value: 0)

    init(url: URL, width: Int, height: Int, fps: Int, seconds: Double) throws {
        // Write beside the target and swap in on success, so a failed take keeps the previous file.
        partURL = url.deletingPathExtension().appendingPathExtension("part-\(getpid()).mp4")
        finalURL = url
        writer = try AVAssetWriter(outputURL: partURL, fileType: .mp4)
        input = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings(width: width, height: height, fps: fps))
        input.expectsMediaDataInRealTime = true
        adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: nil)
        writer.add(input)
        self.fps = fps
        total = Int((seconds * Double(fps)).rounded())
    }

    func stream(_ s: SCStream, didOutputSampleBuffer sb: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .screen, let pb = sb.imageBuffer,
              let att = (CMSampleBufferGetSampleAttachmentsArray(sb, createIfNecessary: false) as? [[SCStreamFrameInfo: Any]])?.first,
              let raw = att[.status] as? Int, SCFrameStatus(rawValue: raw) == .complete else { return }
        latest = pb
        fresh += 1
        if start == 0 { begin() }
    }

    private func begin() {
        writer.startWriting()
        writer.startSession(atSourceTime: .zero)
        start = CFAbsoluteTimeGetCurrent()
        let t = DispatchSource.makeTimerSource(flags: .strict, queue: queue)
        t.schedule(deadline: .now(), repeating: .nanoseconds(1_000_000_000 / (fps * 2)), leeway: .microseconds(500))
        t.setEventHandler { [unowned self] in tick() }
        timer = t
        t.resume()
    }

    // Fill every slot up to "now" with the newest frame; a slot whose frame is no newer than the last one is a held frame.
    private func tick() {
        let due = min(total, Int((CFAbsoluteTimeGetCurrent() - start) * Double(fps)) + 1)
        while written < due, let pb = latest, input.isReadyForMoreMediaData {
            let pts = CMTime(value: CMTimeValue(written), timescale: CMTimeScale(fps))
            guard adaptor.append(pb, withPresentationTime: pts) else { fail("append failed: \(writer.error?.localizedDescription ?? "?")") }
            if fresh != lastWrittenFresh { unique += 1; lastWrittenFresh = fresh }
            written += 1
        }
        if written >= total, timer != nil {
            elapsed = CFAbsoluteTimeGetCurrent() - start
            timer?.cancel(); timer = nil; done.signal()
        }
    }

    func finish() async {
        input.markAsFinished()
        writer.endSession(atSourceTime: CMTime(value: CMTimeValue(total), timescale: CMTimeScale(fps)))
        await writer.finishWriting()
        if writer.status != .completed { fail("writer: \(writer.error?.localizedDescription ?? "?")") }
        do {
            if FileManager.default.fileExists(atPath: finalURL.path) {
                _ = try FileManager.default.replaceItemAt(finalURL, withItemAt: partURL)
            } else { try FileManager.default.moveItem(at: partURL, to: finalURL) }
        } catch { fail("could not place \(partURL.path) at \(finalURL.path): \(error.localizedDescription)") }
    }
}

NSApplication.shared.setActivationPolicy(.prohibited) // opens the window-server connection SCK asserts on; never activates
let content: SCShareableContent
do { content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true) }
catch { fail("ScreenCaptureKit refused (Screen Recording permission?): \(error.localizedDescription)") }
let matches = content.windows.filter {
    $0.owningApplication?.applicationName == "Claude" && $0.windowLayer == 0 && $0.isOnScreen && (($0.title ?? "").contains(needle) || String($0.windowID) == needle)
}
guard let window = matches.max(by: { $0.frame.width * $0.frame.height < $1.frame.width * $1.frame.height }) else {
    fail("no on-screen Claude window with title containing \"\(needle)\"")
}
let filter = SCContentFilter(desktopIndependentWindow: window)
let scale = CGFloat(filter.pointPixelScale)
let width = Int(filter.contentRect.width * scale) & ~1, height = Int(filter.contentRect.height * scale) & ~1
let config = SCStreamConfiguration()
config.width = width
config.height = height
config.minimumFrameInterval = CMTime(value: 1, timescale: CMTimeScale(fps))
config.pixelFormat = kCVPixelFormatType_32BGRA
config.colorSpaceName = CGColorSpace.sRGB
config.showsCursor = false
config.queueDepth = 8

let rec = try Recorder(url: outURL, width: width, height: height, fps: fps, seconds: seconds)
let stream = SCStream(filter: filter, configuration: config, delegate: nil)
try stream.addStreamOutput(rec, type: .screen, sampleHandlerQueue: rec.queue)
let startError: Error? = await withCheckedContinuation { c in stream.startCapture { c.resume(returning: $0) } }
if let e = startError { fail("startCapture failed (Screen Recording permission?): \(e.localizedDescription)") }
await withCheckedContinuation { c in DispatchQueue.global().async { rec.done.wait(); c.resume() } }
let _: Error? = await withCheckedContinuation { c in stream.stopCapture { c.resume(returning: $0) } }
await rec.finish()
print(outURL.path, "\(width)x\(height)", "frames=\(rec.total)", "unique=\(rec.unique)", String(format: "realtime=%.3fs", rec.elapsed), "window=\(window.windowID)")
