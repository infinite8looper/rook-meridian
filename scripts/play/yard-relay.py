"""Check the first lane on Kade's call with an earned rank 14 pilot.

uv run --with playwright python scripts/play/yard-relay.py SITE continued.json OUT
Use the save after Kade calls, before joining the first lane from Willow Landing.
"""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

restore = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))["restore"]

# Sample on animation frames. A 150 ms HUD update can hide a stale
# instrument by the time Playwright gets around to taking a screenshot.
monitor = """() => {
  const initialHull = p.hull, initialHit = flight.lastHit;
  let coupled = false, aligned = false;
  window.relayReview = {};
  function read(){
    const panel = document.querySelector('#sensortarget');
    const lane = !!transit?.lane;
    const key = lane && !coupled ? 'capture' : coupled && !lane ? 'release' : null;
    if (lane && transit.axis && V.dot(transit.axis,flight.direction[2])>.99999) aligned = true;
    if (key) {
      window.relayReview[key] = {
        age:simTime, hull:p.hull, speed:flight.speed, aligned,
        intact:p.hull===initialHull && flight.lastHit===initialHit,
        leg:p.yardLaneLegs?.Kyushu || 0, label:panel?.innerText,
        selected:target()?.id, contact:panel?.contactId
      };
    }
    coupled = lane;
    if (key!=='release' && mode==='flight') requestAnimationFrame(read);
  }
  requestAnimationFrame(read);
}"""


def review(browser, args):
    page = browser.new_page(viewport={"width": 1170, "height": 658})
    restore(page, args.site, args.pilot)
    page.wait_for_function("mode==='flight' && !!target()")
    assert page.evaluate("!!p.yardCourse && !p.mission && !transit && !p.yardLaneLegs?.Kyushu")
    page.evaluate(monitor)
    page.keyboard.press("n")
    page.keyboard.press("F3")
    for stage in ("capture", "release"):
        page.wait_for_function("key => !!window.relayReview[key]", arg=stage, timeout=240000)
        page.screenshot(path=args.output / f"{stage}.jpg", quality=92)
    result = page.evaluate("window.relayReview")
    print(json.dumps(result, indent=2))
    (args.output / "lane.json").write_text(json.dumps(result, indent=2))
    assert not page.page_errors(), page.page_errors()
    end = result["release"]
    assert end["aligned"] and end["intact"] and end["leg"] == 1, end
    assert end["selected"] is not None and end["contact"] == end["selected"], end
    assert end["label"] and "Lane exit" not in end["label"], end


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("pilot", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as tool:
        browser = tool.chromium.launch(channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"])
        try:
            review(browser, args)
        finally:
            browser.close()
