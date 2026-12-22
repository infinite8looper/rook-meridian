"""Fly both Lantern survivors through the Greyhaven jump and visit Tobin.

uv run --with playwright python scripts/play/greyhaven-arrival.py \
  SITE ticket/exit.json greyhaven --reply tell --descent
SITE is a local build directory or the loopback review address.
Repeat with the sealed enquiry and --reply quiet --phone --canvas. An earned
Greyhaven arrival.json can be used to repeat the shop without the flight.
Use --descent to require the six surface approach frames on the way in.
Add --resume-descent to test the normal page-reload save during the approach.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

tools = run_path(str(Path(__file__).with_name("lantern-workshop-flight.py")))
action, cockpit, preview, snap = (
    tools[k] for k in ("action", "cockpit", "preview", "snap")
)

FLIGHT = """()=>{
 const c=wayfarerHelmControl(),a=greyhavenApproach(),g=p.system==='Leeds'?laneRoutePort('Leeds'):surveyGate('Leeds');
 const r=g&&g.landingRing;
 return {mode,time:simTime,system:p.system,step:p.mission?.step,hull:p.hull,order:assignmentText(),
 action:c?.action,label:c?.label,focus:target()?.name,lock:getE(flight.auto)?.name,helm:flight.autoMode,
 warp:!!warp,transit:!!transit,clearance:a?.clearance,heard:a?.heard,pos:flight.pos,
 gap:g&&Math.round(dist(flight.pos,r||g.pos)),sequence:flight.sequence?.kind,surface:flight.sequence?.surfaceAge,
 fraction:flight.sequence&&flight.sequence.t/flight.sequence.duration};
}"""


def arrive(page, args):
    stop = monotonic() + args.timeout
    seen = set()
    last_gap = {}
    descent = (2, 5, 6.4, 9, 12, 15)

    def mark(label):
        if label not in seen:
            seen.add(label)
            if label.startswith(("entry-", "surface-")):
                # Without a reload the autosave can still be orbital.
                page.screenshot(path=args.folder / (label + ".jpg"), quality=94)
                print(label, flush=True)
            else:
                snap(page, args.folder, label)

    with (args.folder / "flight.jsonl").open("w") as out:
        while not page.evaluate("mode==='station'"):
            row = page.evaluate(FLIGHT)
            print(json.dumps(row), file=out, flush=True)
            assert monotonic() < stop and row["mode"] != "dead", row
            assert not page.page_errors(), page.page_errors()
            home = row["system"] == "Leeds"
            if args.descent and home and row.get("sequence") == "dock":
                assert "F3" not in row["order"], row
            if row.get("warp") or row["transit"]:
                mark("jump")
            elif home and row.get("surface") is not None:
                for t in descent:
                    if row["surface"] >= t:
                        mark("surface-" + str(t))
                if (
                    args.resume_descent
                    and "surface-6.4" in seen
                    and "resumed-descent" not in seen
                ):
                    # A real pagehide should save this frame and pilot.
                    page.reload()
                    action(page, "campaigns")
                    action(page, "slot:classic")
                    page.wait_for_function("mode==='approach'")
                    mark("resumed-descent")
                    saved = json.loads(
                        (args.folder / "resumed-descent.json").read_text()
                    )
                    age = saved["cobaltClearance"]["sequence"]["surfaceAge"]
                    assert (
                        row["surface"]
                        <= age
                        <= page.evaluate("flight.sequence.surfaceAge")
                    ), row
            elif row.get("sequence"):
                for pct in (5, 45, 85):
                    if row["fraction"] >= pct / 100:
                        mark("entry-" + str(pct))
            elif row["mode"] == "flight":
                if not home:
                    mark("departure")
                elif row.get("gap") and row["gap"] > 15500:
                    mark("greyhaven")
                if row.get("clearance") and home in last_gap:
                    mark("clearance")
                if row.get("gap"):
                    for distance in (
                        [15500, 9000, 4500, 1800, 750, 300] if home else [3000, 700]
                    ):
                        if row["gap"] <= distance < last_gap.get(home, 0):
                            mark(("ring-" if home else "hole-") + str(distance))
                    last_gap[home] = row["gap"]
                if row.get("action"):
                    key = row["action"]
                    if not page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, "deckpage:orders")
                    cockpit(page, key)
            page.wait_for_timeout(100 if row.get("sequence") else 220)
    assert page.evaluate("p.port==='Leeds'&&p.mission.greyhavenArrival?.clearance")
    mark("arrival")
    if args.descent:
        assert all("surface-" + str(t) in seen for t in descent), seen
    if args.resume_descent:
        assert "resumed-descent" in seen, seen


def restore(page, base, save):
    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate("s=>localStorage.setItem(slotKey('classic'),s)", save.read_text())
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='flight'||mode==='station'||mode==='approach'")


def shop(page, args):
    def check():
        return page.evaluate("""()=>{
          const s=p.mission?.tobinBench;
          return {mode,tab:lastPortTab,chapter:p.chapter,step:p.mission?.step,
            credits:p.credits,reply:p.tobinReply,route:p.lanternInquiry,
            wages:!!p.tobinGift,order:assignmentText(),rank:p.rank,pay:p.log.filter(x=>x.includes("first engine rebuild")),
            dispatch:lastPortTab==='dispatch'?ui.querySelector('h2')?.innerText:null,
            speech:roomDialogue("tobin")[s?.line],movement:s?.travel,inside:s?.inside};
        }""")

    def record(name):
        status = check()
        snap(page, args.folder, name)
        with (args.folder / "shop.jsonl").open("a") as log:
            print(json.dumps(dict(frame=name, **status)), file=log)
        return status

    def resume():
        page.reload()
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("mode==='station'")

    before = check()
    assert not before["wages"] and before["step"] == 7, before
    wage = before["credits"] + 25000
    page.wait_for_timeout(800)
    record("concourse")
    action(page, "dock:refuge")
    page.wait_for_function("lastPortTab==='refuge'&&!!p.mission?.tobinBench")
    page.wait_for_timeout(1100)
    first = record("knock")
    assert first["credits"] == wage and first["wages"]
    for _ in range(12):
        line = check()["speech"]
        action(page, "refuge:" + (args.reply if line == "case" else "next"))
        page.wait_for_timeout(700)
        status = check()
        if status["tab"] == "outfit":
            break
        assert status["speech"] != line, status
        line = status["speech"]
        if line in ("case", "tell", "quiet", "box", "gift"):
            record(line)
        if line in ("tell", "quiet"):
            resume()
            res = record("resumed")
            assert (
                res["speech"] == line
                and res["credits"] == wage
                and res["reply"] == args.reply
            ), res
        if line == "box":
            slip = page.locator(".lantern-slip")
            if not before["route"]:
                assert not slip.count()
            elif before["route"]["route"] == "carry":
                assert status["route"].get("delivered")
                assert "Els Venn" in slip.inner_text()
            elif before["route"].get("relay") == "held":
                assert status["route"]["relay"] == "counter"
                assert "harbour wire" in slip.inner_text()
            else:
                assert status["route"]["relay"] == "hoist"
                assert "hoist line" in slip.inner_text()
            action(page, "refuge:tin")
            page.wait_for_function("p.mission.tobinBench.approach===1")
            record("tin")
            for stage, label in enumerate(["hasp", "tray"], 1):
                action(page, "refuge:lift")
                page.wait_for_function(
                    "i=>p.mission.tobinBench.travel>=i-.62", arg=stage
                )
                record(label + "-moving")
                page.wait_for_function("i=>p.mission.tobinBench.travel===i", arg=stage)
                record(label)
                held = page.evaluate(
                    "JSON.parse(localStorage.getItem(slotKey('classic'))).mission.tobinBench.travel"
                )
                print("Saved tin position", held, "of", stage, flush=True)
                assert held == stage
                if stage == 1:
                    resume()
                    res = record("hasp-resumed")
                    assert (
                        res["inside"]
                        and res["movement"] == stage
                        and res["credits"] == wage
                    ), res
            assert "25,000" in page.locator(".hearth-inspection-readout").inner_text()
            action(page, "refuge:tin")
    counter = record("counter")
    assert (
        counter["tab"] == "outfit"
        and counter["credits"] == wage
        and counter["movement"] == 2
    ), counter
    resume()
    assert check()["tab"] == "outfit" and check()["credits"] == wage
    action(page, "dock:concourse")
    page.wait_for_function("p.chapter===4&&!p.mission")
    if page.evaluate("mode==='cine'"):
        record("outro")
        page.wait_for_function("mode==='station'", timeout=90000)
    page.wait_for_timeout(800)
    end = record("next")
    print(end, flush=True)
    assert end["rank"] >= 8 and end["credits"] == wage and len(end["pay"]) == 1, end
    # Independent flight has no assigned mission. Its next objective is
    # on the Dispatch board, which appears after leaving the counter.
    assert end["tab"] == "dispatch" and end["dispatch"], end
    if page.evaluate("waitingForQuill()"):
        board = page.locator("#ui").inner_text()
        assert "Quill" in board and "pilot rank 9" in board, board
    action(page, "dock:news")
    wire = (before["route"] or {}).get("route") == "wire"
    assert (
        bool(page.locator('[data-action="readnews:beckford-enquiry"]').count()) == wire
    )
    action(page, "readnews:beckford-enquiry" if wire else "readnews:beckford")
    note = page.locator(".port-news aside")
    note.scroll_into_view_if_needed()
    if wire:
        assert "hoist line" in note.inner_text() or "harbour wire" in note.inner_text()
    elif before["route"]:
        assert "Els Venn" in note.inner_text()
    record("news")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--reply", choices=["tell", "quiet"], required=True)
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--flight-only", action="store_true")
    parser.add_argument("--descent", action="store_true")
    parser.add_argument("--resume-descent", action="store_true")
    parser.add_argument("--timeout", type=int, default=480)
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with preview(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader",
            ],
        )
        width, height = (844, 390) if args.phone else (1360, 765)
        page = browser.new_page(
            viewport={"width": width, "height": height}, has_touch=args.phone
        )
        page.set_default_timeout(20000)
        try:
            restore(page, base, args.save)
            assert page.evaluate("!!renderer.gl") != args.canvas
            arrive(page, args)
            if not args.flight_only:
                shop(page, args)
            assert not page.page_errors(), page.page_errors()
        except Exception:
            print(page.page_errors())
            page.screenshot(path=args.folder / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
