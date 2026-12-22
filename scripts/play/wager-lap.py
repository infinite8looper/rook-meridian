"""Fly an earned Wager start and collect Hollis's chart in muted Chrome.

uv run --with playwright python scripts/play/wager-lap.py SITE grid.json OUT
Use --phone for touch Canvas and --outer for the five-ring ore lane. Use
a fresh folder. Resume a finish or a landing-deck save to check just the visit.
Gate images and their latest autosaves accompany the live flight.jsonl log.
Run one renderer at a time. A host scheduling delay during a turn can miss
a gate. A loss or foul keeps the attempt and fails without editing the pilot.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
action, cockpit, snap = (kit[k] for k in ("action", "cockpit", "snap"))

# Translate wager-pilot.mjs's flyRing into physical pointer positions. Read
# the ship's drift in its current frame, look ahead before the timing plane
# and invert the helm's input curve. No simulation or input state writes.
STATE = """()=>{
 const f=flight,s=p.mission?.wagerRace,g=obj(),leg=wagerControl();
 const near=e=>e&&Math.round(dist(e.pos,f.pos));
 const active=s?.phase==='lap',follow=active&&s.passed+1<wagerGateCount&&near(g)<f.speed*.58&&wagerGate(s.passed+1);
 // Hollis cuts from port to starboard after the flag. Leave him the
 // center of the opening straight and hold a high line when abreast.
 const alongside=active&&near(wagerRival())<120;
 const index=active&&s.passed+(follow?1:0);
 const to=active&&V.sub(V.add((follow||g).pos,[0,index===0?15:index===1?42:alongside?24:0,0]),f.pos);
 const [x,y,z]=active?f.direction.map(v=>V.dot(to,v)):[0,0,0];
 const [vx,vy]=active?f.direction.map(v=>V.dot(f.vel,v)):[0,0];
 const lag=active?Math.min(.56,V.len(to)/Math.max(1,f.speed)*.68):0;
 const yaw=Math.atan2(x-vx*lag,Math.max(35,z)),pitch=Math.atan2(y-vy*lag,Math.max(35,z));
 const axis=a=>Math.sign(a)*Math.min(.95,.055+.945*Math.pow(Math.abs(a)*(f.cruise?3.9:2),1/1.2));
 return {time:simTime,mode,tab:page,port:p.port,hull:p.hull,shield:p.shield,phase:s?.phase,clock:s?.time,
   passed:s?.passed,rival:s?.rivalPassed,miss:s?.missed,finish:s?.finish,rivalFinish:s?.rivalFinish,loss:s?.failure,
   action:leg?.action,goal:g?.name,gap:near(g),target:target()?.name,speed:f.speed,cruise:f.cruise,
   charge:f.charge,mouse:f.mouseFlight,steering:mouse.steer,thruster:f.thruster,boost:pilotHeld('Tab'),
   throttle:f.throttle,panel:f.consolePage,lean:f.consoleLean,disabled:p.cruiseDisabled,
   mx:mouse.x,my:mouse.y,x:axis(yaw),y:-axis(pitch/.85),aim:!!follow,position:f.pos,radio:radio?.line,
   camera:flightBroadcastName(),cleared:s?.payout?.clear,queued:f.berthQueued,locked:getE(f.auto)?.name,
   heard:s?.payout?.heard,view:lastPortTab,room:step()?.wagerRoom,stage:step()?.kind,track:p.mission?.wagerTrack};
}"""


def restore(page, base, save):
    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate("s=>localStorage.setItem(slotKey('classic'),s)", save.read_text())
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function(
        "page==='wagerStart'||mode==='flight'||mode==='station'||mode==='approach'"
    )


def race(page, args):
    width, height = page.viewport_size["width"], page.viewport_size["height"]
    seen = set()

    def mark(label):
        if label not in seen:
            seen.add(label)
            snap(page, args.folder, label)

    touch = page.context.new_cdp_session(page) if args.phone else None
    dragging = False
    boosting = False
    extra = []

    def point(selector):
        box = page.locator(selector).first.bounding_box(timeout=1500)
        return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    def move(x, y):
        nonlocal dragging
        px, py = width * (1 + x) / 2, height * (1 + y) / 2
        if touch:
            if not dragging:
                touch.send(
                    "Input.dispatchTouchEvent",
                    {
                        "type": "touchStart",
                        "touchPoints": [{"x": width / 2, "y": height * 0.18, "id": 1}]
                        + extra,
                    },
                )
                dragging = True
            touch.send(
                "Input.dispatchTouchEvent",
                {
                    "type": "touchMove",
                    "touchPoints": [{"x": px, "y": py, "id": 1}] + extra,
                },
            )
        else:
            page.mouse.move(px, py)

    def release():
        nonlocal dragging, boosting
        if dragging or extra:
            touch.send(
                "Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}
            )
            dragging = False
            extra.clear()
        if boosting:
            page.keyboard.up("Tab")
            page.keyboard.up("w")
            boosting = False

    if page.evaluate("page==='wagerStart'"):
        mark("grid")
        action(page, "wager:start")
        page.wait_for_function("mode==='flight'")
        if touch:
            page.wait_for_function("!!ui.deck&&!!wagerControl()")
            cockpit(page, page.evaluate("wagerControl().action"))
            assert page.evaluate("flight.throttle===1&&(flight.charge>0||flight.cruise)")
        else:
            move(0, 0)
            if not page.evaluate("flight.mouseFlight"):
                page.keyboard.press("Space")
            page.keyboard.down("w")
            page.keyboard.down("Tab")
            boosting = True
    deadline = monotonic() + args.timeout
    with (args.folder / "flight.jsonl").open("w") as out:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=out, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert r["mode"] != "dead" and monotonic() < deadline, r
            if r["mode"] == "station":
                mark("landing")
                return
            if r["mode"] == "approach":
                mark("approach")
                page.wait_for_timeout(250)
                continue
            if r["phase"] == "lap":
                if r["cruise"] and (boosting or extra):
                    release()
                if r["cruise"] and r["panel"]:
                    release()
                    cockpit(page, "console:close")
                if not touch and not r["cruise"] and not boosting:
                    page.keyboard.down("w")
                    page.keyboard.down("Tab")
                    boosting = True
                if touch and not r["cruise"]:
                    # Set throttle before Cruise. A touch on the slider once
                    # charging has begun cancels that charge. Keep flying
                    # under boost if the range ships interrupt cruise later.
                    if not r["panel"]:
                        release()
                        cockpit(page, "console:Helm")
                    elif r["lean"] > 0.95 and r["throttle"] < 0.95:
                        release()
                        box = page.locator(
                            "[data-helm-throttle]:visible"
                        ).first.bounding_box()
                        page.touchscreen.tap(
                            box["x"] + box["width"] - 4, box["y"] + box["height"] / 2
                        )
                        mark("throttle")
                    elif r["lean"] > 0.95 and r["action"] and not r["charge"]:
                        release()
                        cockpit(page, "flightcmd:KeyC")
                    elif r["lean"] > 0.95 and not extra:
                        release()
                        bx, by = point('[data-action="flighthold:Tab"]:visible')
                        extra.append({"x": bx, "y": by, "id": 2})
                elif not touch and r["action"] and not (r["charge"] or r["cruise"]):
                    page.keyboard.press("c")
                move(r["x"], r["y"])
                if r["gap"] < 410:
                    mark(f"gate-{r['passed'] + 1:02d}")
                assert r["miss"] != r["passed"], r
                page.wait_for_timeout(23)
                continue
            release()
            if r["panel"]:
                cockpit(page, "console:close")
                page.wait_for_timeout(200)
                continue
            if r["mouse"] and not touch:
                move(0, 0)
                page.keyboard.press("Space")
            assert r["phase"] == "won", r
            mark("payout")
            if r["cleared"]:
                mark("clearance")
            if r["queued"]:
                mark("queued")
            if r["action"]:
                if not page.locator(f'[data-action="{r["action"]}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(140)
                cockpit(page, r["action"])
            page.wait_for_timeout(190)


def collect(page, args):
    assert page.evaluate("atWager()")
    for _ in range(30):
        if not page.evaluate("wagerRoom()==='winner'"):
            return snap(page, args.folder, "route")
        if not page.evaluate("lastPortTab==='wager'"):
            action(page, "dock:wager")
        cue = page.evaluate("wagerLines(wagerRoom())[p.mission.wagerLine||0]")
        page.wait_for_timeout(440)
        snap(page, args.folder, "deck-" + cue)
        if cue == "fix":
            summary = page.locator(".hearth-dialogue summary")
            if args.phone:
                summary.tap()
            else:
                summary.click()
            if args.outer:
                action(page, "wager:chartRoute")
            snap(page, args.folder, "choice")
        action(page, "wager:next")
    raise RuntimeError("Hollis did not release the chart")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=450)
    parser.add_argument("--outer", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["hollisCalled"] and pilot["rank"] == 11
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
            restore(page, base, args.save)
            assert page.evaluate("!!renderer.gl") != args.phone
            if not pilot.get("port"):
                race(page, args)
            result = collect(page, args)
            if (
                pilot.get("mission", {}).get("wagerRace", {}).get("phase")
                == "clearance"
            ):
                payout = json.loads((args.folder / "payout.json").read_text())
                race_record = payout["mission"]["wagerRace"]
                assert race_record["phase"] == "won" and race_record["passed"] == 22
                assert len(list(args.folder.glob("gate-*.jpg"))) == 22
                assert result["hollisTime"] == race_record["finish"]
                print(f"22 gates in {result['hollisTime']:.3f} s")
            assert result["hollisQuestion"] == pilot["hollisQuestion"]
            assert result["oreApproach"] == ("outer" if args.outer else "survey")
            assert page.evaluate("p.notebook[hollisChartKey].oreChart.length===4")
            assert not page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
