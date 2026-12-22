"""Fly the Copper Reach escort from the pad through the optional cargo scan.

Build a private review with review-opening.mjs SITE --copper first, then run
uv run --with playwright python scripts/play/border-run.py SITE FRAMES
Add --phone --canvas for the landscape touch flight. Use a fresh output path.
"""

from argparse import ArgumentParser
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

alder = run_path(str(Path(__file__).with_name("alder-frames.py")))
sunward = alder["sunward"]
action, press = sunward["action"], sunward["press"]

WATCH = """() => {
 const track=window.crossing={calls:[],phases:[],rings:[],latest:null};
 function sample(){
  const s=p?.mission?.passage;
  if(mode==='flight' && s){
   const lead=passageShip('lead'),wing=passageShip('wing'),lane=transit?.lane;
   const row={phase:s.phase,time:s.age,clock:simTime,boarded:s.boarded,
     order:document.querySelector('#pump-helm:not([hidden])')?.innerText,
     objective:obj()&&pilotSightName(obj()),target:target()&&pilotSightName(target()),
     auto:flight.autoMode,following:getE(flight.auto)?.passageRole,
     lead:lead&&dist(lead.pos,flight.pos),wing:wing&&dist(wing.pos,flight.pos),
     radio:radio?.time>0?radio.line:null,scanned:p.passageScanned};
   if(lane){
    row.progress=transit.age/transit.duration;
    const fixes=borderEntry().gridRings.map(getE);
    const i=fixes.reduce((a,e,i)=>dist(flight.pos,e.pos)<dist(flight.pos,fixes[a].pos)?i:a,0);
    row.ring=i+42;
    if(row.ring!==track.rings.at(-1))track.rings.push(row.ring);
   }
   if(row.phase!==track.latest?.phase)track.phases.push(row);
   if(row.radio && row.radio!==track.latest?.radio){
    const call=Object.entries(barreraRadio).find(([k,[speaker,text]])=>text===radio.line);
    if(call){
      const [key,[speaker,text]]=call;
      const file=VoiceBank.clips[VoiceBank.key(text,speaker)];
      track.calls.push({key,speaker,text,clock:simTime,clip:file?.split('/').pop()});
    }
   }
   track.latest=row;
  }
  requestAnimationFrame(sample);
 }
 sample();
}"""


