"""Follow Kade from Greyhaven to Juniper Hollow in isolated, muted desktop Chrome.

uv run --with playwright python scripts/play/krell-flight.py SITE continuation.json OUT
Start from the accepted departure or a saved flight. Leave the primary
projector as found to test auxiliary power without altering the pilot.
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
 const s=p.mission?.expeditionState||{},t=target(),g=obj(),c=krellFlightGuide(),h=expeditionHostiles();
 const near=e=>e&&Math.round(dist(flight.pos,e.pos));
 const crew=Object.fromEntries(['quill','kade','senet','tobin'].map(k=>[k,expeditionShip(k)?.health]));
 const fight=s.phase==='agents'&&!s.withdraw||s.phase==='pit'&&s.exchangeFlight?.engaged&&s.exchangeFlight.escapeAge==null||
    s.phase==='blockade'&&s.driftBlockade?.engaging&&!s.driftBlockade.cleared||s.phase==='rearguard';
 return {mode,time:simTime,step:p.mission?.step,port:p.port,room:step()?.krellRoom,
  phase:s.phase,leg:s.leg,call:radio?.flightOrder,system:p.system,clock:s.age,crew,
  speed:flight.speed,warp:!!warp,gate:!!transit&&!transit.lane,
  goal:g?.name,action:c?.control?.action,gap:near(g),focus:t?.name,range:near(t),title:c?.title,hint:c?.hint,
  auto:flight.autoMode,lock:getE(flight.auto)?.name,locked:t&&flight.auto===t.id&&flight.autoMode==='track',
  host:t?.expeditionFoe&&!t.krellLeaving&&sensorVisible(t)&&isHostile(t),track:t?.expeditionFoe&&canTrackContact(t),hp:t?.health,
  bots:p.bots,bats:p.bats,foes:h.length,lost:p.mineWatchLost,order:assignmentText(),fight:!!fight,
  hull:p.hull,shield:p.shield,energy:flight.energy,repair:p.bots&&p.hull<maxHull()*.65,
  battery:p.bats&&p.shield<maxShield()*.37,sequence:flight.sequence?.kind,lane:!!transit,
  projector:projectorIntegrity(),online:projectorOnline(),panel:flight.consolePage,lean:flight.consoleLean,held:consoleHeld('KeyJ')};
}"""


def verify_sample(pilot, r):
    assert r.get("lost") == pilot.get("mineWatchLost"), r
    # A previously broken projector starts on backup. A primary knocked out
    # in this flight has its own brief blackout and recovery sequence.
    if pilot.get("projectorIntegrity") == 0 and r["mode"] in ("flight", "approach"):
        assert r["online"], r
    if r["mode"] == "station":
        assert r.get("room") == "relay" and r.get("port") == "Shinkaku Station", r


def fly(page, args, pilot):
    seen = set()
    firing = False

    def mark(label):
        if label not in seen:
            seen.add(label)
            snap(page, args.folder, label)

    def release():
        nonlocal firing
        if firing:
            page.mouse.up()
            firing = False

    stop = monotonic() + args.timeout
    with (args.folder / "flight.jsonl").open("w") as trace:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=trace, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < stop and r["mode"] != "dead", r
            verify_sample(pilot, r)
            if r["mode"] == "station":
                page.wait_for_timeout(1000)
                mark("arrival")
                return
            phase = r.get("phase", "launch")
            prefix = r.get("leg", "departure") + "-" + phase
            if r.get("sequence") or r["lane"] or r["warp"] or r["mode"] != "flight":
                release()
                label = (
                    "jump" if r["gate"] or r["warp"] else r.get("sequence") or "lane"
                )
                mark(prefix + "-" + label)
                page.wait_for_timeout(240)
                continue
            if r.get("call"):
                mark("hail-" + r["call"])
            else:
                mark(prefix)
            if r["fight"] and r["foes"] and r.get("host"):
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
                        release()
                        button = page.locator(
                            '[data-action="flighthold:KeyJ"]:visible'
                        ).first
                        # The panel rocks with the ship throughout combat.
                        box = button.bounding_box()
                        if not box:
                            continue
                        page.mouse.move(
                            box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
                        )
                        page.mouse.down()
                        firing = True
                    else:
                        mark(prefix + "-hostiles-" + str(r["foes"]))
                page.wait_for_timeout(130)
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
                    page.wait_for_timeout(200)
                mark(prefix + "-orders-" + key.split("/")[0].split(":")[1])
                if page.evaluate(STATE).get("action") == key:
                    cockpit(page, key)
            page.wait_for_timeout(190)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=1440)
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert (
        pilot["chapter"] == 6
        and pilot["mission"]["index"] == 6
        and pilot["quillReturned"]
    )
    args.folder.mkdir(parents=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(viewport={"width": 1360, "height": 765})
        page.set_default_timeout(15000)
        page.on("pageerror", lambda err: print(err.stack, flush=True))
        try:
            kit["restore"](page, base, args.save)
            assert page.evaluate("!!renderer.gl")
            if pilot.get("port") == "Leeds":
                page.wait_for_timeout(900)
                snap(page, args.folder, "apron")
                action(page, "launch")
                page.wait_for_function("!p.port")
            fly(page, args, pilot)
            saved = json.loads((args.folder / "arrival.json").read_text())
            for key in ["mineWatchLost", "quillProof", "cargo"]:
                assert pilot.get(key) == saved.get(key), key
            assert not page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
