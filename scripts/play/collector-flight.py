"""Fly from Beckford or a saved siege checkpoint through to Wayfarer.

Run with SITE SAVE FOLDER after node scripts/build.mjs --output SITE.
Use --ward to transfer all three crews before launch. Muted Chrome runs
the game's normal clocks, checkpoints, voice, physics and damage.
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
 const s=p.mission?.outlaw, u=s?.collector, k=outlawShip('kade'), c=wayfarerHelmControl();
 const range=e=>e&&Math.round(dist(flight.pos,e.pos));
 return {time:simTime,age:s?.age,mode,system:p.system,leg:s?.leg,stage:p.mission?.step,
   attack:u?.attack,heard:u?.heard,hit:u?.hits,broken:p.beckfordDestroyed,open:s?.open,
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

    def lab(key):
        action(page, "beckford:" + key)
        page.wait_for_timeout(150)

    if pilot.get("port"):
        page.wait_for_function("mode==='station'&&atBeckford()")
        if args.ward:
            assert page.evaluate("wardMask()===7&&!p.wardLaunch")
            for key in (
                "phone",
                "advance",
                "advance",
                "quiet",
                "advance",
                "level",
                "advance",
                "warm",
                "advance",
                "advance",
                "advance",
                "advance",
            ):
                lab(key)
            assert page.evaluate("p.wardLaunch.sent&&!p.mission.wardOpen")
        for _ in range(page.evaluate("beckfordLines().length")):
            if page.evaluate("(p.mission.labLine||0)>=beckfordLines().length-1"):
                break
            lab("next")
        else:
            raise AssertionError("The lab briefing did not reach the launch decision")
        snap("collar")
        lab("next")
    else:
        page.wait_for_function("mode==='flight'&&p.mission.outlaw.leg==='siege'")
        snap("resume")
    until = monotonic() + args.timeout
    held = set()
    previous = None
    with (args.folder / "flight.jsonl").open("w") as stream:
        while True:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=stream, flush=True)
            stamp = tuple(
                row.get(k)
                for k in (
                    "mode",
                    "leg",
                    "attack",
                    "hit",
                    "broken",
                    "open",
                    "auto",
                    "label",
                    "view",
                    "waiting",
                    "cleared",
                )
            )
            if stamp != previous:
                print(
                    round(row["time"], 1),
                    stamp,
                    row.get("kade"),
                    round(row["hull"]),
                    flush=True,
                )
                previous = stamp
            assert monotonic() < until and row["mode"] not in ("menu", "dead"), row
            if (
                row["system"] == "Magellan"
                and row["mode"] == "flight"
                and not row["warp"]
                and not row["sequence"]
            ):
                assert row["leg"] == "hunters"
                snap("wayfarer")
                break
            if row["mode"] != "flight" or row["sequence"] or row["warp"]:
                page.wait_for_timeout(180)
                continue
            for field in ("attack", "broken", "open", "pursuit", "waiting", "cleared"):
                if row.get(field):
                    snap(field)
            if row.get("hit"):
                snap("strike")
            if row.get("view"):
                if row.get("hit"):
                    snap("breach")
                elif row["age"] < 1:
                    snap("broadcast")
                elif row["age"] > 18:
                    snap("inspection")
                elif row["age"] > 5:
                    snap("patrol")
            else:
                for need, key in (("battery", "f"), ("repair", "g"), ("decoy", "y")):
                    if row.get(need):
                        page.keyboard.press(key)
                if row.get("key"):
                    selector = '[data-action="' + row["key"] + '"]:visible'
                    if not page.locator(selector).count():
                        cockpit(page, "deckpage:orders")
                    cockpit(page, row["key"])
            wanted = set()
            if (
                row.get("attack")
                and not row.get("open")
                and not row.get("view")
                and not args.still
            ):
                wanted = {
                    "d" if int(row["time"] / 3) % 2 else "a",
                    "i" if int(row["time"] / 2) % 2 else "k",
                }
                # Shed any residual forward throttle before approaching the
                # escort limit, while strafing both axes.
                if (
                    not args.coast
                    and (row.get("kade") or 0) > 1300
                    and row["throttle"] > 0
                ):
                    wanted.add("s")
            for key in held - wanted:
                page.keyboard.up(key)
            for key in wanted - held:
                page.keyboard.down(key)
            held = wanted
            page.wait_for_timeout(180)
    page.reload()
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function(
        "mode==='flight'&&p.system==='Magellan'&&p.mission.outlaw.leg==='hunters'"
    )
    assert page.evaluate("p.havenStone.evidence") == pilot["havenStone"]["evidence"]
    assert page.evaluate("!!p.wardLaunch?.sent") == (
        args.ward or bool((pilot.get("wardLaunch") or {}).get("sent"))
    )
    snap("continued")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--size", default="1280x720")
    parser.add_argument("--ward", action="store_true")
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument(
        "--coast", action="store_true", help="Use the game’s release throttle without braking"
    )
    parser.add_argument("--still", action="store_true", help="Skip manual strafing")
    parser.add_argument("--timeout", type=int, default=400)
    args = parser.parse_args()
    assert (args.site / "src/rook-meridian.js").is_file()
    args.folder.mkdir(parents=True)
    handler = partial(handoff["Quiet"], directory=args.site)
    with handoff["PreviewServer"](
        ("127.0.0.1", 0), handler
    ) as server, sync_playwright() as pw:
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
        page.on("pageerror", lambda error: errors.append(str(error)))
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
