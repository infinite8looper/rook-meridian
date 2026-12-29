"""Test Kade's freight replies and the Greyfin rendezvous on a --copper build.

Use a disposable site and an empty output directory. Chrome is muted.
Station choices are clicked through. Each selected flight call runs in
real time, including an F1 pause and a second load of the saved pilot.
"""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

sunward = run_path(str(Path(__file__).with_name("sunward-frames.py")))
press, action = sunward["press"], sunward["action"]
STATE = """() => {
  const s=p.mission.sunwardFlight,key=VoiceBank.key(radio.line,radio.speaker);
  return {cue:s.air,clock:s.wait,queue:s.calls,voice:key,clip:VoiceBank.clips[key]?.split('/').pop(),
    offset:AudioDeck.recordedTime(key),credits:p.credits,step:p.mission.step,
    objective:assignmentText(),receipt:p.passageStatement,attachment:p.greyfinRecord};
}"""


def exercise(page, base, folder, cue):
    folder.mkdir(parents=True)
    pilot = "stridertable" if cue == "muster" else "paledesk"
    page.goto(base + "review-starts.html?start=" + pilot)
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='station'")
    if cue == "muster":
        action(page, "captain:open")
        for _ in range(5):
            action(page, "captain:next")
        page.wait_for_function("copperStage?.live||document.querySelector('.captain-frame')?.naturalWidth>0")
        page.screenshot(path=folder / "01-report.jpg", quality=94)
        action(page, "captain:attach")
        page.wait_for_function("!!p.greyfinRecord")
        page.screenshot(path=folder / "02-receipt.jpg", quality=94)
        action(page, "captain:next")
        action(page, "captain:duty")
        for _ in range(4):
            action(page, "captain:next")
    else:
        action(page, "freightdesk:" + ("read" if cue == "filed" else "listen"))
        action(page, "freightdesk:continue")
    action(page, "launch")
    page.wait_for_function("""cue=>mode==='flight' && radio?.returnCue===cue &&
       AudioDeck.recordedTime(VoiceBank.key(radio.line,radio.speaker))>.65""",arg=cue,timeout=90000)
    before = page.evaluate(STATE)
    assert before["clip"] and before["cue"] == cue, before
    if cue == "muster":
        assert before["attachment"] == "scan", before
    else:
        assert before["receipt"] == ("read" if cue == "filed" else "listen"), before
    checks = []
    for cold in (False, True):
        page.keyboard.press("F1")
        page.wait_for_function("mode==='menu' && page==='pause'")
        saved = page.evaluate("localStorage.getItem(slotKey('classic'))")
        flight = json.loads(saved)["mission"]["sunwardFlight"]
        take = flight["take"]
        assert take["key"] == cue and take["voice"] == before["voice"], take
        assert take["time"] >= (checks[-1]["offset"]+.3 if cold else .6), take
        if cold:
            # The rehearsal redirects local storage to a temporary map. Copy
            # only its unedited save to a fresh document in this test context.
            page.goto(base)
            page.wait_for_function("typeof startPilot==='function'")
            page.evaluate("save=>localStorage.setItem(slotKey('classic'),save)", saved)
            action(page, "campaigns")
            action(page, "slot:classic")
        else:
            press(page, page.get_by_role("button", name="Resume", exact=True))
        page.wait_for_function("mode==='flight'")
        after = page.evaluate(STATE)
        assert all(before.get(k)==after.get(k) for k in
                   ("cue","clip","credits","step","queue","receipt","attachment","objective")), after
        assert after["offset"] is not None and take["time"]-.1<=after["offset"]<take["time"]+1, after
        assert flight["wait"]-1<after["clock"]<=flight["wait"]+.01, after
        checks.append({**after,"savedOffset":take["time"],"savedClock":flight["wait"]})
        # The cockpit's physical comms panel updates on the next flight frames.
        page.wait_for_function("offset=>receiverActive()&&AudioDeck.recordedTime(VoiceBank.key(radio.line,radio.speaker))>offset+.4",
                               arg=after["offset"])
        page.screenshot(path=folder / ("04-continued.jpg" if cold else "03-resumed.jpg"), quality=94)
    page.wait_for_function("clip=>voiceEnds.some(([event,name])=>event==='ended'&&name===clip)",
                           arg=before["clip"], timeout=30000)
    log = {"before":before,"resumes":checks,"ended":page.evaluate("voiceEnds")}
    assert [event for event,name,*_ in log["ended"] if name==before["clip"]]==["ended"], log
    (folder / "radio.json").write_text(json.dumps(log,indent=2,ensure_ascii=False))
    print(cue, "passed", [(s["savedOffset"],s["offset"]) for s in checks],flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames",type=Path)
    parser.add_argument("--cue",choices=("filed","kept","muster"))
    parser.add_argument("--phone",action="store_true")
    parser.add_argument("--canvas",action="store_true")
    args = parser.parse_args()
    w,h = (844,390) if args.phone else (1280,720)
    flags = ["--mute-audio","--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with sunward["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome",headless=True,args=flags)
        for cue in [args.cue] if args.cue else ["filed","kept","muster"]:
            errors = []
            page = browser.new_page(viewport={"width":w,"height":h},has_touch=args.phone,is_mobile=args.phone)
            page.add_init_script(sunward["homeward"]["VOICE_EVENTS"])
            page.on("pageerror",lambda e:errors.append(str(e)))
            try:
                exercise(page,base,args.frames / cue,cue)
                assert not errors,errors
            except Exception:
                print(errors,flush=True)
                page.screenshot(path=args.frames / cue / "failure.jpg",quality=94)
                raise
            finally:
                page.close()
        browser.close()


if __name__=="__main__":
    main()
