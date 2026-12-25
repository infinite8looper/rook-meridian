"""Follow one signed freight receipt from Pale Reach to Captain Strider in muted Chrome.

Use a --copper site. Read live telemetry, press controls, never force a pose,
step, kill, save or clock. The pilot can lose both the strip and the fight.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

sunward = run_path(str(Path(__file__).with_name("sunward-frames.py")))
press, action = sunward["press"], sunward["action"]

STATE = """() => {
 const s=p.mission?.sunwardFlight||{}, t=target(),o=obj(),moon=returnPorts().moon;
 return {mode,step:step()?.kind,phase:s.phase,age:s.age,time:simTime,call:s.air,
   port:p.port,distance:Math.round(dist(flight.pos,moon.pos)),auto:flight.autoMode,
   queued:!!flight.berthQueued,route:s.routeGiven,marks:Object.keys(s.clock?.readings||{}),
   slot:s.clock?.slot, target:t?.name,objective:o?.name,order:assignmentText(),
   host:!!t?.returnPilot&&!t.dead,track:t&&canTrackContact(t)&&flight.auto!==t.id,
   ready:p.missiles&&missileReadiness(missileTarget())==='MISSILE READY',
   shield:p.bats&&p.shield<maxShield()*.38, repair:p.bots&&p.hull<maxHull()*.52,
   held:consoleHeld('KeyJ'), console:flight.consolePage,
   foes:returnFighters().length,kills:p.kills,hull:Math.ceil(p.hull),strip:p.greyfinTrace,
   table:!!step()?.captainMeeting,early:p.mission?.firstShot};
}"""


def fly(page, base, args):
    folder = args.frames
    shots = {}

    def frame(label):
        shots[label] = page.evaluate(STATE)
        page.screenshot(path=folder / (label + ".jpg"), quality=94)
        print(label, flush=True)
        (folder / "frames.json").write_text(json.dumps(shots, indent=2))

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

    page.goto(base + "review-starts.html?start=paledesk")
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='station'")
    action(page, "freightdesk:read")
    action(page, "freightdesk:continue")
    action(page, "launch")
    page.wait_for_function("mode==='flight' && p.mission?.sunwardFlight", timeout=90000)
    start = page.evaluate("simTime")
    expected = None
    last = -5
    firing = False
    old = None
    with (folder / "flight.jsonl").open("w") as output:
        while True:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=output, flush=True)
            stamp = tuple(
                row.get(k)
                for k in ("mode", "step", "phase", "call", "auto", "foes", "slot")
            )
            if stamp != old:
                print(
                    round(row["time"] - start),
                    stamp,
                    row["distance"],
                    row.get("target"),
                    row["hull"],
                    row["marks"],
                    flush=True,
                )
                old = stamp
            assert row["mode"] in ["flight", "approach", "station"], row
            assert row["time"] - start < 450, row
            if row["mode"] == "station":
                break
            cue = row.get("call")
            if cue and cue not in shots:
                frame(cue)
            phase = row["phase"]
            if (
                phase == "crossing"
                and row.get("route")
                and not row["queued"]
                and "course" not in shots
            ):
                page.keyboard.press("n")
                page.keyboard.press("F3")
                frame("course")
            if phase == "hails" and row["foes"] and row.get("slot") is None:
                i = len(row["marks"])
                if i < 3:
                    action(page, "sync:" + str(i))
                elif "strip" not in shots:
                    expected = page.evaluate(
                        "Object.values(p.mission.sunwardFlight.clock.readings)"
                    )
                    frame("strip")
            if phase == "combat":
                if "fight" not in shots:
                    key("console:Helm")
                    page.wait_for_function("flight.consoleLean>.98")
                    key("console:Combat")
                    page.wait_for_function("flight.consolePage==='Combat'")
                    frame("fight")
                if not row["host"]:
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
            if phase == "report" and "after" not in shots:
                page.mouse.up()
                if row["console"]:
                    key("console:close")
                frame("after")
                if not row["queued"]:
                    page.keyboard.press("n")
                    page.keyboard.press("F3")
            if row["mode"] == "approach" and "dock" not in shots:
                frame("dock")
            page.wait_for_timeout(160)
    frame("canteen")
    assert row["table"] and row["port"] == "California Minor", row
    assert not row.get("early") and "−11:00" in row["strip"]["readings"], row
    assert expected == row["strip"]["readings"]
    action(page, "captain:open")
    page.wait_for_function("copperStage?.live||document.querySelector('.captain-frame')?.naturalWidth>0")
    frame("strider")

    # Opening the invitation presents the arrival first. Let the captain
    # finish his recollection before comparing the live transponder strip.
    def advance(control):
        page.wait_for_function("!AudioDeck.isSpeaking()", timeout=45000)
        action(page, "captain:" + control)
        page.wait_for_timeout(220)

    advance("next")
    advance("next")
    frame("clocks")
    card = page.locator("[data-clock-card]")
    for name, offset in zip(("Oriel", "Brant", "Merle"), expected, strict=True):
        assert name + " " + offset in card.inner_text()
    advance("clock-" + str(expected.index("−11:00")))
    assert page.evaluate("!!p.greyfinTrace.signed")
    frame("signed")
    advance("next")
    advance("next")
    advance("next")
    frame("manifest-card")
    advance("attach")
    assert page.evaluate("p.greyfinRecord==='scan'")
    frame("attachment")
    advance("next")
    advance("duty")
    for _ in range(4):
        advance("next")
    page.wait_for_function("step()?.kind==='cruiserRun'")
    frame("rendezvous")
    saved = json.loads(page.evaluate("localStorage.getItem(slotKey('classic'))"))
    assert (
        saved["greyfinTrace"]["signed"]
        and saved["greyfinTrace"]["readings"] == expected
    )
    assert saved["greyfinRecord"] == "scan" and saved["striderReply"] == "duty"
    print("Cleared for Greyfin with clock strip and scan", expected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--canvas", action="store_true")
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    with sunward["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            headless=True,
            args=[
                "--mute-audio",
                "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader",
            ],
        )
        w, h = (1280, 720)
        page = browser.new_page(viewport=dict(width=w, height=h))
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
