"""Fly Milo Rell's live interception in a fresh, muted Chrome profile.

Run after building a private review with review-opening.mjs SITE --copper.
uv run --with playwright python scripts/play/sunward-frames.py SITE FRAMES
SITE may also be a loopback URL ending in /copper/. By default run all three
branches. --phone --canvas exercises the 844x390 touch layout without WebGL.
"""
import argparse
import json
import math
from contextlib import contextmanager
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

homeward = run_path(str(Path(__file__).with_name("homeward-frames.py")))
handoff = homeward["handoff"]
ROUTES = ("file", "keep", "broadcast")

# Sample the actual animation frames. A shortcut that calls updateFlight
# directly skips the input, voice and rendering paths this test exercises.
WATCH = """() => {
 const log = window.sunward = {calls:[],missiles:[],hits:0,latest:null};
 function observe(){
   const s=p?.mission?.witness;
   if(mode==='flight' && s && step()?.kind==='witness'){
     const lighter=witnessShip('lighter'),link=s.link;
     const row={age:s.age,heard:s.heard,call:s.lastCall,until:s.voiceUntil,
       range:lighter && dist(flight.pos,lighter.pos),seal:link?.seal,
       copied:link?.seconds,private:link?.private,filed:link?.filed,
       formation:!!lighter && flight.auto===lighter.id && flight.autoMode==='formation',
       channel:flightBroadcastName(),ending:s.ending,hits:s.hits||0};
     log.hits=Math.max(row.hits,log.hits);
     if(s.lastCall && log.latest?.call!==s.lastCall){
       const [speaker,line]=witnessRadio[s.lastCall];
       const clip=VoiceBank.clips[VoiceBank.key(line,speaker)];
       log.calls.push({...row,speaker,line,clip:clip?.split('/').pop()});
     }
     const salvo=bolts.filter(b=>b.witnessVolley&&b.age<b.ttl);
     if(salvo.length&&lighter){
       const tracks=salvo.map(b=>{
         const q=renderer.project(b.pos);
         return {source:b.patrolRole,missile:b.missileModel,target:b.victim===lighter.id,
           age:b.age,range:dist(b.pos,lighter.pos),speed:V.len(b.vel),pos:b.pos.slice(),
           screen:[q.x,q.y,q.z]};
       });
       log.missiles.push({age:s.age,tracks});
       row.distance=Math.min(...tracks.map(b=>b.range));
     }
     log.latest=row;
   }
   requestAnimationFrame(observe);
 }
 requestAnimationFrame(observe);
}"""


def press(page, control):
    if page.evaluate("navigator.maxTouchPoints>0"):
        control.tap()
    else:
        control.click()


def action(page, key):
    press(page, page.locator(f'button[data-action="{key}"]:visible').first)


def frame(page, folder, label):
    state = page.evaluate("sunward.latest")
    print(folder.name, label, round(state["age"], 2), state["call"], flush=True)
    page.screenshot(path=folder / (label + ".jpg"), quality=92)
    return state


def wait_call(page, name):
    page.wait_for_function("call=>sunward.latest?.call===call", arg=name, timeout=90000)


