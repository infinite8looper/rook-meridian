"""Visit the Wick Sound survey room in muted Chrome, stopping before Launch.

uv run --with playwright python scripts/play/wick-darkroom.py URL arrival.json OUT --ticket
Use a fresh folder per pilot. --phone taps the table and receiver hotspots
in landscape Canvas. --ticket turns Kez's half-ticket over beside the stone.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))


def visit(page, args):
    pilot = json.loads(args.arrival.read_text())

    def snap(name):
        page.wait_for_timeout(580)
        print(page.evaluate("assignmentText()"), flush=True)
        assert not page.page_errors(), page.page_errors()
        return kit["snap"](page, args.folder, name)

    def press(key, hotspot=False):
        selector = f'[data-action="{key}"]'
        if hotspot:
            selector += ".wick-control" if args.phone else ".primary"
        control = page.locator(selector).first
        control.wait_for(state="visible")
        if args.phone:
            control.tap()
        else:
            control.click()

    def await_line(cue):
        page.wait_for_function(
            "key=>wickLines[p.mission.quillLine]===key", arg=cue, timeout=55000
        )

    def reload(name):
        kit["restore"](page, args.url, args.folder / (name + ".json"))

    kit["restore"](page, args.url, args.arrival)
    await_line("photo")
    assert page.evaluate("!!renderer.gl") != args.phone
    snap("photo")
    press("expedition:print", True)
    await_line("shipper")
    snap("print")
    await_line("map")
    snap("map")
    press("expedition:compare")
    note = snap("stone")
    assert note["wickComparison"] and note["mission"]["wickVisit"]["compare"]
    body = page.locator("#ui").inner_text()
    assert (
        "Nell’s count" if pilot["docketCustody"] == "tally" else "blue copy"
    ) in body
    if args.ticket:
        press("ticket:open")
        snap("front")
        press("ticket:turn")
        page.wait_for_function("p.havenStone.readStamp&&p.mission.ticketSide==='back'")
        snap("stamp")
        reload("stamp")
        page.wait_for_selector("#ticket-note")
        assert page.evaluate("p.mission.ticketSide==='back'&&p.havenStone.readStamp")
        assert "31 April" in page.locator("#ticket-note").inner_text()
        press("ticket:close")
        assert page.locator("#ui").inner_text() == body
        press("expedition:compare")
    press("expedition:window")
    await_line("window")
    snap("window")
    await_line("still")
    snap("receiver")
    press("expedition:receive", True)
    await_line("siren")
    snap("alarm")
    await_line("run")
    page.wait_for_function("p.mission.wickVisit.age-p.mission.wickVisit.alertAt>=9")
    snap("return")
    press("expedition:deck")
    page.wait_for_function("lastPortTab==='wickDeck'")
    saved = snap("depart")
    assert saved["mission"]["wickPrint"]
    assert saved["senetPanels"] == "aboard"
    assert not saved["mission"].get("ticketSide")
    read_stamp = args.ticket or bool(pilot.get("havenStone", {}).get("readStamp"))
    assert bool(saved.get("havenStone", {}).get("readStamp")) == read_stamp
    for key in ("docketCustody", "goldenLampReply", "vossQuestion"):
        assert saved.get(key) == pilot.get(key), key
    reload("depart")
    page.wait_for_selector('[data-action="launch"]')
    assert page.evaluate("atWickDeck()&&lastPortTab==='wickDeck'&&p.wickComparison")
    assert page.locator('[data-action="launch"]').evaluate("""el=>{
      const r=el.getBoundingClientRect();
      return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    }""")
    assert not page.page_errors(), page.page_errors()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("arrival", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--ticket", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with sync_playwright() as pw:
        flags = [
            "--mute-audio",
            "--disable-webgl" if args.phone else "--enable-unsafe-swiftshader",
        ]
        b = pw.chromium.launch(channel="chrome", args=flags)
        w, h = (844, 390) if args.phone else (1440, 810)
        page = b.new_page(viewport={"width": w, "height": h}, has_touch=args.phone)
        page.set_default_timeout(20000)
        try:
            visit(page, args)
        except Exception:
            kit["snap"](page, args.folder, "failure")
            raise
        finally:
            b.close()


if __name__ == "__main__":
    main()
