"""Check both messages at Juniper Hollow and their launch replies in muted Chrome.

uv run --with playwright python scripts/play/juniper-counter.py SITE arrival.json OUT
Use the actual relay arrival earned by krell-flight.py. The branches use
separate browser contexts; the campaign slot is seeded only on entry.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
action, cockpit, snap = (kit[k] for k in ("action", "cockpit", "snap"))

STATUS = """()=>{
 const m=p.mission,s=m.expeditionState,field=s?.fieldDeparture;
 const guide=mode==='flight'?krellFlightGuide():null;
 const body=document.querySelector('.hearth-dialogue');
 const cue=body?krellLines('relay')[m.krellLine||0]:radio?.flightOrder;
 const [speaker,text]=krellTalk[cue]||[];
 return {mode,tab:lastPortTab,port:p.port,step:m.step,wire:p.krellWire,receipt:p.juniperReceipt,
  capacity:ship().repairCapacity,bats:p.bats,credits:p.credits,order:assignmentText(),cue,speaker,text,
  spoken:text&&VoiceBank.clips[VoiceBank.key(text,speaker)],
  subtitle:body?.querySelector('p')?.innerText,caption:body?.querySelector('.eyebrow')?.textContent,
  actions:body&&Array.from(body.querySelectorAll('button'), b=>b.dataset.action),
  course:field?.course,heard:field?.heard,leg:expeditionLeg(),phase:s?.phase,
  action:guide?.control?.action,title:guide?.title,auto:flight.autoMode,
  engaged:flight.autoMode==='goto'&&flight.auto===obj()?.id,
  online:projectorOnline(),projector:projectorIntegrity()};
}"""


def branch(page, base, save, folder, choice):
    folder.mkdir(parents=True)
    pilot = json.loads(save.read_text())
    assert pilot["port"] == "Shinkaku Station" and pilot["mission"]["step"] == 4
    assert not pilot.get("juniperReceipt") and not pilot.get("krellWire")
    expected = "fieldPhoto" if choice == "brass" else "fieldReading"

    def capture(label, cue=None):
        page.wait_for_timeout(500)
        row = page.evaluate(STATUS)
        with (folder / "events.jsonl").open("a") as out:
            print(json.dumps(dict(frame=label, **row)), file=out)
        saved = snap(page, folder, label)
        assert not page.page_errors(), page.page_errors()
        for key in ("credits", "cargo", "quillProof", "mineWatchLost", "tobinPromise"):
            assert saved.get(key) == pilot.get(key), key
        assert saved["mission"].get("krellLost") == pilot["mission"].get("krellLost")
        if cue:
            assert row["cue"] == cue and row["subtitle"] == row["text"], row
            if row["speaker"] == "Bartender":
                assert row["caption"] == "Ingrid · Relay operator", row
        if row.get("wire"):
            assert saved["krellWire"] == choice == row["wire"]
        if row["step"] == 5:
            assert row["leg"] == "fleetRun" and row["wire"] == choice
            assert saved["bats"] == row["bats"] == row["capacity"]
            assert saved["juniperReceipt"] == row["receipt"] == {"batteries": added}
        return row

    def resume(mode):
        page.reload()
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("m=>mode===m", arg=mode)

    kit["restore"](page, base, save)
    assert page.evaluate("!!renderer.gl&&krellRoom()==='relay'")
    added = page.evaluate("ship().repairCapacity-p.bats")
    capture("arrival")
    action(page, "dock:krell")
    for cue in ("counter", "wire"):
        capture(cue, cue)
        action(page, "krell:next")
    prompt = capture("choice", "word")
    assert set(prompt["actions"]) == {"krell:brass", "krell:ink"}
    action(page, "krell:" + choice)
    capture("message", choice)
    resume("station")
    action(page, "dock:krell")
    capture("message-reloaded", choice)
    action(page, "krell:next")
    capture("reply", choice + "2")
    action(page, "krell:next")
    capture("batteries", "stir")
    if added:
        assert str(added) in page.locator('[data-action="krell:next"]').inner_text()
    action(page, "krell:next")
    receipt = capture("receipt")
    assert receipt["step"] == 5 and "Launch" in receipt["order"], receipt
    resume("station")
    assert capture("depart")["order"] == receipt["order"]
    action(page, "launch")
    page.wait_for_function("mode==='flight'&&!p.port", timeout=45000)
    seen = set()
    stop = monotonic() + 80
    while True:
        row = page.evaluate(STATUS)
        assert (
            monotonic() < stop and row["mode"] == "flight" and row["phase"] == "start"
        ), row
        assert row["online"] and row["wire"] == choice
        cue = row.get("cue")
        if cue and cue not in seen:
            seen.add(cue)
            capture(cue)
        if row.get("course"):
            assert expected in seen and expected in row["heard"], row
            assert (
                "fieldReading" if expected == "fieldPhoto" else "fieldPhoto"
            ) not in seen
            if row["engaged"]:
                capture("course")
                break
            key = row.get("action")
            if key:
                if not page.locator(f'[data-action="{key}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(240)
                cockpit(page, key)
        page.wait_for_timeout(175)
    resume("flight")
    restored = capture("continued")
    assert (
        restored["course"] and expected in restored["heard"] and restored["online"]
    ), restored


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--wire", choices=("brass", "ink"))
    args = parser.parse_args()
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            for choice in [args.wire] if args.wire else ["brass", "ink"]:
                folder = args.folder / choice
                page = browser.new_page(viewport={"width": 1360, "height": 765})
                page.set_default_timeout(15000)
                try:
                    branch(page, base, args.save, folder, choice)
                except Exception:
                    if folder.is_dir() and not (folder / "failure.jpg").exists():
                        page.screenshot(path=folder / "failure.jpg")
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
