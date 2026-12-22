"""Fly a saved Wayfarer pilot through the ice and warrant ships using the game controls.

Run with SITE SAVE FOLDER. Use --canvas and --size 844x390 to exercise a phone viewport.
"""

import argparse
import json
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread
from time import monotonic

from playwright.sync_api import sync_playwright

cordon = run_path(str(Path(__file__).with_name("hearth-cordon.py")))
action, cockpit = cordon["action"], cordon["cockpit"]
handoff = run_path(str(Path(__file__).with_name("handoff-frames.py")))

STATE = """()=>{
 const s=p.mission?.outlaw, u=s?.ice, k=outlawShip('kade'), c=wayfarerHelmControl();
 const range=e=>e&&Math.round(dist(flight.pos,e.pos));
 return {time:simTime,age:s?.age,mode,system:p.system,leg:s?.leg,stage:p.mission?.step,
   met:u?.met,sent:u?.sent,hail:u?.hail,battle:u?.battle,heard:u?.heard,joined:u?.joined,departure:u?.departure,
   mine:step()?.refugeRoom==='lantern',berth:u?.berthOpen,reply:u?.replyAt,signal:u?.signalAt,
   host:!!target()?.outlawFoe,focus:target()?.name,track:target()&&canTrackContact(target())&&flight.auto!==target().id,
   ready:p.missiles&&missileReadiness(missileTarget())==='MISSILE READY',lost:s?.lost,
   foes:world.filter(e=>!e.dead&&e.icePilot&&e.outlawFoe).length,pos:flight.pos,look:renderer.cam?.basis[2],
   field:renderer.cam?.fov,rockCount:world.filter(e=>e.wayfarerTail).length,ice:renderer.fog?.barrier,rocks:world.filter(e=>e.ice&&dist(flight.pos,e.pos)<2000).length,
   pursuit:s?.pursuit,atGate:u?.atGate,cleared:u?.cleared,waiting:u?.waiting,
   kade:range(k),kadeHp:k?.health,goal:obj()?.name,gap:range(obj()),auto:getE(flight.auto)?.name,
   key:c?.action,label:c?.label,view:flightBroadcastName(),order:assignmentText(),line:radio?.line,
   helm:flight.autoMode,throttle:flight.throttle,sequence:!!flight.sequence,warp:!!warp,transit:!!transit,
   hull:p.hull,shield:p.shield,bots:p.bots,bats:p.bats,gl:!!renderer.gl,
   battery:p.bats&&p.shield<maxShield()*.38,repair:p.bots&&p.hull<maxHull()*.58,
   decoy:p.cm&&bolts.some(e=>e.who==='enemy'&&e.track&&!e.victim&&!e.decoy&&dist(e.pos,flight.pos)<450)};
}"""


