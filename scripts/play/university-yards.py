"""Fly from Voss's departure to Golden Anchor with the real Orders and combat keys.

uv run --with playwright python scripts/play/university-yards.py SITE voss100/depart.json yards
Pass a new output folder. Muted Chrome, normal timing, no game-state overrides.
Both Voss questions (paper and pilot) work, including a saved flight in progress.
--service buys ordinary repairs, shield batteries, nanobots, missiles and decoys.
JSON beside a screenshot is the latest game autosave. flight.jsonl records
live state, including the displayed Orders text, as each flight progresses.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
preview, restore, action, cockpit, snap = (
    kit[k] for k in ("preview", "restore", "action", "cockpit", "snap")
)

STATE = """()=>{
 const m=p.mission,s=m?.expeditionState,ctrl=quillFlightGuide()?.control,t=target(),goal=obj();
 const near=e=>e&&Math.round(dist(e.landingRing||e.pos,flight.pos));
 const enemies=expeditionHostiles();
 const pos=enemies.includes(t)&&aimSolution(t),lead=pos&&renderer.project(pos);
 const box=ui.querySelector('#objectivebox');
 return {mode,time:simTime,system:p.system,port:p.port,step:m?.step,leg:s?.leg,phase:s?.phase,route:s?.route,
   age:s?.age,cleared:s?.departure?.cleared,heard:s?.departure?.heard||s?.glassContact?.heard,open:s?.glassContact?.open,
   hull:p.hull,shield:p.shield,credit:p.credits,missiles:p.missiles,cm:p.cm,bots:p.bots,bats:p.bats,
   battery:p.bats&&p.shield<maxShield()*.38,repair:p.bots&&p.hull<maxHull()*.52,
   ready:p.missiles&&missileReadiness(missileTarget())==='MISSILE READY',
   decoy:p.cm&&bolts.some(e=>e.who==='enemy'&&e.track&&!e.victim&&!e.decoy&&dist(e.pos,flight.pos)<450),
   focus:t?.name,range:near(t),goal:goal?.name,distance:near(goal),kade:near(expeditionShip('kade')),
   lock:getE(flight.auto)?.name,helm:flight.autoMode,action:ctrl?.action,label:ctrl?.label,
   lane:!!transit?.lane,gate:!!transit&&!transit.lane,sequence:flight.sequence?.kind,
   vel:flight.speed,order:assignmentText(),prompt:box?.getClientRects().length?box.innerText:null,
   line:radio?.line,cue:Object.keys(quillTalk).find(k=>quillTalk[k][1]===radio?.line),
   foes:enemies.map(e=>[e.name,near(e),e.health,e.shield]),
   sight:lead&&lead.z>0&&lead.x>0&&lead.x<1&&lead.y>0&&lead.y<1?[innerWidth*lead.x,innerHeight*lead.y]:null,
   formation:enemies.map(e=>[e.expeditionRole,e.r,...e.pos.map(n=>Math.round(n*10)/10)]),
   host:enemies.includes(t),track:t&&canTrackContact(t)&&(flight.auto!==t.id||flight.autoMode!=='track'),
   threats:sensedHostiles().filter(e=>near(e)<1800).map(e=>[e.name,near(e)])};
}"""


def fly(page, args):
    seen = set()
    question = page.evaluate("p.vossQuestion")
    assert question in ("paper", "pilot"), question
    callback = "radio-" + question.capitalize()
    departing = page.evaluate("mode==='station'&&step()?.quillRoom!=='dig'")

    def mark(label):
        if label not in seen:
            seen.add(label)
            if label.endswith("-orders"):
                page.wait_for_timeout(350)
            snap(page, args.folder, label)

    if departing:
        page.wait_for_timeout(1000)
        mark("pad")
        if args.service:
            action(page, "dock:outfit")
            action(page, "armtab:upgrades")
            mark("estimate")
            for part in ("repair", "bats", "bots", "missiles", "cm"):
                button = page.locator(f'[data-action="supply:{part}"]').first
                if button.is_enabled():
                    action(page, "supply:" + part)
            mark("serviced")
        action(page, "launch")
        page.wait_for_function("mode==='flight'", timeout=70000)
    mark("launch")
    if not page.locator("#objectivebox").is_visible():
        cockpit(page, "deckpage:orders")
    stop = monotonic() + args.timeout
    last = None
    firing = False
    with (args.folder / "flight.jsonl").open("w") as log:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=log, flush=True)
            assert monotonic() < stop and r["mode"] != "dead", r
            assert not page.page_errors(), page.page_errors()
            state = tuple(
                r[k]
                for k in (
                    "mode",
                    "step",
                    "leg",
                    "route",
                    "phase",
                    "lock",
                    "label",
                    "line",
                )
            )
            if state != last:
                print(round(r["time"], 1), state, r["hull"], flush=True)
                last = state
            if r["mode"] == "station":
                page.wait_for_timeout(800)
                mark("arrival")
                assert page.evaluate(
                    "step()?.quillRoom==='dig'&&p.port===step()?.targetName&&(!broughtBlueCopy()||p.quillSigned)"
                )
                if departing:
                    assert callback in seen, seen
                return
            if r["mode"] != "flight":
                if r["sequence"]:
                    mark("approach")
                page.wait_for_timeout(250)
                continue
            leg = r["leg"] or "landing"
            route = f"{leg}-{r['route'] or 0}"
            if r.get("cue") in (
                "radioPaper",
                "radioPilot",
                "researchHail",
                "watchReport",
                "riftClear",
                "glassHold",
                "fieldName",
                "fieldDock",
                "reveal",
            ):
                label = "radio-" + r["cue"].removeprefix("radio")
                if label not in seen:
                    page.wait_for_timeout(350)
                    mark(label)
            if r["lane"]:
                mark(route + "-lane")
            elif r["gate"]:
                mark(route + "-gate")
            elif r["phase"] == "fight" and r["foes"]:
                mark("fight-" + str(len(r["foes"])))
                if r["age"] >= 15:
                    mark("dogfight")
                if r["age"] >= 27:
                    mark("close")
                if not r["host"]:
                    page.keyboard.press("n")
                elif r["track"]:
                    page.keyboard.press("F2")
                # Aim at the visible HUD lead symbol. Tracking steers the
                # hull but does not move the cursor off the Orders console.
                if r["sight"]:
                    page.mouse.move(*r["sight"])
                if r["host"] and r["sight"] and not firing:
                    page.keyboard.down("j")
                    firing = True
                if r["host"] and r["ready"] and r["range"] < 850:
                    page.keyboard.press("q")
            else:
                if firing:
                    page.keyboard.up("j")
                    firing = False
                if r["phase"] == "reveal" and r["age"] >= 4:
                    mark("uncloaked")
                mark(route + "-" + (r["phase"] or "ring"))
                if key := r["action"]:
                    if not page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, "deckpage:orders")
                    mark(route + "-" + (r["phase"] or "ring") + "-orders")
                    cockpit(page, key)
            if r["threats"]:
                mark(leg + "-danger")
            for need, key in (("repair", "g"), ("battery", "f"), ("decoy", "y")):
                if r[need]:
                    page.keyboard.press(key)
            page.wait_for_timeout(115 if r["foes"] else 255)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=850)
    parser.add_argument("--service", action="store_true")
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with preview(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(viewport={"width": 1360, "height": 765})
        page.set_default_timeout(20000)
        try:
            restore(page, base, args.save)
            assert page.evaluate("!!renderer.gl&&p.mission?.index===4")
            fly(page, args)
        except Exception:
            print(page.page_errors())
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
