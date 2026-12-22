"""Take Kade's plotted route from Cobalt work to Hollis's starting grid.

uv run --with playwright python scripts/play/cobalt-hollis.py SITE invited.json OUT
Use --phone for touch Canvas and --watch to ask Hollis about the watch.
Use a new folder. Accepts earned route, berth, lounge and departure saves.
Muted Chrome, normal game time. Stops before "Acknowledge and race".
Use --reload to confirm Continue holds the starting clock at the briefing.
Use --safe-grid to fail if the waiting pilot takes shield or hull damage.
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
 const m=p.mission,s=m?.wagerRace,t=target(),g=obj(),leg=wagerCourseControl();
 const near=e=>e&&Math.round(dist(e.pos,flight.pos));
 return {time:simTime,mode,tab:page,system:p.system,port:p.port,hull:p.hull,shield:p.shield,
   battery:p.bats&&p.shield<maxShield()*.35,repair:p.bots&&p.hull<maxHull()*.6,
   action:leg?.action,label:leg?.label,gap:near(g),goal:g?.name,focus:t?.name,locked:getE(flight.auto)?.name,
   auto:flight.autoMode,travel:flight.sequence?.kind|| (warp?'warp':transit?.lane?'lane':transit?'jump':null),
   orders:s?wagerOrders():wagerIntervalOrders(),radio:radio?.line,panel:flight.consolePage,lean:flight.consoleLean,
   room:step()?.wagerRoom,line:m?.wagerLine,race:step()?.kind==='wagerRace',phase:s?.phase,
   calls:s?.gallery?.calls,heard:s?.gallery?.heard,clock:s?.time,track:m?.wagerTrack,
   start:s?.falseStarts,grid:s&&Math.round(dist(flight.pos,wagerGrid())),view:lastPortTab};
}"""


def visit(page, args):
    seen = set()
    grid_health = None

    def mark(label):
        if label not in seen:
            seen.add(label)
            snap(page, args.folder, label)

    deadline = monotonic() + args.timeout
    with (args.folder / "flight.jsonl").open("w") as trace:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=trace, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert r["mode"] != "dead" and monotonic() < deadline, r
            if r["tab"] == "wagerStart":
                assert r["phase"] == "clearance" and not r["start"]
                saved = snap(page, args.folder, "grid")
                if args.safe_grid:
                    assert grid_health is not None
                    assert "damage" not in seen, grid_health
                return saved
            if r["mode"] == "station":
                assert r["port"] == "Battleship Wager", r
                if r["race"]:
                    assert r["track"] == "founders"
                    page.get_by_text("Race entry").first.scroll_into_view_if_needed()
                    mark("accepted")
                    action(page, "launch")
                    page.wait_for_function("mode==='flight'", timeout=60000)
                elif r["view"] == "wager":
                    cue = page.evaluate(
                        "wagerLines(wagerRoom())[p.mission.wagerLine||0]"
                    )
                    mark("lounge-" + cue)
                    if cue == "door":
                        choice = "watch" if args.watch else "fare"
                    elif cue == "offer":
                        choice = "sign"
                    else:
                        choice = "next"
                    action(page, "wager:" + choice)
                else:
                    mark("berthed")
                    action(page, "dock:wager")
                page.wait_for_timeout(520)
                continue
            system = r["system"].replace(" ", "-")
            if r["travel"] or r["mode"] != "flight":
                mark(system + "-" + (r["travel"] or r["mode"]))
            elif r["race"]:
                assert r["phase"] in ("grid", "countdown", "clearance"), r
                # No firing is permitted here. A nearby interceptor has
                # previously stripped both shields and hull during the wait.
                if r["grid"] < 85:
                    health = (r["hull"], r["shield"])
                    if grid_health and any(a < b for a, b in zip(health, grid_health)):
                        mark("damage")
                    grid_health = health
                mark("starting-" + r["phase"])
                if r["phase"] == "grid" and r["calls"]:
                    mark("feed-" + r["calls"][0])
                if r["phase"] == "countdown" and r["clock"] > 8:
                    mark("hold")
            elif r["battery"] or r["repair"]:
                if not r["panel"]:
                    cockpit(page, "console:Helm")
                elif r["panel"] != "Combat":
                    if r["lean"] > 0.95:
                        cockpit(page, "console:Combat")
                else:
                    cockpit(page, "flightcmd:" + ("KeyF" if r["battery"] else "KeyG"))
            elif r["panel"]:
                cockpit(page, "console:close")
            elif r["action"]:
                if not page.locator(f'[data-action="{r["action"]}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(240)
                mark(r["action"].split(":")[1].replace("/", "-").replace(" ", "-"))
                cockpit(page, r["action"])
            else:
                mark(system + "-route")
            page.wait_for_timeout(235)


def check_grid(page, args, result):
    # The clock may not start until the pilot acknowledges. Verify Continue
    # returns to the same briefing on the first attempt, without flying a lap.
    page.reload()
    page.wait_for_function("typeof startPilot==='function'")
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='menu' && page==='wagerStart'")
    page.wait_for_timeout(900)
    resumed = page.evaluate(STATE)
    assert resumed["phase"] == "clearance" and not resumed["start"], resumed
    assert resumed["clock"] == result["mission"]["wagerRace"]["time"]
    assert page.locator('[data-action="wager:start"]').is_visible()
    snap(page, args.folder, "continue")
    assert not page.page_errors(), page.page_errors()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=1800)
    parser.add_argument("--watch", action="store_true")
    parser.add_argument("--reload", action="store_true")
    parser.add_argument("--safe-grid", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["hollisCalled"] and pilot["rank"] == 11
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
            result = visit(page, args)
            assert result["mission"]["wagerRace"]["phase"] == "clearance"
            assert result["pumpReceipt"] == pilot["pumpReceipt"]
            assert result["mission"]["wagerTrack"] == "founders"
            if args.reload:
                check_grid(page, args, result)
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
