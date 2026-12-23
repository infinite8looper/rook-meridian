"""Review both Golden Anchor evacuation receipts using a browser-earned arrival."""

import argparse
from pathlib import Path
from runpy import run_path
from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))


def visit(page, args):
    kit["restore"](page, args.url, args.arrival)
    folder = args.folder
    folder.mkdir(exist_ok=True, parents=True)
    page.wait_for_function("p.mission?.goldenVisit?.room==='canyon'")
    assert page.evaluate("broughtBlueCopy()")

    def key():
        return page.evaluate("goldenCue()")

    def act(command):
        kit["action"](page, "expedition:" + command)

    def snap(name):
        return kit["snap"](page, folder, name)

    for _ in range(52):
        cue = key()
        if page.evaluate("p.mission.goldenVisit.briefing"):
            break
        if cue in ("beacon", "fieldFootsteps", "dig", "stone", "ink", "panelCut", "trenchLeave", "rackCall", "rackRelease"):
            page.wait_for_timeout(620)
            snap(cue)
        if cue == "beacon" and args.signal:
            act("ridge")
            assert not page.locator('[data-action^="expedition:lamp-"]').count()
            act("hail")
            snap("reply")
            assert page.evaluate("p.goldenLampReply==='answered'")
        if cue == "panelCut":
            assert page.locator('[data-action="expedition:trace"]').is_disabled()
            act("light")
            page.wait_for_timeout(420)
            snap("raking")
        if cue == "dig" and args.give:
            act("give-docket")
        elif key() == cue:
            act({"beacon":"shelf", "fieldFootsteps":"walk", "stone":"show",
                 "panelCut":"trace", "trenchLeave":"ramp", "rackCall":"stow",
                 "rackRelease":"board"}.get(cue,"next"))
    page.wait_for_selector('[data-action="expedition:depart"]')
    page.wait_for_timeout(450)
    save = snap("receipt")
    assert save["docketCustody"] == ("tally" if args.give else "rook")
    assert save["senetPanels"] == "aboard"
    assert (save.get("goldenLampReply") == "aboard") == args.signal
    text = page.locator("#ui").inner_text()
    assert "Eight workers aboard" in text
    assert ("matches your signal" in text) == args.signal
    kit["restore"](page, args.url, folder / "receipt.json")
    depart = page.locator('[data-action="expedition:depart"]')
    depart.wait_for()
    assert page.locator("#ui").inner_text() == text
    assert depart.evaluate("""el=>{
        const r=el.getBoundingClientRect();
        return r.top>=0 && r.bottom<=innerHeight &&
          el.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-4));
    }"""), "Launch hidden after reloading the evacuation receipt"
    assert not page.page_errors(), page.page_errors()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("arrival", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--give", action="store_true")
    parser.add_argument("--signal", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as pw:
        flags = ["--mute-audio", "--disable-webgl" if args.phone else "--enable-unsafe-swiftshader"]
        browser = pw.chromium.launch(channel="chrome", args=flags)
        w, h = (844,390) if args.phone else (1440,810)
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=args.phone)
        page.set_default_timeout(16000)
        visit(page, args)
        browser.close()


if __name__ == "__main__":
    main()
