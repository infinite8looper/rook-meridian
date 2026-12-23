"""Take the two harbour reports through the print room in isolated Chrome.
uv run --offline --with playwright python scripts/play/amber-proof.py SITE PILOTS OUT
PILOTS holds photograph and remember folders with earned final-arrival.json files.
"""

import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

slate = run_path(str(Path(__file__).with_name("slate-offer.py")))
kit, press = slate["kit"], slate["press"]


def read_proof(page, folder, missing, still):
    page.wait_for_function("portMotion?.done")
    assert not page.evaluate("AudioDeck.isSpeaking()")
    assert page.evaluate("portMotion.still") == still
    assert page.evaluate("amberWatch().missing") == missing
    assert page.locator(".watch-ticks g").count() == (0 if missing else 5)
    assert page.locator(".press-paper li").count() == 6
    status = page.locator(".press-status").inner_text()
    assert ("No reply from " + ", ".join(map(str, missing)) if missing else "All five answered") in status
    assert page.evaluate("""()=>{
        const sheet=document.querySelector('.press-paper'),clip=sheet.parentNode.getBoundingClientRect();
        const box=sheet.getBoundingClientRect(),list=sheet.querySelector('ol').getBoundingClientRect(),
          footer=sheet.querySelector('footer').getBoundingClientRect();
        return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=clip.bottom+1&&
          list.bottom<=footer.top&&sheet.scrollWidth<=sheet.clientWidth+1;
    }""")
    kit["snap"](page, folder, "manifest")
    press(page, "kessel:reprint")
    if not still:
        page.wait_for_function("portMotion.progress>.12&&portMotion.progress<.85")
        page.screenshot(path=folder / "feeding.jpg", quality=94)
    page.wait_for_function("portMotion.done")
    assert not page.evaluate("p.amberWatches")
    page.reload()
    press(page, "campaigns")
    press(page, "slot:classic")
    page.wait_for_function("storyBackdrop==='amber-press'&&portMotion?.done")
    assert page.locator(".press-status").inner_text() == status


def visit(page, base, pilot, folder, still):
    folder.mkdir(parents=True, exist_ok=True)
    if still:
        page.emulate_media(reduced_motion="reduce")
    kit["restore"](page, base, pilot)
    missing = page.evaluate("amberWatch().missing")
    tug_count = "p.log.filter(x=>x.startsWith('Amber Rest · ')&&x.includes('Sent the tug')).length"
    assert page.evaluate(tug_count) == 0
    press(page, "dock:kessel")
    for key in ("grease", "list", "manifest", "plot", "pressProof", "pressDate",
                "pressLift", "pressType", "pressKey", "cost", "promise", "carbon"):
        page.wait_for_timeout(665)
        state = page.evaluate("""()=>{
          const key=kesselCurrent('shop'),[actor,text]=kesselTalk[key];
          return [key,storyBackdrop,VoiceBank.key(text,actor),
            ui.querySelector('.hearth-dialogue p')?.innerText===text,
            ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight,
            [...ui.querySelectorAll('button')].every(b=>{
              const r=b.getBoundingClientRect();
              return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;
            })]
        }""")
        print(folder.name, key, state, flush=True)
        assert state[0] == key and state[4:] == [0, 0, True]
        if key == "manifest":
            assert state[1] == "amber-press"
            read_proof(page, folder, missing, still)
            assert page.evaluate(tug_count) == 0
        else:
            assert state[3]
            page.wait_for_function("k=>AudioDeck.recordedTime(k)>.06", arg=state[2])
            page.wait_for_function("!!Art.image('art/'+storyBackdrop+'.webp')")
            kit["snap"](page, folder, key)
        press(page, "kessel:next")
        if key == "manifest":
            assert page.evaluate("p.amberWatches.missing") == missing
            assert page.evaluate(tug_count) == 1
        assert not page.page_errors()
    saved = kit["snap"](page, folder, "departure")
    assert saved["mission"]["step"] == 10 and saved["kesselPlans"] == "Rook"
    return missing


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("site", "pilots", "out"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    with kit["preview"](str(args.site)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        outcomes = []
        try:
            for choice, width, height in [("photograph", 1360, 765), ("remember", 667, 375)]:
                page = browser.new_page(
                    viewport={"width": width, "height": height}, has_touch=width < 800
                )
                page.set_default_timeout(12000)
                pilot = args.pilots / choice / "final-arrival.json"
                try:
                    missing = visit(page, base, pilot, args.out / choice, width < 800)
                    outcomes.append(bool(missing))
                except Exception:
                    page.screenshot(path=args.out / (choice + "-error.jpg"))
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
        assert set(outcomes) == {True, False}
