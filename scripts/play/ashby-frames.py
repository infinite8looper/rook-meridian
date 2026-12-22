"""Rehearse Hearth's Ashby briefing from the private ashbybar pilot.

Build a disposable SITE with scripts/build.mjs --output SITE and
node scripts/play/review-opening.mjs SITE --handoffs. Run in muted Chrome
with uv run --with playwright python scripts/play/ashby-frames.py SITE FRAMES.
"""
import argparse
import json
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright

# Use the same isolated HTTP server and media end-event observer as Foundry.
homeward = run_path(str(Path(__file__).with_name("homeward-frames.py")))
handoff = homeward["handoff"]

CUE = """() => {
    const {room,line} = p.mission.ashby;
    const script = ashbyDialogue(room), [speaker,text] = script[line];
    const key = VoiceBank.key(text,speaker);
    const body = document.querySelector('.hearth-dialogue');
    if (!body?.innerText.includes(DisplayNames.text(text)))
      throw Error('Subtitle mismatch at '+room+' '+line+': '+body?.innerText);
    return {room,line,speaker,text,key,clip:VoiceBank.clips[key]?.split('/').pop(),
            insert:ashbyInsert?.id ?? null,
            total:script.length,choice:p.ashbyQuestion,clearance:!!p.ashbyClearance,
            credits:p.credits,step:p.mission.step,chapter:p.chapter,
            actions:Array.from(body.querySelectorAll('button'), b=>b.dataset.action)};
}"""


def press(page, selector):
    target = page.locator(selector)
    if page.evaluate("navigator.maxTouchPoints > 0"):
        target.tap()
    else:
        target.click()


def action(page, key):
    press(page, f'button[data-action="{key}"]:visible')


def capture(page, path, label, natural):
    page.wait_for_selector(".hearth-dialogue")
    state = page.evaluate(CUE)
    clip = state.get("clip")
    assert clip, ("Missing recording", state)
    # A filename in the voice table does not prove it played. Even fast
    # captures need to observe the matching recording's clock moving.
    page.wait_for_function("""({key,clip}) => AudioDeck.recordedTime(key) >= .22 ||
        voiceEnds.some(([event,name])=>event==='ended' && name===clip)""",
                           arg=state, timeout=15000)
    # Allow the initial dissolve to settle, including the longer wake-up cut.
    page.wait_for_timeout(750 if state["room"] == "witness" and state["line"] == 0 else 300)
    page.screenshot(path=path / (label + ".jpg"), quality=92)
    # Playwright can automatically scroll a button into view. Check the
    # player's initial view before tapping either answer on small screens.
    clipped = page.evaluate("""() => Array.from(document.querySelectorAll(
      '.hearth-dialogue p,.hearth-dialogue button')).filter(el=>{
        const {left,top,right,bottom}=el.getBoundingClientRect();
        const target=document.elementFromPoint((left+right)/2,(top+bottom)/2);
        return left<0 || top<0 || bottom>innerHeight || right>innerWidth ||
          (el.matches('button') && !el.contains(target));
      }).map(el=>el.textContent)""")
    assert not clipped, ("Obscured dialogue or controls", label, clipped)
    insert = state["insert"]
    if insert:
        # Record the fold in transit and again after the bounce. Wait on
        # the scene's actual clock instead of seeking a rendered prop.
        for age in ([1, 2] if insert == "mark" else [1, 2, 4.5, 5.2] if insert == "lift" else [2]):
            page.wait_for_function("t => ashbyInsert?.age >= t", arg=age)
            page.screenshot(path=path / f"{label}-{insert}-{age}s.jpg", quality=92)
    assert page.evaluate(CUE) == state, ("Unexpected dialogue advance", state)
    if natural:
        page.wait_for_function("clip => voiceEnds.some(row=>row[1]===clip)", arg=clip, timeout=45000)
        row = page.evaluate("clip => voiceEnds.find(row=>row[1]===clip)", clip)
        assert row[0] == "ended" and row[2] > 0, row
        state["seconds"] = row[2]
    print(path.name, label, insert or "", state["speaker"], clip, state.get("seconds", ""), flush=True)
    return state


