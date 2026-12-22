"""Check recorded introductions and conclusions in a generated Register rehearsal."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, url, start):
    # A new context for each rehearsal also isolates local pilots and storage.
    page = browser.new_page(viewport={"width": 844, "height": 390})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    # The player reuses detached audio elements. Register only once per
    # element. The last ended event and location.reload can share a frame.
    page.add_init_script("""
        const play = HTMLMediaElement.prototype.play;
        const seen = new WeakSet();
        HTMLMediaElement.prototype.play = function() {
          if (this instanceof HTMLAudioElement && !seen.has(this)) {
            seen.add(this);
            for (const event of ['ended','error']) this.addEventListener(event, () => {
              const file = new URL(this.currentSrc || this.src).pathname;
              if (!file.includes('/voices/')) return;
              const rows = JSON.parse(sessionStorage.voiceCheck || '[]');
              rows.push([event, file.split('/').pop(), this.duration]);
              sessionStorage.voiceCheck = JSON.stringify(rows);
            });
          }
          return play.call(this);
        };
    """)
    page.goto(url + '?' + urlencode({'start': start}))
    highlighted = page.locator('#rehearse button[aria-current]')
    highlighted.click()
    page.wait_for_function("typeof mode !== 'undefined' && mode === 'cine'")
    expected = page.evaluate("""() => {
        const {scenes, outro} = cinema.chapter;
        return [...scenes, ...outro].filter(f => f.line).map(f =>
          VoiceBank.clips[VoiceBank.key(f.line, f.speaker)]?.split('/').pop());
    }""")
    if not expected or not all(expected):
        raise RuntimeError(f'{start} has missing voice clips')
    # Wait for the original document to leave before reading its event log.
    page.wait_for_function("typeof mode !== 'undefined' && mode === 'home' && sessionStorage.voiceCheck",
                           timeout=180000)
    highlighted.wait_for(timeout=15000)
    rows = page.evaluate("JSON.parse(sessionStorage.voiceCheck)")
    actual = [file for event, file, duration in rows if event == 'ended' and duration and duration > 0]
    if errors or actual != expected or len(rows) != len(expected):
        raise RuntimeError(f'{start}: expected {expected}, saw {rows}, errors {errors}')
    print(start, 'completed', len(rows), 'clips in order', rows, flush=True)
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path, help='Site directory from register-review.mjs')
    parser.add_argument('starts', nargs='+', help='Full introduction and conclusion buttons, e.g. district')
    args = parser.parse_args()
    if not (args.site / 'review-starts.html').is_file():
        parser.error('Missing review-starts.html')
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=args.site)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel='chrome', args=['--mute-audio', '--enable-unsafe-swiftshader'])
                for start in args.starts:
                    check(browser, f'http://127.0.0.1:{server.server_port}/review-starts.html', start)
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
