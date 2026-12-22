"""Fly the Hearth blockade from a signed and stowed Kez checkpoint in Chrome."""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

tools = run_path(str(Path(__file__).with_name("greyfin-flight.py")))
preview, action = tools["preview"], tools["action"]


def cockpit(page, key):
    # Do not chase an expiring order. The helm can change while the
    # moving control is being measured. Re-evaluate it next tick instead.
    point = page.evaluate(
        """key=>{
      const button=[...document.querySelectorAll('[data-action]')].find(el=>el.dataset.action===key && el.offsetWidth>0);
      if(!button)return;
      const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(button.contains(document.elementFromPoint(x,y)))return [x,y,navigator.maxTouchPoints>0];
    }""",
        key,
    )
    if point:
        x, y, touch = point
        if touch:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.click(x, y)


STATE = """()=>{
 const s=p?.mission?.escapeFlight, k=escapeShip('kade'),f=escapeShip('flag');
 const range=e=>e&&Math.round(dist(e.pos,flight.pos)), c=escapeHelmControl(), t=target();
 return {mode,age:s?.age,time:simTime,phase:s?.phase,fly:s?.flybyAt==null?null:s.age-s.flybyAt,
   gl:!!renderer.gl,view:flightBroadcastName(),warrant:p.havenWarrant,distress:s?.distress,cue:s?.cue,
   hull:p.hull,shield:p.shield,bats:p.bats,needShield:p.bats&&p.shield<maxShield()*.38,needBots:p.bots&&p.hull<maxHull()*.52,
   decoy:p.cm&&bolts.some(e=>e.who==='enemy'&&e.track&&!e.victim&&!e.decoy&&dist(e.pos,flight.pos)<450),
   goal:obj()?.name,order:s&&step()?.escapeFlight?escapeOrders():null,auto:getE(flight.auto)?.name,autoMode:flight.autoMode,
   target:t?.name,key:c?.action,label:c?.label,kade:range(k),flag:range(f),hp:f?.health,def:f?.shield,kadeHp:k?.health,
   focused:!!f&&t===f,held:consoleHeld('KeyJ'),lost:s?.lost,radio:radio?.line,transit:!!transit,step:step()?.kind,
   inLane:!!transit?.lane,leg:s?.leg,port:p.port,fix:s?.approachFix,panel:flight.consolePage,sequence:!!flight.sequence,
   hero:world.filter(e=>e.cordonWing==='Kite'&&!e.dead).map(e=>[e.escapeRole,e.pos,e.yaw,e.pitch,e.roll,e.scale]),
   recovered:s?.boats?.filter(b=>b.aboard).length,survivors:p.resoluteSurvivors,eye:renderer.cam?.eye,look:renderer.cam?.basis?.[2],fov:renderer.cam?.fov,home:laneRoutePort('Manhattan')?.pos}
}"""


