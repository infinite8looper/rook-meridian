"""Check a live Foundry return in isolated muted Chrome. Supply the built game directory.

By default request clearance during Ward's payment call. Use --early for
the first call or --detour to wait for Fort Bush and all nine recordings.
"""
import argparse
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright


review = run_path(str(Path(__file__).with_name("homeward-frames.py")))
handoff = review["handoff"]

# Recreate the last minute of the mission using the same depot checkpoint
# as foundry-return-diversion.test.mjs. Spawn at the inbound ring. From
# save/Continue onward only use real time, normal controls and real voices.
PILOT = """
(() => {
 p=newPilot('classic');
 // Accept the actual flight so the surveyed planet, lane grid, cargo
 // and mission revision agree with the game that players start today.
 spawnLocal();startMission('story',0);advanceScene(true);finishApproach();
 const foundry=laneRoutePort('Pittsburgh');
 if(!p.foundryReturnSurvey||foundry.r!==1500||foundry.texture!=='desert')
   throw Error('Legacy Foundry geometry in current patrol rehearsal');
 p.credits+=1500;
 Object.assign(p.mission,{step:ClassicStory[0].steps.findIndex(s=>s.homeward)-1,n:0,advancePaid:1500});
 buildStage(false);
 const assault=p.mission.assault,rally=assault.rally;
 Object.assign(assault,{approach:'base',engaged:true,inbound:true,destroyed:true,down:[0,1,2,3,4]});
 Object.assign(rally,{age:100,heard:3,impactAt:30,blastAt:43,voiceUntil:0,runJoined:true});
 rally.wings.released=true;restoreDepotFlights(assault);updateDepotAssault(.05);
 const port=obj(),bay=berthFrame(port);
 const axis=bay.axis;
 Object.assign(flight,{pos:bay.exit.slice(),yaw:Math.atan2(-axis[0],-axis[2]),pitch:Math.asin(-axis[1]),roll:0,
  auto:null,throttle:0,vel:[0,0,0],speed:0});
 flight.direction=V.basis(flight.yaw,flight.pitch,0);
 focusId=port.id;save();
 doAction('slot:classic');
 missionTarget();
 if(!step().homeward || !p.mission.patrol.wardReturn || !inInteractionRange(obj(),flight.pos))
   throw Error('Expected the return leg inside the Foundry docking envelope');
})()
"""

OBSERVER = """
window.returnKey = id => VoiceBank.key(homewardCalls[id][2],homewardCalls[id][1]);
window.returnTime = id => AudioDeck.recordedTime(returnKey(id));
window.returnState = () => {
 const state=p.mission?.patrol, route=state?.wardReturn, ward=state&&patrolActor('ward');
 return {mode,credits:p.credits,flightTime:state?.homeTime,
   heard:state?.homeHeard||p.homewardDebrief?.heard||0,
   live:radio?.patrolReturn,radio:radio?.line,diverted:state?.wardDiverted,
   lane:getE(ward?.npcLane?.entry)?.name,leg:route?.leg,fort:route?.fortVisit,
   port:getE(ward?.npcPort?.port)?.name,phase:ward?.npcPort?.phase,
   cue:homewardCue()?.id,payment:p.mission?.balancePaid||p.homewardDebrief?.paid,
   cursor:JSON.parse(localStorage.getItem(slotKey('classic')))?.mission?.patrol?.homeHeard||0};
};
"""


def capture(page, frames, label):
    state = page.evaluate("returnState()")
    print(label, state, flush=True)
    page.screenshot(path=frames / (label + ".jpg"), quality=92)
    return state


def check_switches(page, frames):
    # The seat moves as we bank. Tap the current physical location instead
    # of waiting for an automated click to see a stationary switch.
    def tap(action):
        key = page.locator(f'.courier-repairs [data-action="{action}"],.courier-maneuvers [data-action="{action}"]')
        assert key.count() == 1 and key.is_enabled(), action
        box = key.bounding_box()
        assert min(box["width"], box["height"]) >= 44, box
        page.touchscreen.tap(box["x"] + box["width"]/2, box["y"] + box["height"]/2)

    page.wait_for_function("!!ui.deck?.courierLevers")
    width = page.viewport_size["width"]
    capture(page, frames, f"switches-{width}")
    page.evaluate("p.shield=1;p.hull=maxHull()*.31;p.bats=p.bots=3;renderFlightFrame(0)")
    tap("flightcmd:KeyF")
    page.wait_for_function("p.bats<3 && p.bots===3")
    tap("flightcmd:KeyG")
    page.wait_for_function("p.bots<3")
    page.evaluate("focusId=world.find(e=>e.kind==='station'&&!isHostile(e)).id;renderFlightFrame(0)")
    for action, expect in [("goto","goto"), ("dock","dock"), ("dock","manual"), ("wing","wing"), ("wing","manual")]:
        if expect == "wing":
            page.evaluate("focusId=patrolActor('ward').id;renderFlightFrame(0)")
        tap("hud"+action)
        page.wait_for_function("expected => currentManeuver()===expected", arg=expect, timeout=5000)
    print("Repair and maneuver taps verified", width, flush=True)


