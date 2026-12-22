"""Fly an independent Greyhaven contract in normal time in isolated muted Chrome.

uv run --with playwright python scripts/play/greyhaven-jobs.py SITE quay94/next.json noon
Use an earned payment.json to continue work with a fresh output directory.
Select --job Survey or --job 'Recon sweep' for local clock or weather work.
--refresh N permits up to N normal Refresh board presses to find that job.
--dial checks updated orders and samples the scan animation twice per site.
Restore read-rim.json to reproduce the buoy approach or return.json for Els.
Verified route from quay94/next.json on greyhaven-quay:
  --file
  --job "Deep-field echoes" (from the first payment)
  --job Survey --refresh 2 --minimum 2350 (from the second payment)
No mission, flight, inventory or clock edits. Checkpoints come from the browser's slot.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

arrival = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
preview, action, cockpit, restore, snap = (
    arrival[k] for k in ("preview", "action", "cockpit", "restore", "snap")
)

STATE = """()=>{
 const s=p.mission?.fieldSurvey,o=obj(),t=target(),ctrl=surveyHelmControl();
 return {mode,time:simTime,system:p.system,port:p.port,hull:p.hull,shield:p.shield,
   step:p.mission?.step,phase:step()?.phase,name:p.mission?.def?.title,kind:step()?.kind,
   focus:t?.name,site:t?.surveySite,close:t&&dist(t.pos,flight.pos)<=surveyReach,
   goal:o?.name,range:o&&Math.round(dist(flight.pos,o.landingRing||o.pos)),
   lock:getE(flight.auto)?.name,helm:flight.autoMode,action:ctrl?.action,label:ctrl?.label,
   sample:flight.surveySample?.time,read:s&&Object.keys(s.readings),panel:flight.consolePage,
   pull:!!t?.tractor,ejection:s?.ejectAge,
   order:assignmentText(),line:radio?.line,call:radio?.line===wayfarerTalk.call[1],invitation:p.quillDispatch,
   course:p.quillCourse,path:p.quillPath,rank:p.rank,credits:p.credits,work:p.storyWork};
}"""


def accept(page, args):
    action(page, "dock:dispatch")
    assert args.refresh >= 0
    for i in range(args.refresh + 1):
        if i:
            action(page, "refreshjobs")
        available = page.evaluate(
            "jobs().map(j=>[j.kind,j.title,j.reward,contractRestriction(j)])"
        )
        print(i, available, flush=True)
        choice = next(
            (
                j
                for j, row in enumerate(available)
                if args.job in row[:2] and not row[3] and row[2] >= args.minimum
            ),
            None,
        )
        if choice is not None:
            break
    board = page.locator("#ui").inner_text()
    (args.folder / "board.txt").write_text(board)
    snap(page, args.folder, "board")
    assert choice is not None, available
    assert available[choice][0] in ("Survey", "Recon sweep")
    action(page, "commission:" + str(choice))
    snap(page, args.folder, "offer")
    action(page, "job:" + str(choice))
    page.wait_for_function("p.mission?.source==='job'")
    snap(page, args.folder, "accepted")


def clock_outside_tolerance(page):
    # Use the three printed readings just as a pilot would. Never read
    # the hidden fault flag or alter the sample.
    rows = page.locator(".field-receiver .receiver-row").evaluate_all(
        "rows=>rows.map(r=>[r.firstElementChild.innerText,r.lastElementChild.innerText])"
    )
    clocks = {
        name.split()[0].lower(): float(reading.split()[0])
        for name, reading in rows
        if reading.endswith(" Hz")
    }
    (broken,) = (
        key for key in ("east", "west") if abs(clocks[key] - clocks["meridian"]) > 0.05
    )
    return broken


def fly(page, args, invitation=False):
    stop = monotonic() + args.timeout
    seen = {
        "read-" + k
        for k in page.evaluate("Object.keys(p.mission?.fieldSurvey?.readings||{})")
    }

    def mark(label):
        if label not in seen:
            seen.add(label)
            # The cockpit glass updates more slowly than flight telemetry.
            if label in ("invitation", "course", "kade") or label.startswith("read-"):
                page.wait_for_timeout(450)
            snap(page, args.folder, label)

    log = "invitation.jsonl" if invitation else "flight.jsonl"
    with (args.folder / log).open("w") as out:
        last = None
        while True:
            row = page.evaluate(STATE)
            print(json.dumps(row), file=out, flush=True)
            assert monotonic() < stop and row["mode"] != "dead", row
            assert not page.page_errors(), page.page_errors()
            stamp = tuple(
                row.get(k)
                for k in ("mode", "phase", "kind", "goal", "lock", "label", "line")
            )
            if stamp != last:
                last = stamp
                print(round(row["time"], 1), stamp, flush=True)
            if row["mode"] == "station":
                mark("return")
                return
            if row["mode"] == "flight":
                mark("independent-launch" if invitation else "launch")
                if row.get("call"):
                    mark("kade")
                for key in row.get("read") or []:
                    mark("read-" + key)
                if row.get("sample") and row.get("site"):
                    mark("scan-" + row["site"])
                    if args.dial:
                        for age in (2.5, 4.4):
                            label = f"dial-{row['site']}-{age}"
                            if row["sample"] >= age and label not in seen:
                                seen.add(label)
                                page.screenshot(
                                    path=args.folder / (label + ".jpg"), quality=94
                                )
                if (
                    args.dial
                    and row.get("phase")
                    in ("bearings", "reference", "compare", "source")
                    and row.get("lock")
                    and row["lock"] == row["focus"] == row["goal"]
                ):
                    assert "F2" not in row["order"], row
                if row.get("phase") == "recover":
                    mark("recorder")
                    if row.get("pull") and "tractor" not in seen:
                        seen.add("tractor")
                        page.screenshot(path=args.folder / "tractor.jpg", quality=94)
                if row.get("panel") == "Receiver":
                    if row.get("phase") == "isolate":
                        mark("compare")
                        broken = clock_outside_tolerance(page)
                        if row["site"] == broken and row["close"]:
                            cockpit(page, "flightcmd:KeyE")
                        elif row["site"] != broken or row["lock"] != row["focus"]:
                            cockpit(page, "surveyplot:" + broken)
                    else:
                        mark("released")
                        cockpit(page, "console:close")
                elif key := row.get("action"):
                    if (
                        row.get("phase") == "recover"
                        and row.get("ejection") is not None
                        and row["ejection"] < 2
                    ):
                        # Let the recorder drift clear of the repeater.
                        page.wait_for_timeout(150)
                        continue
                    if not page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, "deckpage:orders")
                    cockpit(page, key)
                if row.get("invitation") and not row.get("course"):
                    mark("invitation")
                if row.get("course"):
                    mark("course")
                    return
            page.wait_for_timeout(225)


def settle(page, args, before):
    action(page, "dock:dispatch")
    data = page.evaluate("[p.mission.def.reward,!!p.mission.def.noonCopies]")
    if data[1]:
        snap(page, args.folder, "clocks")
        for key in page.locator("[data-clock]").evaluate_all(
            "els=>els.map(el=>el.dataset.clock)"
        ):
            action(page, "surveyhandoff:wind-" + key)
            page.wait_for_timeout(600)
        snap(page, args.folder, "wound")
        answer = (
            page.locator("[data-clock]")
            .filter(has_text="11:59:57")
            .get_attribute("data-clock")
        )
        action(page, "surveyhandoff:" + answer)
        snap(page, args.folder, "personal")
        action(page, "surveyhandoff:" + ("record" if args.file else "deliver"))
    else:
        action(page, "surveyhandoff:ask")
        snap(page, args.folder, "reply")
        action(page, "surveyhandoff:deliver")
    page.wait_for_function("!p.mission")
    page.wait_for_timeout(500)
    snap(page, args.folder, "payment")
    result = page.evaluate("[p.credits,p.rank,p.storyWork,p.noonCopy,p.log.slice(0,5)]")
    print("Paid", result, flush=True)
    assert result[0] == before + data[0], result
    action(page, "dock:dispatch")
    snap(page, args.folder, "dispatch")
    print(
        page.evaluate(
            "jobs().map(j=>[j.kind,j.title,j.reward,contractRestriction(j)])"
        ),
        flush=True,
    )
    if result[1] >= 9:
        follow_invitation(page, args)


def follow_invitation(page, args):
    if page.evaluate("mode==='station'"):
        action(page, "dock:dispatch")
        snap(page, args.folder, "rank")
        action(page, "launch")
        page.wait_for_function("mode==='flight'", timeout=60000)
    fly(page, args, invitation=True)
    assert page.evaluate("p.quillCourse&&p.quillPath.at(-1)==='Cambridge'")
    jump = page.locator('[data-action^="university:"]:visible').first
    if not jump.count():
        cockpit(page, "deckpage:orders")
    jump.wait_for()
    assert jump.is_enabled() and "Jump to" in jump.inner_text()
    page.wait_for_timeout(400)
    page.screenshot(path=args.folder / "orders.jpg", quality=94)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--job", default="Three seconds to noon")
    parser.add_argument("--refresh", type=int, default=0)
    parser.add_argument("--minimum", type=int, default=0)
    parser.add_argument("--timeout", type=int, default=700)
    parser.add_argument("--dial", action="store_true")
    parser.add_argument("--phone", action="store_true")
    parser.add_argument(
        "--file", action="store_true", help="File the time with the harbour"
    )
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
            before = page.evaluate("p.credits")
            if page.evaluate("p.rank>=9&&!p.mission"):
                follow_invitation(page, args)
            else:
                if not page.evaluate("!!p.mission"):
                    accept(page, args)
                elif page.evaluate("mode==='station'&&!surveyDeskReady()"):
                    action(page, "launch")
                if not page.evaluate("mode==='station'"):
                    fly(page, args)
                settle(page, args, before)
            assert not page.page_errors(), page.page_errors()
        except Exception:
            print(page.page_errors())
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
