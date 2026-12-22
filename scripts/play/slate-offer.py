"""Fly to Slate Landing, inspect Onda's pass and revisit both promises.

uv run --offline --with playwright python scripts/play/slate-offer.py SITE inside.json OUT
Use an earned Hoshin approach save or the resulting arrival.json. Each branch
starts from the same landed pilot. Chrome runs muted in isolated profiles.
The scaffold warning uses desktop controls, the roll call uses landscape touch.
Each launch.json is saved at the concourse, ready for the Glass Heron flight.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
station = "Shinagawa Station"


def press(page, key):
    control = page.locator(f'[data-action="{key}"]:visible').first
    if page.evaluate("navigator.maxTouchPoints"):
        control.tap()
    else:
        control.click()


def arrive(page, base, pilot, out):
    kit["restore"](page, base, pilot)
    assert page.evaluate("!!renderer.gl")
    deadline = monotonic() + 180
    seen = set()
    with (out / "approach.jsonl").open("w") as trace:
        while True:
            row = page.evaluate("""()=>{
              const control=slateHelmControl();
              return {mode,port:p.port,chapter:p.chapter,action:control?.action,
               auto:flight.auto,goal:obj()?.name,lane:!!transit?.lane,
               sequence:flight.sequence?.kind,orders:hasumiIntervalOrders()};
            }""")
            print(json.dumps(row), file=trace, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < deadline and row["mode"] != "dead", row
            if row["mode"] == "station":
                assert row["port"] == station and row["chapter"] == 7, row
                page.wait_for_timeout(700)
                kit["snap"](page, out, "arrival")
                return
            key = row.get("action")
            if key:
                if not page.locator(f'[data-action="{key}"]:visible').count():
                    kit["cockpit"](page, "deckpage:orders")
                    page.wait_for_timeout(300)
                if page.evaluate("slateHelmControl()?.action") == key:
                    kit["cockpit"](page, key)
            stage = row.get("sequence") or ("lane" if row["lane"] else "route")
            if stage not in seen:
                seen.add(stage)
                page.screenshot(path=out / f"{stage}.jpg", quality=92)
            page.wait_for_timeout(250)


OFFER = """()=>{
 const body=document.querySelector('.hearth-dialogue');
 const line=p.mission?.yardLine??p.yardBookmark??0;
 const cue=body&&yardLines('offer')[line], [speaker,text]=yardTalk[cue]||[];
 const key=cue&&VoiceBank.key(text,speaker);
 const pass=p.notebook?.[JSON.stringify(['artifact','onda-pass'])];
 return {mode,room:yardRoom(),tab:lastPortTab,step:p.mission?.step,leg:expeditionLeg(),
  art:storyBackdrop,cue,speaker,text,key,clip:key&&VoiceBank.clips[key],time:key&&AudioDeck.recordedTime(key),
  promise:p.yardPromise,marks:p.ondaMarks,back:p.yardPassBack,deferred:p.yardDeferred,
  subtitle:body?.querySelector('p')?.innerText,caption:body?.querySelector('.eyebrow')?.textContent,
  label:document.querySelector('#modelbox .vlabel')?.textContent,pass:pass?.name,
  heading:counter.heading,brief:assignmentText()||hasumiIntervalOrders()?.join(' '),
  scroll:[ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight],
  actions:body&&Array.from(body.querySelectorAll('button'), b=>b.dataset.action)};
}"""


def branch(page, base, save, folder, promise):
    folder.mkdir()
    pilot = json.loads(save.read_text())
    kit["restore"](page, base, save)

    def capture(name, cue=None, spoken=True):
        page.wait_for_timeout(600)
        row = page.evaluate(OFFER)
        if cue and spoken:
            assert row.get("clip"), row
            page.wait_for_function("k=>AudioDeck.recordedTime(k)>.12", arg=row["key"])
            row = page.evaluate(OFFER)
        saved = kit["snap"](page, folder, name)
        with (folder / "events.jsonl").open("a") as trace:
            print(json.dumps(dict(frame=name, **row)), file=trace)
        assert not page.page_errors(), page.page_errors()
        assert row["mode"] == "station" and saved["port"] == station, row
        assert row["scroll"] == [0, 0], row
        for field in (
            "cargo",
            "credits",
            "krellWire",
            "krellQuestion",
            "tobinPromise",
            "mineWatchLost",
        ):
            assert saved.get(field) == pilot.get(field), field
        if cue:
            assert row["cue"] == cue and row["speaker"] == row["caption"], row
            assert row["subtitle"] == row["text"], row
            art = "slate-night-watch"
            if cue in {"bowl", "brass", "law", "returnSeat", "toast"}:
                art = "slate-noodle-counter"
            elif cue in {"glove", "name", "fired"}:
                art = "slate-night-pass"
            assert row["art"] == art, row
        if cue == "fired":
            assert row["pass"] and row["label"], row
            assert saved.get("yardPassBack") == row.get("back")
            assert saved.get("ondaMarks") == row.get("marks")
        return row

    def reload():
        page.reload()
        press(page, "campaigns")
        press(page, "slot:classic")
        page.wait_for_function("mode==='station'")

    def counter():
        if not page.locator(".hearth-dialogue").count():
            press(page, "dock:yard")

    def turn(back):
        press(page, "yard:turn")
        # The caption changes immediately. Wait for the 3D card to catch up.
        page.wait_for_function(
            "back=>!counter.view.turn && Math.cos(counter.heading)*(back?-1:1)>.95",
            arg=back,
        )

    counter()
    for cue in ("bowl", "brass", "law", "glove", "name"):
        capture(cue, cue)
        press(page, "yard:next")
    front = capture("stamp", "fired")
    assert front["pass"] and "06:12" in front["label"], front
    turn(True)
    marks = capture("marks", "fired", False)
    assert marks["back"] and marks["marks"], marks
    assert "Six pencil marks" in marks["label"], marks
    reload()
    counter()
    reloaded = capture("marks-reloaded", "fired")
    assert reloaded["back"] and reloaded["label"] == marks["label"], reloaded
    turn(False)
    stamp = capture("righted", "fired", False)
    assert not stamp["back"] and stamp["marks"], stamp
    assert stamp["label"] == front["label"], stamp
    for cue in ("ask", "answer", "choice"):
        press(page, "yard:next")
        capture(cue, cue)
    press(page, "yard:" + promise)
    capture("reply", promise)
    press(page, "yard:next")
    capture("answer-to-reply", promise + "Reply")
    press(page, "yard:next")
    capture("offer", "offer")
    press(page, "yard:later")
    reload()
    saved = capture("deferred")
    assert saved["promise"] == promise and saved["marks"] and saved["deferred"], saved
    counter()
    capture("return", "returnSeat")
    press(page, "yard:next")
    capture("reminder", "returnRoll" if promise == "roll" else "returnLamp")
    press(page, "yard:next")
    capture("return-offer", "returnOffer")
    press(page, "yard:sign")
    capture("toast", "toast")
    press(page, "yard:next")
    reload()
    ready = capture("launch")
    assert (
        ready["leg"] == "yardOutbound"
        and ready["promise"] == promise
        and ready["marks"]
        and ready["pass"] == front["pass"]
        and not ready.get("deferred")
    ), ready


def offers(browser, base, out):
    for promise, width, height in (("warn", 1360, 765), ("roll", 667, 375)):
        page = browser.new_page(
            viewport={"width": width, "height": height}, has_touch=width < 800
        )
        page.set_default_timeout(9000)
        try:
            branch(page, base, out / "arrival.json", out / promise, promise)
        except Exception:
            page.screenshot(path=out / (promise + "-failure.jpg"))
            raise
        finally:
            page.context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("pilot", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--arrival-only", action="store_true")
    args = parser.parse_args()
    seed = json.loads(args.pilot.read_text())
    assert seed["chapter"] == 7 and seed["system"] == "New Tokyo"
    assert not seed.get("mission") and not seed.get("yardPromise")
    args.out.mkdir(parents=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            page = browser.new_page(viewport={"width": 1360, "height": 765})
            page.set_default_timeout(12000)
            arrive(page, base, args.pilot, args.out)
            page.context.close()
            if not args.arrival_only:
                offers(browser, base, args.out)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
