"""Miss gate one, recover, time out at gate two and take Hollis's rematch.

uv run --with playwright python scripts/play/missed-wager.py SITE grid.json OUT
Use a Founders clearance save earned by cobalt-hollis.py --phone. Muted,
isolated Chrome, phone landscape with Canvas and ordinary touch gestures.
Use --reload to test Continue while the recovery diamond is active.
Use --recovery-only to stop at the first valid crossing.
"""

import argparse
import json
import math
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("lantern-workshop-flight.py")))
action, cockpit, snap = (kit[k] for k in ("action", "cockpit", "snap"))

STATE = """()=>{
 const s=p.mission.wagerRace, f=flight, g=wagerGate(s.passed), c=wagerControl(), guide=missedFrameGuide();
 const entry=V.dot(g.gateAxis,V.sub(f.pos,g.pos)), to=V.sub(guide?.point||g.pos,f.pos);
 const axes=V.basis(f.yaw,f.pitch,f.roll-(f.controlBank||0));
 const angles=d=>axes.map(a=>V.dot(a,d));
 return {mode,page,frames:window.reviewFrameCount,phase:s.phase,time:s.time,left:wagerTimeLeft(s),attempt:s.attempt,failure:s.failure,regrid:s.regrid?.leg,
  passed:s.passed,miss:s.missed,guide:guide?.entity.name,orders:wagerOrders(),action:c?.action,
  label:c?.label,shown:document.querySelector('#objectivebox')?.innerText,
  lock:getE(f.auto)?.name,focus:target()?.name,speed:f.speed,throttle:f.throttle,charge:f.charge,
  cruise:f.cruise,held:mouse.steer,entry,gap:V.len(to),grid:dist(f.pos,wagerGrid()),
  aim:angles(to),outside:angles(V.add(to,[0,190,0])),radio:radio?.line,
  hull:p.hull,shield:p.shield};
}"""


class Drag:
    # Playwright's touchscreen helper only taps. Use a real browser touch
    # sequence for a held steering drag, including release before button taps.
    def __init__(self, page):
        self.cdp = page.context.new_cdp_session(page)
        self.held = False

    def touch(self, kind, x=None, y=None):
        self.cdp.send(
            "Input.dispatchTouchEvent",
            {
                "type": kind,
                "touchPoints": [] if x is None else [{"x": x, "y": y, "id": 1}],
            },
        )

    def release(self):
        if self.held:
            self.touch("touchEnd")
            self.held = False

    def steer(self, aim):
        x, y, z = aim
        yaw = math.atan2(x, max(15, z))
        pitch = math.atan2(y, max(15, z))

        def axis(a):
            return math.copysign(
                min(0.96, 0.055 + 0.945 * abs(a * 1.9) ** (1 / 1.2)), a
            )

        if not self.held:
            self.touch("touchStart", 422, 133)
            self.touch("touchMove", 422, 195)
            self.held = True
        self.touch("touchMove", 422 * (1 + axis(yaw)), 195 * (1 - axis(pitch / 0.85)))


def resume(page):
    page.wait_for_function("typeof startPilot==='function'")
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='flight'||page==='wagerStart'")


def lever(page, forward):
    box = page.locator(".deck-throttle").bounding_box()
    assert box
    y = box["height"] * (0.13 if forward else 0.87)
    page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + y)


def fly(page, args):
    seen = set()
    drag = Drag(page)

    def mark(name):
        if name not in seen:
            seen.add(name)
            snap(page, args.folder, name)

    def order(row):
        drag.release()
        key = row["action"]
        if not page.locator(f'[data-action="{key}"]:visible').count():
            cockpit(page, "deckpage:orders")
            page.wait_for_timeout(180)
        cockpit(page, key)

    started = monotonic()
    mark("clearance")
    action(page, "wager:start")
    with (args.folder / "flight.jsonl").open("w") as out:
        while True:
            r = page.evaluate(STATE)
            r["elapsed"] = monotonic() - started
            print(json.dumps(r), file=out, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert r["elapsed"] < 280 and r["mode"] == "flight", r
            phase = r["phase"]
            if r["attempt"] == 2:
                assert r["failure"] in ("expired", None), r
                assert "returned" in seen, r
                if phase == "retry":
                    mark(r["regrid"])
                    if r["time"] > 20 and r["grid"] < 85:
                        mark("waiting")
                    if r.get("action"):
                        order(r)
                elif phase == "countdown":
                    mark("rematch")
                    if r["time"] >= 4:
                        mark("lineup")
                elif phase == "lap":
                    assert r["passed"] == 0 and not r["guide"] and r["left"] > 29, r
                    mark("restart")
                    return
            elif phase != "lap":
                raise AssertionError(r)
            elif r["passed"]:
                drag.release()
                if r["throttle"] > 0.05:
                    lever(page, False)
                assert "diamond" in seen and r["passed"] == 1, r
                mark("returned")
                if args.recovery_only:
                    return
                if r["left"] < 2:
                    mark("deadline")
            elif "diamond" not in seen and not r.get("guide"):
                if r.get("action"):
                    assert r["label"] == "Engage cruise", r
                    order(r)
                else:
                    drag.steer(r["outside"])
                    if 2 < r["time"] < 4:
                        mark("outside")
            elif r.get("guide"):
                if "diamond" not in seen:
                    drag.release()
                    mark("diamond")
                    assert r["label"] == "Cancel cruise", r
                    assert "(C)" not in r["orders"][1], r
                if r.get("action"):
                    order(r)
                elif "cancelled" not in seen and r["throttle"] >= 0.5:
                    # The first touch order now opens the lever. Idle before
                    # reloading so the pilot can study the purple diamond.
                    drag.release()
                    lever(page, False)
                elif r["throttle"] < 0.5:
                    mark("cancelled")
                    if args.reload and "continued" not in seen:
                        page.reload()
                        resume(page)
                        restored = page.evaluate(STATE)
                        assert restored.get("guide") == r["guide"], restored
                        mark("continued")
                    else:
                        lever(page, True)
                else:
                    drag.steer(r["aim"])
                    if r["entry"] < 0:
                        mark("around")
            else:
                mark("entry")
                if "aligned" not in seen:
                    if r["label"] == "Engage cruise":
                        mark("aligned")
                    else:
                        assert "gold frame" in r["orders"][1], r
                drag.steer(r["aim"])
            page.wait_for_timeout(42 if phase == "lap" and not r["passed"] else 250)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--reload", action="store_true")
    parser.add_argument("--recovery-only", action="store_true")
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--disable-webgl"]
        )
        page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
        # Passive frame count. This restarts at zero on Continue.
        page.add_init_script("""window.reviewFrameCount=0;
            requestAnimationFrame(function tick(){
                window.reviewFrameCount++; requestAnimationFrame(tick);
            });""")
        page.set_default_timeout(15000)
        try:
            page.goto(base)
            page.wait_for_function("typeof startPilot==='function'")
            page.evaluate(
                "s=>localStorage.setItem(slotKey('classic'),s)", args.save.read_text()
            )
            resume(page)
            assert page.evaluate(
                "page==='wagerStart'&&phoneDisplay()&&!renderer.gl&&foundersRace()"
            )
            fly(page, args)
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
