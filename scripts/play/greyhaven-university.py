"""Follow Kade's plotted course in muted Chrome through Voss's first question.

uv run --with playwright python scripts/play/greyhaven-university.py SITE clock96/course.json university
Use an earned in-flight course or Scholar's Reach arrival save and a new output folder.
Pass --question paper or --question pilot to inspect the docket and return to the pad.
route.jsonl contains sampled flight state. guidance.jsonl records changes to the
visible Orders prompt, including any F3 instructions during automatic approaches.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
action, cockpit, preview, restore, snap = (
    kit[k] for k in ("action", "cockpit", "preview", "restore", "snap")
)

STATE = """()=>{
 const goal=obj(),t=target(),ctrl=universityControl(),a=getE(flight.auto);
 const near=e=>e&&Math.round(dist(flight.pos,e.landingRing||e.pos));
 const foes=sensedHostiles().filter(e=>near(e)<4500).map(e=>[e.name,near(e)]);
 const box=ui.querySelector('#objectivebox');
 const prompt=box?.getClientRects().length?box.innerText:null;
 const automatic=!!(transit||warp||flight.sequence||flight.gateQueued||flight.berthQueued||
    flight.localCourse||(a&&flight.autoMode==='dock'));
 return {mode,time:simTime,system:p.system,port:p.port,hull:p.hull,shield:p.shield,foes,
  prompt,automatic,repeatF3:automatic&&/F3/.test(prompt),
  speed:flight.speed,cruise:flight.cruise,focus:t?.name,goal:goal?.name,range:near(goal),
  auto:a?.name,gap:near(a),helm:flight.autoMode,route:flight.localCourse?.destination,
  order:quillIntervalOrders(),action:ctrl?.action,label:ctrl?.label,
  warp:!!warp,lane:!!transit?.lane,gate:!!transit&&!transit.lane,
  gateQueue:!!flight.gateQueued,berthQueue:!!flight.berthQueued,
  clearance:flight.portRequest?.ticket,sequence:flight.sequence?.kind,line:radio?.line,
  fraction:flight.sequence&&flight.sequence.t/flight.sequence.duration};
}"""


def fly(page, args):
    stop = monotonic() + args.timeout
    tags = {"Leeds": "greyhaven", "New London": "crownwell", "Cambridge": "scholars"}
    seen = set()
    # Reloading an in-progress approach can restore Ship even if Orders
    # was open before the reload. Surface the prompt without changing course.
    if (
        page.evaluate("mode==='flight'")
        and not page.locator("#objectivebox").is_visible()
    ):
        cockpit(page, "deckpage:orders")
        page.wait_for_timeout(350)

    def mark(label):
        if label not in seen:
            seen.add(label)
            snap(page, args.folder, label)

    with (
        (args.folder / "route.jsonl").open("w") as out,
        (args.folder / "guidance.jsonl").open("w") as prompts,
    ):
        last = last_prompt = None
        prev = {}
        while not page.evaluate("mode==='station'"):
            row = page.evaluate(STATE)
            print(json.dumps(row), file=out, flush=True)
            assert monotonic() < stop and row["mode"] != "dead", row
            assert not page.page_errors(), page.page_errors()
            tag = tags[row["system"]]
            current = tuple(
                row[k]
                for k in ("system", "prompt", "automatic", "gate", "lane", "sequence")
            )
            if current != last_prompt:
                last_prompt = current
                prompt = {
                    k: row[k]
                    for k in (
                        "time",
                        "system",
                        "range",
                        "auto",
                        "helm",
                        "gate",
                        "lane",
                        "sequence",
                        "automatic",
                        "prompt",
                        "repeatF3",
                    )
                }
                print(json.dumps(prompt, ensure_ascii=False), file=prompts, flush=True)
                if row["repeatF3"]:
                    print("F3 during automatic approach", prompt, flush=True)
            state = tuple(
                row.get(k)
                for k in (
                    "mode",
                    "system",
                    "goal",
                    "auto",
                    "lane",
                    "gate",
                    "warp",
                    "label",
                    "gateQueue",
                    "berthQueue",
                    "line",
                )
            )
            if state != last:
                print(
                    round(row["time"], 1), state, row["range"], row["hull"], flush=True
                )
                last = state
            if row["foes"]:
                mark(tag + "-danger")
            if row["warp"]:
                mark(tag + "-jump")
            elif row["gate"]:
                mark(tag + "-gate")
            elif row["lane"]:
                mark(tag + "-lane")
            elif row["gateQueue"] or row["berthQueue"] or row.get("clearance"):
                mark(tag + "-queue")
            elif row.get("sequence"):
                for pct in (5, 50, 85):
                    if row["fraction"] >= pct / 100:
                        mark(tag + "-entry-" + str(pct))
            elif row["mode"] == "flight":
                if key := row["action"]:
                    if not page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, "deckpage:orders")
                        page.wait_for_timeout(350)
                    mark(tag + "-orders")
                    cockpit(page, key)
                elif row["auto"]:
                    mark(tag + "-underway")
            if row["mode"] == "flight" and row.get("range") is not None:
                for gap in (30000, 12000, 4500, 1200, 500, 180):
                    if row["range"] <= gap < prev.get(tag, 0):
                        mark(tag + "-" + str(gap))
                prev[tag] = row["range"]
            page.wait_for_timeout(150 if row["sequence"] else 280)
    assert page.evaluate("p.port==='Cambridge'&&p.system==='Cambridge'")
    page.wait_for_timeout(900)
    mark("arrival")


def bar(page, args):
    if page.evaluate("lastPortTab!=='expedition'"):
        assert page.evaluate("canMeetVoss()")
        action(page, "dock:concourse")
        snap(page, args.folder, "concourse")
        action(page, "dock:expedition")
    page.wait_for_function("expeditionRoom()==='pub'&&lastPortTab==='expedition'")
    for _ in range(24):
        if page.evaluate("expeditionLeg()==='yards'"):
            assert page.evaluate("p.vossQuestion") == args.question
            page.wait_for_timeout(480)
            snap(page, args.folder, "depart")
            return
        key = page.evaluate("expeditionLines('pub')[p.mission.quillLine||0]")
        page.wait_for_timeout(850)
        if key in ("changed", "ash", "offer", "cover", "late", "pilot", "empty"):
            snap(page, args.folder, key)
        if key == "empty":
            assert "Ask about the burnt docket" in page.locator("#ui").inner_text()
            if not args.question:
                return
            action(page, "expedition:" + args.question)
            continue
        if key == "destination":
            snap(page, args.folder, "destination")
            action(page, "expedition:turn")
            page.wait_for_timeout(1100)
            assert page.evaluate("!!p.mission.docketBack")
            snap(page, args.folder, "back")
        action(page, "expedition:" + ("join" if key == "offer" else "next"))
    raise AssertionError("University interview did not reach the requested stop")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--question", choices=["paper", "pilot"])
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--timeout", type=int, default=850)
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    with preview(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.phone else "--enable-unsafe-swiftshader",
            ],
        )
        width, height = (844, 390) if args.phone else (1360, 765)
        page = browser.new_page(
            viewport=dict(width=width, height=height), has_touch=args.phone
        )
        page.set_default_timeout(20000)
        try:
            restore(page, base, args.save)
            assert page.evaluate("!!renderer.gl") != args.phone
            if not page.evaluate("mode==='station'"):
                assert page.evaluate(
                    "p.rank>=9&&p.quillCourse&&p.quillPath.at(-1)==='Cambridge'"
                )
                fly(page, args)
            bar(page, args)
            assert not page.page_errors(), page.page_errors()
        except Exception:
            print(page.page_errors())
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
