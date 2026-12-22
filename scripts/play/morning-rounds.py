"""Follow Mina and Jori from a recovered suit to the Hearth apron using Chrome."""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

flight = run_path(str(Path(__file__).with_name("greyfin-flight.py")))
action, cockpit, preview = flight["action"], flight["cockpit"], flight["preview"]
STATE = """() => {
 const b=p.mission?.bounty,s=step(),t=target(),o=obj(),c=patrolHelmControl()||departureHelmControl();
 return {mode,system:p.system,step:s?.kind,leg:s?.leg,active:b?.active,relief:b?.relief,warned:b?.warned,
    host:t&&t.bountyLeg!=null&&!t.dead,marked:o&&o.bountyLeg!=null&&!o.dead,track:t&&canTrackContact(t)&&flight.auto!==t.id,
    count:world.filter(e=>e.bountyLeg!=null&&!e.dead).length,
    time:simTime,held:consoleHeld('KeyJ'),view:flightBroadcastName(),panel:flight.consolePage,helm:flight.autoMode,
    gap:o&&Math.round(dist(o.pos,flight.pos)),goal:o?.name,selected:t?.name,key:c?.action,order:assignmentText(),radio:radio?.line,
    rank:p.rank,credits:p.credits,hull:p.hull,kills:p.kills,relay:p.oltRelay?.age,missiles:p.missiles,
    salvage:world.some(areaTractorCargo),worth:pilotWorth(),
    decoy:p.cm&&bolts.some(e=>e.who==='enemy'&&e.track&&!e.victim&&!e.decoy&&dist(e.pos,flight.pos)<450),
    mine:p.mines&&world.some(e=>e.bountyLeg!=null&&!e.dead&&dist(e.pos,flight.pos)<185&&V.dot(flight.direction[2],V.sub(e.pos,flight.pos))<-38),
    hp:t?.health,screen:t?.shield,energy:flight.energy,ready:p.missiles&&missileReadiness(missileTarget())==='MISSILE READY',course:p.departureCourse,invited:p.departureInvited,
    got:p.paleWatch?.ferry?.early,receipt:p.paleWatch?.ferry?.line,
    shield:p.bats&&p.shield<maxShield()*.38,repair:p.bots&&p.hull<maxHull()*.52,transit:!!transit};
}"""