def restore(page, base, folder, route, saved):
    # A review pilot uses a document-local map. Transfer its untouched
    # autosave to a clean game document isolated from the user's profile.
    before = json.loads(saved)["mission"]["witness"]
    page.goto(base)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate("saved=>localStorage.setItem(slotKey('classic'),saved)", saved)
    action(page, "campaigns")
    page.evaluate(WATCH)
    action(page, "slot:classic")
    page.wait_for_function("!!sunward.latest")
    first = page.evaluate("sunward.latest")
    assert before["age"] <= first["age"] < before["age"] + 1, (before["age"], first)
    assert first["call"] == before["lastCall"] and first["until"] == before["voiceUntil"], first
    if route == "file":
        assert first["formation"] and first["seal"] == before["link"]["seal"]
        frame(page, folder, "continued-relay")
        action(page, "rell:file")
    else:
        assert len(before["missiles"]) == 3
        page.wait_for_function("sunward.missiles.length>0")
        tracks = page.evaluate("sunward.missiles[0]")
        check_salvo([tracks])
        # The first rendered frame may be a few steps past the save. Each
        # missile must be within its own flight distance of its saved point.
        saved_by_source = {b["patrolRole"]: b for b in before["missiles"]}
        for missile in tracks["tracks"]:
            original = saved_by_source[missile["source"]]
            travel = missile["age"] - original["age"]
            assert 0 <= travel < 1
            assert math.dist(original["pos"], missile["pos"]) <= 115 * travel + 0.1
        frame(page, folder, "continued-volley")
    page.wait_for_function("!!p.sunwardWitness", timeout=60000)
    resumed = page.evaluate("({...sunward,voices:voiceEnds})")
    resumed["result"] = outcome(page)
    (folder / "continued.json").write_text(json.dumps(resumed, indent=2, ensure_ascii=False) + "\n")
    assert resumed["result"] == expected(route)
    if route == "keep":
        assert resumed["hits"] >= 2
        assert page.evaluate("p.rellCopy") == before["link"]["seal"]
    else:
        assert not resumed["missiles"] and not resumed["hits"]
        assert page.evaluate("p.rellReceipt.seal") == before["link"]["seal"]
    frame(page, folder, "continued-result")


def expected(route):
    return ["saved" if route == "file" else "silence", route == "file", route == "keep", "moon"]


def outcome(page):
    return page.evaluate("""() => [p.sunwardWitness,!!p.rellReceipt,!!p.rellCopy,step()?.willardMeeting]""")


def check_salvo(samples):
    assert samples, "Missile volley never appeared"
    tracks = samples[0]["tracks"]
    assert sorted(t["source"] for t in tracks) == ["navy0", "navy1", "navy2"], tracks
    assert all(t["missile"] and t["target"] and abs(t["speed"] - 115) < 1 for t in tracks), tracks


