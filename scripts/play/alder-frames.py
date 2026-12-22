"""Fly to Alder and read Iona's manifest on the --copper aldermeet pilot."""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

sunward = run_path(str(Path(__file__).with_name("sunward-frames.py")))
press = sunward["press"]
action = sunward["action"]
STATE = """() => {
 const s=passageState(),wing=passageShip('wing'),lead=passageShip('lead');
 const pane=document.querySelector('.live-returns');
 const radioPanel=document.querySelector('.deck-radio .comms');
 return {phase:s.phase,time:s.age,auto:flight.autoMode,following:getE(flight.auto)?.passageRole,
   selected:target()?.passageRole,order:document.querySelector('[data-passage-order]')?.textContent,
   rosterOverflow:pane?pane.scrollHeight-pane.clientHeight:null,
   transcriptOverflow:radioPanel?radioPanel.scrollHeight-radioPanel.clientHeight:null,
   lead:dist(lead.pos,flight.pos),wing:dist(wing.pos,flight.pos),
   speaker:radio?.speaker,transcript:radio?.line,cargo:wing.scanReport?.cargo};
}"""


def fly(page, base, args):
    frames = {}

    def frame(label):
        reading = frames[label] = page.evaluate(STATE)
        page.screenshot(path=args.frames / (label + ".jpg"), quality=94)
        print(label, reading["phase"], round(reading["lead"]), reading.get("order"), flush=True)
        return reading

    page.goto(base + "review-starts.html?start=aldermeet")
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='menu' && page==='pause' && passageState().phase==='meet'")
    assert page.evaluate("!!renderer.gl") == (not args.canvas)
    press(page, page.get_by_role("button", name="Resume", exact=True))
    page.wait_for_function("passageState().age>1 && radio?.line===barreraRadio.find[1]")
    frame("01-clearance")
    action(page, "flightcmd:convoy")
    page.wait_for_function("document.querySelector('[data-passage-order]')?.textContent.includes('2.5 km')")
    page.wait_for_function("flight.consoleLean>.995")
    assert frame("02-roster")["rosterOverflow"] <= 1
    action(page, "flightcmd:convoywing")
    page.wait_for_function("flight.autoMode==='formation' && !flight.consolePage && flight.consoleLean<.005")
    assert frame("03-follow")["following"] == "lead"
    page.wait_for_function("passageState().phase==='travel'", timeout=90000)
    frame("04-arrival")
    action(page, "flightcmd:convoy")
    page.wait_for_function("!!document.querySelector('.return-tools [data-action=carrierscan]:enabled')",
                           timeout=90000)
    frame("05-scan")
    press(page, page.locator(".return-tools [data-action=carrierscan]"))
    page.wait_for_function("p.passageScanned && document.querySelector('[data-passage-order]')?.textContent.includes('artifacts')")
    filed = frame("06-filed")
    (args.frames / "flight.json").write_text(json.dumps(frames, indent=2, ensure_ascii=False) + "\n")
    assert filed["selected"] == filed["following"] == "lead" and filed["auto"] == "formation"
    assert filed["cargo"]["Artifacts"] == 9 and filed["rosterOverflow"] <= 1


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