def fly(page, base, args):
    frames = args.frames
    seen = set()

    def snap(label):
        if label in seen:
            return
        seen.add(label)
        page.screenshot(path=frames / (label + ".jpg"), quality=95)
        saved = page.evaluate("localStorage.getItem(slotKey('classic'))")
        if saved:
            (frames / (label + ".json")).write_text(saved)

    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate(
        "s=>localStorage.setItem(slotKey('classic'),s)", args.save.read_text()
    )
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='station'&&atPaleWatch()")
    if not args.stock:
        action(page, "dock:outfit")
        for _ in range(2):
            for key in ("pickware:8", "transact", "fit:add"):
                action(page, key)
        action(page, "armtab:upgrades")
        if page.locator('[data-action="supply:bats"]').first.is_enabled():
            action(page, "supply:bats")
        for _ in range(4):
            if page.locator('[data-action="supply:missiles"]').first.is_enabled():
                action(page, "supply:missiles")
        snap("refit")
        print(page.evaluate("[p.credits,p.mounts,p.missiles,pilotWorth()]"), flush=True)
    action(page, "dock:dispatch")
    ferry = page.locator('button[data-action^="reviewferry:"]:visible').first
    ferry.click()
    snap("posting")
    action(page, "takeposting:" + ferry.get_attribute("data-action").split(":")[1])
    page.wait_for_function("p.mission?.def?.patrolCall?.ward")
    if page.evaluate("mode==='station'&&!flight.portRequest"):
        action(page, "launch")
    page.wait_for_function("mode==='flight'", timeout=90000)
    snap("start")
    prev = None
    lastMine = lastDecoy = -10
    strafing = False
    last = -5
    deadline = monotonic() + 660
    firing = False
    with (frames / "flight.jsonl").open("w") as out:
        while True:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=out, flush=True)
            stamp = [
                row.get(k)
                for k in (
                    "mode",
                    "step",
                    "active",
                    "count",
                    "relief",
                    "warned",
                    "helm",
                    "view",
                    "course",
                    "system",
                )
            ]
            if stamp != prev:
                print(
                    round(row["time"]),
                    stamp,
                    row.get("goal"),
                    row.get("order"),
                    flush=True,
                )
                prev = stamp
            assert monotonic() < deadline and row["mode"] in [
                "station",
                "approach",
                "flight",
            ], row
            if row["mode"] == "station":
                break
            key = row.get("key") or ""
            if row["mode"] != "flight" or row.get("transit"):
                snap("dock-" + row["system"])
            elif row.get("step") == "bounty" and not row.get("active"):
                if key.startswith("patrolhelm:course"):
                    if not page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, "deckpage:orders")
                    action(page, key)
                    snap("route")
            elif row.get("step") == "bounty":
                snap("intercept")
                waiting = (
                    not args.late and not row.get("warned") and not row.get("relief")
                )
                if waiting and key.startswith(("patrolhelm:select", "patrolhelm:scan")):
                    action(page, key)
                    page.wait_for_timeout(100)
                    continue
                if row.get("warned"):
                    snap("warned")
                if row.get("relief"):
                    snap("reserve")
                if not row.get("host"):
                    page.keyboard.press("n" if row.get("marked") else "r")
                    row = page.evaluate(STATE)
                if row.get("host"):
                    if row.get("track"):
                        page.keyboard.press("F2")
                    if not waiting:
                        if row.get("panel") != "Combat":
                            cockpit(page, "console:Helm")
                            page.wait_for_function("flight.consoleLean>.98")
                            cockpit(page, "console:Combat")
                            page.wait_for_function("flight.consolePage==='Combat'")
                        if not row["held"]:
                            if firing:
                                page.mouse.up()
                            cockpit(page, "flighthold:KeyJ", True)
                            firing = True
                        if row["ready"] and row["time"] - last > 1.55:
                            page.keyboard.press("q")
                            last = row["time"]
                if not waiting and not strafing:
                    page.keyboard.down("d")
                    strafing = True
                if row["decoy"] and row["time"] - lastDecoy > 2:
                    page.keyboard.press("y")
                    lastDecoy = row["time"]
                if row["mine"] and row["time"] - lastMine > 5:
                    page.keyboard.press("h")
                    lastMine = row["time"]
                if row["salvage"]:
                    page.keyboard.press("b")
                if row["shield"]:
                    page.keyboard.press("f")
                if row["repair"]:
                    page.keyboard.press("g")
            else:
                if firing:
                    page.mouse.up()
                    firing = False
                if strafing:
                    page.keyboard.up("d")
                    strafing = False
                if row.get("relay") is not None:
                    snap("relay-" + str(int(row["relay"])))
                if row.get("panel") and not row["view"]:
                    cockpit(page, "console:close")
                if row.get("step") == "terminalClosing":
                    snap("closing")
                if row.get("receipt"):
                    assert row["got"] != args.late, row
                    snap("paid")
                if row.get("receipt") and not row.get("relay") and row.get("salvage"):
                    page.keyboard.press("b")
                if row.get("invited"):
                    snap("invited")
                if row.get("course") and key.startswith("departurehelm:"):
                    snap("course-" + row["system"])
                    if not page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, "deckpage:orders")
                    action(page, key)
            page.wait_for_timeout(200)
    snap("arrival")
    assert page.evaluate(
        "p.system==='New York'&&p.port==='Manhattan'&&p.greyfinTrace.signed&&p.paleWatch.copy==='yard'"
    )

    page.wait_for_function("atDeparturePad()")
    if page.locator('[data-action="departure:open"]:visible').count():
        action(page, "departure:open")
    for i in range(20):
        page.wait_for_function(
            "document.querySelector('.dialogue-frame')?.naturalWidth>0"
        )
        snap("roll-" + str(i))
        if page.locator('[data-action="departure:review"]:visible').count():
            break
        action(page, "departure:next")
    action(page, "departure:review")
    snap("plan")
    action(page, "departure:message")
    expected = "ferry" if args.late else "pie"
    assert page.evaluate(
        "k=>p.paleWatch.openedGreeting===k&&document.body.innerText.includes(oltLines['Jori Olt'][k])",
        expected,
    )
    snap("letter")
    action(page, "departure:close")
    action(page, "departure:join")
    snap("signed")
    page.reload()
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("atDeparturePad()&&p.mission.departure.room==='accepted'")
    assert page.evaluate(
        "k=>!p.paleWatch.receiver&&archivedOltLetter()[0]===oltLines['Jori Olt'][k]",
        expected,
    )
    snap("continued")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("site", "save", "frames"):
        parser.add_argument(key, type=Path)
    for key in ("late", "canvas", "stock"):
        parser.add_argument("--" + key, action="store_true")
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    with preview(str(args.site)) as base, sync_playwright() as pw:
        b = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader",
            ],
        )
        page = b.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        try:
            fly(page, base, args)
            assert not errors, errors
        except Exception:
            page.screenshot(path=args.frames / "failure.jpg")
            print(errors)
            raise
        finally:
            b.close()


if __name__ == "__main__":
    main()