def fly(page, base, args, folder, route):
    page.goto(base + "review-starts.html?start=rellpermit")
    press(page, page.locator("#rehearse button[aria-current]"))
    page.wait_for_function("mode==='menu' && page==='pause' && !!p.mission.witness")
    assert page.evaluate("!!renderer.gl") == (not args.canvas), "Unexpected renderer"
    page.evaluate(WATCH)
    press(page, page.get_by_role("button", name="Resume", exact=True))
    page.wait_for_function("sunward.latest?.age>=2.6")
    start = frame(page, folder, "01-hail")
    assert start["channel"]
    if route != "broadcast":
        action(page, "rell:join")
        page.wait_for_function("sunward.latest.formation && sunward.latest.copied>2")
        frame(page, folder, "02-copy")
        page.wait_for_function("!!sunward.latest.seal && !document.querySelector('[data-rell-copy]')",
                               timeout=45000)
        seal = frame(page, folder, "03-linked")
        assert seal["copied"] >= 6 and seal["range"] <= 230
    else:
        for label, call in (("02-lists", "lists"), ("03-meet", "meet")):
            wait_call(page, call)
            page.wait_for_function("sunward.latest.age>sunward.latest.until-4")
            frame(page, folder, label)
    wait_call(page, "sighted")
    frame(page, folder, "04-intercept")
    wait_call(page, "arrest")
    page.wait_for_function("sunward.latest.age > p.mission.witness.cameraCut + .4")
    frame(page, folder, "05-patrol")
    wait_call(page, "plea")
    page.wait_for_function("sunward.latest.age>sunward.latest.until-5.8")
    plea = frame(page, folder, "06-plea")
    saved = None
    if route != "broadcast":
        assert plea["formation"] and plea["seal"] == seal["seal"]
        assert page.locator("[data-rell-clock]").inner_text().endswith("s left")
        if route == "file":
            saved = page.evaluate("localStorage.getItem(slotKey('classic'))")
        action(page, "rell:" + route)
        page.wait_for_function("sunward.latest.filed || sunward.latest.private")
        page.wait_for_timeout(320)
        frame(page, folder, "07-decision")
    if route == "file":
        wait_call(page, "saved")
        frame(page, folder, "08-recall")
    else:
        wait_call(page, "order")
        frame(page, folder, "08-order")
        page.wait_for_function("sunward.missiles.length>0", timeout=30000)
        if route == "keep":
            saved = page.evaluate("localStorage.getItem(slotKey('classic'))")
        frame(page, folder, "09-launch")
        page.wait_for_function("sunward.latest.distance<180 || sunward.hits")
        frame(page, folder, "10-incoming")
        page.wait_for_function("sunward.latest.distance<22 || sunward.hits")
        frame(page, folder, "10-terminal")
        wait_call(page, "mayday")
        frame(page, folder, "11-impact")
        page.wait_for_function("sunward.latest.age>sunward.latest.until-2")
        frame(page, folder, "11-wreck")
        wait_call(page, "silence")
        frame(page, folder, "12-silence")
    page.wait_for_function("!!p.sunwardWitness", timeout=60000)
    frame(page, folder, "13-orders")
    result = outcome(page)
    log = page.evaluate("({...sunward,voices:voiceEnds})")
    log["result"] = result
    (folder / "flight.json").write_text(json.dumps(log, indent=2, ensure_ascii=False) + "\n")
    assert result == expected(route), result
    calls = ["hail", "lists", "meet", "sighted", "arrest", "plea"]
    calls += ["saved"] if route == "file" else ["order", "mayday", "silence"]
    assert [row["call"] for row in log["calls"]] == calls
    assert all(row.get("clip") for row in log["calls"]), "Unrecorded radio call"
    if route == "file":
        assert not log["missiles"] and not log["hits"]
        assert page.evaluate("p.rellReceipt.seal") == seal["seal"]
    else:
        check_salvo(log["missiles"])
        projected = [frame for frame in log["missiles"]
                     if any(0 < x < 1 and 0 < y < 1 and z > 0
                            for x, y, z in (t["screen"] for t in frame["tracks"]))]
        assert projected, "No missile entered the camera frustum"
        print("Frames with a projected missile:", len(projected), "/", len(log["missiles"]), flush=True)
        assert log["hits"] >= 2 and log["latest"]["ending"] == "silence"
        if route == "keep":
            assert page.evaluate("p.rellCopy") == seal["seal"]
        else:
            assert all(row["channel"] for row in log["calls"])
    if route != "broadcast":
        assert saved, "No crossing autosave to continue"
        restore(page, base, folder, route, saved)
    ended = [name for event, name, duration in log["voices"] if event == "ended" and duration]
    missing = [row["call"] for row in log["calls"] if row["clip"] not in ended]
    print("Clips missing a natural end:", missing, flush=True)
    if args.require_voices:
        assert not missing, missing


def run(browser, base, args, route):
    folder = args.frames / route
    folder.mkdir(parents=True)
    width, height = (844, 390) if args.phone else (1280, 720)
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=args.phone, is_mobile=args.phone)
    page.add_init_script(homeward["VOICE_EVENTS"])
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
    try:
        fly(page, base, args, folder, route)
        assert not errors, errors
        print(route, "passed", flush=True)
    except Exception:
        page.screenshot(path=folder / "failure.jpg", quality=92)
        print("Browser errors:", errors, flush=True)
        raise
    finally:
        page.close()


@contextmanager
def preview(site):
    url = urlsplit(site)
    if url.scheme:
        if url.scheme != "http" or url.hostname not in ("127.0.0.1", "localhost", "::1"):
            raise ValueError("Use the loopback review or an isolated local build")
        yield site.rstrip("/") + "/"
        return
    path = Path(site)
    launcher = path / "review-starts.html"
    if not launcher.is_file() or "rellpermit" not in launcher.read_text():
        raise ValueError("Build the private review with --copper first")
    handler = partial(handoff["Quiet"], directory=path)
    with handoff["PreviewServer"](("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("frames", type=Path)
    parser.add_argument("--route", choices=ROUTES)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--canvas", action="store_true")
    parser.add_argument("--require-voices", action="store_true",
                        help="Require a natural end event for every radio take. Run one flight at a time.")
    args = parser.parse_args()
    args.frames.mkdir(parents=True)
    flags = ["--mute-audio", "--disable-webgl" if args.canvas else "--enable-unsafe-swiftshader"]
    with preview(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
        try:
            for route in [args.route] if args.route else ROUTES:
                run(browser, base, args, route)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
