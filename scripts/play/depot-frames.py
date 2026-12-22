"""Check the live Sable ambush from a --copper depotwatch pilot in muted Chrome.

The pilot files Iona's scan on the prior leg. Save during the warning, start
a clean document on that save and use the actual bridge switches through
Linden's response. The simulation runs on its own clock for this check.
"""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

sunward = run_path(str(Path(__file__).with_name("sunward-frames.py")))
press = sunward["press"]
STATE = """() => {
 const s=passageState(),lead=passageShip('lead');
 return {phase:s.phase,age:s.age,shot:s.mineAt,hull:lead.health,cover:s.cover,
   auto:flight.autoMode,leader:getE(flight.auto)?.passageRole,selected:target()?.passageRole,
   order:document.querySelector('[data-passage-order]')?.textContent,
   helm:passageHelmControl()?.label,voice:radio?.depot,line:radio?.line,
   relief:s.relief,wing:!!passageShip('linden2'),scanned:p.passageScanned,
   seconds:radio?.depot?AudioDeck.recordedTime(VoiceBank.key(radio.line,radio.speaker)):null};
}"""


def fly(page, base, args):
    frames = {}

    def frame(label):
        state = frames[label] = page.evaluate(STATE)
        page.screenshot(path=args.frames / (label + ".jpg"), quality=94)
        print(label, state["phase"], round(state["age"], 2), state.get("selected"),
              state.get("order") or state.get("helm"), flush=True)
        return state

    def action(name):
        # These switches are moving with the pilot's seat. Aim at their
        # projected centers without waiting for a stationary bounding box.
        key = page.locator(f'[data-action="{name}"]:visible').first
        key.wait_for(timeout=4000)
        box = key.bounding_box()
        x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        if args.phone:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.click(x, y)

    page.goto(base + "review-starts.html?start=depotwatch")
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='menu' && page==='pause' && passageState().mark===4")
    assert page.evaluate("!!renderer.gl") == (not args.canvas)
    press(page, page.get_by_role("button", name="Resume", exact=True))
    page.wait_for_function("mode==='flight' && passageState().phase==='travel'")
    approach = frame("approach")
    assert approach["scanned"] and approach["leader"] == "lead"
    page.wait_for_function("passageState().phase==='fight' && radio?.depot==='contact' && passageState().age>1.5",
                           timeout=90000)
    warning = frame("warning")
    saved = page.evaluate("() => {save(); return localStorage.getItem(slotKey('classic'))}")
    before = json.loads(saved)["mission"]["passage"]
    cue = before["depotAir"]
    assert cue["key"] == "contact" and cue.get("time", 0) > 0

    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate("save=>localStorage.setItem(slotKey('classic'),save)", saved)
    action('campaigns')
    action('slot:classic')
    page.wait_for_function("mode==='flight' && radio?.depot==='contact' && passageState().age>=2.5")
    resumed = frame("start")
    assert resumed["selected"] == warning["selected"] and resumed["line"] == warning["line"]
    assert resumed["leader"] == "lead" and resumed["auto"] == "formation"
    assert resumed["seconds"] is not None and resumed["seconds"] >= cue["time"] - .1
    page.wait_for_function("passageState().mineGone")
    mine = frame("mine")
    assert abs(mine["shot"] - before["age"] - before["delay"]) < .15
    assert mine["hull"] < warning["hull"]

    action('flightcmd:bridge/lead')
    page.wait_for_function("flight.consoleLean>.98 && target()===passageShip('lead')")
    assert "attacker" in frame("roster")["order"]
    action('flightcmd:cover')
    page.wait_for_function("document.querySelector('[data-passage-order]')?.textContent.includes('covered')")
    assert frame("covered")["cover"] == "lead"
    action('flightcmd:report')
    page.wait_for_function("flight.consoleLean<.01 && passageHelmControl()?.key==='F4'")
    marked = frame("marked")
    assert marked["selected"].startswith("raider") and marked["leader"] == "lead"
    action(page.evaluate("passageHelmControl().action"))
    page.wait_for_function('!flight.auto')
    assert frame("free")["selected"] == marked["selected"]
    page.wait_for_function("passageState().relief", timeout=60000)
    assert frame("backup")["wing"]
    (args.frames / "flight.json").write_text(json.dumps(frames, indent=2, ensure_ascii=False) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--canvas", action="store_true")
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with sunward["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
        try:
            w, h = (844, 390) if args.phone else (1280, 720)
            page = browser.new_page(viewport={"width": w, "height": h},
                                    has_touch=args.phone, is_mobile=args.phone)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            fly(page, base, args)
            assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    main()
