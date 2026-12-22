"""Fly Hollis's route to Bellwether and guard the pressure doors in muted Chrome.

uv run --with playwright python scripts/play/bell-mine.py SITE route.json OUT
Use an earned Wager chart or an in-flight save. Add --phone for touch Canvas.
Use --print at the mine to describe Senet's print and save the convoy departure.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
action, cockpit, snap = (kit[k] for k in ("action", "cockpit", "snap"))

STATE = """()=>{
 const s=p.mission.bellFlight,t=target(),goal=obj();
 const c=bellMineControl(step())||bellConvoyGuide()?.control;
 const near=e=>e&&Math.round(dist(flight.pos,e.pos));
 return {mode,time:simTime,step:p.mission.step,port:p.port,room:step()?.bellRoom,
  phase:s?.phase,section:s?.section,heard:s?.heard,call:s?.onAir,ready:s?.weaponsFree,
  goal:goal?.name,action:c?.action,gap:near(goal),focus:t?.name,range:near(t),
  auto:flight.autoMode,lock:getE(flight.auto)?.name,locked:t&&flight.auto===t.id&&flight.autoMode==='track',
  host:t?.bellFoe&&isHostile(t),track:t?.bellFoe&&canTrackContact(t),hp:t?.health,
  mine:bellPort()?.health,foes:bellFoes().length,lost:s?.lost,order:assignmentText(),
  hull:p.hull,shield:p.shield,energy:flight.energy,repair:p.bots&&p.hull<maxHull()*.62,
  battery:p.bats&&p.shield<maxShield()*.37,sequence:flight.sequence?.kind,lane:!!transit,
  panel:flight.consolePage,lean:flight.consoleLean,held:consoleHeld('KeyJ')};
}"""


def fly(page, args):
    seen = set()

    def mark(label):
        if label not in seen:
            seen.add(label)
            snap(page, args.folder, label)

    touch = page.context.new_cdp_session(page) if args.phone else None
    firing = False

    def release():
        nonlocal firing
        if firing:
            if touch:
                touch.send(
                    "Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}
                )
            else:
                page.mouse.up()
            firing = False

    def fire():
        nonlocal firing
        release()
        button = page.locator('[data-action="flighthold:KeyJ"]:visible').first
        box = button.bounding_box()
        if not box:
            return
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        if touch:
            touch.send(
                "Input.dispatchTouchEvent",
                {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "id": 1}]},
            )
        else:
            page.mouse.move(x, y)
            page.mouse.down()
        firing = True

    deadline = monotonic() + args.timeout
    with (args.folder / "flight.jsonl").open("w") as trace:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=trace, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < deadline and r["mode"] != "dead", r
            if r["mode"] == "station":
                assert r["port"] == "Bellwether Mine" and r["room"] == "mine"
                mark("apron")
                return
            phase = r.get("phase", "arrival")
            if r.get("sequence") or r["lane"] or r["mode"] != "flight":
                mark(r.get("sequence") or "lane")
                page.wait_for_timeout(220)
                continue
            if r.get("room") == "mine":
                mark("clear")
            elif r.get("call"):
                mark("hail-" + r["call"])
            if phase == "battle" and r.get("ready") and r["foes"] and r.get("host"):
                if not r["panel"]:
                    cockpit(page, "console:Helm")
                elif r["lean"] > 0.95 and r["panel"] != "Combat":
                    cockpit(page, "console:Combat")
                elif r["panel"] == "Combat":
                    cmd = next((k for k, v in [
                        ("KeyF", r["battery"]), ("KeyG", r["repair"]),
                        ("track", r["track"] and not r["locked"])
                    ] if v), None)
                    if cmd:
                        release()
                        cockpit(page, "flightcmd:" + cmd)
                    elif not r["held"]:
                        fire()
                    else:
                        mark("hostiles-" + str(r["foes"]))
                page.wait_for_timeout(125)
                continue
            release()
            if r["panel"]:
                cockpit(page, "console:close")
                page.wait_for_timeout(250)
                continue
            key = r.get("action")
            if key:
                if not page.locator(f'[data-action="{key}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(220)
                mark("orders-" + key.split("/")[0].split(":")[1])
                if page.evaluate(STATE).get("action") == key:
                    cockpit(page, key)
            else:
                mark(phase + "-" + str(r.get("section", 0)))
            page.wait_for_timeout(190)


def meet(page, args):
    for _ in range(16):
        cue = page.evaluate("bellRoom()&&bellLines('mine')[p.mission.bellLine||0]")
        if not cue:
            break
        if page.evaluate("lastPortTab!=='bell'"):
            action(page, "dock:bell")
        page.wait_for_timeout(520)
        snap(page, args.folder, "quill-" + cue)
        action(page, "bell:print" if cue == "stop" else "bell:next")
    page.wait_for_timeout(1000)
    assert page.evaluate("p.quillAgreed&&p.quillProof==='print'&&bellLeg()==='convoy'")
    assert page.evaluate("document.body.innerText.includes(bellWatchReport())")
    snap(page, args.folder, "convoy")
    action(page, "service")
    page.wait_for_timeout(820)
    assert page.locator("[data-service-inspection]").count()
    snap(page, args.folder, "service")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=720)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--print", action="store_true", dest="show_print")
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["oreApproach"] in ("survey", "outer")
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
        page.on("pageerror", lambda err: print(err.stack, flush=True))
        try:
            kit["restore"](page, base, args.save)
            assert page.evaluate("!!renderer.gl") != args.phone
            if pilot.get("port") == "Battleship Wager":
                snap(page, args.folder, "chart")
                action(page, "launch")
                page.wait_for_function("!p.port")
            fly(page, args)
            if args.show_print:
                meet(page, args)
            assert page.evaluate("p.oreApproach") == pilot["oreApproach"]
            assert not page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
