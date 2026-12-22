"""Fly either evacuation receipt to the Wick Sound darkroom.

uv run --with playwright python scripts/play/golden-escape.py SITE receipt.json OUT
Pass a fresh output directory. --phone uses landscape touch and Canvas.
Pilot JSON beside a capture is the latest normal autosave. flight.jsonl records
the live telemetry. No timing changes or mission state overrides.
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
 const s=p.mission?.expeditionState,c=s?.escapeCollar,control=quillFlightGuide()?.control;
 const near=q=>Math.round(dist(q,flight.pos)),ally=role=>{const e=expeditionShip(role);return e&&[near(e.pos),e.health]};
 const foes=expeditionHostiles(),fleet=[...foes,expeditionShip('kade'),expeditionShip('senet')].filter(Boolean);
 let closest=null;
 for(let i=0;i<fleet.length;i++)for(let j=0;j<i;j++){
   const a=fleet[i],b=fleet[j],meters=dist(a.pos,b.pos),gap=meters-a.r-b.r;
   if(!closest||gap<closest.gap)closest={a:a.expeditionRole,b:b.expeditionRole,meters,gap};
 }
 const box=ui.querySelector('#objectivebox');
 return {time:simTime,mode,step:p.mission?.step,phase:s?.phase,age:s?.age,port:p.port,
   attack:c?.attack,route:c?.route,formation:c?.formation,heard:c?.heard,gone:c?.gone,vents:c?.vents,
   fractured:p.digRingLost,cam:collarCameraActive(),ice:near(wickIcePocket()),wick:near(wickSite()),
   hull:p.hull,shield:p.shield,bots:p.bots,bats:p.bats,cm:p.cm,vel:Math.round(flight.speed),
   battery:p.bats&&p.shield<maxShield()*.38,repair:p.bots&&p.hull<maxHull()*.52,
   decoy:p.cm&&bolts.some(e=>e.who==='enemy'&&e.track&&!e.victim&&!e.decoy&&dist(e.pos,flight.pos)<450),
   kade:ally('kade'),senet:ally('senet'),closest,foes:foes.map(e=>[e.expeditionRole,near(e.pos)]),
   focus:target()?.name,lock:getE(flight.auto)?.name,helm:flight.autoMode,sequence:flight.sequence?.kind,
   action:control?.action,label:control?.label,order:assignmentText(),line:radio?.line,
   prompt:box?.getClientRects().length?box.innerText:null};
}"""


def fly(page, args):
    kit["restore"](page, args.site, args.save)
    seen = set()

    def mark(label):
        if label not in seen:
            seen.add(label)
            if label in ("berth", "formation", "run"):
                page.wait_for_timeout(300)
            snap(page, args.folder, label)

    receipt = json.loads(args.save.read_text())
    if page.evaluate("mode==='station'&&p.port==='Sprague'"):
        page.wait_for_selector('[data-action="expedition:depart"]')
        mark("receipt")
        action(page, "expedition:depart")
    page.wait_for_function("mode==='flight'", timeout=60000)
    assert page.evaluate("!!renderer.gl") != args.phone
    last = None
    stop = monotonic() + args.timeout
    with (args.folder / "flight.jsonl").open("w") as out:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=out, flush=True)
            assert monotonic() < stop and r["mode"] != "dead", r
            assert not page.page_errors(), page.page_errors()
            state = tuple(
                r[k] for k in ("mode", "step", "phase", "label", "lock", "line")
            )
            if state != last:
                print(
                    round(r["time"], 1),
                    state,
                    r["ice"],
                    r["wick"],
                    r["hull"],
                    flush=True,
                )
                last = state
            if r["mode"] == "station":
                page.wait_for_timeout(850)
                mark("arrival")
                assert page.evaluate("expeditionRoom()==='darkroom'&&p.hull>0")
                saved = json.loads((args.folder / "arrival.json").read_text())
                for key in ("senetPanels", "docketCustody", "goldenLampReply"):
                    assert saved.get(key) == receipt.get(key), key
                return
            if r["mode"] != "flight":
                if r["sequence"] == "dock":
                    mark("dock")
                page.wait_for_timeout(220)
                continue
            if r["cam"]:
                for age, label in (
                    (1, "collar"),
                    (2.4, "break"),
                    (5, "vent"),
                    (10, "wreck"),
                ):
                    if r["age"] >= age:
                        mark(label)
                page.wait_for_timeout(100)
                continue
            if not page.locator("#objectivebox").is_visible():
                cockpit(page, "deckpage:orders")
            if key := r["action"]:
                if not page.locator(f'[data-action="{key}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                label = (
                    "select"
                    if r["label"] == "Select objective"
                    else "berth"
                    if "Dock" in r["label"]
                    else "run"
                )
                mark(label)
                cockpit(page, key)
            elif r["phase"] == "start":
                mark("pursuit" if not r["route"] else "escape")
                if r["route"] and r["ice"] <= 5000:
                    mark("edge")
            elif r["phase"] == "listen":
                mark("formation" if r["formation"] else "quiet")
            elif r["helm"] == "dock":
                if "docking" in (r["prompt"] or "").lower():
                    mark("inbound")
            elif r["phase"] == "shelter":
                mark("shelter")
                if r["wick"] <= 1500 and r["vel"] < 50:
                    mark("wick")
            if not args.phone:
                for need, key in (("repair", "g"), ("battery", "f"), ("decoy", "y")):
                    if r[need]:
                        page.keyboard.press(key)
            page.wait_for_timeout(240)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--timeout", type=int, default=450)
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with sync_playwright() as pw:
        flags = [
            "--mute-audio",
            "--disable-webgl" if args.phone else "--enable-unsafe-swiftshader",
        ]
        browser = pw.chromium.launch(channel="chrome", args=flags)
        w, h = (844, 390) if args.phone else (1360, 765)
        page = browser.new_page(
            viewport={"width": w, "height": h}, has_touch=args.phone
        )
        page.set_default_timeout(16000)
        try:
            fly(page, args)
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
