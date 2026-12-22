"""Fly home with Senet, inspect the rack and follow the next lead in muted Chrome.

uv run --with playwright python scripts/play/greyhaven-home.py SITE homeward.json OUT --reload --recover
Use a fresh folder. --phone uses touch and Canvas. --reload checks the notebook
on Continue. Pass a saved landing or handover checkpoint to repeat a shorter leg.
JSON paired with each frame is the game's latest autosave. Live Orders and
dialogue are logged separately. The flight runs at normal speed. --recover
continues the optional Lost consignment job through delivery and Voss's reply.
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
 const m=p.mission,s=m?.expeditionState,run=s?.homeFlight;
 const guide=greyhavenEscortGuide()||nightShiftApproach()||recoveryGuide();
 const goal=obj(),t=target(),range=e=>e&&Math.round(dist(flight.pos,e.landingRing||e.pos));
 const port=ui.querySelector('.deck-terminal.port[data-page=orders] .deck-scroll');
 return {mode,time:simTime,chapter:p.chapter,port:p.port,leg:s?.leg,phase:s?.phase,step:m?.step,
   age:s?.age,hull:p.hull,heard:run?.heard,open:run?.open,released:run?.released,
   waiting:run?.waiting,marked:run?.marked,action:guide?.control?.action,label:guide?.control?.label,
   order:assignmentText(),title:guide?.title,hint:guide?.hint,
   orders:port&&[port.scrollWidth,port.clientWidth,port.scrollHeight,port.clientHeight],
   goal:goal?.name,range:range(goal),focus:t?.name,gap:range(t),
   lane:!!transit?.lane,sequence:flight.sequence?.kind,surface:flight.sequence?.surfaceAge,
   lock:getE(flight.auto)?.name,helm:flight.autoMode,radio:radio?.line,
   cue:Object.keys(quillTalk).find(k=>quillTalk[k][1]===radio?.line),
   recovery:m?.recovery?.phase,identified:m?.recovery?.identified,aboard:m?.recovery?.aboard,
   carrier:t?.recoveryRole==='carrier',shield:t?.shield,panel:flight.consolePage,lean:flight.consoleLean,
   track:canTrackContact(t)&&flight.autoMode!=='track'};
}"""


