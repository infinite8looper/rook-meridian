"""Earn the next dispatch from the Walking Wages salvage in the west smog.

uv run --with playwright python scripts/play/greyhaven-trader.py \
  SITE quay94phone/next.json wages
Use the current local build URL for SITE, the sealed pilot from greyhaven-arrival.py and an empty output folder.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

tools = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
action, restore, snap = (tools[k] for k in ("action", "restore", "snap"))

STATE = """()=>{
 const guide=wreckLeadGuide(),w=world.find(e=>e.name==='Walking Wages'),t=target(),m=world.find(e=>e.wreckLead==='Walking Wages');
 return {guide:guide?.title,hint:guide?.hint,button:guide?.control?.action,command:guide?.control?.command,mode,page,system:p.system,port:p.port,chapter:p.chapter,age:simTime,rank:p.rank,credits:p.credits,
 worth:pilotWorth(),order:independentBrief(),hull:p.hull,shield:p.shield,pos:flight.pos,auto:getE(flight.auto)?.name,
 target:t?.name,autoMode:flight.autoMode,cruise:flight.cruise,speed:flight.speed,
 waypoint:m?.pos,distance:m&&Math.round(dist(flight.pos,m.pos)),radio:radio?.line,
 visible:w&&sensorVisible(w),gap:w&&Math.round(dist(w.pos,flight.pos)),opened:w&&graveState(w)?.open,
 claim:w&&graveState(w)?.claimed,pods:world.filter(e=>e.kind==='salvage'&&!e.dead&&e.burialSerial).length,
 checked:p.kadeCheckedIn,invited:p.quillDispatch,course:p.quillCourse};
}"""


def search(page, folder):
    action(page, "dock:bar")
    page.wait_for_timeout(500)
    lead = "wrecklead:Walking%20Wages"
    for key in ("rumor", "round", lead):
        button = page.locator(f'button[data-action="{key}"]:visible').first
        button.scroll_into_view_if_needed()
        assert button.is_enabled()
        assert button.evaluate(
            """el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}"""
        ), key
    snap(page, folder, "bar")
    action(page, lead)
    page.wait_for_timeout(420)
    snap(page, folder, "marked")
    key = page.evaluate("chartSelectedContact()?.kind==='waypoint'&&chart.selected")
    assert key, page.evaluate(STATE)
    action(page, "chartgoto:" + str(key))
    action(page, "launch")
    page.wait_for_function("mode==='flight'", timeout=75000)
    snap(page, folder, "launch")
    assert page.evaluate("target()?.kind==='waypoint'"), page.evaluate(STATE)
    tools["cockpit"](page, "deckpage:orders")


def fly(page, folder, timeout):
    stop = monotonic() + timeout
    seen = set()
    with (folder / "path.jsonl").open("w") as log:
        while monotonic() < stop:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=log, flush=True)
            assert row["mode"] == "flight" and not page.page_errors(), row
            command = row.get("command")
            if command in ["plot", "scan", "close", "target"]:
                button = row["button"]
                if not page.locator(f'[data-action="{button}"]:visible').count():
                    tools["cockpit"](page, "deckpage:orders")
                else:
                    if command not in seen:
                        snap(page, folder, command)
                        seen.add(command)
                    tools["cockpit"](page, button)
            for gap in [30000, 10000, 5000, 2000]:
                if row["gap"] < gap and gap not in seen:
                    page.screenshot(path=folder / f"approach-{gap}.jpg", quality=94)
                    seen.add(gap)
            if row.get("target") == "Walking Wages" and row.get("visible"):
                snap(page, folder, "discovery")
                break
            page.wait_for_timeout(350)
        else:
            raise AssertionError(row)
    page.keyboard.press("l")
    page.wait_for_timeout(220)
    action(page, "contactband:Loot")
    wreck = (
        page.locator('[data-action^="contact:"]').filter(has_text="Walking Wages").first
    )
    key = wreck.get_attribute("data-action").split(":")[1]
    wreck.tap()
    snap(page, folder, "contacts")
    action(page, "goto:" + key)
    page.wait_for_function(
        "mode==='flight'&&target()?.name==='Walking Wages'&&!flight.auto&&flight.speed<8",
        timeout=75000,
    )
    page.keyboard.press("o")
    snap(page, folder, "cradle")
    print(page.evaluate(STATE), flush=True)
    page.keyboard.down("j")
    try:
        page.wait_for_function("graveState(target())?.open", timeout=6000)
    finally:
        page.keyboard.up("j")
    snap(page, folder, "released")
    page.keyboard.press("b")
    snap(page, folder, "tractor")
    page.wait_for_function("p.rank>=9", timeout=25000)
    snap(page, folder, "rank")
    page.wait_for_function("!!p.quillDispatch", timeout=60000)
    page.wait_for_timeout(300)
    snap(page, folder, "invited")
    page.wait_for_function("!!p.quillCourse", timeout=60000)
    result = snap(page, folder, "next")
    print(result["quillPath"], page.evaluate(STATE), flush=True)
    assert not page.page_errors(), page.page_errors()
    assert result["quillPath"][-1] == "Cambridge"
    assert result["lanternInquiry"]["route"] == "carry"
    assert (
        result["quillCourse"] and result["rank"] == 9 and result["storyWork"]["earned"]
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=600)
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--disable-webgl"]
        )
        page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
        page.set_default_timeout(9000)
        try:
            restore(page, args.site, args.save)
            print(page.evaluate(STATE), flush=True)
            if page.evaluate("mode==='station'"):
                search(page, args.folder)
            fly(page, args.folder, args.timeout)
        except Exception:
            snap(page, args.folder, "failure")
            print(page.evaluate(STATE), page.page_errors(), flush=True)
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
