"""Fly a signed patrol receipt to the Pale Reach relief fleet in muted Chrome.

The regular route starts at the freight desk. --table uses the separate
canteen checkpoint for camera review. Both use normal controls and flight time.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

crossing = run_path(str(Path(__file__).with_name("crossing-flight.py")))
action, press, preview = (
    crossing["action"],
    crossing["press"],
    crossing["sunward"]["preview"],
)

STATE = """() => {
 const s=p.mission?.sunwardFlight, d=p.mission?.defense,lead=returnShip('cruiser0'),port=defenseStation();
 const near=ship=>ship?Math.round(dist(ship.pos,flight.pos)):null;
 const t=target(),o=obj();
 return {mode,step:step()?.kind,time:simTime,phase:s?.phase,air:s?.air,wait:s?.wait,queue:s?.calls,view:flightBroadcastName(),
   host:!!t?.defenseFoe&&!t.dead,marked:!!o?.defenseFoe,track:t&&canTrackContact(t)&&flight.auto!==t.id,
   ready:p.missiles&&missileReadiness(missileTarget())==='MISSILE READY',
   shield:p.bats&&p.shield<maxShield()*.38,repair:p.bots&&p.hull<maxHull()*.52,
   held:consoleHeld('KeyJ'),panel:flight.consolePage,kills:p.kills,foes:world.filter(e=>!e.dead&&e.defenseFoe).length,
   helm:flight.autoMode,lock:getE(flight.auto)?.returnRole,goal:obj()?.name,order:assignmentText(),leg:s?.squadron?.leg,
   flag:near(lead),station:near(port),line:radio?.line,hull:p.hull,health:d?.hull,battle:d?.phase,
   ships:world.filter(e=>e.returnRole&&!e.dead).map(e=>[e.returnRole,...e.pos,e.r,e.yaw,e.pitch]),
   pos:flight.pos,vel:flight.vel,mark:p.greyfinRecord,clocks:p.greyfinTrace};
}"""


def cockpit(page, key, hold=False):
    # The console rides the shaking seat, even when the ship is stopped.
    # A normal Playwright click waits forever for a stationary button.
    control = page.locator(f'[data-action="{key}"]:visible').first
    control.wait_for(timeout=4000)
    box = control.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    if not hold:
        page.mouse.up()


def review(page, base, args):
    folder = args.frames
    if args.resume:
        page.goto(base)
        page.wait_for_function("typeof startPilot==='function'")
        page.evaluate(
            "save=>localStorage.setItem(slotKey('classic'),save)",
            args.resume.read_text(),
        )
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("mode==='flight'&&step()?.kind==='stationDefense'")
    elif args.column:
        page.goto(base + "review-starts.html?start=palerelief")
        press(page, page.locator("#rehearse button[aria-current]"))
        page.wait_for_function("mode==='menu' && page==='pause'")
        press(page, page.get_by_role("button", name="Resume", exact=True))
        page.wait_for_function(
            "mode==='flight'&&flight.auto===returnShip('cruiser0').id"
        )
    elif args.table:
        page.goto(base + "review-starts.html?start=stridertable")
        press(page, page.locator("#rehearse button[aria-current]"))
        page.wait_for_function("mode==='station'")
        action(page, "captain:open")
        for _ in range(2):
            action(page, "captain:next")
        slow = page.evaluate("p.greyfinTrace.readings.indexOf('−11:00')")
        action(page, "captain:clock-" + str(slow))
        for _ in range(3):
            action(page, "captain:next")
        action(page, "captain:attach")
        action(page, "captain:next")
        action(page, "captain:duty")
        for _ in range(4):
            action(page, "captain:next")
    else:
        crossing["fly"](page, base, args)
    assert page.evaluate(
        "['cruiserRun','stationDefense'].includes(step()?.kind)&&p.greyfinTrace.signed&&p.greyfinRecord==='scan'"
    )

    def checkpoint(label):
        value = page.evaluate("localStorage.getItem(slotKey('classic'))")
        (folder / (label + ".json")).write_text(value)

    checkpoint("cruiser")
    credits, kills = page.evaluate("[p.credits,p.kills]")
    if not args.column and not args.resume:
        action(page, "launch")
        page.wait_for_function("mode==='flight'", timeout=90000)
        page.keyboard.press("n")
        page.keyboard.press("F4")
    start = page.evaluate("simTime")
    seen = set()
    firing = False
    dock = False
    last = -5
    prev = None
    with (folder / "relief.jsonl").open("w") as out:
        while True:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=out, flush=True)
            stamp = [
                row.get(k) for k in ("phase", "air", "helm", "leg", "step", "foes")
            ]
            t = row["time"] - start
            if prev != stamp:
                print(
                    round(t),
                    stamp,
                    row["flag"],
                    row["station"],
                    row["order"],
                    flush=True,
                )
                prev = stamp
            assert row["mode"] in ("flight", "approach", "station") and t < 680, row
            label = row.get("air")
            if label == "recall" and row["wait"] < 4.5:
                label = "beam" if row["wait"] > 1.2 else "turn"
            if row.get("phase") == "relief" and not label:
                label = "wing-" + str(row["leg"])
            if row.get("step") == "stationDefense" and "entry" not in seen:
                label = "entry"
            if row["mode"] != "flight":
                label = row["mode"]
            if label and label not in seen:
                seen.add(label)
                page.screenshot(path=folder / (label + ".jpg"), quality=94)
                if label in ("recall", "mayday", "status", "entry"):
                    checkpoint(label)
            if row["mode"] == "station" or label == "entry" and args.entry:
                break
            if row.get("step") == "stationDefense" and row.get("battle") == "battle":
                if not row["host"]:
                    page.keyboard.press("n" if row["marked"] else "r")
                    row = page.evaluate(STATE)
                if row["host"]:
                    if row["track"]:
                        page.keyboard.press("F2")
                    if row.get("panel") != "Combat":
                        cockpit(page, "console:Helm")
                        page.wait_for_function("flight.consoleLean>.98")
                        cockpit(page, "console:Combat")
                        page.wait_for_function("flight.consolePage==='Combat'")
                    if not row["held"]:
                        if firing:
                            page.mouse.up()
                        cockpit(page, "flighthold:KeyJ", True)
                        firing = True
                    if row["ready"] and t - last > 1.4:
                        page.keyboard.press("q")
                        last = t
                if row["shield"]:
                    page.keyboard.press("f")
                if row["repair"]:
                    page.keyboard.press("g")
            elif row.get("step") == "standDown" and not dock:
                if firing:
                    page.mouse.up()
                if row.get("panel"):
                    cockpit(page, "console:close")
                page.keyboard.press("n")
                page.keyboard.press("F3")
                dock = True
            page.wait_for_timeout(180)
    assert row["mark"] == "scan" and row["clocks"]["signed"]
    if not args.entry:
        expected = {"entry", "gate"}
        if not args.column and not args.resume:
            expected.update(["wardOpen", "recall", "mayday", "divert"])
        assert expected <= seen, seen
        page.wait_for_function("atPaleWatch()&&!p.mission")
        checkpoint("watch")
        saved = json.loads((folder / "watch.json").read_text())
        assert (
            saved["credits"] - credits
            == saved["paleWatch"]["balance"] + (saved["kills"] - kills) * 90
        )
        action(page, "dock:paleWatch")
        page.screenshot(path=folder / "register.jpg", quality=94)
        action(page, "palecopy:yard")
        page.wait_for_function("p.paleWatch.copy==='yard'")
        page.screenshot(path=folder / "yard-copy.jpg", quality=94)
    print("Captured", sorted(seen), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--canvas", action="store_true")
    route = parser.add_mutually_exclusive_group()
    route.add_argument("--table", action="store_true")
    route.add_argument(
        "--resume", type=Path, help="Cold-load a previously recorded entry.json"
    )
    route.add_argument(
        "--column", action="store_true", help="Start in the inbound formation"
    )
    parser.add_argument(
        "--entry", action="store_true", help="Finish at the first attack"
    )
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    with preview(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            headless=True,
            args=[
                "--mute-audio",
                "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader",
            ],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        try:
            review(page, base, args)
            assert not errors, errors
        except Exception:
            print(errors, flush=True)
            page.screenshot(path=args.frames / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
