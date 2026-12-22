"""Review the actual Foundry and Slate handoffs in an isolated Chrome profile."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class PreviewServer(ThreadingHTTPServer):
    # The jump straight into dialogue preloads the deck, ship and portrait
    # sheets together. Don't drop connections on a busy software renderer.
    request_queue_size = 96


def frame(page, path, label):
    state = page.evaluate("""() => {
      const f = cinema.frames[cinema.index];
      return [cinema.index, cinema.deckAge, p.credits, f.shot, f.line];
    }""")
    print(path.name, label, *state, flush=True)
    page.screenshot(path=path / (label + ".jpg"), quality=92)


def click_next(page):
    page.get_by_role("button", name="Next", exact=True).click()
    page.wait_for_timeout(250)


def play_deck(page, path):
    # Let the running animation reach each camera cut. Seeking to a given
    # index would miss the pressure check, which has its own deck clock.
    for t in [0, 12.65, 15.05, 18]:
        page.wait_for_function("t => cinema.deckAge >= t", arg=t, timeout=90000)
        frame(page, path, f"deck-{t}")
    page.wait_for_function("cinema.frames[cinema.index].shot === 'receipt'", timeout=90000)
    frame(page, path, "receipt")
    assert page.evaluate("!p.mission.custodySigned")
    for _ in range(page.evaluate("cinema.frames.length")):
        if page.evaluate("!!cinema.frames[cinema.index].signsCustody"):
            break
        click_next(page)
    assert page.evaluate("p.mission.custodySigned && p.concordClearance")
    frame(page, path, "signed")
    for panel in ["signature", "bonus", "earned"]:
        page.wait_for_function("key => custodyReceiptCue()?.page === key && cinema.age > .65",
                               arg=panel, timeout=60000)
        assert page.evaluate("!!Art.image(SlateCase.art) && p.credits === 8900")
        frame(page, path, panel)
    page.wait_for_function("!custodyReceiptCue() && cinema.age > .6", timeout=60000)
    assert page.evaluate("backdrop.style.display === 'block' && p.credits === 8900")
    frame(page, path, "ward")


def cold_continue(page, path, base):
    foundry = path.name == "homeward"
    frame(page, path, "opening")
    if foundry:
        for _ in range(6):
            click_next(page)
        frame(page, path, "interrupted")

    # The launcher keeps saves in a private in-memory map. Transfer only
    # its last autosave into a new document running the real game menu.
    pilot = page.evaluate("localStorage.getItem(slotKey('classic'))")
    cursor = "[p.credits, p.rank, p.chapter, cinema.index, cinema.shotIndex, cinema.frames[cinema.index].line]"
    before = page.evaluate(cursor)
    page.goto(base)
    page.wait_for_function("typeof startPilot === 'function'")
    page.evaluate("""save => {
      localStorage.setItem(slotKey('classic'), save);
      doAction('slot:classic');
    }""", pilot)
    page.wait_for_function("mode === 'cine' && cinema.age > .45")
    frame(page, path, "continued")
    after = page.evaluate(cursor)
    assert before == after, (before, after)
    if foundry:
        while page.evaluate("cinema.index < cinema.frames.length - 2"):
            click_next(page)
        frame(page, path, "report")
        assert "an Iron Directorate" in page.locator(".cinesub").inner_text()
    page.get_by_role("button", name="Skip scene").click()
    page.wait_for_function("mode === 'station'")
    assert before[0] == page.evaluate("p.credits")
    assert page.evaluate("!JSON.parse(localStorage.getItem(slotKey('classic'))).homewardDebrief")


def check(browser, base, path):
    path.mkdir()
    errors = []
    page = browser.new_page(viewport={"width": 1440, "height": 810})
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "review-starts.html?start=" + path.name)
        page.locator("#rehearse button[aria-current]").click()
        page.wait_for_function("mode === 'cine' && cinema.age > .45")
        if path.name == "slatedeck":
            play_deck(page, path)
        else:
            cold_continue(page, path, base)
        assert not errors, errors
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, help="Compiled build with review-opening.mjs --handoffs")
    parser.add_argument("frames", type=Path, help="New output directory")
    args = parser.parse_args()
    if not (args.site / "review-starts.html").is_file():
        parser.error("Build the private review pilots first")
    args.frames.mkdir(parents=True)
    handler = partial(Quiet, directory=args.site)
    with PreviewServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="chrome", headless=True,
                                         args=["--mute-audio", "--enable-unsafe-swiftshader"])
            for key in ["homeward", "slatesign", "slatedeck"]:
                check(browser, f"http://127.0.0.1:{server.server_port}/", args.frames / key)
            browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
