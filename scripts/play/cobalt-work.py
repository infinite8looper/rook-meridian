"""Earn rank 11 on a Cobalt Crossing strike and listen for Kade.

uv run --with playwright python scripts/play/cobalt-work.py SITE settled.json OUT
Use a new folder. --phone uses touch Canvas, --rescue chooses Silence the battery
instead of Clear the siege. Restore an earned pilot after the payroll hearing
or any autosave from the strike. Flight runs at game speed in muted Chrome.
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
 const m=p.mission,s=m?.strike,g=strikeGuide(),goal=obj(),t=target();
 const near=e=>e&&Math.round(dist(e.pos,flight.pos));
 return {time:simTime,mode,rank:p.rank,credits:p.credits,worth:pilotWorth(),hull:p.hull,shield:p.shield,
  battery:p.bats&&p.shield<maxShield()*.35,repair:p.bots&&p.hull<maxHull()*.6,phase:s?.phase,
  engaged:s?.engaged,cleared:s?.cleared,clock:s?.time,loss:s?.destroyed,screen:s?.screen,cover:s?.cover,
  title:g?.title,hint:g?.hint,action:g?.control?.action,key:g?.control?.key,goal:goal?.strikeRole,
  focus:t?.strikeRole,host:!!t&&isHostile(t),track:!!t&&canTrackContact(t),gap:near(goal),range:near(t),
  health:t?.health,armor:t?.shield,support:strikeActor('support')?.health,
  foes:["west","east","lead","wing"].filter(role=>strikeActor(role)),panel:flight.consolePage,
  lean:flight.consoleLean,held:consoleHeld('KeyJ'),auto:flight.autoMode,locked:flight.auto===t?.id,
  sequence:flight.sequence?.kind,lane:!!transit,shot:strikeCameraActive(),order:assignmentText(),
  radio:radio?.line,call:p.wagerDispatch?.delay,called:p.hollisCalled,course:!!p.wagerCourse,work:p.storyWork};
}"""


def prepare(page, args):
    snap(page, args.folder, "start")
    needed = page.evaluate("p.storyWork.target-pilotWorth()")
    assert needed > 0
    lead = f"Earn {needed:,} cr more in net worth for rank 11."
    page.get_by_text(lead).first.scroll_into_view_if_needed()
    page.get_by_text("Visit dispatch").first.scroll_into_view_if_needed()
    snap(page, args.folder, "mission-desk")
    action(page, "log")
    page.get_by_text(lead).first.scroll_into_view_if_needed()
    snap(page, args.folder, "log")
    action(page, "back")
    action(page, "dock:outfit")
    action(page, "armtab:upgrades")
    for part in ("bats", "bats", "bots", "bots"):
        if page.locator(f'[data-action="supply:{part}"]').first.is_enabled():
            action(page, "supply:" + part)
    if page.locator('[data-action="baymenu"]').is_visible():
        action(page, "baymenu")
    action(page, "dock:dispatch")
    title = "Silence the battery" if args.rescue else "Clear the siege"
    for _ in range(7):
        idx = page.evaluate("name=>jobs().findIndex(j=>j.title===name)", title)
        if idx >= 0:
            break
        action(page, "refreshjobs")
    assert idx >= 0
    key = f"commission:{idx}"
    lead = page.locator(f'[data-action="{key}"]').first
    lead.scroll_into_view_if_needed()
    snap(page, args.folder, "posting")
    action(page, key)
    snap(page, args.folder, "brief")
    action(page, f"job:{idx}")
    page.wait_for_function("mode==='flight'", timeout=60000)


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
            assert r["mode"] == "flight" and monotonic() < deadline, r
            phase = r["phase"]
            if r["sequence"] or r["lane"]:
                mark(r["sequence"] or "lane")
                page.wait_for_timeout(250)
                continue
            attack = phase and r["host"] and r["focus"] and r["focus"] == r["goal"]
            if attack:
                # Track only accepts moving ships. The second battery can be
                # directly aft, well within firing range but outside the arc.
                # Use Go To to get the nose on each stationary gun.
                approach = not r["track"] and not r["locked"] and r["range"] > 115
                panel = "Nav" if approach else "Combat"
                if r["panel"] != panel:
                    release()
                    if not r["panel"]:
                        cockpit(page, "console:Helm")
                    elif r["lean"] > 0.95:
                        cockpit(page, "console:" + panel)
                elif approach:
                    cockpit(page, "flightcmd:F2")
                elif r["battery"] or r["repair"] or (r["track"] and not r["locked"]):
                    release()
                    cockpit(
                        page,
                        "flightcmd:"
                        + (
                            "KeyF"
                            if r["battery"]
                            else "KeyG"
                            if r["repair"]
                            else "track"
                        ),
                    )
                elif not r["held"]:
                    fire()
                else:
                    mark("guns-" + r["focus"])
                page.wait_for_timeout(115)
                continue
            release()
            if r["panel"]:
                cockpit(page, "console:close")
                page.wait_for_timeout(170)
                continue
            if not phase:
                assert r["rank"] == 11, r
                if r["called"]:
                    mark("call")
                if r["course"] and r["call"] is None:
                    page.wait_for_timeout(650)
                    return snap(page, args.folder, "invited")
            elif r["shot"]:
                mark("breakup" if r["loss"] else "torpedo")
            elif r["action"]:
                if not page.locator(f'[data-action="{r["action"]}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(240)
                mark(phase + "-" + r["key"])
                cockpit(page, r["action"])
            else:
                mark(phase)
            page.wait_for_timeout(160 if r["engaged"] else 275)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=720)
    parser.add_argument("--rescue", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["shiftSettled"]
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
            if not pilot.get("mission") and pilot.get("port"):
                prepare(page, args)
            payment = page.evaluate(
                "p.mission?.strike && p.credits+p.mission.def.reward"
            )
            result = fly(page, args)
            if payment is not None:
                # Fighter bounties may have been added during the run.
                assert result["credits"] >= payment
            assert (
                result["rank"] == 11
                and result["hollisCalled"]
                and result["wagerCourse"]
                and not result.get("wagerDispatch")
                and result["storyWork"]["earned"]
                and not result.get("mission")
            )
            assert result["pumpReceipt"] == pilot["pumpReceipt"]
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
