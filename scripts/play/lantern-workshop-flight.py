"""Play the Lantern repair, enquiry and raid in a muted, isolated Chrome profile.

uv run --with playwright python scripts/play/lantern-workshop-flight.py \
  http://127.0.0.1:9222/wayfarer/ ticket/arrival.json ticket-shop --route wire
Repeat with a ladder save and --route carry --phone --canvas. Use a fresh folder.
The workshop uses taps on the phone. Flight uses Orders and keyboard commands.
Use --bank to prepare the Combat console and hold Fire bank instead of J.
"""

import argparse
import json
from contextlib import contextmanager
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread
from time import monotonic

from playwright.sync_api import sync_playwright

controls = run_path(str(Path(__file__).with_name("hearth-cordon.py")))
action, cockpit = controls["action"], controls["cockpit"]
panel = controls["tools"]["cockpit"]

FLIGHT = """()=>{
 const s=p.mission.outlaw, u=s?.raid, k=outlawShip('kade'), t=target(), c=wayfarerHelmControl();
 return {mode,age:s?.age,step:p.mission.step,launch:u?.launchKade,order:assignmentText(),
   incoming:u?.incoming,battle:s?.engaged,open:s?.open,far:u?.far,hits:u?.hits,heard:u?.heard,
   hull:p.hull,shield:p.shield,foes:raidFoes().length,lost:s?.lost,focus:t?.name,lock:getE(flight.auto)?.name,
   held:consoleHeld('KeyJ'),panel:flight.consolePage,diverted:!!drawingLanternLeader(outlawShip('wing0')),
   helm:flight.autoMode,host:!!t?.outlawFoe,track:t&&canTrackContact(t)&&(flight.auto!==t.id||flight.autoMode!=='track'),
   command:c?.action,label:c?.label,kade:k&&dist(k.pos,flight.pos),
   repair:p.bots&&p.hull<maxHull()*.58,battery:p.bats&&p.shield<maxShield()*.38,
   decoy:p.cm&&bolts.some(e=>e.who==='enemy'&&e.track&&!e.victim&&!e.decoy&&dist(e.pos,flight.pos)<450),
   burned:!!p.lanternGalleryBurned,inquiry:p.lanternInquiry,reply:p.wardLaunch?.answered};
}"""


