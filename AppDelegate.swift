import AppKit
import WebKit

// Сама анимация находится в ASCII-Love/animation.js.
@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    private var window: NSWindow?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let bar = NSMenu()
        let root = NSMenuItem()
        bar.addItem(root)
        let menu = NSMenu(title: "ASCII Love")
        root.submenu = menu
        let photo = menu.addItem(withTitle: "Открыть редактор в браузере…",
                                 action: #selector(openEditor), keyEquivalent: "e")
        photo.target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "Завершить ASCII Love",
                     action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        NSApp.mainMenu = bar

        let height = min(800, (NSScreen.main?.visibleFrame.height ?? 800) - 80)
        let rect = NSRect(x: 0, y: 0, width: height * 9 / 10, height: height)
        let win = NSWindow(contentRect: rect,
                           styleMask: [.titled, .closable, .miniaturizable, .resizable],
                           backing: .buffered, defer: false)
        win.isReleasedWhenClosed = false
        win.title = "ASCII Love"
        win.backgroundColor = .black
        let browser = WKWebView(frame: rect, configuration: WKWebViewConfiguration())
        win.contentView = browser
        window = win
        if let page = Bundle.main.url(forResource: "index", withExtension: "html") {
            browser.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        } else {
            browser.loadHTMLString("<p>Не удалось найти index.html в ресурсах приложения.</p>", baseURL: nil)
        }
        win.center()
        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    @objc private func openEditor() {
        if let url = Bundle.main.url(forResource: "editor", withExtension: "html") {
            NSWorkspace.shared.open(url)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}
