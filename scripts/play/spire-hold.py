"""Fly the western crossing with the actual convoy and inspect the cargo at Brass Spire.

Use an earned save just before the jump, or a save at the Spire concourse.
uv run --with playwright python scripts/play/spire-hold.py SITE PILOT.json OUT
"""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

slate = run_path(str(Path(__file__).with_name("slate-offer.py")))
kit, press = slate["kit"], slate["press"]


def cross(page, site, save, out):
    kit["restore"](page, site, save)
    if page.evaluate("mode==='station'"):
        assert page.evaluate("p.port==='Kyoto Base' && yardRoom()==='hold'")
        return save
    assert page.evaluate(
        "expeditionState().phase==='open' && !!expeditionState().heronEscort"
    )
    page.keyboard.press("n")
    page.keyboard.press("F3")
    page.wait_for_function("!!p.mission?.expeditionState?.spireArrival && !transit")
    page.evaluate("""()=>{
      window.watch=[];
      const read=()=>{
        const e=yardShip('heron'), f=flight, delta=V.sub(e.pos,f.pos);
        if (window.watch.at(-1)?.on!==!!e.signalFlash) {
          const dot=V.dot(V.unit(delta),f.direction[2]);
          window.watch.push({on:!!e.signalFlash, time:simTime, distance:V.len(delta), dot, speed:f.speed,
            heading:V.dot(V.basis(e.yaw,e.pitch,e.roll)[2],V.unit(V.sub(spireMooring,e.pos)))});
        }
        if(!expeditionState().spireArrival.inbound)requestAnimationFrame(read);
      };
      read();
    }""")
    page.wait_for_function("window.watch.length>=2", timeout=180000)
    page.screenshot(path=out / "signal.jpg", quality=93)
    page.wait_for_function("expeditionState().spireArrival.inbound", timeout=60000)
    watch = page.evaluate("window.watch")
    (out / "watch.json").write_text(json.dumps(watch, indent=2))
    flashes = [w for w in watch if w["on"]]
    assert len(flashes) == 3 and all(
        w["speed"] < 1 and w["dot"] > 0.94 and w["heading"] > 0.999 for w in flashes
    ), watch
    print("Port light", flashes, flush=True)
    page.keyboard.press("n")
    page.keyboard.press("F4")
    page.wait_for_function("flight.autoMode==='formation'")
    page.wait_for_function("expeditionState().spireArrival.permit", timeout=270000)
    page.screenshot(path=out / "mast.jpg", quality=93)
    page.keyboard.press("n")
    page.keyboard.press("F3")
    page.wait_for_function("mode==='station' && p.port==='Kyoto Base'", timeout=240000)
    kit["snap"](page, out, "landing")
    return out / "landing.json"


def hold(page, site, save, folder, choice):
    folder.mkdir(parents=True, exist_ok=True)
    kit["restore"](page, site, save)
    if not page.locator(".hearth-dialogue").count():
        press(page, "dock:yard")

    def take(stage, expected):
        page.wait_for_timeout(750)
        state = page.evaluate("""()=>{
            const visit=lastPortTab==='yardVisit';
            const key=visit?yardVisitKeys()[p.yardVisitLine||0]:yardLines('hold')[p.mission.yardLine||0];
            const [actor,line]=yardTalk[key], voice=VoiceBank.key(line,actor);
            const body=ui.querySelector('.hearth-dialogue');
            return {key,voice,recording:VoiceBank.clips[voice],art:storyBackdrop,
                    scroll:[ui.scrollWidth-ui.clientWidth,ui.scrollHeight-ui.clientHeight],
                    copy:body?.querySelector('p').innerText===line,
                    caption:body?.querySelector('.eyebrow').textContent,
                    back:Math.cos(counter.heading)<0,label:ui.querySelector('.vlabel')?.textContent};
        }""")
        print(state, flush=True)
        kit["snap"](page, folder, stage)
        assert state["key"] == stage and state["art"] == "brass-spire-" + expected, (
            state
        )
        assert state["scroll"] == [0, 0] and state["copy"] and state.get("recording"), (
            state
        )
        page.wait_for_function("k=>AudioDeck.recordedTime(k)>.12", arg=state["voice"])
        assert not page.page_errors(), page.page_errors()
        return state

    for cue in ("academy", "student", "open", "empty", "absent"):
        take(cue, "velvet" if cue in ("empty", "absent") else "key")
        press(page, "yard:next")
    assert not take("slip", "hold")["back"]
    press(page, "yard:tag")
    page.wait_for_function("!counter.view.turn && Math.cos(counter.heading)<-.95")
    assert kit["snap"](page, folder, "flipped")["heronTagRead"]
    page.reload()
    press(page, "campaigns")
    press(page, "slot:classic")
    page.wait_for_function("mode==='station'")
    if not page.locator(".hearth-dialogue").count():
        press(page, "dock:yard")
    page.wait_for_timeout(750)
    assert page.evaluate("p.mission.inspectionBack && Math.cos(counter.heading)<-.95")
    press(page, "yard:next")
    assert "A47" in take("record", "hold")["label"]
    press(page, "yard:next")
    witness = page.evaluate("p.yardPromise==='roll'?'rememberRoll':'rememberWarn'")
    take(witness, "hold")
    for key in (
        page.evaluate("yardRollCall()"),
        "request",
        "choiceEnd",
        choice,
        "rest",
    ):
        press(page, "yard:" + (choice if key == choice else "next"))
        take(key, "tally")
    press(page, "yard:next")
    page.wait_for_function("!p.mission && p.heronSecured")
    result = kit["snap"](page, folder, "secured")
    assert result["yardSlip"] == choice and result["chapter"] == 8
    press(page, "dock:yardVisit")
    take("bench", "pegs")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("pilot", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            landing = args.pilot
            if not json.loads(landing.read_text()).get("port"):
                page = browser.new_page(viewport={"width": 1360, "height": 765})
                landing = cross(page, base, landing, args.output)
                page.context.close()
            for width, height, choice in ((1360, 765, "copy"), (667, 375, "lend")):
                page = browser.new_page(
                    viewport={"width": width, "height": height}, has_touch=width < 800
                )
                page.set_default_timeout(12000)
                try:
                    hold(page, base, landing, args.output / choice, choice)
                except Exception:
                    page.screenshot(path=args.output / (choice + "-error.jpg"))
                    raise
                finally:
                    page.context.close()
        finally:
            browser.close()
