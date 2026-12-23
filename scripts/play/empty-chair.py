"""Play the Brass Spire debrief after both Cedar decisions from earned saves.
uv run --offline --with playwright python scripts/play/empty-chair.py SITE PILOTS OUT
PILOTS/land.json and PILOTS/remember/land.json must be Chapter 8 arrivals.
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
    assert page.evaluate("archRoom()==='home' && p.cedarTagChoice") == choice
    press(page, "dock:arch")
    photo = choice == "photograph"
    answer = "handle" if photo else "hearing"
    if page.evaluate("p.mission.archRecalled.length>1"):
        page.wait_for_function("archPlayback?.strip && archPlayback.offset>.18")
        assert page.locator(".cedar-inspection").count() == 1
        press(page, "arch:hold")
        offset = page.evaluate("archPlayback.offset")
        page.wait_for_timeout(180)
        assert page.evaluate("archPlayback.paused && archPlayback.offset") == offset
        press(page, "arch:play")
        page.wait_for_function("n=>archPlayback.offset>n+.1", arg=offset)
        press(page, "arch:next")
        press(page, "arch:previous")
        assert page.evaluate("p.mission.archLine===0")
    for cue in page.evaluate("archLines('home')"):
        key = answer if cue == "handle" else cue
        if key == "fury":
            page.reload()
            press(page, "campaigns")
            press(page, "slot:classic")
            page.wait_for_function("mode==='station'")
            if not page.locator('[data-action="arch:next"]:visible').count():
                press(page, "dock:arch")
        page.wait_for_timeout(530)
        state = page.evaluate("""()=>{
          const key=archLines('home')[p.mission.archLine||0],line=archTalk[key];
          const voice=VoiceBank.key(line[1],line[0]);
          return {key,voice,art:storyBackdrop,custody:p.folioCustody,
           caption:ui.querySelector('.hearth-dialogue p')?.innerText===line[1],
           scroll:[ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight]}
        }""")
        print(choice, key, state, flush=True)
        assert state["key"] == key and state["caption"] and state["scroll"] == [0, 0]
        assert not page.page_errors()
        assert (state["art"] == "cedar-valve-mark") == (photo and key == "cedarPrint")
        if key == "fury":
            assert state["art"] == "arch-hasumi-table"
        assert state["custody"] == ("Kade" if key in ("contact", "lead") else "Rook")
        page.wait_for_function("k=>AudioDeck.recordedTime(k)>.06", arg=state["voice"])
        kit["snap"](page, folder, key)
        if key == "names" and photo and page.locator('[data-action="arch:wire"]').count():
            press(page, "arch:wire")
            page.wait_for_timeout(530)
            kit["snap"](page, folder, "wire")
        press(page, "arch:" + (answer if key == "choose" else "next"))
    page.wait_for_function("p.chapter===9 && !p.mission")
    saved = kit["snap"](page, folder, "filed")
    assert saved["folioCustody"] == "Kade" and saved["ondaAccount"] == answer
    assert saved["cedarTagChoice"] == choice and saved["rank"] >= 17
    assert not page.page_errors()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("site", "pilots", "out"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    with kit["preview"](str(args.site)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            for choice, width, height in [("photograph", 1360, 765), ("remember", 667, 375)]:
                page = browser.new_page(
                    viewport={"width": width, "height": height}, has_touch=width < 800
                )
                page.set_default_timeout(12000)
                pilot = args.pilots / ("remember" if choice == "remember" else "") / "land.json"
                try:
                    visit(page, base, pilot, args.out / choice, choice)
                except Exception:
                    page.screenshot(path=args.out / (choice + "-error.jpg"))
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
