"""Capture the Copper Reach and Pale Reach conversations in muted, isolated Chrome.

Build SITE with node scripts/build.mjs --output SITE and run
node scripts/play/review-opening.mjs SITE --copper before capture.
uv run --with playwright python scripts/play/copper-frames.py SITE FRAMES
"""
import argparse
import json
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright

ashby = run_path(str(Path(__file__).with_name("ashby-frames.py")))
handoff = ashby["handoff"]
ROUTES = {
    "copperbrief": ("sign", "withhold"),
    "paledesk": ("read", "listen"),
    "stridertable": ("freedom", "duty"),
}

# Read the running script, not a copy of the dialogue or a staging cursor.
# The offer is a silent contract card. The desk uses an explicit Listen button.
CURSOR = """pilot => {
 const m=p.mission;
 let id, row;
 if(pilot==='copperbrief'){
   if(lastPortTab!=='warning')throw Error('Expected the open canteen, saw '+lastPortTab);
   const phase=m.canteenPhase||'brief', line=m.warningLine||0;
   id=phase+'-'+line;
   if(phase!=='offer')row=warningDialogue('moon')[line];
   else if(!ui.querySelector('[data-action="warning:accept"]'))throw Error('No contract on the table');
 }else if(pilot==='paledesk'){
   id=passageDeskKey();row=passageDeskLines[id];
   const desk=ui.querySelector('.pale-desk');
   if(lastPortTab!=='concourse'||desk?.querySelector('.pale-stamp')?.textContent!=='Paid'||
      desk.querySelector('.pale-amount strong')?.textContent!=='3,000 cr')
     throw Error('Lost desk or payment at '+id);
   const status=desk.querySelector('.pale-status')?.textContent;
   if(status!==({both:'Optional · Choose one record',read:'Awaiting the captain’s reply',
      listen:'Awaiting the captain’s reply',proof:'Cargo scan countersigned',
      account:'Captain’s statement recorded'})[id])throw Error('Wrong desk status: '+status);
 }else{
   if(lastPortTab!=='captain')throw Error('Expected Strider at the table, saw '+lastPortTab);
   const i=m.captainLine??0,key=i<0?'arrival':captainSequence()[i];
   id=m.eyeletLine?'shoe-'+m.eyeletLine:key;
   row=m.eyeletLine?eyeletLines[m.eyeletLine]:captainLines[key];
 }
 const [speaker,text]=row||[], key=row&&VoiceBank.key(text,speaker);
 const clip=key&&VoiceBank.clips[key]?.split('/').pop();
 if(row&&!clip)throw Error('Missing audio for '+id+' '+speaker+' '+text);
 if(row&&!ui.innerText.includes(DisplayNames.text(text)))throw Error('Subtitle mismatch at '+id+': '+text);
 return {id,speaker,text,key,clip,credits:p.credits,step:m.step,
   insert:pilot==='copperbrief'?copperInsert?.id:null,
   statement:p.rellStatement?.signed,answer:p.striderReply,eyelet:p.eyelet?.choice,
   permit:p.rellReceipt?.seal,bulletin:!!p.lonnerBulletin,clock:p.greyfinTrace?.signed};
}"""


def button(page, name):
    panel = ".pale-desk " if name.startswith("freightdesk:") else ""
    return page.locator(f'{panel}button[data-action="{name}"]:visible').first


def press(page, target):
    if page.evaluate("navigator.maxTouchPoints>0"):
        target.tap()
    else:
        target.click()


def action(page, name):
    if name == "pause" and not button(page, name).count():
        press(page, page.locator(".hearth-top summary"))
    press(page, button(page, name))


def snapshot(page, folder, label):
    page.screenshot(path=folder / f"{label}.jpg", quality=92)


