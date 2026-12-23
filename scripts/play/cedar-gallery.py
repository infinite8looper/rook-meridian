"""Play both Cedar gallery choices from an earned boarding save in muted Chrome.
uv run --offline --with playwright python scripts/play/cedar-gallery.py SITE BOARDING.json OUT
"""

import argparse
from pathlib import Path
from runpy import run_path
from playwright.sync_api import sync_playwright

slate = run_path(str(Path(__file__).with_name("slate-offer.py")))
kit, press = slate["kit"], slate["press"]


def visit(page, base, pilot, folder, choice):
    folder.mkdir(parents=True, exist_ok=True)
    kit["restore"](page, base, pilot)
    assert page.evaluate("archRoom()==='chamber' && p.mission.step===3")
    if not page.locator('[data-action="arch:next"]:visible').count():
        press(page, "dock:arch")
    cues = page.evaluate("archLines('chamber')")
    if choice == "photograph":
        cues[cues.index("cedarLeaveTag")] = "cedarPhotograph"
    actions = dict(cedarMark=choice, cedarDesk="galleryDoor", shut="backLift",
                   cedarRestraint="release")
    for key in cues:
        action = "arch:" + actions.get(key, "next")
        if key == "stay":
            page.reload()
            press(page, "campaigns")
            press(page, "slot:classic")
            page.wait_for_function("mode==='station'")
            if not page.locator('[data-action="arch:next"]:visible').count():
                press(page, "dock:arch")
            assert page.evaluate("p.folioCustody==='Rook' && p.cedarTagChoice") == choice
        page.wait_for_timeout(450)
        state = page.evaluate("""()=>{
          const key=archLines('chamber')[p.mission.archLine||0],line=archTalk[key];
          const voice=VoiceBank.key(line[1],line[0]);
          return {key,voice,clip:VoiceBank.clips[voice],art:storyBackdrop,
           caption:ui.querySelector('.hearth-dialogue p')?.innerText===line[1],
           scroll:[ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight]}
        }""")
        print(choice, key, state, flush=True)
        assert state["key"] == key and state["caption"] and state["clip"]
        assert state["scroll"] == [0, 0] and not page.page_errors()
        page.wait_for_function("k=>AudioDeck.recordedTime(k)>.06", arg=state["voice"])
        if key == "cedarMark":
            page.wait_for_selector('.story-camera[data-pose="detail"] canvas.cedar-inspection')
            assert page.evaluate("cedarTagViewer.canvas.getContext('webgl').getError() === 0")
        if key == "gauge":
            page.wait_for_selector('.story-camera[data-inspect="pressure"] canvas.cedar-inspection')
            kit["snap"](page, folder, "starting")
            page.wait_for_function("k=>AudioDeck.recordedTime(k)>2.05", arg=state["voice"])
            kit["snap"](page, folder, "falling")
            page.wait_for_selector('.story-camera[data-pose="frozen"]')
            assert page.evaluate("cedarPressureViewer.canvas.getContext('webgl').getError() === 0")
        if key == "cedarDesk":
            assert not page.locator('.story-camera canvas.cedar-inspection').count()
        kit["snap"](page, folder, key)
        press(page, action)
    page.wait_for_function("mode==='flight' && !flight.sequence", timeout=45000)
    assert page.evaluate("!world.some(e=>e.cedarGenerator)")
    page.wait_for_function("radio?.flightOrder==='slipAway'")
    assert page.evaluate("!p.mission.expeditionCalls.length && !p.mission.archOnAir")
    saved = kit["snap"](page, folder, "away")
    assert saved["folioCustody"] == "Rook" and saved["ondaFell"]
    assert saved["cedarTagChoice"] == choice and saved["mission"]["step"] == 4
    assert not page.page_errors()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("site", "pilot", "out"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    with kit["preview"](str(args.site)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            for width, height, choice in [(1360, 765, "photograph"), (667, 375, "remember")]:
                page = browser.new_page(
                    viewport={"width": width, "height": height}, has_touch=width < 800
                )
                page.set_default_timeout(12000)
                try:
                    visit(page, base, args.pilot, args.out / choice, choice)
                except Exception:
                    page.screenshot(path=args.out / (choice + "-error.jpg"))
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
