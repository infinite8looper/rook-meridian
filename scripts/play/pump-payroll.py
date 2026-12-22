"""Follow Voss's filed pump receipt through the courier's custody hearing.

uv run --with playwright python scripts/play/pump-payroll.py SITE filed.json OUT
Use --phone for touch Canvas and --company to return the sheet to the employer
instead of attaching it to the testimony. Each run uses a new local pilot copy
in muted Chrome at normal speed. Resume from any saved flight or register.
Use --combat for older builds without the Orders launcher button.
Frames have the latest autosave alongside. flight.jsonl records live readings.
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
 const m=p.mission,s=m?.arrest,guide=custodyGuide(),goal=obj(),t=target();
 const near=e=>e&&Math.round(dist(e.pos,flight.pos));
 const runner=arrestShip('subject'),port=ui.querySelector('.deck-terminal.port[data-page=orders] .deck-scroll');
 return {mode,time:simTime,system:p.system,step:m?.step,port:p.port,hull:p.hull,shield:p.shield,
  lane:!!transit?.lane,crossing:!!warp||!!transit&&!transit.lane,sequence:flight.sequence?.kind,
  goal:goal?.name,gap:near(goal),focus:t?.name,targeted:!!runner&&runner===t,
  lock:getE(flight.auto)?.name,helm:flight.autoMode,phase:s?.phase,flightTime:s?.flightTime,
  action:guide?.control?.action,label:guide?.control?.label,order:assignmentText(),cue:radio?.line,
  orders:port&&[port.scrollWidth,port.clientWidth,port.scrollHeight,port.clientHeight],
  distance:near(runner),disabled:runner?.cruiseDisabled,armed:missilePanelStatus(t),
  shots:p.missiles,panel:flight.consolePage,lean:flight.consoleLean,brass:s?.brass,sheet:s?.paySheet,
  pod:s?.pod?.oxygen,prisoner:m?.prisoner,ambush:!!s?.ambush};
}"""


def posting(page):
    action(page, "dock:dispatch")
    lead = (
        page.locator('[data-action^="commission:"]')
        .filter(has_text="Bring them back")
        .first
    )
    lead.scroll_into_view_if_needed()
    return lead.get_attribute("data-action")


def prepare(page, args):
    assert page.evaluate("p.port===pumpPort&&nightShiftLead()==='payroll'")
    key = posting(page)
    snap(page, args.folder, "posting")
    action(page, key)
    assert "night crew" in page.locator(".commission-brief").inner_text()
    snap(page, args.folder, "brief")
    action(page, "dock:outfit")
    action(page, "armtab:secondary")
    if not page.evaluate("U.secondaries[p.secondary]?.kind==='disruptor'"):
        action(
            page,
            "pickware:"
            + str(page.evaluate("U.secondaries.findIndex(s=>s.name==='Yellowjacket')")),
        )
        snap(page, args.folder, "launcher")
        action(page, "transact")
    assert page.evaluate("U.secondaries[p.secondary]?.kind==='disruptor'")
    action(page, "armtab:upgrades")
    for part in ("repair", "missiles", "missiles", "missiles"):
        if page.locator(f'[data-action="supply:{part}"]').first.is_enabled():
            action(page, "supply:" + part)
    assert page.evaluate("p.missiles>0")
    snap(page, args.folder, "loaded")
    if page.locator('[data-action="baymenu"]').is_visible():
        action(page, "baymenu")
    key = posting(page)
    action(page, key)
    assert "disruptor is loaded" in page.locator(".commission-brief").inner_text()
    page.locator(".commission-brief").get_by_text(
        "Optional · Original payroll"
    ).scroll_into_view_if_needed()
    snap(page, args.folder, "ready")
    action(page, "job:" + key.split(":")[1])
    page.wait_for_function("mode==='flight'", timeout=60000)