def check(page, base, args):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.add_init_script(review["VOICE_EVENTS"] + OBSERVER)
    page.goto(base)
    page.wait_for_function("typeof startPilot === 'function' && mode === 'home'")
    page.evaluate(PILOT)
    assert page.evaluate("!!renderer.gl") == (not args.canvas)
    if args.switches:
        check_switches(page, args.frames)
        assert not errors, errors
        return
    calls = page.evaluate("homewardCalls.map((_,i)=>VoiceBank.clips[returnKey(i)]?.split('/').pop())")
    clearance = page.evaluate("VoiceBank.clips[VoiceBank.key(VoiceBank.clearance.planet,'Lane control')]?.split('/').pop()")
    assert len(calls) == 9 and all(calls) and clearance, (calls, clearance)
    count = 9 if args.detour else 0 if args.early else 4
    for i in range(min(9, count + 1)):
        page.wait_for_function("id => returnTime(id) > .45", arg=i, timeout=85000)
        state = capture(page, args.frames, f"flight-{i:02}")
        assert state["live"] == state["heard"] == state["cursor"] == i, state
        assert state["credits"] == (3800 if i < 4 else 6800), state
        if i >= 3:
            assert state["diverted"], state
    if args.detour:
        page.wait_for_function("returnState().heard === 9", timeout=30000)
        page.wait_for_function("returnState().fort && returnState().phase === 'docked'", timeout=180000)
        state = capture(page, args.frames, "fort-bush")
        assert state["port"] == "Fort Bush" and state["cursor"] == 9, state
    else:
        assert page.evaluate("id => returnTime(id) > 0 && AudioDeck.isSpeaking()", count)
    # Use the real objective and Dock command, allowing clearance and the
    # automatic approach to replace the transmission while it is playing.
    page.evaluate("missionTarget();pilotCommand('dock')")
    page.wait_for_function("mode === 'approach' && radio?.line === VoiceBank.clearance.planet")
    approach = capture(page, args.frames, "clearance")
    assert approach["heard"] == approach["cursor"] == count, approach
    page.wait_for_function("mode === 'cine' && cinema.age > .75", timeout=60000)
    landed = capture(page, args.frames, "landed")
    assert landed["cue"] == landed["heard"] == count, landed
    assert landed["payment"] == 3000 and landed["credits"] == 6800
    assert page.evaluate("i => cinema.frames.length === 12-i && p.homewardDebrief.balance === (i===0?3000:0)", count)
    first = page.evaluate("VoiceBank.clips[VoiceBank.key(cinema.frames[0].line,cinema.frames[0].speaker)].split('/').pop()")
    if count < 9:
        assert first == calls[count]
    page.wait_for_function("cinema.index === 1 && cinema.age > .65", timeout=60000)
    rows = page.evaluate("voiceEnds")
    print("Ended clips", rows, flush=True)
    ends = [file for event, file, duration in rows if event == "ended" and duration and duration > 0]
    assert [file for file in ends if file in calls or file in (clearance, first)] == calls[:count] + [clearance, first]
    assert all(row[0] == "ended" for row in rows)
    pilot = page.evaluate("localStorage.getItem(slotKey('classic'))")
    before = review["capture"](page, args.frames, count+1, "before-reload")
    review["resume"](page, base, args.frames, pilot, before)
    assert page.evaluate("""p.log.filter(x => x.includes('Patrol balance received')).length === 1 &&
        p.log.filter(x => x.includes('Completed · '+ClassicStory[0].title)).length === 1 &&
        lastPortTab === 'dispatch' && !p.mission && p.rank === 2""")
    capture(page, args.frames, "dispatch")
    assert not errors, errors
    print("Verified completed voice order, landing, cold resume and one 3000 cr balance", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("frames", type=Path)
    path = parser.add_mutually_exclusive_group()
    path.add_argument("--early", action="store_true", help="Interrupt the first call before the transfer")
    path.add_argument("--detour", action="store_true", help="Wait for Fort Bush and every airborne call")
    path.add_argument("--switches", action="store_true", help="Test five landscape touch widths at the inbound ring")
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument("--phone", action="store_true")
    args = parser.parse_args()
    if not (args.site / "index.html").is_file():
        parser.error("Supply a built Rook Meridian site")
    args.frames.mkdir(parents=True)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    mobile = args.phone or args.switches
    sizes = [(844,390),(667,375),(568,320),(812,375),(1024,768)] if args.switches else [(844,390) if mobile else (1440,810)]
    handler = partial(handoff["Quiet"], directory=args.site)
    with handoff["PreviewServer"](("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
            try:
                for width, height in sizes:
                    page = browser.new_page(viewport={"width": width, "height": height},
                                            has_touch=mobile, is_mobile=mobile)
                    check(page, f"http://127.0.0.1:{server.server_port}/", args)
                    page.close()
            except Exception:
                if page.evaluate("typeof returnState === 'function' && typeof p !== 'undefined' && !!p"):
                    capture(page, args.frames, "failure")
                raise
            finally:
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