def fly(page, args, label):
    deadline = monotonic() + args.timeout
    seen = set()

    def mark(key):
        if key not in seen:
            seen.add(key)
            snap(page, args.folder, key)

    with (args.folder / (label + ".jsonl")).open("w") as out:
        while True:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=out, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < deadline and row["mode"] != "dead", row
            if row["mode"] == "station":
                mark(label + "-landed")
                return
            if label == "freight":
                assert row["recovery"], row
                mark("freight-" + row["recovery"])
                # Scan first, then use short bursts. Stop as soon as the
                # shield drops so the pilot can surrender the sealed cases.
                if (
                    row["recovery"] == "intercept"
                    and row["identified"]
                    and row["carrier"]
                    and row["shield"] > 0
                    and not row["action"]
                ):
                    if not row["panel"]:
                        cockpit(page, "console:Helm")
                    elif row["panel"] != "Combat":
                        if row["lean"] > 0.95:
                            cockpit(page, "console:Combat")
                    elif row["track"]:
                        cockpit(page, "flightcmd:track")
                    else:
                        cockpit(page, "flighthold:KeyJ")
                    page.wait_for_timeout(120)
                    continue
                if row["panel"]:
                    cockpit(page, "console:close")
                    page.wait_for_timeout(300)
                    continue
            cue = row.get("cue") or ""
            if cue.startswith("home") or cue == "surrender":
                mark(cue)
            if row["lane"]:
                mark("lane")
            elif row.get("sequence"):
                mark(label + "-dock")
                if (row.get("surface") or 0) >= 7:
                    mark("descent")
            elif row.get("action") and row["mode"] == "flight":
                key = row["action"]
                if not page.locator(f'[data-action="{key}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(300)
                if args.phone:
                    port = page.locator(
                        ".deck-terminal.port[data-page=orders] .deck-scroll"
                    )
                    assert port.evaluate(
                        "s=>s.scrollHeight<=s.clientHeight+1&&s.scrollWidth<=s.clientWidth+1"
                    ), row
                mark(label + "-" + key.replace("/", "-").replace(":", "-"))
                cockpit(page, key)
            page.wait_for_timeout(260)


def shop(page, args, pilot):
    if not page.evaluate("!!p.mission.shopVisit"):
        action(page, "dock:expedition")
    seen = set()
    deadline = monotonic() + args.timeout
    with (args.folder / "shop.jsonl").open("w") as log:
        while True:
            row = page.evaluate("""()=>{
             const v=p.mission?.shopVisit;
             return {key:v?.key,age:v?.age,reading:v?.reading,chapter:p.chapter,panels:p.senetPanels,
              line:ui.querySelector('.hearth-dialogue p')?.innerText,order:assignmentText()};
            }""")
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < deadline, row
            if row["chapter"] == 5:
                break
            key = row["key"]
            if key not in seen:
                seen.add(key)
                print(json.dumps(row, ensure_ascii=False), file=log, flush=True)
                snap(page, args.folder, key)
            if key == "shopRack":
                assert row["panels"] == "aboard"
                if page.evaluate("broughtBlueCopy()"):
                    if not row.get("reading"):
                        action(page, "expedition:copy")
                    page.wait_for_function("p.mission.shopVisit.copyFocus===1")
                    snap(page, args.folder, "copy")
                    if args.reload:
                        page.reload()
                        action(page, "campaigns")
                        action(page, "slot:classic")
                        page.wait_for_function("mode==='station'")
                        assert page.evaluate("p.mission.shopVisit.reading")
                        snap(page, args.folder, "resumed-copy")
                    note = page.locator(".hearth-dialogue p").inner_text()
                    print(note, flush=True)
                    prefix = (
                        "Six from the trench"
                        if pilot["docketCustody"] == "tally"
                        else "Two signatures"
                    )
                    assert note.startswith(prefix), note
                    action(page, "expedition:flip")
                    page.wait_for_function(
                        "p.mission.shopVisit.pageTurn===Number(p.mission.shopVisit.numberUp)"
                    )
                    snap(page, args.folder, "reverse")
                    action(page, "expedition:copy")
                action(page, "expedition:receipt")
                assert page.evaluate("p.senetPanels==='delivered'")
            elif key == "shopLast":
                assert row["panels"] == "delivered"
                action(page, "expedition:next")
            page.wait_for_timeout(300)


def night_shift(page, args, result):
    if page.evaluate("p.port==='Leeds'"):
        assert page.evaluate("nightShiftLead()==='bearings'")
        # Cover both bills with the two earned pilots. Either choice is open
        # to either pilot in the game.
        choice = "baker" if result["docketCustody"] == "tally" else "tobin"
        if not result.get("quayBreakfast"):
            action(page, "pantry:" + choice)
            note = snap(page, args.folder, "breakfast")
            assert note["credits"] == result["credits"] - (
                48 if choice == "baker" else 0
            )
            assert note["storyWork"] == result["storyWork"]
        action(page, "dock:dispatch")
        page.locator('[data-action="shiftchart"]').first.scroll_into_view_if_needed()
        snap(page, args.folder, "dispatch")
        action(page, "shiftchart")
        snap(page, args.folder, "cobalt")
        assert page.evaluate(
            "page==='map'&&getE(chart.selected).name===pumpPort&&!p.mission"
        )
        action(page, "chartgoto:" + str(page.evaluate("chart.selected")))
        assert page.evaluate("p.launchTarget===pumpPort")
        action(page, "launch")
        page.wait_for_function("mode==='flight'", timeout=60000)
    if page.evaluate("mode!=='station'"):
        fly(page, args, "cobalt")
    assert page.evaluate("p.port===pumpPort")
    if page.evaluate("p.quayBreakfast?.reply&&!p.quayBreakfast.read"):
        action(page, "pantry:file")
    if args.recover:
        action(page, "dock:outfit")
        action(page, "armtab:upgrades")
        if page.locator('[data-action="supply:repair"]').first.is_enabled():
            action(page, "supply:repair")
        snap(page, args.folder, "serviced")
        if page.locator('[data-action="baymenu"]').is_visible():
            action(page, "baymenu")
    action(page, "dock:dispatch")
    card = (
        page.locator('button[data-action^="commission:"]')
        .filter(has_text="Lost consignment")
        .first
    )
    card.scroll_into_view_if_needed()
    snap(page, args.folder, "pump-dispatch")
    key = card.get_attribute("data-action")
    action(page, key)
    snap(page, args.folder, "brief")
    accept = "job:" + key.split(":")[1]
    button = page.locator(f'button[data-action="{accept}"]')
    assert button.is_enabled(), page.locator(".commission-brief").inner_text()
    action(page, accept)
    page.wait_for_function("mode==='flight'", timeout=60000)
    assert page.evaluate(
        "p.mission.def.title==='Lost consignment'&&p.mission.recovery.phase==='log'"
    )
    snap(page, args.folder, "recovery")


def recover(page, args):
    if page.evaluate("mode!=='station'"):
        fly(page, args, "freight")
    assert page.evaluate("atFreightDesk()")
    action(page, "dock:dispatch")
    snap(page, args.folder, "register")
    action(page, "recoveryhandoff:call")
    amount = page.evaluate("p.credits+p.mission.def.reward")
    action(page, "recoveryhandoff:deliver")
    assert page.evaluate("p.shiftDelivered&&!p.mission&&p.credits") == amount
    if not page.evaluate("atPumpDesk()"):
        action(page, "dock:dispatch")
    snap(page, args.folder, "payment")
    action(page, "recoveryhandoff:listen")
    page.wait_for_function(
        "pumpMonitor?.stage>=4&&pumpMonitor.pressure>0", timeout=45000
    )
    snap(page, args.folder, "pump")
    page.wait_for_function("p.pumpReceipt.heard", timeout=30000)
    action(page, "recoveryhandoff:file")
    assert page.evaluate("p.pumpReceipt.filed")
    snap(page, args.folder, "filed")


def run(page, args, pilot):
    if args.recover and page.evaluate("!!p.mission?.recovery"):
        recover(page, args)
        return
    if page.evaluate("p.chapter===4"):
        if page.evaluate("mode!=='station'"):
            fly(page, args, "home")
        assert page.evaluate("p.port==='Leeds'&&expeditionRoom()==='shop'")
        shop(page, args, pilot)
    result = snap(page, args.folder, "next")
    assert result["chapter"] == 5 and result["senetSheltered"]
    assert result["senetPanels"] == "delivered"
    for key in ("docketCustody", "vossQuestion", "havenStone"):
        assert result.get(key) == pilot.get(key), key
    for faction in ("Bretonia Police", "Bretonia Armed Forces"):
        assert result["rep"][faction] == 0
    print(page.evaluate("[assignmentText(),pilotRank(),nightShiftLead()]"), flush=True)
    night_shift(page, args, result)
    if args.recover:
        recover(page, args)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=680)
    parser.add_argument("--reload", action="store_true")
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--recover", action="store_true")
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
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
            run(page, args, pilot)
            assert not page.page_errors(), page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