@contextmanager
def preview(site):
    if site.startswith("http:"):
        with controls["preview"](site) as base:
            yield base
        return
    assert (Path(site) / "src/rook-meridian.js").is_file()
    handoff = run_path(str(Path(__file__).with_name("handoff-frames.py")))
    handler = partial(handoff["Quiet"], directory=site)
    with handoff["PreviewServer"](("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()


def snap(page, folder, label):
    page.screenshot(path=folder / (label + ".jpg"), quality=94)
    saved = page.evaluate("localStorage.getItem(slotKey('classic'))")
    (folder / (label + ".json")).write_text(saved)
    print(label, flush=True)
    return json.loads(saved)


def check_desk(page):
    # Playwright scrolls clipped controls into view before dispatch. Verify
    # they are visibly usable before letting it do that.
    for key in ("wire", "carry", "desk"):
        button = page.locator(f'[data-action="refuge:{key}"]')
        assert button.is_enabled() and button.evaluate(
            """el=>{
                const r=el.getBoundingClientRect(),x=r.x+r.width/2;
                return [r.top+3,r.bottom-3].every(y=>el.contains(document.elementFromPoint(x,y)));
            }"""
        ), key


def workshop(page, base, args):
    pilot = json.loads(args.save.read_text())
    assert pilot["port"] == "Mactan Base" and pilot["mission"]["step"] == 5
    missing = len(pilot.get("lanternMissing", []))
    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate(
        "s=>localStorage.setItem(slotKey('classic'),s)", args.save.read_text()
    )

    def enter():
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("mode==='station'")
        if not page.evaluate("lastPortTab==='refuge'"):
            action(page, "dock:refuge")
        page.wait_for_function("lastPortTab==='refuge'&&!!p.mission.seatPress")
        assert page.evaluate("!!renderer.gl") != args.canvas

    def shot(name):
        return snap(page, args.folder, name)

    def next_line(index):
        action(page, "refuge:next")
        page.wait_for_function("i=>p.mission.refugeLine===i", arg=index)
        page.wait_for_timeout(700)
        shot("line-" + str(index))

    enter()
    page.wait_for_timeout(1200)
    shot("opening")
    next_line(1)
    action(page, "refuge:inspect")
    page.wait_for_function("p.mission.seatPress.approach===1")
    readout = page.locator(".hearth-inspection-readout")
    assert "18 mm" in readout.inner_text()
    shot("runner")
    for i in range(1, 4):
        action(page, "refuge:stroke")
        page.wait_for_function("i=>p.mission.seatPress.travel>i-.9", arg=i)
        shot("pull-" + str(i))
        page.wait_for_function("i=>p.mission.seatPress.travel===i", arg=i)
        assert (str(18 - 6 * i) + " mm" if i < 3 else "aligned") in readout.inner_text()
        saved = shot("gauge-" + str(i))
        assert saved["mission"]["seatPress"]["travel"] == i
        if i == 1:
            page.reload()
            enter()
            assert page.evaluate("p.mission.seatPress.travel===1")
            assert page.evaluate(
                "p.mission.seatPress.inside && p.mission.refugeLine===1"
            )
    assert page.locator('[data-action="refuge:stroke"]').is_hidden()
    action(page, "refuge:inspect")
    next_line(2)
    action(page, "refuge:desk")
    page.wait_for_function("p.mission.seatPress.deskApproach===1")
    assert f"{6 - missing} home" in readout.inner_text()
    if missing:
        assert f"{missing} missing" in readout.inner_text()
    shot("desk")
    check_desk(page)
    slip = page.locator(".lantern-slip")
    assert (
        "Saw your flash" if pilot.get("lanternAcknowledged") else "running lights"
    ) in slip.inner_text()
    action(page, "refuge:" + args.route)
    note = slip.inner_text()
    assert ("harbour wire" if args.route == "wire" else "sealed slip") in note
    shot("choice")
    page.reload()
    enter()
    assert page.evaluate("p.mission.seatPress.atDesk && p.mission.seatPress.travel===3")
    assert page.evaluate("p.lanternInquiry.route") == args.route
    assert slip.inner_text() == note
    page.wait_for_function("p.mission.seatPress.ledgerTime>=7.8")
    shot("desk-return")
    action(page, "refuge:desk")
    for line in range(3, 7):
        next_line(line)
        if line == 4:
            assert ("lost" if missing else "four") in page.locator(
                ".hearth-dialogue p"
            ).inner_text().lower()
    action(page, "refuge:next")
    page.wait_for_function("p.mission.step===6&&lastPortTab==='concourse'")
    shot("concourse")
    if args.workshop_only:
        return
    action(page, "launch")
    for percent in [5, 45, 85]:
        page.wait_for_function(
            """pct=>mode==='approach'&&flight.sequence?.kind==='launch'&&
                flight.sequence.t>=flight.sequence.duration*pct/100""",
            arg=percent,
            timeout=75000,
        )
        assert page.evaluate("flight.view==='cockpit'")
        page.screenshot(path=args.folder / f"launch-{percent}.jpg", quality=94)
    page.wait_for_function("mode==='flight'&&!!p.mission.outlaw?.raid", timeout=75000)


def defend(page, args):
    end = monotonic() + args.timeout
    saved = set()
    last = None
    firing = False
    with (args.folder / "raid.jsonl").open("w") as log:
        while True:
            row = page.evaluate(FLIGHT)
            print(json.dumps(row), file=log, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < end and row["mode"] != "dead", row
            stamp = tuple(
                row.get(k)
                for k in ("mode", "launch", "incoming", "battle", "foes", "open")
            )
            if stamp != last:
                print(round(row["age"], 1), stamp, row.get("order"), flush=True)
                last = stamp
            if row["mode"] != "flight":
                page.wait_for_timeout(200)
                continue
            for label, condition in [
                ("departure", True),
                ("kade", row.get("launch")),
                ("pairs", row.get("incoming")),
                ("alarm", row.get("battle")),
                ("duel", row.get("diverted")),
                ("clear", row.get("battle") and not row["foes"]),
                ("exit", row.get("open")),
            ]:
                if condition and label not in saved:
                    snap(page, args.folder, label)
                    saved.add(label)
            if row.get("open"):
                assert (
                    row["foes"] == 0
                    and len([s for s in row["lost"] if s.startswith("wing")]) == 4
                )
                assert row["inquiry"]["route"] == args.route
                if args.route == "wire":
                    assert row["inquiry"]["relay"] == (
                        "held" if row["burned"] else "hoist"
                    )
                else:
                    assert not row["inquiry"].get("delivered") and not row[
                        "inquiry"
                    ].get("relay")
                return
            if row.get("command") and not row.get("far") and not row.get("battle"):
                if not page.locator(
                    f'[data-action="{row["command"]}"]:visible'
                ).count():
                    cockpit(page, "deckpage:orders")
                cockpit(page, row["command"])
            if (
                args.bank
                and row.get("incoming")
                and not row.get("battle")
                and row["lock"]
                and row["panel"] != "Combat"
            ):
                panel(page, "console:Helm")
                page.wait_for_function("flight.consoleLean>.98")
                panel(page, "console:Combat")
                page.wait_for_function("flight.consolePage==='Combat'")
            if row.get("battle") and row["foes"]:
                if not row["host"]:
                    page.keyboard.press("n")
                if row.get("track"):
                    # Approaching a pair before the challenge keeps the same
                    # target when it fires. One F2 must start tracking it.
                    upgrade = row["helm"] == "goto" and row["lock"] == row["focus"]
                    if upgrade:
                        assert row["label"] == "Track " + row["focus"], row
                    page.keyboard.press("F2")
                    if upgrade:
                        assert page.evaluate(
                            "flight.autoMode==='track'&&flight.auto===target()?.id"
                        ), row
                        print("Tracking on first press", row["focus"], flush=True)
                if args.bank and row["host"] and not row["held"]:
                    if firing:
                        page.mouse.up()
                    panel(page, "flighthold:KeyJ", True)
                    firing = True
                elif not args.bank and row["host"] and not firing:
                    page.keyboard.down("j")
                    firing = True
            elif firing:
                if args.bank:
                    page.mouse.up()
                    panel(page, "console:close")
                else:
                    page.keyboard.up("j")
                firing = False
            for need, key in (("battery", "f"), ("repair", "g"), ("decoy", "y")):
                if row.get(need):
                    page.keyboard.press(key)
            page.wait_for_timeout(180)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--route", choices=["wire", "carry"], required=True)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument("--bank", action="store_true")
    parser.add_argument(
        "--workshop-only", action="store_true", help="Stop before launch"
    )
    parser.add_argument("--timeout", type=int, default=450)
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with preview(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader",
            ],
        )
        width, height = (844, 390) if args.phone else (1360, 765)
        page = browser.new_page(
            viewport={"width": width, "height": height}, has_touch=args.phone
        )
        page.set_default_timeout(15000)
        try:
            workshop(page, base, args)
            if not args.workshop_only:
                defend(page, args)
            assert not page.page_errors(), page.page_errors()
        except Exception:
            print(page.page_errors())
            page.screenshot(path=args.folder / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
