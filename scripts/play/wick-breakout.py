"""Fly from the Wick Sound table to the Greyhaven crossing in muted Chrome.

uv run --with playwright python scripts/play/wick-breakout.py SITE depart.json OUT --reload
Use a fresh folder. --phone uses the landscape Canvas combat controls.
Desktop alternates left and right thrusters and retrieves dropped supplies.
--until-voll stops as soon as Voll gives the course to Greyhaven.
Reload checks use pagehide and Continue. JSON beside each frame is the last
autosave, while flight.jsonl records the live state. No simulation overrides.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("university-yards.py")))
action, cockpit, snap = (kit[k] for k in ("action", "cockpit", "snap"))

STATE = (
    """()=>{
 const s=p.mission?.expeditionState,run=s?.margravineRun||s?.wickAssault||s?.wickReturn;
 const q=quillFlightGuide(),senet=expeditionShip('senet');
 return {...("""
    + kit["STATE"]
    + """)(),heard:run?.heard,calls:run?.calls,
   attack:wickBreakupCameraActive(),broken:!!p.wickDestroyed,
   close:vollHailCameraActive(),chase:margravineChaseActive(),broadside:vollCameraActive(),
   fuse:run?.fuseAt==null?null:s.age-run.fuseAt,
   manual:s?.pass?.manual,interrupted:!!s?.pass?.interruption,resumeAt:s?.pass?.resumeAt,
   lastHit:flight.lastHit,position:flight.pos,
   repairDrops:world.some(e=>!e.dead&&e.repairSupply&&inTractorRange(e)),
   cueIndex:run?.cue,title:q?.title,hint:q?.hint,senet:senet&&dist(senet.pos,flight.pos),
   held:consoleHeld('KeyJ'),panel:flight.consolePage,lean:flight.consoleLean};
}"""
)


def fly(page, args):
    seen = set()
    pilot = json.loads(args.save.read_text())
    assert pilot["mission"]["wickPrint"] and pilot["senetPanels"] == "aboard"
    touch = page.context.new_cdp_session(page) if args.phone else None
    firing = False
    strafe = None
    collected = -10

    def mark(label):
        if label not in seen:
            seen.add(label)
            saved = snap(page, args.folder, label)
            if label.startswith("resumed-") or label in ("defectors-guide", "homeward"):
                assert saved["mission"]["wickPrint"] and saved["wickDestroyed"]
                assert saved["senetPanels"] == "aboard"
                for k in ("docketCustody", "havenStone", "vossQuestion"):
                    assert saved.get(k) == pilot.get(k), (k, label)

    def release():
        nonlocal firing
        if not firing:
            return
        if touch:
            touch.send(
                "Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}
            )
        else:
            page.keyboard.up("j")
        firing = False

    def combat(key, button):
        if touch:
            release()
            cockpit(page, "flightcmd:" + button)
        else:
            page.keyboard.press(key)

    def fire(r):
        nonlocal firing
        if touch:
            if r["held"]:
                return
            release()
            button = page.locator('[data-action="flighthold:KeyJ"]:visible').first
            box = button.bounding_box()
            if box:
                touch.send(
                    "Input.dispatchTouchEvent",
                    {
                        "type": "touchStart",
                        "touchPoints": [
                            {
                                "x": box["x"] + box["width"] / 2,
                                "y": box["y"] + box["height"] / 2,
                                "id": 1,
                            }
                        ],
                    },
                )
                firing = True
        elif r["sight"]:
            page.mouse.move(*r["sight"])
            if not firing:
                page.keyboard.down("j")
                firing = True

    if page.evaluate("mode==='station'"):
        assert page.evaluate("atWickDeck()")
        mark("pad")
        if args.phone:
            page.locator('[data-action="launch"]').first.tap()
        else:
            action(page, "launch")
        page.wait_for_function("mode==='flight'", timeout=60000)
    mark("launch")
    deadline = monotonic() + args.timeout
    last = None
    with (args.folder / "flight.jsonl").open("w") as log:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=log, flush=True)
            assert monotonic() < deadline and r["mode"] != "dead", r
            assert not page.page_errors(), page.page_errors()
            leg, phase, age = r["leg"], r["phase"], r["age"]
            key = (
                r["mode"],
                leg,
                phase,
                r["lock"],
                r["label"],
                r["line"],
                len(r["foes"]),
                r["panel"],
            )
            if last != key:
                print(round(r["time"], 1), key, r["hull"], flush=True)
                last = key
            if r["sequence"] or r["gate"] or r["mode"] != "flight":
                mark((leg or "flight") + "-" + (r["sequence"] or "jump"))
            elif r["attack"]:
                for t in (1.5, 5, 9, 10.1):
                    if age >= t:
                        mark("fuse-" + str(t))
            elif r["foes"] and (
                phase == "battle" or leg == "breakout" and phase == "start"
            ):
                mark(leg + "-fight-" + str(len(r["foes"])))
                if not touch:
                    # Circle the flight lead under Track. Recover repair canisters
                    # on the way past when the previous fighter dropped them.
                    side = "a" if int(age / 3) % 2 else "d"
                    if side != strafe:
                        if strafe:
                            page.keyboard.up(strafe)
                        page.keyboard.down(side)
                        strafe = side
                    if r["repairDrops"] and r["time"] - collected > 2:
                        page.keyboard.press("b")
                        collected = r["time"]
                if touch and not r["panel"]:
                    cockpit(page, "console:Helm")
                elif touch and r["panel"] != "Combat":
                    if r["lean"] > 0.95:
                        cockpit(page, "console:Combat")
                elif r["battery"]:
                    combat("f", "KeyF")
                elif r["repair"]:
                    combat("g", "KeyG")
                elif r["decoy"]:
                    combat("y", "KeyY")
                elif not r["host"]:
                    combat("r", "KeyR")
                elif r["track"]:
                    combat("F2", "track")
                else:
                    fire(r)
                    if r["ready"] and r["range"] < 850:
                        combat("q", "KeyQ")
            else:
                release()
                if strafe:
                    page.keyboard.up(strafe)
                    strafe = None
                if r["panel"]:
                    cockpit(page, "console:close")
                if leg == "homeward":
                    mark("homeward")
                    return
                mark(leg + "-" + phase)
                if args.until_voll and leg == "defectors" and phase == "guide":
                    return
                if r["chase"]:
                    mark("chase")
                if r["close"] and phase == "hail" and age > 16:
                    mark("voll-close")
                if r["broadside"]:
                    mark("broadside")
                    if r["resumeAt"] is not None:
                        mark("broadside-resumed")
                if phase == "attack" and r["fuse"] is not None:
                    for t in (1, 7, 15, 20):
                        if r["fuse"] >= t:
                            mark("rupture-" + str(t))
                if r.get("cue") in (
                    "wickStatus",
                    "wickFirst",
                    "wickLead",
                    "vollContact",
                    "defect",
                    "vollWitness",
                    "vollFix",
                    "ambush",
                    "margravineEngage",
                    "margravineAlarm",
                    "margravineMayday",
                    "margravineAbandon",
                    "exit",
                ):
                    mark(r["cue"])
                if args.reload and (phase == "clear" or phase == "hail" and age >= 6):
                    label = "resumed-" + phase
                    if label not in seen:
                        page.reload()
                        action(page, "campaigns")
                        action(page, "slot:classic")
                        page.wait_for_function("mode==='flight'")
                        resumed = page.evaluate(STATE)
                        assert (
                            resumed["leg"] == leg
                            and resumed["phase"] == phase
                            and resumed["broken"]
                        ), resumed
                        mark(label)
                        continue
                if r["action"]:
                    if not page.locator(
                        f'[data-action="{r["action"]}"]:visible'
                    ).count():
                        cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(300)
                    if args.phone and leg in ("breakout", "defectors"):
                        orders = page.locator(".deck-terminal.port .deck-scroll")
                        assert orders.evaluate(
                            "s=>s.scrollHeight<=s.clientHeight+1 && s.scrollWidth<=s.clientWidth+1"
                        ), (leg, phase)
                    mark(leg + "-" + phase + "-orders")
                    cockpit(page, r["action"])
            page.wait_for_timeout(110 if r["foes"] else 270)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=1100)
    parser.add_argument("--reload", action="store_true")
    parser.add_argument("--until-voll", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.phone else "--enable-unsafe-swiftshader",
            ],
        )
        w, h = (844, 390) if args.phone else (1360, 765)
        page = browser.new_page(
            viewport={"width": w, "height": h}, has_touch=args.phone
        )
        page.set_default_timeout(15000)
        try:
            kit["restore"](page, base, args.save)
            assert page.evaluate("!!renderer.gl") != args.phone
            fly(page, args)
        except Exception:
            print(page.page_errors())
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
