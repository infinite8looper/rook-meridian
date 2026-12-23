"""Read both sides of Hasumi's address, from two earned Chapter 9 pilots.
uv run --offline --with playwright python scripts/play/sunday-calls.py SITE PILOTS OUT
PILOTS is the output of empty-chair.py. The first pilot signs on the spot.
The second leaves twice and takes Kade's copy on returning.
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
    copy = choice == "remember"
    press(page, "dock:kessel")
    page.evaluate("""()=>{
      window.calls=[];
      const emit=sound;
      sound=(name,detail)=>{
        if(name==='spire-call')calls.push([kesselCurrent('map'),performance.now()]);
        return emit(name,detail)
      }
    }""")
    returns = 0
    for _ in range(33):
        page.wait_for_timeout(640)
        key, voice, art, caption, scroll = page.evaluate("""()=>{
          const key=kesselCurrent('map'),line=kesselTalk[key];
          return [key,VoiceBank.key(line[1],line[0]),storyBackdrop,
            ui.querySelector('.hearth-dialogue p')?.innerText===line[1],
            [ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight]]
        }""")
        print(choice, key, voice, art, caption, scroll, flush=True)
        assert not page.page_errors()
        assert caption and scroll == [0, 0]
        page.wait_for_function("k=>AudioDeck.recordedTime(k)>.06", arg=voice)
        assert page.evaluate("""()=>[...ui.querySelectorAll('.actions button')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth
        })""")
        kit["snap"](page, folder, key)
        if key == "time":
            assert art == "spire-sunday"
            for i in range(1,4):
                page.wait_for_selector(f'canvas[data-call="{i}"]')
                page.wait_for_timeout(95)
                kit["snap"](page, folder, f"ring-{i}")
                page.wait_for_selector('canvas[data-call="off"]')
        if key == "silent":
            assert art == "spire-sunday"
            assert page.locator('[data-call="off"]').count() == 1
        if key == "recognition":
            assert art == "spire-writing-table"
            assert page.locator(".show-six .slip-fold:not(.turned)").count() == 1
            assert page.locator('[data-action="kessel:turn"]').count() == 0
            assert "Bellfoundry Row" in page.locator(".slip-readable").inner_text()
        if key == "address":
            assert art == "spire-writing-table"
            assert page.evaluate("""()=>[...document.querySelectorAll('.slip-side article')]
                .every(a=>Math.abs(a.offsetTop)<2 && a.scrollHeight<=a.clientHeight+1)""")
            calls = page.evaluate("window.calls")
            assert [c[0] for c in calls] == ["time"]*3
            print("Telephone", calls, flush=True)
            assert page.evaluate("p.kesselAddress") == ("copy" if copy else "original")
            press(page, "kessel:turn")
            page.wait_for_timeout(850)
            assert "Sunday calls" in page.locator(".slip-readable").inner_text()
            kit["snap"](page, folder, "back")
            page.reload()
            press(page, "campaigns")
            press(page, "slot:classic")
            page.wait_for_selector(".slip-fold.turned")
            assert page.evaluate("p.mission.addressBack")
            press(page, "kessel:turn")
            page.wait_for_timeout(850)
            assert "Bellfoundry Row" in page.locator(".slip-readable").inner_text()
            if copy:
                press(page, "kessel:turn")
                page.wait_for_timeout(770)
        if key in ("offer", "choiceAgain"):
            assert art == ("spire-copy" if returns else "spire-border-papers")
            press(page, "kessel:later" if copy and returns < 2 else "kessel:sign")
        else:
            press(page, "kessel:next")
        if key in ("pocket", "keepBoth"):
            returns += 1
            assert page.evaluate("!p.mission && lastPortTab==='concourse'")
            press(page, "dock:kessel")
        if key == "collar":
            break
    assert returns == (2 if copy else 0)
    saved = kit["snap"](page, folder, "signed")
    assert saved["mission"]["step"] == 1 and "addressBack" not in saved["mission"]
    assert saved["kesselAddress"] == ("copy" if copy else "original")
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
                pilot = args.pilots / choice / "filed.json"
                try:
                    visit(page, base, pilot, args.out / choice, choice)
                except Exception:
                    page.screenshot(path=args.out / (choice + "-error.jpg"))
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
