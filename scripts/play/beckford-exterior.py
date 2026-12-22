"""Capture both exterior relays in a running browser, from actual saved pilots."""

import argparse
import json
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright

server = run_path(str(Path(__file__).with_name("handoff-frames.py")))
action = run_path(str(Path(__file__).with_name("sunward-frames.py")))["action"]


def visit(page, url, args):
    page.goto(url)
    page.wait_for_function("typeof startPilot==='function'")
    pilot = json.loads(args.save.read_text())
    s = pilot["mission"]["outlaw"]
    assert s["leg"] == "siege" and (
        s["age"] < 1 if args.opening else 6 <= s["age"] - s["collector"]["struck"] < 7
    )
    page.evaluate(
        "p=>localStorage.setItem(slotKey('classic'),JSON.stringify(p))", pilot
    )
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='flight'&&!!renderer.cam")
    assert page.evaluate("!!renderer.gl") != args.canvas
    moments = (
        [0.35, 5, 9.55, 10.25, 16, 20.4, 21.2, 26.5, 28]
        if args.opening
        else [0.15, 2.1, 5.9, 7.83, 8.17, 8.9, 10.15, 11.66]
    )
    frames = []
    for i, t in enumerate(moments):
        page.wait_for_function(
            """time=>{
          const s=outlawState();
          return s.age-(s.collector.struck==null?0:s.collector.struck+7)>=time||mode==='dead'
        }""",
            arg=t,
            timeout=50000,
        )
        state = page.evaluate("""()=>{
          const s=outlawState(),cam=renderer.cam;
          return {time:s.age-(s.collector.struck==null?0:s.collector.struck+7),mode,shot:cam.collectorShot,age:s.age,eye:cam.eye,
            fov:cam.fov,hull:p.hull,broken:p.beckfordDestroyed,fragments:world.filter(e=>e.collectorFragment).map(e=>[e.part,...e.pos]),caption:radio?.line}
        }""")
        print(i, round(state["time"], 2), state.get("shot"), state["mode"], flush=True)
        page.screenshot(path=args.folder / (str(i) + ".jpg"), quality=96)
        frames.append(state)
        assert state["mode"] == "flight" and state.get("shot"), state
    (args.folder / "frames.json").write_text(json.dumps(frames, indent=1))
    if not args.opening:
        assert len(frames[-1]["fragments"]) == 4 and not frames[0].get("broken")
        page.wait_for_function("!flightBroadcastName()")
        assert page.evaluate("mode==='flight'&&!!wayfarerHelmControl()")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ["site", "folder", "save"]:
        parser.add_argument(key, type=Path)
    parser.add_argument("--size", default="1440x810")
    for key in ["canvas", "opening"]:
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
