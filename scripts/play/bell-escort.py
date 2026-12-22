"""Escort the Long Measure from Bellwether via real controls in isolated muted Chrome.

uv run --with playwright python scripts/play/bell-escort.py SITE convoy.json OUT --phone --reload
Use a fresh directory and the departure save earned by bell-mine.py --print,
or an in-flight autosave. --reload exercises Continue on the outbound leg.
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
 const c=greyhavenEscortGuide()?.control||bellConvoyGuide()?.control,q=bellShip('quill');
 const near=e=>e&&Math.round(dist(flight.pos,e.landingRing||e.pos));
 return {mode,time:simTime,step:p.mission.step,port:p.port,room:step()?.bellRoom,
  phase:s?.phase,section:s?.section,leg:s?.leg,call:s?.onAir,system:p.system,
  speed:flight.speed,quill:q?.health,distance:near(q),separated:s?.separated,clock:s?.time,
  warp:!!warp,hole:!!transit?.hole,home:step()?.bellRoom==='home',surface:flight.sequence?.surfaceAge,
  goal:goal?.name,action:c?.action,gap:near(goal),focus:t?.name,range:near(t),
  auto:flight.autoMode,lock:getE(flight.auto)?.name,locked:t&&flight.auto===t.id&&flight.autoMode==='track',
  host:t?.bellFoe&&sensorVisible(t)&&isHostile(t),track:t?.bellFoe&&canTrackContact(t),hp:t?.health,
  bots:p.bots,bats:p.bats,foes:bellFoes().length,lost:p.mission.lostWatch||s?.lost,order:assignmentText(),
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
                assert r["port"] == "Leeds" and r["home"], r
                page.wait_for_timeout(1000)  # Let the docking fade clear.
                mark("greyhaven")
                return
            phase = r.get("phase", "arrival")
            if r.get("sequence") or r["lane"] or r["warp"] or r["mode"] != "flight":
                label = (
                    "jump" if r["hole"] or r["warp"] else r.get("sequence") or "lane"
                )
                if (r.get("surface") or 0) > 6:
                    label = "descent"
                mark(label)
                page.wait_for_timeout(220)
                continue
            if (
                args.reload
                and phase == "run"
                and r["clock"] > 4
                and "continued" not in seen
            ):
                release()
                mark("before")
                page.reload()
                action(page, "campaigns")
                action(page, "slot:classic")
                page.wait_for_function("mode==='flight'")
                resumed = page.evaluate(STATE)
                assert resumed["leg"] == "convoy" and resumed["phase"] == "run", resumed
                assert resumed["clock"] >= r["clock"], resumed
                assert resumed["goal"] == r["goal"], resumed
                # Continue restores the route. Use the offered Go To to re-engage.
                if r["auto"] and not resumed["auto"]:
                    assert resumed.get("action"), resumed
                mark("continued")
                continue
            if r.get("home"):
                mark("planet")
            elif r.get("call"):
                mark("hail-" + r["call"])
            if (
                phase in ("ambush", "screen")
                and r["foes"]
                and r.get("host")
                and not (r.get("action") or "").startswith("convoyhelm:cover/")
                and not r.get("separated")
            ):
                if not r["panel"]:
                    cockpit(page, "console:Helm")
                elif r["lean"] > 0.95 and r["panel"] != "Combat":
                    cockpit(page, "console:Combat")
                elif r["panel"] == "Combat":
                    cmd = next(
                        (
                            k
                            for k, v in [
                                ("KeyF", r["battery"]),
                                ("KeyG", r["repair"]),
                                ("track", r["track"] and not r["locked"]),
                            ]
                            if v
                        ),
                        None,
                    )
                    if cmd:
                        release()
                        cockpit(page, "flightcmd:" + cmd)
                    elif not r["held"]:
                        fire()
                    else:
                        mark(phase + "-hostiles-" + str(r["foes"]))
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
                mark(phase + "-orders-" + key.split("/")[0].split(":")[1])
                if page.evaluate(STATE).get("action") == key:
                    cockpit(page, key)
            else:
                mark(phase + "-" + str(r.get("section", 0)))
            page.wait_for_timeout(190)


def service(page, args):
    snap(page, args.folder, "apron")
    action(page, "service")
    page.wait_for_timeout(500)
    snap(page, args.folder, "before-service")
    if page.evaluate("serviceRepairPlan().total"):
        key = page.locator('[data-action^="allrepairs:"]').first.get_attribute(
            "data-action"
        )
        action(page, key)
    for stock in ("bats", "bots"):
        while page.evaluate("k=>repairSupplyOffer(k).count>0", stock):
            before = page.evaluate("k=>p[k]||0", stock)
            action(page, "supply:" + stock)
            assert page.evaluate("k=>p[k]", stock) > before
    assert page.evaluate("""!serviceRepairPlan().total && p.hull===maxHull() &&
        projectorIntegrity()===1 && p.bats===ship().repairCapacity && p.bots===p.bats""")
    snap(page, args.folder, "serviced")
    action(page, "launch")
    page.wait_for_function("!p.port")


def verify_delivery(pilot, saved):
    assert saved["port"] == "Leeds"
    for key in ("oreApproach", "quillProof", "cargo"):
        assert saved[key] == pilot[key], (key, pilot[key], saved[key])
    mission = saved["mission"]
    stores = mission["convoyStores"]
    assert stores["quill"]["health"] == mission["quillHull"] > 0
    lost = mission.get("lostWatch", [])
    assert set(pilot["mission"].get("lostWatch", [])).issubset(lost)
    survivors = {f"pike{i}" for i in range(3) if i not in lost}
    assert survivors == {role for role in stores if role.startswith("pike")}
    assert all(stores[role]["health"] > 0 for role in survivors)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=720)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--reload", action="store_true")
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
            if pilot.get("port") == "Bellwether Mine":
                service(page, args)
            fly(page, args)
            saved = json.loads((args.folder / "greyhaven.json").read_text())
            verify_delivery(pilot, saved)
            assert not page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