def restore(page, base, path, before, saved):
    # The launcher has a private storage map. Copy only the real autosave
    # into the normal game document and use the campaign selector to return.
    page.goto(base)
    page.wait_for_function("typeof startPilot === 'function'")
    page.evaluate("saved => localStorage.setItem(slotKey('classic'),saved)", saved)
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='station' && !!p.mission?.ashby")
    assert page.evaluate("lastPortTab==='case'"), ("Lost the open dialogue", before)
    after = capture(page, path, "continued-" + before["room"], False)
    assert after == {k: v for k, v in before.items() if k != "seconds"}, (before, after)


def play(browser, base, args, choice):
    path = args.frames / choice
    path.mkdir()
    width, height = (844, 390) if args.phone else (1440, 810)
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=args.phone, has_touch=args.phone)
    page.set_default_timeout(15000)
    errors, checkpoints, cues = [], [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
    page.add_init_script(homeward["VOICE_EVENTS"])
    try:
        page.goto(base + "review-starts.html?start=ashbybar")
        press(page, "#rehearse button[aria-current]")
        page.wait_for_function("mode==='station' && !!p.mission?.ashby")
        assert page.evaluate("!!renderer.gl") == (not args.canvas), "Unexpected renderer"
        assert page.evaluate("lastPortTab==='case'"), "Pilot did not open in the arrivals bar"
        for room, last in [("bar", "accept"), ("pad", choice), ("after", "follow"), ("witness", "leave")]:
            lines = page.evaluate("room => ashbyDialogue(room).length", room)
            for index in range(lines):
                state = capture(page, path, f"{room}-{index:02}", args.natural)
                assert (room, index) == (state["room"], state["line"]), state
                cues.append(state)
                if room in ("after", "witness"):
                    assert state["choice"] == choice
                assert state["clearance"] == (room != "bar")
                final = index == lines - 1
                if (final and room in ("bar", "pad", "witness")) or (room == "after" and index == 1):
                    checkpoints.append((state, page.evaluate("localStorage.getItem(slotKey('classic'))")))
                if final and room == "pad":
                    assert set(state["actions"]) == {"ashby:faces", "ashby:windows"}
                action(page, "ashby:" + (last if final else "next"))
            if room == "bar":
                page.wait_for_function("lastPortTab==='concourse' && !!p.ashbyClearance")
                action(page, "launch")
        page.wait_for_function("mode==='station' && lastPortTab==='concourse' && !!outboundAshby()")
        assert page.evaluate("""choice => {
          const save=JSON.parse(localStorage.getItem(slotKey('classic')));
          return save.ashbyQuestion===choice && save.ashbyClearance && save.mission.step===1 &&
                ashbyLogEntry().includes(ashbyQuestions[choice].reply) && p.port==='Manhattan';
        }""", choice), "Case log or departure state did not retain the selected lead"
        page.screenshot(path=path / "sent.jpg", quality=92)
        inserts = [s["insert"] for s in cues if s["insert"]]
        assert inserts == ["scan", "crossing", "terms", "manifest", "lift", "mark"], inserts
        if args.natural:
            clips = [s["clip"] for s in cues]
            ended = page.evaluate("voiceEnds")
            assert [row[1] for row in ended if row[1] in clips] == clips, ended
        for state, saved in checkpoints:
            restore(page, base, path, state, saved)
        assert not errors, errors
        print(choice, len(cues), "recordings, resumed the key, manifest, reply and marked list", flush=True)
    finally:
        (path / "cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2) + "\n")
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("frames", type=Path, help="New output directory")
    parser.add_argument("--choice", choices=["faces", "windows"], help="Default plays both branches")
    parser.add_argument("--natural", action="store_true", help="Wait for every real recording to finish")
    parser.add_argument("--phone", action="store_true", help="Tap controls on an 844×390 phone")
    parser.add_argument("--canvas", action="store_true", help="Disable WebGL")
    args = parser.parse_args()
    site = args.site / "review-starts.html"
    if not site.is_file() or "ashbybar" not in site.read_text():
        parser.error("Build the current private handoffs including ashbybar first")
    args.frames.mkdir(parents=True)
    handler = partial(handoff["Quiet"], directory=args.site)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with handoff["PreviewServer"](("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
            try:
                for choice in [args.choice] if args.choice else ["faces", "windows"]:
                    play(browser, f"http://127.0.0.1:{server.server_port}/", args, choice)
            finally:
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