def fly(page, base, args):
    frames = {}

    def frame(key):
        state = page.evaluate("crossing.latest")
        frames[key] = state
        print(key, state and [state.get(field) for field in ["phase", "clock", "order", "radio"]], flush=True)
        page.screenshot(path=args.frames / (key + ".jpg"), quality=94)

    def wait(condition, timeout=120000):
        page.wait_for_function(condition, timeout=timeout)

    page.goto(base + "review-starts.html?start=borderlaunch")
    press(page, page.locator("#rehearse button[aria-current]"))
    wait("typeof mode!=='undefined' && mode==='station' && borderBriefingAvailable()")
    assert page.evaluate("!!renderer.gl") != args.canvas
    page.evaluate(WATCH)
    try:
        action(page, "launch")
        page.wait_for_selector(".convoy-brief")
        frame("01-brief")
        action(page, "borderlaunch")
        wait("mode==='approach' && flight.sequence?.t>=3")
        frame("02-launch")
        wait("crossing.latest?.time>1.7 && crossing.latest.phase==='border'")
        frame("03-ring")
        helm = page.locator("#pump-helm")
        if helm.inner_text() == "Select ring 42":
            press(page, helm)
        wait("crossing.latest.order==='Enter ring 42'")
        press(page, helm)
        wait("flight.autoMode==='dock' && flight.auto===borderEntry().id")
        wait("!crossing.latest.order")
        frame("04-engaged")
        # Give the receiver its regular HUD refresh before capturing the lane.
        wait("crossing.latest.progress>.01")
        frame("05-entry")
        wait("crossing.latest.progress>.48")
        frame("06-midway")
        wait("crossing.latest.progress>.92")
        frame("07-exit")
        wait("crossing.latest.phase==='clearance' && crossing.latest.time>.25")
        frame("08-control")
        wait("crossing.latest.phase==='meet' && crossing.latest.time>.25")
        frame("09-meet")
        if helm.inner_text() == "Select Alder":
            press(page, helm)
        wait("crossing.latest.order==='Go to Alder'")
        press(page, helm)
        wait("crossing.latest.auto==='goto' && crossing.latest.following==='lead'")
        wait("!crossing.latest.order")
        frame("10-close")
        wait("crossing.latest.phase==='travel' && crossing.latest.order==='Form up with Alder'")
        frame("11-form")
        press(page, helm)
        wait("crossing.latest.auto==='formation' && crossing.latest.following==='lead'")
        wait("!crossing.latest.order")
        frame("12-escort")
        action(page, "flightcmd:convoy")
        wait(
            "flight.consoleLean>.995 && !!document.querySelector('.return-tools [data-action=carrierscan]:enabled')"
        )
        frame("13-scan")
        # Press the actual moving cockpit control without waiting for a static hull.
        button = page.locator(".return-tools [data-action=carrierscan]")
        box = button.bounding_box()
        assert box and button.is_enabled()
        tap = page.touchscreen.tap if args.phone else page.mouse.click
        tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        wait(
            "p.passageScanned && document.querySelector('[data-passage-order]')?.textContent.includes('artifacts')"
        )
        frame("14-evidence")
        filed = page.evaluate(alder["STATE"])
        assert filed["selected"] == filed["following"] == "lead" and filed["auto"] == "formation"
        assert filed["cargo"]["Artifacts"] == 9 and filed["rosterOverflow"] <= 1
        assert frames["06-midway"]["target"] == frames["06-midway"]["objective"] == "Ring 51 · Border lane"
        assert (
            frames["08-control"]["target"] == frames["08-control"]["objective"] == "San Diego Border Station"
        )
        assert page.evaluate("crossing.rings") == list(range(42, 52))
        assert page.evaluate("crossing.phases.map(r=>r.phase)") == ["border", "clearance", "meet", "travel"]
        # Let both captains finish speaking. A filed manifest no longer needs
        # a reminder to scan and the receiver should stay on the convoy.
        wait("crossing.latest.time>23 && !passageState().calls.includes('entry')")
        frame("15-record")
        calls = page.evaluate("crossing.calls")
        assert not any(
            call["key"] == "entry" and call["clock"] > frames["14-evidence"]["clock"] for call in calls
        )
        assert [call["key"] for call in calls[:7]] == [
            "launch",
            "cargo",
            "silence",
            "locate",
            "hail",
            "border",
            "pickup",
        ]
        assert all(call.get("clip") for call in calls)
    except Exception:
        frame("failed")
        raise
    finally:
        log = page.evaluate("({...crossing,voices:voiceEnds})")
        log["frames"] = frames
        ended = {name for event, name, duration in log["voices"] if event == "ended" and duration}
        log["missing"] = [call["key"] for call in log["calls"] if call.get("clip") not in ended]
        (args.frames / "flight.json").write_text(json.dumps(log, indent=2, ensure_ascii=False) + "\n")
        print(
            log["rings"],
            [call["key"] for call in log["calls"]],
            "missing ends",
            log["missing"],
            flush=True,
        )
    if args.require_voices:
        assert not log["missing"], log["missing"]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument(
        "--require-voices",
        action="store_true",
        help="Check natural playback of each recording through Iona’s greeting",
    )
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with sunward["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
        try:
            w, h = (844, 390) if args.phone else (1280, 720)
            page = browser.new_page(
                viewport=dict(width=w, height=h), has_touch=args.phone, is_mobile=args.phone
            )
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.add_init_script(sunward["homeward"]["VOICE_EVENTS"])
            fly(page, base, args)
            assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    main()
