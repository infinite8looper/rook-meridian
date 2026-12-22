"""Fly a --copper pilot from depotwatch through the Pale Reach freight office.

Use a private Chrome context. Read telemetry and operate the visible controls
and keyboard without changing time, ship poses, health, aim or AI decisions.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

sunward = run_path(str(Path(__file__).with_name("sunward-frames.py")))
press = sunward["press"]

STATE = """() => {
 const s=p.mission.passage, lead=passageShip('lead'), wing=passageShip('wing');
 const port=defenseStation(),t=target(), o=obj(), seq=flight.sequence;
 return {mode, phase:s.phase, age:s.age, mark:s.mark, time:simTime, step:step()?.kind,
   marked:t?.passageRole, host:!!t?.passageFoe && !t.dead, mission:!!o?.passageFoe,
   best:!!o?.passageFoe && !!passageOpponent(o), chase:!!t?.passageFoe && !!passageOpponent(t),
   far:t&&dist(t.pos,flight.pos)>1200 && t!==o, track:t&&canTrackContact(t)&&flight.auto!==t.id,
   ready:p.missiles&&missileReadiness(missileTarget())==='MISSILE READY',
   shield:p.bats&&p.shield<maxShield()*.38, repair:p.bots&&p.hull<maxHull()*.52,
   held:consoleHeld('KeyJ'), auto:flight.autoMode, console:flight.consolePage,
   helm:passageHelmControl()?.label, hit:s.mineGone, cover:s.cover, relief:s.relief,
   foes:world.filter(e=>e.passageFoe&&!e.dead).length, kills:p.kills, missiles:p.missiles,
   alder:lead&&Math.ceil(lead.health), iona:wing&&Math.ceil(wing.health), hull:Math.ceil(p.hull),
   berth:flight.portRequest?.kind, opening:port&&shutterOpening(port), view:flight.view, pos:flight.pos.slice(), queue:flight.dockingWait?pilotBerthQueue()?.ahead:0, queued:!!flight.berthQueued, landing:seq&&seq.t/seq.duration,
   distance:port&&Math.round(dist(flight.pos,port.pos)), arrival:p.passageArrival,
   traffic:world.filter(e=>e.paleArrivalRole&&!e.dead).map(e=>[e.paleArrivalRole,e.npcPort?.phase, Math.round(dist(flight.pos,e.pos)), e.npcPort&&e.npcPort.age/e.npcPort.duration]),
   radio:radio?.line, page:lastPortTab};
}"""


def fly(page, base, args):
    folder = args.frames
    log = folder / "flight.jsonl"
    shots = {}

    def frame(label):
        shots[label] = page.evaluate(STATE)
        page.screenshot(path=folder / (label + ".jpg"), quality=94)
        print(label, flush=True)

    def key(control, hold=False):
        button = page.locator(f'[data-action="{control}"]:visible').first
        button.wait_for(timeout=4000)
        box = button.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        if hold:
            page.mouse.move(x, y)
            page.mouse.down()
        else:
            page.mouse.click(x, y)

    wait = page.wait_for_function
    start_id = "palefinal" if args.inbound else "depotwatch"
    page.goto(base + "review-starts.html?start=" + start_id)
    press(page, page.locator("#rehearse button[aria-current]"))
    wait("mode==='menu' && page==='pause'")
    press(page, page.get_by_role("button", name="Resume", exact=True))
    wait("mode==='flight' && passageState().phase==='travel'")
    assert page.evaluate("!!renderer.gl") == (not args.phone)
    fingerprint = page.evaluate("""async () => {
        const response=await fetch('src/rook-meridian.js',{cache:'no-store'});
        if (!response.ok) throw Error('Cannot fingerprint build');
        const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
        return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
    }""")
    (folder / "bundle.sha256").write_text(fingerprint + "\n")
    assert page.evaluate("p.passageScanned && flight.auto===passageShip('lead').id")
    if args.inbound:
        frame("research")
    else:
        frame("second-buoy")
        wait("passageState().phase==='fight' && passageState().age>2", timeout=90000)
        frame("call")
        wait("passageState().mineGone")
        key("flightcmd:bridge/lead")
        wait("flight.consoleLean>.98 && target()===passageShip('lead')")
        key("flightcmd:cover")
        wait("passageState().cover==='lead'")
        key("flightcmd:report")
        wait("flight.consoleLean<.01 && passageHelmControl()?.key==='F4'")
        frame("mark")
        page.keyboard.press("F4")
        wait("!flight.auto")
        key("console:Helm")
        wait("flight.consoleLean>.98")
        key("console:Combat")
        wait("flight.consolePage==='Combat'")
    last = -5
    old = None
    start = page.evaluate("simTime")
    flying = not args.inbound
    firing = False
    steps = set()
    with log.open("w") as output:
        while True:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=output, flush=True)
            stamp = (
                row["mode"],
                row["phase"],
                row["mark"],
                row.get("berth"),
                row["kills"],
                int(row["time"] / 10),
            )
            if stamp != old:
                print(
                    stamp,
                    *(
                        row.get(k)
                        for k in [
                            "auto",
                            "helm",
                            "hull",
                            "alder",
                            "iona",
                            "distance",
                            "missiles",
                            "held",
                        ]
                    ),
                    flush=True,
                )
                old = stamp
            assert row["mode"] in ["flight", "approach", "station"], row
            assert row["time"] - start < 485, row
            if row["mode"] == "station":
                break
            if row["phase"] == "fight":
                if (
                    not row["host"]
                    or (not row["chase"] and row["best"])
                    or row["far"]
                    and row["mission"]
                ):
                    page.keyboard.press("n")
                    row = page.evaluate(STATE)
                if row["host"]:
                    if row["track"]:
                        page.keyboard.press("F2")
                    if not row["held"]:
                        if firing:
                            page.mouse.up()
                        key("flighthold:KeyJ", True)
                        firing = True
                    if row["ready"] and row["time"] - last > 1.4:
                        page.keyboard.press("q")
                        last = row["time"]
                if row["shield"]:
                    page.keyboard.press("f")
                if row["repair"]:
                    page.keyboard.press("g")
                if row.get("relief") and "response" not in shots:
                    frame("response")
            else:
                if flying:
                    page.mouse.up()
                    if row["console"]:
                        key("console:close")
                    flying = False
                    frame("clear")
                if row.get("helm"):
                    helm = page.locator("#pump-helm:visible")
                    if helm.count() and helm.inner_text() == row["helm"]:
                        press(page, helm)
                for label, condition in [
                    ("rejoined", row["mark"] == 6),
                    ("inbound", row["distance"] < 3500),
                    ("hold", row["phase"] == "hold"),
                    ("queue", row.get("arrival")),
                    ("near", row["distance"] < 550),
                    ("lining-up", row["distance"] < 260),
                ]:
                    if condition and label not in shots:
                        frame(label)
                if row["queue"]:
                    assert row["distance"] > 150, row
                    assert row["view"] == "cockpit", row
                    for role, phase, distance, progress in row["traffic"]:
                        if role in ("lead", "wing", "kade") and phase == "approach":
                            assert distance > 55, row
                            for pct in [72, 88, 94]:
                                label = f"{role}-{pct}"
                                if progress >= pct / 100 and label not in shots:
                                    frame(label)
                if row["mode"] == "approach":
                    for ix in [0, 2, 5, 8, 9]:
                        if ix not in steps and row["landing"] >= ix / 10:
                            frame("latch-" + str(ix))
                            steps.add(ix)
            page.wait_for_timeout(120)
    page.wait_for_timeout(900)
    frame("arrival")
    assert not page.evaluate("""() => {
       const toast=document.querySelector('#toast');
       return toast.classList.contains('show') && toast.textContent===DisplayNames.text(step().text);
    }"""), "duplicate launch order obscures the concourse"
    assert page.evaluate("passageDeskAvailable() && p.mission.advancePaid===3000")
    if not page.locator('[data-action="freightdesk:read"]:visible').count():
        press(page, page.get_by_role("button", name="Concourse", exact=True).first)
    for label, cmd in [("receipt", "read"), ("signature", "continue")]:
        button = page.locator(f'[data-action="freightdesk:{cmd}"]:visible').first
        button.scroll_into_view_if_needed()
        frame(label)
        press(page, button)
    wait("p.passageStatement==='read'")
    frame("signed")
    if page.evaluate("p.hull<maxHull()"):
        price, credits = page.evaluate("[supplies().repair[1],p.credits]")
        sunward["action"](page, "service")
        page.wait_for_timeout(1000)
        frame("repairs")
        assert not page.locator("#toast.show").count(), (
            "repair gauges obscured by stale arrival order"
        )
        sunward["action"](page, "supply:repair")
        wait("p.hull===maxHull()")
        assert page.evaluate("p.credits") == credits - price
        frame("repaired")
        if page.locator('[data-action="baymenu"]:visible').count():
            sunward["action"](page, "baymenu")
        sunward["action"](page, "dock:concourse")
        assert page.evaluate(
            "p.passageStatement==='read'&&p.mission.advancePaid===3000"
        )
    if not args.inbound:
        assert shots["response"]["relief"] and shots["clear"]["foes"] == 0
    assert all(role + "-88" in shots for role in ["lead", "wing", "kade"])
    assert "latch-5" in shots and shots["signed"]["arrival"] == "both"
    (folder / "frames.json").write_text(
        json.dumps(shots, indent=2, ensure_ascii=False) + "\n"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--inbound", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    if args.phone and not args.inbound:
        parser.error(
            "Use --inbound for the touch-only landing. The depot pilot also uses a keyboard."
        )
    args.frames.mkdir(parents=True)
    with sunward["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            headless=True,
            args=[
                "--mute-audio",
                "--disable-webgl" if args.phone else "--enable-unsafe-swiftshader",
            ],
        )
        w, h = (844, 390) if args.phone else (1280, 720)
        page = browser.new_page(
            viewport=dict(width=w, height=h), has_touch=args.phone, is_mobile=args.phone
        )
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        try:
            fly(page, base, args)
            assert not errors, errors
        except Exception:
            print(errors, flush=True)
            page.screenshot(path=args.frames / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