def frame(page, folder, args, pilot, label, state):
    if state.get("clip"):
        page.wait_for_function("""({key,clip})=> AudioDeck.recordedTime(key)>=.25 ||
          voiceEnds.some(([event,name])=>event==='ended'&&name===clip)""", arg=state)
    if pilot == "stridertable":
        page.wait_for_function("""()=>Array.from(document.querySelectorAll('.captain-frame'))
          .every(img=>img.complete&&img.naturalWidth>0)""")
    page.wait_for_timeout(350)
    snapshot(page, folder, label)
    if state.get("insert"):
        # Wait past the receiver's mechanical travel and verify the actual
        # screen rather than advancing a simulated clock for the photo.
        page.wait_for_function("copperInsert?.age >= 1.6")
        snapshot(page, folder, label + "-" + state["insert"])
    assert page.evaluate(CURSOR, pilot) == state, ("Line changed during capture", label)
    if args.natural and state.get("clip"):
        page.wait_for_function("clip=>voiceEnds.some(row=>row[1]===clip)", arg=state["clip"], timeout=45000)
        event, _, duration = page.evaluate("clip=>voiceEnds.find(row=>row[1]===clip)", state["clip"])
        assert event == "ended" and duration > 0, (state, event, duration)
        state["seconds"] = duration
    print(folder.name, label, state.get("speaker") or "contract", state.get("clip") or "",
          state.get("seconds", ""), flush=True)


def pause(page, folder, pilot, state):
    action(page, "pause")
    page.wait_for_function("mode==='menu'&&page==='pause'")
    snapshot(page, folder, "paused")
    press(page, page.get_by_role("button", name="Resume", exact=True))
    page.wait_for_function("mode==='station'")
    assert page.evaluate(CURSOR, pilot) == state
    snapshot(page, folder, "resumed")


def cold_resume(page, base, folder, pilot, state, save):
    # Only carry over the game's autosave. The private launcher's storage
    # normally disappears on navigation. Resume through the real title menu.
    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate("save=>localStorage.setItem(slotKey('classic'),save)", save)
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='station'")
    after = page.evaluate(CURSOR, pilot)
    assert after == state, ("Lost the conversation on Continue", state, after)
    page.wait_for_timeout(600)
    snapshot(page, folder, "continued-" + state["id"])


def canteen(page, choice, cue, declined):
    if cue == "offer-0":
        assert "3,000" in page.locator(".hearth-dialogue").inner_text()
        decline = choice == "sign" and not declined
        action(page, "warning:decline" if decline else "warning:accept")
    elif button(page, "warning:withhold").count():
        action(page, "warning:next" if choice == "sign" else "warning:withhold")
    elif button(page, "warning:count").count():
        action(page, "warning:count" if choice == "sign" else "warning:private")
    else:
        action(page, "warning:next")
        if cue == "decline-0":
            assert page.evaluate("!p.mission&&p.willardBookmark?.phase==='reoffer'")
            action(page, "acceptstory")
    return page.evaluate("!!borderBriefingAvailable()")


def captain(page, choice, cue):
    if cue == "shoe-mark":
        action(page, "captain:hole-L1")
        assert page.evaluate("p.mission.missedEyelet==='L1'")
        action(page, "captain:hole-R3")
    elif cue == "shoe-proof":
        action(page, "captain:send" if choice == "freedom" else "captain:pocket")
    elif cue == "teeth":
        action(page, "captain:shoes")
    elif cue == "offer":
        action(page, "captain:" + choice)
    else:
        action(page, "captain:next")
    return page.evaluate("step()?.kind==='cruiserRun'")