def play(page, base, args):
    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate(
        "s=>localStorage.setItem(slotKey('classic'),s)", args.save.read_text()
    )
    action(page, "campaigns")
    action(page, "slot:classic")
    saved = set()

    def snap(name):
        if name in saved:
            return
        saved.add(name)
        page.screenshot(path=args.folder / (name + ".jpg"), quality=96)
        pilot = page.evaluate("localStorage.getItem(slotKey('classic'))")
        if pilot:
            (args.folder / (name + ".json")).write_text(pilot)

    if page.evaluate("mode==='station'"):
        snap("start")
        if args.stock:
            action(page, "dock:outfit")
            action(page, "armtab:upgrades")
            for key in ("supply:bats", "supply:bots"):
                if page.locator(f'[data-action="{key}"]').first.is_enabled():
                    action(page, key)
            snap("reserve")
        action(page, "launch")
    page.wait_for_function("mode==='flight'", timeout=65000)
    until = monotonic() + args.timeout
    prev = None
    shot = 0
    phases = [0.25, 0.75, 1.6, 2.75, 3.9, 5.1, 6.25, 6.8]
    fire = False
    evading = False
    with (args.folder / "flight.jsonl").open("w") as stream:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=stream, flush=True)
            phase = r.get("phase")
            stamp = [
                r.get(k)
                for k in (
                    "mode",
                    "phase",
                    "view",
                    "warrant",
                    "distress",
                    "auto",
                    "inLane",
                    "fix",
                    "key",
                )
            ]
            if stamp != prev:
                print(
                    round(r["time"], 1),
                    stamp,
                    r.get("label"),
                    r.get("flag"),
                    r.get("hull"),
                    flush=True,
                )
                prev = stamp
            assert monotonic() < until and r["mode"] not in ("dead", "menu"), r["mode"]
            if r["mode"] == "station":
                snap("landed")
                assert r["port"] == "Beckford Research Station"
                break
            if r["mode"] != "flight" or r.get("sequence"):
                page.wait_for_timeout(130)
                continue
            if phase:
                snap(phase)
            if phase == "launch" and args.intercept and shot and not r["view"]:
                assert shot >= 6
                return
            if r["view"] and phase == "launch" and r.get("fly") is not None:
                if shot < len(phases) and r["fly"] >= phases[shot]:
                    snap("kite-" + str(shot))
                    shot += 1
                page.wait_for_timeout(40)
                continue
            if r.get("warrant") and phase == "launch":
                snap("warrant")
                if args.intercept:
                    return
            if r.get("inLane"):
                snap(phase + "-lane")
                page.wait_for_timeout(400)
                continue
            if r.get("distress") and phase == "rescue":
                snap(r["distress"])
            if (
                args.boats
                and phase == "rescue"
                and r.get("distress") == "abandon"
                and r.get("recovered", 0) < 3
            ):
                page.keyboard.press("b")
            if r.get("recovered"):
                snap("crew-" + str(r["recovered"]))
            dodge = (
                phase == "academy"
                and not r.get("key")
                and not r.get("auto")
                and "disrupted" in str(r.get("order"))
            )
            if dodge != evading:
                if dodge:
                    snap("disrupted")
                    page.keyboard.down("d")
                    page.keyboard.down("i")
                else:
                    page.keyboard.up("d")
                    page.keyboard.up("i")
                evading = dodge
            if phase == "dust":
                snap("fix-" + str(r.get("fix") or 0))
            for key, need in [("y", "decoy"), ("f", "needShield"), ("g", "needBots")]:
                if r.get(need):
                    page.keyboard.press(key)
            if (
                args.attack
                and phase == "rescue"
                and not r.get("distress")
                and r.get("flag")
            ):
                if not r.get("focused"):
                    page.keyboard.press("n")
                elif r.get("auto") != "CNS Resolute":
                    page.keyboard.press("F2")
                elif r["flag"] < 1100 and not fire:
                    page.keyboard.down("j")
                    fire = True
            else:
                if fire:
                    page.keyboard.up("j")
                    fire = False
                key = r.get("key")
                if key and not r["view"]:
                    if (
                        not page.locator(f'[data-action="{key}"]:visible').count()
                        and page.locator(
                            '[data-action="deckpage:orders"]:visible'
                        ).count()
                    ):
                        cockpit(page, "deckpage:orders")
                    if page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, key)
                    else:
                        cmd = key.split(":")[1].split("/")[0]
                        if cmd in ["goto", "dock", "wing"]:
                            if cmd == "wing" and r.get("target") != "Nami Kade":
                                snap("no-helm")
                            else:
                                page.keyboard.press("n")
                                page.keyboard.press(
                                    {"goto": "F2", "dock": "F3", "wing": "F4"}[cmd]
                                )
            page.wait_for_timeout(200)
    page.reload()
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='station'&&p.port==='Beckford Research Station'")
    assert (
        page.evaluate("p.havenStone.evidence")
        == json.loads(args.save.read_text())["havenStone"]["evidence"]
    )
    snap("continued")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("site")
    ap.add_argument("save", type=Path)
    ap.add_argument("folder", type=Path)
    ap.add_argument(
        "--stock",
        action="store_true",
        help="Buy batteries and nanobots before departure",
    )
    ap.add_argument("--boats", action="store_true")
    ap.add_argument("--attack", action="store_true")
    ap.add_argument("--canvas", action="store_true")
    ap.add_argument("--intercept", action="store_true")
    ap.add_argument("--size", default="1440x810")
    ap.add_argument("--timeout", type=int, default=620)
    args = ap.parse_args()
    args.folder.mkdir(parents=True)
    with preview(args.site) as base, sync_playwright() as pw:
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
        page.on("pageerror", lambda e: errors.append(str(e)))
        try:
            play(page, base, args)
            assert not errors, errors
        except Exception:
            print(errors)
            page.screenshot(path=args.folder / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
