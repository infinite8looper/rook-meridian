"""Fly A borrowed suit from an earned greyfin-flight.py watch.json in muted Chrome."""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

flight = run_path(str(Path(__file__).with_name("greyfin-flight.py")))
preview, action = flight["preview"], flight["action"]


def fly(page, base, args):
    def capture(name):
        page.screenshot(path=args.frames / (name + ".jpg"), quality=94)
        print(name, flush=True)

    def load():
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("mode==='station'&&atPaleWatch()&&!p.mission")

    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate(
        "s=>localStorage.setItem(slotKey('classic'),s)", args.watch.read_text()
    )
    load()
    funds, count = page.evaluate("[p.credits,p.contracts]")
    action(page, "dock:paleWatch")
    action(page, "palecopy:yard")
    action(page, "dock:dispatch")
    origin = page.evaluate("jobs()[0].paleSearch")
    assert origin
    capture("offer")
    action(page, "job:0")
    page.wait_for_function("p.mission?.def?.paleSearch")
    if page.evaluate("mode==='station'&&!flight.portRequest"):
        action(page, "launch")
    page.wait_for_function("mode==='flight'", timeout=90000)
    deadline = monotonic() + 480
    with (args.frames / "suit.jsonl").open("w") as stream:
        while True:
            row = page.evaluate("""() => ({
             mode,time:simTime,step:step()?.kind,key:surveyHelmControl()?.action,
             button:document.getElementById("pump-helm")?.dataset.action,
             hidden:document.getElementById("pump-helm")?.hidden,
             goal:obj()?.name,order:assignmentText(),auto:flight.autoMode,
             scanned:Object.keys(p.mission.fieldSurvey?.readings||{}),
             survivor:!!p.mission.fieldSurvey?.survivor
            })""")
            print(json.dumps(row), file=stream, flush=True)
            if row["mode"] == "station":
                break
            assert row["mode"] in ("flight", "approach") and monotonic() < deadline, row
            key = row.get("key")
            if key:
                cmd = key.split("/")[0].split(":")[1]
                # Survey pilots should be able to complete every leg from Orders.
                control = page.locator(f'[data-action="{key}"]:visible').first
                control.wait_for(timeout=6000)
                capture(str(len(row["scanned"])) + "-" + cmd)
                flight["cockpit"](page, key)
            page.wait_for_timeout(320)
    assert len(row["scanned"]) == 3 and row["survivor"], row
    action(page, "dock:dispatch")
    capture("infirmary")
    for choice in ("mina", "tag", "jori"):
        action(page, "surveyhandoff:" + choice)
        capture(choice)
    page.wait_for_function("!p.mission&&p.paleWatch.rescue")
    page.reload()
    load()
    saved = page.evaluate("localStorage.getItem(slotKey('classic'))")
    data = json.loads(saved)
    assert data["paleWatch"]["rescue"] == origin and data["paleWatch"]["copy"] == "yard"
    assert data["credits"] == funds + 4600 and data["contracts"] == count + 1
    assert data["greyfinTrace"]["signed"] and data["greyfinRecord"] == "scan"
    (args.frames / "rescued.json").write_text(saved)
    capture("continued")
    verify_dispatch(page, capture)


def verify_dispatch(page, capture):
    action(page, "dock:dispatch")
    assert "Mina Olt, on the family line" in page.locator("body").inner_text()
    capture("family")
    # An overqualified pilot can already have Kade's private dispatch.
    if page.evaluate("waitingForDeparture()"):
        ferry = page.locator('button[data-action^="reviewferry:"]:visible').first
        ferry.click()
        detail = page.locator(".posting-detail").first
        assert "Morning Rounds" in detail.inner_text()
        assert "Jori" in detail.inner_text()
        capture("ferry")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("site", "watch", "frames"):
        parser.add_argument(name, type=Path)
    parser.add_argument("--canvas", action="store_true")
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    with preview(str(args.site)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader",
            ],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        try:
            fly(page, base, args)
            assert not errors, errors
        except Exception:
            page.screenshot(path=args.frames / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