def perform(page, args, base, pilot, choice, folder, cues):
    page.goto(base + "review-starts.html?start=" + pilot)
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='station'")
    assert page.evaluate("!!renderer.gl") == (not args.canvas)
    credits = page.evaluate("p.credits")
    if pilot == "copperbrief":
        action(page, "dock:bar")
        action(page, "warning:open")
    elif pilot == "paledesk":
        assert page.evaluate("p.mission.advancePaid===3000&&p.passageArrival==='both'")
        action(page, "freightdesk:replay")
    else:
        action(page, "captain:open")
    checkpoints = {}
    paused = False
    declined = False
    for index in range(30):
        state = page.evaluate(CURSOR, pilot)
        cue = state["id"]
        label = f"{index:02}-{cue}"
        frame(page, folder, args, pilot, label, state)
        cues.append(state)
        stable = {k: v for k, v in state.items() if k != "seconds"}
        if pilot == "stridertable" and cue == "correction":
            slow = page.evaluate("p.greyfinTrace.readings.indexOf('−11:00')")
            assert slow >= 0
            action(page, "captain:clock-" + str((slow + 1) % 3))
            assert page.evaluate("p.greyfinTrace.missed && !p.greyfinTrace.signed")
            action(page, "captain:clock-" + str(slow))
            assert page.evaluate("p.greyfinTrace.signed && !p.greyfinTrace.missed")
            snapshot(page, folder, "clock-signed")
            stable = page.evaluate(CURSOR, pilot)
            checkpoints[cue] = (stable, page.evaluate("localStorage.getItem(slotKey('classic'))"))
        decision = cue in ("offer-0", "offer", "read", "listen")
        if decision or cue in ("shoe-mark", "proof", "account", "duty", "freedom") or (
                pilot == "copperbrief" and (state.get("insert") or state.get("speaker") == "Meridian Wire")):
            checkpoints[cue] = (stable, page.evaluate("localStorage.getItem(slotKey('classic'))"))
        # Pause after capturing audio so the renderer can replay a line on resume.
        if decision and not paused:
            pause(page, folder, pilot, stable)
            paused = True
        if pilot == "copperbrief":
            declined |= cue == "decline-0"
            if canteen(page, choice, cue, declined):
                break
        elif pilot == "stridertable":
            if captain(page, choice, cue):
                break
        elif cue in ("proof", "account"):
            break
        else:
            action(page, "freightdesk:" + (choice if cue == "both" else "continue"))
    else:
        raise AssertionError("No exit after 30 dialogue cues")
    assert page.evaluate("p.credits") == credits, "Duplicate pay or missing credits"
    ids = [s["id"] for s in cues]
    if pilot == "copperbrief":
        assert [s["insert"] for s in cues if s.get("insert")] == ["record", choice]
        assert page.evaluate("""signed => p.rellStatement.signed===signed &&
          !!p.lonnerBulletin && !!p.rellReceipt.seal && !p.willardBookmark && step().barrera""", choice == "sign")
        assert ("reoffer-0" in ids) == (choice == "sign")
    elif pilot == "paledesk":
        assert ids == ["both", choice, "proof" if choice == "read" else "account"]
        assert page.evaluate("choice=>p.passageStatement===choice&&!p.passageReply&&p.mission.advancePaid===3000", choice)
    else:
        assert choice in ids and ids[-1] == "chart"
        assert page.evaluate("choice=>p.striderReply===choice&&!p.mission.captainSeated", choice)
        assert page.evaluate("p.eyelet.choice") == ("send" if choice == "freedom" else "pocket")
    snapshot(page, folder, "finished")
    expected_saves = {"copperbrief": 4, "paledesk": 2, "stridertable": 4}
    assert paused and len(checkpoints) == expected_saves[pilot], checkpoints.keys()
    for checkpoint in checkpoints.values():
        cold_resume(page, base, folder, pilot, *checkpoint)


def check(browser, base, args, pilot, choice):
    folder = args.frames / pilot / choice
    folder.mkdir(parents=True)
    w, h = (568, 320) if args.compact else (844, 390) if args.phone else (1440, 810)
    page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=args.phone, has_touch=args.phone)
    page.set_default_timeout(12000)
    page.add_init_script(ashby["homeward"]["VOICE_EVENTS"])
    errors, cues = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
    try:
        perform(page, args, base, pilot, choice, folder, cues)
        assert not errors, errors
        print(pilot, choice, "passed", len(cues), "cues", flush=True)
    except Exception:
        snapshot(page, folder, "failure")
        print("Browser errors", errors, flush=True)
        raise
    finally:
        (folder / "cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2) + "\n")
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("frames", type=Path, help="New output directory")
    parser.add_argument("--pilot", choices=ROUTES)
    parser.add_argument("--route", choices=["first", "second"])
    parser.add_argument("--natural", action="store_true", help="Wait for every actual clip to finish")
    parser.add_argument("--phone", action="store_true", help="Use landscape phone touch controls")
    parser.add_argument("--compact", action="store_true", help="Check a 568 × 320 landscape phone")
    parser.add_argument("--canvas", action="store_true")
    args = parser.parse_args()
    args.phone |= args.compact
    launcher = args.site / "review-starts.html"
    if not launcher.is_file() or not all(key in launcher.read_text() for key in ROUTES):
        parser.error("Build the private review pilots with --copper first")
    args.frames.mkdir(parents=True)
    handler = partial(handoff["Quiet"], directory=args.site)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with handoff["PreviewServer"](("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
            try:
                for pilot in [args.pilot] if args.pilot else ROUTES:
                    choices = ROUTES[pilot]
                    for choice in [choices[int(args.route == "second")]] if args.route else choices:
                        check(browser, f"http://127.0.0.1:{server.server_port}/", args, pilot, choice)
            finally:
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
