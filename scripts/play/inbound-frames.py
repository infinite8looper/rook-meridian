"""Capture the Copper Reach inbound flight from a --copper review site."""
import argparse
import json
from pathlib import Path
from runpy import run_path
import time

from playwright.sync_api import sync_playwright

sunward = run_path(str(Path(__file__).with_name("sunward-frames.py")))
press = sunward["press"]
STATE = """() => {
 const s=flight.sequence, port=world.find(e=>e.name==='California Minor');
 const helm=document.querySelector('#pump-helm'),command=mode==='flight'&&copperHelmControl();
 return {
  mode,clock:simTime,port:p.port,call:radio?.time>0?radio.copper:null,heard:p.mission?.copperComms?.heard,
  audio:radio?.copper?AudioDeck.recordedTime(VoiceBank.key(radio.line,radio.speaker)):null,
  dock:flight.autoMode==='dock'&&getE(flight.auto)===port,
  lane:!!transit?.lane,
  control:command&&helm?.offsetWidth&&helm.dataset.action===command.action?command.action:null,
  at:flight.pos,distance:port&&Math.round(dist(flight.pos,port.pos)),
  ring:port&&Math.round(dist(flight.pos,navigationPoint(port))),
  progress:s?s.t/s.duration:null,elapsed:s?.t,duration:s?.duration,view:flight.view
 };
}"""


def interrupt(page, base, state, voices):
    # Pause invokes the real flight save hook. On the second call, carry
    # that unedited snapshot into a new document in the disposable profile.
    key = state["call"]
    page.keyboard.press("F1")
    page.wait_for_function("mode==='menu' && page==='pause'")
    saved = page.evaluate("localStorage.getItem(slotKey('classic'))")
    pilot = json.loads(saved)
    rec = pilot["mission"]["copperComms"]["recording"]
    assert rec["key"] == key and rec["time"] >= state["audio"] - .1, rec
    if key == "outer":
        press(page, page.get_by_role("button", name="Resume", exact=True))
    else:
        voices.extend(page.evaluate("voiceEnds"))
        page.goto(base)
        page.wait_for_function("typeof startPilot==='function'")
        page.evaluate("save=>localStorage.setItem(slotKey('classic'),save)", saved)
        sunward["action"](page, "campaigns")
        sunward["action"](page, "slot:classic")
    page.wait_for_function("mode==='flight'")
    after = page.evaluate(STATE)
    assert after.get("call") == key, after
    assert after["audio"] is not None and rec["time"]-.1 <= after["audio"] < rec["time"]+1, (rec,after)
    assert after["lane"] if key == "outer" else after["dock"], after
    print(key, "resumed", rec["time"], after["audio"], flush=True)
    return {"key":key,"savedTime":rec["time"],"after":after}