def fly(page, base, args):
    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    pilot = json.loads(args.save.read_text())
    pilot = pilot.get("pilot", pilot)
    page.evaluate(
        "p=>localStorage.setItem(slotKey('classic'),JSON.stringify(p))", pilot
    )
    action(page, "campaigns")
    action(page, "slot:classic")
    saved = set()

    def snap(label):
        if label in saved:
            return
        saved.add(label)
        page.screenshot(path=args.folder / (label + ".jpg"), quality=91)
        data = page.evaluate("localStorage.getItem(slotKey('classic'))")
        (args.folder / (label + ".json")).write_text(data)

    page.wait_for_function("mode==='flight'&&renderer.cam&&!!p.mission.outlaw.ice")
    until = monotonic() + args.timeout
    firing = False
    last = -3
    old = None
    with (args.folder / "flight.jsonl").open("w") as stream:
        while True:
            if page.evaluate("mode==='station'"):
                snap("arrival")
                assert not args.flash or page.evaluate("!!p.lanternAcknowledged")
                assert page.evaluate("p.port==='Mactan Base'")
                break
            assert not page.page_errors(), page.page_errors()
            row = page.evaluate(STATE)
            print(json.dumps(row), file=stream, flush=True)
            stamp = tuple(
                row.get(k)
                for k in (
                    "mode",
                    "stage",
                    "sent",
                    "hail",
                    "battle",
                    "joined",
                    "foes",
                    "departure",
                    "label",
                    "waiting",
                    "berth",
                )
            )
            if stamp != old:
                print(
                    round(row["time"], 2),
                    stamp,
                    row.get("focus"),
                    round(row["hull"]),
                    row.get("kade"),
                    flush=True,
                )
                old = stamp
            assert monotonic() < until and row["mode"] != "dead", row
            snap("entry")
            if row["mode"] != "flight" or row.get("sequence"):
                snap("approach")
                page.wait_for_timeout(230)
                continue
            for flag in [
                "sent",
                "hail",
                "battle",
                "joined",
                "departure",
                "mine",
                "waiting",
                "berth",
            ]:
                if row["mine"] and flag in {
                    "sent",
                    "hail",
                    "battle",
                    "joined",
                    "departure",
                }:
                    continue
                if row.get(flag):
                    snap(flag)
            if args.survey and row.get("hail"):
                return
            if row["mine"] and row.get("gap"):
                for mark in (6400, 2800, 1150, 520):
                    if mark * 0.72 < row["gap"] < mark:
                        snap("inbound-" + str(mark))
            if row.get("signal") is not None:
                snap("lamp")
                if args.flash and row.get("reply") is None:
                    cockpit(page, "sensorcmd:BracketRight")
                if row.get("reply") is not None:
                    snap("reply")
            if not row.get("hail") and row.get("age", 0) > 6:
                snap("trail")
            if row.get("sent") and not row.get("hail") and row["age"] > 12:
                snap("margin")
            if row.get("battle") and not row.get("departure") and not row.get("mine"):
                if not row["host"]:
                    page.keyboard.press("n")
                elif row["track"]:
                    page.keyboard.press("F2")
                elif not firing:
                    page.keyboard.down("j")
                    firing = True
                if row["ready"] and row["time"] - last > 1.4:
                    page.keyboard.press("q")
                    last = row["time"]
                if row["foes"] < 8:
                    snap("salvo")
            else:
                if firing:
                    page.keyboard.up("j")
                    firing = False
                if row.get("key"):
                    selector = '[data-action="' + row["key"] + '"]:visible'
                    if not page.locator(selector).count():
                        cockpit(page, "deckpage:orders")
                    cockpit(page, row["key"])
            for need, key in (("battery", "f"), ("repair", "g"), ("decoy", "y")):
                if row.get(need):
                    page.keyboard.press(key)
            page.wait_for_timeout(170)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--size", default="1280x720")
    parser.add_argument(
        "--survey", action="store_true", help="Stop when the hunters hail"
    )
    parser.add_argument(
        "--flash",
        action="store_true",
        help="Reply to the lookout from the target display",
    )
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument("--timeout", type=int, default=400)
    args = parser.parse_args()
    assert (args.site / "src/rook-meridian.js").is_file()
    args.folder.mkdir(parents=True)
    handler = partial(handoff["Quiet"], directory=args.site)
    with (
        handoff["PreviewServer"](("127.0.0.1", 0), handler) as server,
        sync_playwright() as pw,
    ):
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader",
            ],
        )
        width, height = map(int, args.size.split("x"))
        page = browser.new_page(
            viewport={"width": width, "height": height}, has_touch=height <= 520
        )
        errors = []

        def fail(error):
            errors.append(error.stack)
            print(error.stack, flush=True)

        page.on("pageerror", fail)
        try:
            fly(page, f"http://127.0.0.1:{server.server_port}/", args)
            assert not errors, errors
        except Exception:
            print(errors)
            page.screenshot(path=args.folder / "failure.jpg")
            raise
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
