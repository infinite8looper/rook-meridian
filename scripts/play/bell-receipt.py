"""Earn the brake log at Bellwether, show both papers and stop before launch.

uv run --with playwright python scripts/play/bell-receipt.py SITE apron.json OUT
Supply a classic Bellwether arrival with Kez's ticket and Tobin's post read.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
action, snap = kit["action"], kit["snap"]
CUE = "bellRoom()==='mine'&&bellLines('mine')[p.mission.bellLine||0]"


def visit(page, folder):
    def click(key):
        action(page, key)

    def frame(label):
        page.wait_for_timeout(620)
        return snap(page, folder, label)

    def resume():
        page.reload()
        page.wait_for_function("typeof startPilot==='function'")
        click("campaigns")
        click("slot:classic")
        page.wait_for_function("mode==='station'")
        if page.evaluate("bellRoom()==='mine' && lastPortTab!=='bell'"):
            click("dock:bell")

    report = page.evaluate("bellWatchReport()")
    assert report, "Use a surveyed pilot with a recorded watch roll"
    if page.evaluate("lastPortTab!=='bell'"):
        click("dock:bell")
    first = page.evaluate(CUE)
    for view in ("hoist", "channel", "berth"):
        click("dock:bellWindow-" + view)
        frame("window-" + view)
    click("dock:bell")
    assert page.evaluate(CUE) == first
    for cue in ("greet", "question", "answer", "challenge", "stayed", "stop"):
        assert page.evaluate(CUE) == cue
        frame("quill-" + cue)
        if cue != "stop":
            click("bell:next")
    click("ticket:open")
    frame("ticket-front")
    click("ticket:turn")
    page.wait_for_function("!counter.view.turn && p.mission.ticketSide==='back'")
    frame("ticket-back")
    resume()
    assert page.evaluate("p.mission.ticketSide==='back' && p.havenStone.readStamp")
    frame("ticket-reload")
    click("ticket:close")
    if not page.evaluate("!!p.lastCar?.matched"):
        for key in ("pause", "log", "notebook", "bookgroup:artifact"):
            click(key)
        page.locator(".catalogItem").filter(has_text="Kez’s half-ticket").click()
        # Read the three waybills in the notebook. Lift 04, 31 April
        # matches the false stamp on the reverse of the actual ticket.
        page.locator('[data-action="lastcar:1"]').scroll_into_view_if_needed()
        frame("waybills")
        click("lastcar:1")
        assert page.evaluate("p.lastCar.matched")
        frame("brake-copy")
        for _ in range(3):
            click("back")
        assert page.evaluate("mode==='station'&&lastPortTab==='bell'")
    click("ticket:open")
    click("bell:compare")
    frame("brake-back")
    click("bell:turn")
    page.wait_for_function("!counter.view.turn && p.mission.brakeSide==='front'")
    frame("brake-front")
    resume()
    assert page.evaluate("p.mission.brakeSide==='front' && p.lastCar.matched")
    frame("brake-reload")
    click("bell:ticket")
    click("bell:compare")
    click("bell:both")
    for cue in ("receipt", "thumbprint", "ask", "safe", "agree", "sure"):
        assert page.evaluate(CUE) == cue
        frame("quill-" + cue)
        click("bell:next")
    page.wait_for_function("p.quillAgreed && bellLeg()==='convoy'")
    assert report in page.locator("body").inner_text()
    pilot = frame("convoy")
    assert pilot["port"] == "Bellwether Mine" and pilot["quillAgreed"]
    log = pilot["lastCar"]
    proof = log["sent"] if log.get("reply") else "copy"
    assert pilot["quillProof"] == "receipt" and pilot["quillLog"] == proof
    assert not {"bellLine", "ticketSide", "brakeSide"}.intersection(pilot["mission"])
    resume()
    assert page.evaluate("p.quillAgreed && bellLeg()==='convoy' && p.quillProof==='receipt'")
    assert page.evaluate("p.quillLog") == proof
    assert page.evaluate("bellWatchReport()") == report
    assert report in page.locator("body").inner_text()
    print(proof, report, flush=True)
    # Check the freight berth again as the escort assembles. Leave the
    # departure save untouched and keep these views separate from it.
    for view in ("hoist", "channel", "berth"):
        click("dock:bellWindow-" + view)
        page.wait_for_timeout(1140)
        page.screenshot(path=folder / f"escort-{view}.jpg", quality=92)
    page.wait_for_timeout(3400)
    page.screenshot(path=folder / "escort-berth-late.jpg", quality=92)
    assert page.evaluate("p.port==='Bellwether Mine' && mode==='station'")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["port"] == "Bellwether Mine"
    assert pilot["havenStone"]["evidence"] == "ticket"
    args.folder.mkdir(parents=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(viewport={"width": 1360, "height": 765})
        page.set_default_timeout(10000)
        messages = []
        page.on("console", lambda msg: messages.append(f"{msg.type}: {msg.text}"))
        page.on("pageerror", lambda error: messages.append(error.stack or str(error)))
        try:
            kit["restore"](page, base, args.save)
            assert page.evaluate("!!renderer.gl")
            visit(page, args.folder)
            assert not page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            (args.folder / "console.txt").write_text(
                "\n".join(messages) or "No console messages or page errors.\n"
            )
            browser.close()


if __name__ == "__main__":
    main()
