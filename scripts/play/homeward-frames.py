"""Capture the twelve Foundry closing cues in muted Chrome, then cold-resume a tracking shot.

Build a disposable site with scripts/build.mjs --output SITE and run
node scripts/play/review-opening.mjs SITE --handoffs before capture.
"""
import argparse
from functools import partial
from http.server import HTTPStatus
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright


# Share the same loopback server, screenshot log and real Next button as the
# companion handoff review. Its filename is not a Python module identifier.
handoff = run_path(str(Path(__file__).with_name("handoff-frames.py")))

# The game's voice elements are detached from the DOM. Observe the real end
# events even when the last clip finishes between two screenshot calls.
VOICE_EVENTS = """
(() => {
  window.voiceEnds = [];
  const play = HTMLMediaElement.prototype.play, seen = new WeakSet();
  HTMLMediaElement.prototype.play = function(...args) {
    if (this instanceof HTMLAudioElement && !seen.has(this)) {
      seen.add(this);
      for (const event of ['ended','error']) this.addEventListener(event, () => {
        const file = new URL(this.currentSrc || this.src).pathname;
        if (file.includes('/voices/')) voiceEnds.push([event,file.split('/').pop(),this.duration]);
      });
    }
    return play.apply(this,args);
  };
})();
"""

CURSOR = """() => {
    const {id,age,elapsed} = homewardCue();
    const {index,shotIndex,shotAge,frames} = cinema;
    const {basis,eye,fov} = renderer.cam;
    if (![...eye,...basis.flat(),fov,age,elapsed].every(Number.isFinite))
      throw Error('Non-finite camera or cue at '+id);
    return {id,age,elapsed,index,shotIndex,shotAge,line:frames[index].line,
            bearing:Array.from(basis[2]),credits:p.credits,chapter:p.chapter,rank:p.rank};
}"""


def capture(page, path, cue, label):
    page.wait_for_function("""id => mode !== 'cine' || homewardCue()?.id > id ||
      (homewardCue()?.id === id && cinema.age >= 1)""", arg=cue, timeout=90000)
    if not page.evaluate("id => mode === 'cine' && homewardCue()?.id === id", cue):
        raise RuntimeError(f"Playback passed cue {cue} before capture")
    state = page.evaluate(CURSOR)
    print(f"Cue {cue:02} at {state['age']:.2f}s, track {state['elapsed']:.2f}s", flush=True)
    handoff["frame"](page, path, label)
    if not page.evaluate("id => mode === 'cine' && homewardCue()?.id === id", cue):
        raise RuntimeError(f"Cue {cue} changed during screenshot")
    return state


def settled(page, credits):
    page.wait_for_function("mode === 'station'", timeout=90000)
    assert page.evaluate("""credits => p.credits === credits && p.chapter === 1 && !p.mission &&
        !p.homewardDebrief && !JSON.parse(localStorage.getItem(slotKey('classic'))).homewardDebrief""",
                         credits), "Foundry paid twice or failed to clear the debrief"


def resume(page, base, path, pilot, before):
    # The rehearsal uses a private in-memory store. Transfer its autosave
    # into a fresh game document, without modifying it or replaying landing.
    page.goto(base)
    page.wait_for_function("typeof startPilot === 'function'")
    page.evaluate("""save => {
      localStorage.setItem(slotKey('classic'),save);
      doAction('slot:classic');
    }""", pilot)
    after = capture(page, path, before["id"], "continued")
    for key in ("id", "index", "shotIndex", "line", "credits", "chapter", "rank"):
        assert after[key] == before[key], (key, before, after)
    # The autosave is at the start of the sentence. The same amount of
    # tracking time must precede it even if these screenshots differ in age.
    for clock in ("shotAge", "elapsed"):
        prior = before[clock] - before["age"]
        resumed = after[clock] - after["age"]
        assert abs(prior - resumed) < .01, (clock, before, after)
    # Compare the actual sightline, not just the saved timer. Allow small
    # variation because capture is on the first rendered frame after 1 s.
    similarity = sum(a * b for a, b in zip(before["bearing"], after["bearing"]))
    assert similarity > .999, ("Camera changed bearing on reload", before, after)
    page.get_by_role("button", name="Skip scene", exact=True).click()
    settled(page, before["credits"])


def check(page, base, args):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}")
            if r.status >= HTTPStatus.BAD_REQUEST else None)
    if args.natural:
        page.add_init_script(VOICE_EVENTS)
    page.goto(base + "review-starts.html?start=homeward")
    page.locator("#rehearse button[aria-current]").click()
    page.wait_for_function("mode === 'cine' && !!p.homewardDebrief")
    assert page.evaluate("!!renderer.gl") == (not args.canvas), "Unexpected renderer"
    if not page.evaluate("typeof homewardCue === 'function'"):
        raise RuntimeError("Missing homewardCue in this build. Rebuild the private site.")
    assert page.evaluate("cinema.frames.length === 12 && homewardCue().id === 0")
    if args.natural:
        expected = page.evaluate("""cinema.frames.map(f =>
          VoiceBank.clips[VoiceBank.key(f.line,f.speaker)]?.split('/').pop())""")
        assert all(expected), ("Unrecorded line", expected)
    for cue in range(12):
        state = capture(page, args.frames, cue, f"cue-{cue:02}")
        if args.natural:
            # Capture actual motion as well as the opening composition.
            samples = {3: (4.8, 6.4), 4: (2,), 8: (3.8,), 9: (4,),
                       10: (1.8, 2.28, 3.6, 6.5), 11: (2.2,)}
            for age in samples.get(cue, ()):
                page.wait_for_function('age => cinema.age >= age', arg=age, timeout=30000)
                capture(page, args.frames, cue, f"cue-{cue:02}-{age:.2f}")
        if cue == 6:
            assert state["shotIndex"] < state["index"] and state["shotAge"] > state["age"]
            pilot = page.evaluate("localStorage.getItem(slotKey('classic'))")
            before = state
        if not args.natural:
            handoff["click_next"](page)
    settled(page, before["credits"])
    if args.natural:
        rows = page.evaluate("voiceEnds")
        actual = [file for event, file, duration in rows if event == "ended" and duration and duration > 0]
        assert actual == expected and len(rows) == len(expected), (expected, rows)
        print("All 12 recorded lines ended in order", rows, flush=True)
    resume(page, base, args.frames, pilot, before)
    assert not errors, errors
    print("Cold resume and Skip kept the original payment", before["credits"], flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, help="Built game with review-opening.mjs --handoffs")
    parser.add_argument("frames", type=Path, help="New output folder")
    parser.add_argument("--natural", action="store_true",
                        help="Let all 12 recordings finish and verify playback instead of clicking Next")
    parser.add_argument("--canvas", action="store_true", help="Disable WebGL and verify Canvas fallback")
    parser.add_argument("--phone", action="store_true", help="Use a landscape 844 by 390 touch viewport")
    args = parser.parse_args()
    if not (args.site / "review-starts.html").is_file():
        parser.error("Build the private review pilots first")
    args.frames.mkdir(parents=True)
    handler = partial(handoff["Quiet"], directory=args.site)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    width, height = (844, 390) if args.phone else (1440, 810)
    with handoff["PreviewServer"](("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
            page = browser.new_page(viewport={"width": width, "height": height},
                                    has_touch=args.phone, is_mobile=args.phone)
            try:
                check(page, f"http://127.0.0.1:{server.server_port}/", args)
            finally:
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