def fly(page, args):
    seen = set()

    def mark(label):
        if label not in seen:
            seen.add(label)
            snap(page, args.folder, label)

    deadline = monotonic() + args.timeout
    with (args.folder / "flight.jsonl").open("w") as out:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=out, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert (
                monotonic() < deadline and r["mode"] != "dead" and r["step"] is not None
            ), r
            if r["mode"] == "station":
                mark("landed")
                return
            phase = r["phase"] or "outbound"
            if r["crossing"] or r["sequence"] or r["lane"]:
                mark(phase + "-" + (r["sequence"] or ("lane" if r["lane"] else "jump")))
                page.wait_for_timeout(250)
                continue
            mark(phase)
            if r["ambush"]:
                mark("ambush")
            command = r["action"]
            # Follow the courier first. Flight controls disable the launcher
            # in cruise. The short disruption must last until the hail lands.
            if (
                args.combat
                and phase == "contact"
                and r["targeted"]
                and not command
                and not r["disabled"]
            ):
                if not r["panel"]:
                    cockpit(page, "console:Helm")
                elif r["panel"] != "Combat":
                    if r["lean"] > 0.95:
                        cockpit(page, "console:Combat")
                elif r["armed"] == "MISSILE READY" and r["distance"] < 1550:
                    cockpit(page, "flightcmd:KeyQ")
                    mark("fired")
                assert r["shots"] or r["flightTime"] < 40, r
                page.wait_for_timeout(100)
                continue
            if r["panel"]:
                cockpit(page, "console:close")
                page.wait_for_timeout(180)
                continue
            if command:
                if not page.locator(f'[data-action="{command}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(240)
                mark(command.replace(":", "-").replace("/", "-"))
                cockpit(page, command)
                if "/KeyQ/" in command:
                    mark("fired")
            page.wait_for_timeout(110 if phase in ("contact", "pod") else 280)


def close(page, args, pilot):
    assert page.evaluate(
        "arrestDeskReady()&&p.mission.arrest.paySheet&&p.mission.arrest.brass"
    )
    action(page, "dock:dispatch")
    key = "arrestreceipt" if args.company else "arrestreceipt:court"
    page.locator(f'[data-action="{key}"]').scroll_into_view_if_needed()
    snap(page, args.folder, "register")
    if page.locator('[data-action="payledger"]').count():
        action(page, "payledger")
        for index, label in enumerate(("whole", "number", "signatures")):
            lens = page.locator(f'#wage-desk [data-lens="{index}"]')
            if args.phone:
                lens.tap()
            else:
                lens.click()
            page.wait_for_function(
                "wageView?.age>=1&&!!Art.images.get(wageAtlas)"
            )
            snap(page, args.folder, label)
        page.locator("#wage-desk .primary").click()
        assert page.evaluate("!wageView&&arrestDeskReady()")
    amount = page.evaluate("p.credits+p.mission.def.reward")
    action(page, key)
    page.wait_for_function("!p.mission&&p.shiftSettled")
    page.wait_for_timeout(600)
    result = snap(page, args.folder, "settled")
    assert result["credits"] == amount and result["pumpReceipt"] == pilot["pumpReceipt"]
    for k in ("docketCustody", "vossQuestion", "havenStone", "senetPanels"):
        assert result.get(k) == pilot.get(k), k
    note = next(
        e["payrollNote"] for e in result["notebook"].values() if e.get("payrollNote")
    )
    print(note, flush=True)
    assert ("back to the company" if args.company else "twelve pay tokens") in note
    assert not page.evaluate("nightShiftLead()")
    assert not page.page_errors(), page.page_errors()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=1100)
    parser.add_argument("--company", action="store_true")
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--combat", action="store_true")
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["pumpReceipt"]["heard"] and pilot["pumpReceipt"]["filed"]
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
            if not pilot.get("mission"):
                prepare(page, args)
            assert page.evaluate("arrestJob()?.variant===2")
            if page.evaluate("mode!=='station'"):
                fly(page, args)
            close(page, args, pilot)
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
