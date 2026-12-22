"""Play an earned Beckford arrival and verify the fitted turn against the real voice clock."""

import argparse
import json
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright

server = run_path(str(Path(__file__).with_name("handoff-frames.py")))
action = run_path(str(Path(__file__).with_name("sunward-frames.py")))["action"]
layout = """()=>{
 const bad=[];
 for(const el of ui.querySelectorAll('button,.hearth-dialogue,.beckford-wire')){
   const r=el.getBoundingClientRect();
   if (!r.width) continue;
   if(r.top<-.5||r.bottom>innerHeight+.5||r.left<-.5||r.right>innerWidth+.5||
      !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push([el.innerText,r.toJSON()]);
 }
 return bad;
}"""


def visit(page, url, args):
    page.goto(url)
    page.wait_for_function("typeof startPilot==='function'")
    pilot = json.loads(args.save.read_text())
    assert pilot["mission"]["step"] == 2 and not pilot["mission"].get("labLine")
    evidence = pilot["havenStone"]["evidence"]
    assert evidence in ["ticket", "ladder"]
    page.evaluate(
        "p=>localStorage.setItem(slotKey('classic'),JSON.stringify(p))", pilot
    )

    def resume():
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("mode==='station'&&atBeckford()")

    resume()

    def press(key):
        action(page, "beckford:" + key)

    def frame(key):
        page.screenshot(path=args.folder / (key + ".jpg"), quality=96)
        (args.folder / (key + ".json")).write_text(
            page.evaluate("localStorage.getItem(slotKey('classic'))")
        )
        print(key, flush=True)

    def check():
        bad = page.evaluate(layout)
        assert not bad, bad

    page.wait_for_function("!!Art.image(beckfordPlate(0))")
    assert page.evaluate("!!wardMask()") == bool(pilot.get("resoluteBoatCrews"))
    assert page.evaluate("!!renderer.gl") != args.canvas
    frame("arrival")
    if args.ward:
        assert page.evaluate("wardMask()===7")
        for key in "phone advance advance quiet advance level advance warm advance advance advance advance".split():
            press(key)
            if key == "quiet":
                frame("quiet")
        assert page.evaluate("p.wardLaunch.sent&&!p.mission.wardOpen")
    for i in range(18):
        assert page.evaluate("p.mission.labLine||0") == i
        page.wait_for_function("!!Art.image(beckfordPlate(beckfordVisit.i))")
        check()
        if i in (5, 7, 8, 12, 13, 17):
            frame(
                {
                    5: "wire",
                    7: "stone",
                    8: "doctor",
                    12: evidence,
                    13: "alarm",
                    17: "exit",
                }[i]
            )
        if i == 8:
            if not args.layout:
                page.wait_for_function(
                    "!!ui.querySelector('.beckford-turn')", timeout=12000
                )
                page.wait_for_function(
                    "beckfordVisit.insert.currentTime>.92", timeout=4000
                )
                status = page.evaluate("""()=>{
                  const v=beckfordVisit,m=v.insert;
                  return {time:m.currentTime,voice:AudioDeck.recordedTime(VoiceBank.key(v.line,v.speaker)),
                   connected:m.isConnected,muted:m.muted,paused:m.paused,size:[m.videoWidth,m.videoHeight],dropped:m.getVideoPlaybackQuality().droppedVideoFrames};
                }""")
                print(status, flush=True)
                assert (
                    status["voice"]
                    and status["connected"]
                    and status["muted"]
                    and not status["paused"]
                )
                assert abs(status["voice"] - 3.89 - status["time"]) < 0.18 and status[
                    "size"
                ] == [1672, 940]
                frame("turn")
                check()
                page.wait_for_function(
                    "!ui.querySelector('.beckford-turn')", timeout=4200
                )
                press("replay")
                page.wait_for_function(
                    "!!ui.querySelector('.beckford-turn')", timeout=12000
                )
            press("bench")
            assert page.evaluate("!ui.querySelector('.beckford-turn')")
            press("right")
            page.wait_for_function(
                "p.mission.labBench.position===12&&p.mission.labBench.observed"
            )
            check()
            frame("lit")
            press("lamp")
            page.wait_for_function("p.mission.labBench.comparison===12")
            frame("dim")
            page.reload()
            resume()
            assert page.evaluate(
                "p.mission.labBench.comparison===12&&!p.mission.labBench.light"
            )
            press("lamp")
            page.wait_for_function("p.beckfordOptics?.angle===45")
            frame("compared")
            press("bench")
        if i == 12:
            assert page.evaluate(
                "beckfordVisit.line===beckfordTalk[p.havenStone.evidence][1]"
            )
        if i == 13:
            assert not page.locator('[data-action="beckford:phone"]').count()
        press("next")
    page.wait_for_function("p.beckfordReferral&&mode==='approach'")
    frame("departure")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ["site", "save", "folder"]:
        parser.add_argument(key, type=Path)
    parser.add_argument("--size", default="1440x810")
    for key in ["canvas", "ward", "layout"]:
        parser.add_argument("--" + key, action="store_true")
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    w, h = map(int, args.size.split("x"))
    errors = []
    handler = partial(server["Quiet"], directory=args.site)
    with (
        server["PreviewServer"](("127.0.0.1", 0), handler) as service,
        sync_playwright() as pw,
    ):
        Thread(target=service.serve_forever, daemon=True).start()
        flag = "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"
        browser = pw.chromium.launch(channel="chrome", args=["--mute-audio", flag])
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=h <= 520)
        page.on("pageerror", lambda e: errors.append(str(e)))
        try:
            visit(page, f"http://127.0.0.1:{service.server_port}/", args)
            assert not errors, errors
        except Exception:
            page.screenshot(path=args.folder / "failure.jpg")
            print("Errors", errors)
            raise
        finally:
            browser.close()
            service.shutdown()


if __name__ == "__main__":
    main()
