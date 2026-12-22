"""Review Onda’s chart from two earned pilots. Both folders should have
land-4.json after the last contract. No game state is injected after load.
uv run --with playwright python scripts/play/onda-chart.py SITE PILOTS OUT
"""

from pathlib import Path
from runpy import run_path
import argparse
from playwright.sync_api import sync_playwright

slate = run_path(str(Path(__file__).with_name("slate-offer.py")))
kit, press = slate["kit"], slate["press"]


def visit(page, base, pilot, folder, slip):
    folder.mkdir(parents=True, exist_ok=True)
    kit["restore"](page, base, pilot)
    assert page.evaluate("archRoom()==='map' && p.rank>=16 && p.yardSlip") == slip
    press(page, "dock:arch")

    def take(key, action=None):
        page.wait_for_timeout(620)
        state = page.evaluate("""()=>{
   const key=archLines('map')[p.mission?.archLine??p.archBookmark??0];
   const line=archTalk[key],voice=VoiceBank.key(line[1],line[0]);
   return {key,art:storyBackdrop,voice,clip:VoiceBank.clips[voice],matches:ui.querySelector('.hearth-dialogue p')?.innerText===line[1],
    scroll:[ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight], view:ui.querySelector('.onda-sheet')?.dataset.view}
  }""")
        print(key, state, flush=True)
        kit["snap"](page, folder, key)
        assert state["scroll"] == [0, 0], state
        assert not page.page_errors(), page.page_errors()
        if action:
            assert state["key"] == key and state["matches"] and state["clip"]
            page.wait_for_function(
                "k=>AudioDeck.recordedTime(k)>.1", arg=state["voice"]
            )
            press(page, "arch:" + action)
        return state

    for key in [
        "sheet",
        "rubbing" if slip == "copy" else "original",
        "news",
        "price",
        "seat",
    ]:
        take(key, "next")
    if slip == "lend":
        take("offer", "later")
        press(page, "dock:arch")
        assert take("returnChart", "next")["art"] == "arch-bar-chart"
        take("returnNames", "next")
    take("offer", "sign")
    for key in ["ask", "alone", "reply"]:
        take(key, "next")
    take("pocket", "trace")
    page.wait_for_timeout(300)
    page.screenshot(path=folder / "opening.jpg")
    page.wait_for_timeout(1150)
    assert take("chart")["view"] == "course"
    for view in ("tower", "passage", "course"):
        press(page, "arch:" + view)
        assert take(view)["view"] == view
    press(page, "arch:copy")
    take("filed")
    page.reload()
    press(page, "campaigns")
    press(page, "slot:classic")
    page.wait_for_function("mode==='station' && !!p.mission?.ondaSheet")
    assert page.evaluate(
        "p.mission.ondaCopied && p.notebook[ondaBookKey].ondaChart.length===2 && !ui.querySelector('[data-action=\"arch:copy\"]')"
    )
    take("reload")
    press(page, "arch:next")
    page.wait_for_timeout(550)
    kit["snap"](page, folder, "launch")
    assert page.evaluate(
        "!p.mission.ondaSheet && p.mission.ondaCopied && lastPortTab==='concourse'"
    )

    press(page, "log")
    press(page, "notebook")
    idx = page.evaluate("notebookRows.findIndex(([key])=>key===ondaBookKey)")
    assert idx >= 0
    press(page, "bookentry:" + str(idx))
    figure = page.locator(".onda-sheet")
    figure.scroll_into_view_if_needed()
    assert page.locator(".onda-folds").count() == 0 and "091°" in figure.inner_text()
    page.wait_for_timeout(550)
    page.screenshot(path=folder / "notebook.jpg", quality=95)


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
            for width, height, slip in [(1360, 765, "copy"), (667, 375, "lend")]:
                page = browser.new_page(
                    viewport={"width": width, "height": height}, has_touch=width < 800
                )
                page.set_default_timeout(12000)
                try:
                    visit(
                        page,
                        base,
                        args.pilots
                        / ("lend" if slip == "lend" else "")
                        / "land-4.json",
                        args.out / slip,
                        slip,
                    )
                except Exception:
                    page.screenshot(path=args.out / (slip + "-error.jpg"))
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
