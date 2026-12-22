"""Fly an ordinary Azure Coast contract during Hasumi's rank interval.

uv run --with playwright python scripts/play/hasumi-rank.py SITE continued.json OUT
Start from coast-flight.py's ferry meeting. Use a fresh output directory.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))

FLIGHT = """()=>{
 const g=obj(),t=target(),near=e=>e&&Math.round(dist(flight.pos,e.pos));
 return {mode,time:simTime,order:p.mission?assignmentText():independentBrief(),step:p.mission?.step,
   active:!!p.mission,goal:g?.name,kind:g?.kind,range:near(g),target:t?.name,hp:g?.health,energy:flight.energy,
   missiles:p.missiles,rack:missilePanelStatus(t),
   lock:getE(flight.auto)?.name,targetShield:g?.shield,shield:p.shield,hull:p.hull,bots:p.bots,bats:p.bats,
   credits:p.credits,worth:pilotWorth(),earned:!!p.storyWork?.earned,projector:projectorOnline()};
}"""


def fly(page, folder):
    key = page.keyboard.press

    def click(k):
        kit["action"](page, k)

    def snap(name):
        assert not page.page_errors()
        return kit["snap"](page, folder, name)

    click("dock:dispatch")
    snap("dispatch")
    click("dock:market")
    snap("market")
    click("pickware:8")
    click("tradebid:compare")
    snap("comparison")
    click("back")
    click("service")
    snap("service")
    page.locator('[data-action^="allrepairs:"]').click()
    click("armtab:upgrades")
    click("supply:bats")
    click("supply:bots")
    click("dock:dispatch")
    line = (
        page.locator('[data-action^="readposting:"]')
        .filter(has_text="Platform near Azure Coast")
        .first
    )
    number = line.get_attribute("data-action").split(":")[1]
    line.click()
    contract = snap("platform-contract")
    click("takeposting:" + number)
    page.wait_for_function("mode==='flight'", timeout=35000)
    key("n")
    key("F2")
    snap("depart")
    page.wait_for_function("obj()?.kind==='enemy'", timeout=90000)
    key("n")
    key("F2")
    page.keyboard.down("j")
    try:
        snap("attack")
        page.wait_for_function("obj()&&dist(flight.pos,obj().pos)<=1900", timeout=22000)
        key("o")
        snap("scan")
        stop = monotonic() + 60
        while True:
            r = page.evaluate(FLIGHT)
            if r["mode"] != "flight" or not r["active"]:
                break
            assert monotonic() < stop, r
            if r["shield"] < 35 and r["bats"]:
                key("f")
            if r["hull"] < 65 and r["bots"]:
                key("g")
            page.wait_for_timeout(180)
    finally:
        page.keyboard.up("j")
    assert r["mode"] == "flight" and r["credits"] >= contract["credits"] + 7600, r
    key("Shift+b")
    page.wait_for_timeout(600)
    snap("paid")
    key("l")
    port = (
        page.locator('[data-action^="contact:"]')
        .filter(has_text="Azure Coast Planet")
        .first
    )
    target = port.get_attribute("data-action").split(":")[1]
    port.click()
    snap("return")
    click("contactdock:" + target)
    snap("returndock")
    page.wait_for_function("mode==='station'", timeout=100000)
    snap("home")
    click("dock:dispatch")
    snap("dispatch-2")


def clear_patrol(page, folder):
    key = page.keyboard.press
    page.wait_for_function("obj()?.kind==='enemy'", timeout=72000)

    def command(k):
        kit["cockpit"](page, k)

    command("console:Helm")
    page.wait_for_timeout(650)
    command("console:Combat")
    page.wait_for_timeout(360)
    seen = set()
    stop = monotonic() + 600
    page.keyboard.down("j")
    try:
        with (folder / "patrol.jsonl").open("w") as trace:
            while True:
                r = page.evaluate(FLIGHT)
                print(json.dumps(r), file=trace, flush=True)
                if not r["active"]:
                    break
                assert monotonic() < stop and r["mode"] == "flight", r
                if r["kind"] == "enemy" and (
                    r["target"] != r["goal"] or r["lock"] != r["goal"]
                ):
                    key("n")
                    command("flightcmd:track")
                if (
                    r["target"] == r["goal"]
                    and r["rack"] == "MISSILE READY"
                    and r["range"] > 120
                ):
                    key("q")
                if r["shield"] < 30 and r["bats"]:
                    key("f")
                if r["hull"] < 60 and r["bots"]:
                    key("g")
                if r.get("goal") not in seen:
                    seen.add(r["goal"])
                    kit["snap"](page, folder, "hostile-" + str(len(seen)))
                    key("Shift+b")
                page.wait_for_timeout(200)
    finally:
        page.keyboard.up("j")
    key("Shift+b")
    page.wait_for_timeout(700)
    kit["snap"](page, folder, "patrol-end")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument(
        "--patrol",
        action="store_true",
        help="Try the Tin Roof patrol after the platform or from its own combat save.",
    )
    args = parser.parse_args()
    args.folder.mkdir(parents=True, exist_ok=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        b = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            page = b.new_page(viewport={"width": 1360, "height": 765})
            kit["restore"](page, base, args.save)
            if args.patrol:
                if page.evaluate("mode==='station'"):
                    kit["action"](page, "dock:dispatch")
                    row = (
                        page.locator('[data-action^="readposting:"]')
                        .filter(has_text="Tin Roof patrol")
                        .first
                    )
                    number = row.get_attribute("data-action").split(":")[1]
                    row.click()
                    kit["snap"](page, args.folder, "tin-roof")
                    kit["action"](page, "takeposting:" + number)
                    page.wait_for_function("mode==='flight'", timeout=35000)
                    page.keyboard.press("n")
                    page.keyboard.press("F2")
                    kit["snap"](page, args.folder, "patrol")
                clear_patrol(page, args.folder)
            else:
                fly(page, args.folder)
            assert not page.page_errors()
        finally:
            b.close()


if __name__ == "__main__":
    main()