def fly(page, base, args):
    page.goto(base + "review-starts.html?start=" + ("iceworks" if args.final else "copperinbound"))
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='menu' && page==='pause' && p.rellReceipt?.seal")
    assert page.evaluate("!!renderer.gl") == (not args.canvas)
    clips = page.evaluate("""() => ['outer','inner'].map(key=>{
     const [speaker,line]=copperRoadRadio[key];
     return VoiceBank.clips[VoiceBank.key(line,speaker)]?.split('/').pop();
    })""")
    voices, resumes = [], {}
    press(page, page.get_by_role("button", name="Resume", exact=True))
    page.wait_for_function("key=>mode==='flight' && copperHelmControl()?.key===key", arg="F3" if args.final else "course")
    rows, frames = [], set()
    end = time.monotonic()+300
    while time.monotonic() < end:
        s = page.evaluate(STATE)
        rows.append(s)
        def snap(label):
            if label in frames:
                return
            frames.add(label)
            page.screenshot(path=args.frames/(label+".jpg"), quality=94)
            print(label, s.get("ring"), s.get("elapsed"), s.get("call"), flush=True)
        if s["mode"] == "station":
            page.wait_for_function("""()=>{
                const cover=document.getElementById('transitionCover');
                return !cover || Number(getComputedStyle(cover).opacity)<.01;
            }""")
            snap("16-station")
            break
        if s["control"] and s["control"].startswith("copperhelm:"):
            name = s["control"].split("/")[0].split(":")[1]
            snap({"course":"01-plot","KeyN":"06-select","F3":"07-dock"}[name])
            press(page, page.locator("#pump-helm"))
        elif s["mode"] == "approach":
            for index, point in enumerate([0,.08,.17,.25,.32,.4]):
                if s["progress"] >= point:
                    snap(f"{10+index}-berth")
            for index, point in enumerate([.47,.56,.65,.72,.79,.86,.92]):
                if s["progress"] >= point:
                    snap(f"15-lift-{index}")
        elif s["lane"]:
            snap("02-lane")
            if s["distance"] < 45000:
                snap("03-planet")
        if s.get("call") in ("outer","inner"):
            snap("04-outer" if s["call"] == "outer" else "05-inner")
            key = s["call"]
            if (args.restore and key not in resumes and (s["audio"] or 0) >= 2
                    and (s["lane"] if key == "outer" else s["dock"] and not s["lane"])):
                resumes[key] = interrupt(page, base, s, voices)
                snap("04-resumed" if key == "outer" else "08-continued")
                continue
        if s["mode"] == "flight" and s["ring"] < 1500:
            snap("08-final")
            if s["ring"] < 300:
                snap("09-ring")
        page.wait_for_timeout(110)
    print(rows[-1], flush=True)
    voices.extend(page.evaluate("voiceEnds"))
    log = {"rows":rows,"voices":voices,"clips":clips,"resumes":resumes}
    (args.frames/"flight.json").write_text(json.dumps(log,indent=2))
    assert rows[-1]["port"] == "California Minor"
    assert args.final or any(s["lane"] for s in rows)
    assert {"07-dock","10-berth","15-lift-6","16-station"} <= frames
    sunward["action"](page,"dock:bar")
    page.locator('button[data-action="warning:open"]').first.wait_for()
    # The button arrives before the CSS backdrop finishes decoding.
    page.evaluate(r"""async ()=>{
        const background=getComputedStyle(backdrop).backgroundImage;
        for(const [,url] of background.matchAll(/url\("([^"]+)"\)/g)){
            const image=new Image();
            image.src=url;
            await image.decode();
        }
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    }""")
    snap("17-canteen")
    if args.restore:
        assert list(resumes)==["outer","inner"],resumes
    if args.require_voices:
        assert all(clips),clips
        ended=[name for event,name,duration in voices if event=="ended" and duration and name in clips]
        assert ended==clips,(clips,voices)
        assert rows[-1]["heard"][-2:]==["outer","inner"],rows[-1]
        print("Both of Kade’s approach recordings ended naturally", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--final",action="store_true",help="Start at the last lane exit for a short landing study")
    parser.add_argument("--phone",action="store_true")
    parser.add_argument("--canvas",action="store_true")
    parser.add_argument("--restore",action="store_true",
                        help="Pause in the outer lane and Continue from a save during the inner docking call.")
    parser.add_argument("--require-voices",action="store_true",
                        help="Require both Kade recordings to end naturally, in order.")
    args = parser.parse_args()
    if args.final and (args.restore or args.require_voices):
        parser.error("A full flight is required for voice and reload checks.")
    args.frames.mkdir(parents=True)
    width,height = (844,390) if args.phone else (1280,720)
    flags = ["--mute-audio","--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with sunward["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome",headless=True,args=flags)
        page = browser.new_page(viewport={"width":width,"height":height},
                                has_touch=args.phone,is_mobile=args.phone)
        page.add_init_script(sunward["homeward"]["VOICE_EVENTS"])
        errors = []
        page.on("pageerror",lambda err: errors.append(str(err)))
        try:
            fly(page,base,args)
            assert not errors,errors
            print("Inbound passed",flush=True)
        except Exception:
            print(errors,flush=True)
            page.screenshot(path=args.frames/"failure.jpg", quality=94)
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
