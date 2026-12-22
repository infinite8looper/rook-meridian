"""Hear Quill at Greyhaven, check the roll and leave a launch-ready pilot.

uv run --with playwright python scripts/play/bell-home.py SITE greyhaven.json OUT --phone
Use an earned Long Measure landing. --phone uses landscape touch with Canvas.
Pass --promise lock to close the shop instead of calling the tug crews.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

kit = run_path(str(Path(__file__).with_name("greyhaven-arrival.py")))
action, snap = kit["action"], kit["snap"]

DIALOGUE = """()=>{
 const home=lastPortTab==='bell';
 const key=home?bellLines('home')[p.mission.bellLine||0]:
    krellLines('farewell')[p.mission?.krellLine??p.krellBookmark??0];
 const [speaker,line]=home?bellTalk[key]:krellTalk[key==='offer'&&p.krellDeferred?'reoffer':key];
 const box=ui.querySelector('.hearth-dialogue'),head=ui.querySelector('.hearth-top');
 const r=box.getBoundingClientRect(),h=head.getBoundingClientRect();
 const controls=[...box.querySelectorAll('button')];
 return {key,speaker,line,visible:box.innerText,header:head.innerText,
    clip:!!VoiceBank.clips[VoiceBank.key(line,speaker)],
    overflow:[box.scrollWidth-box.clientWidth,box.scrollHeight-box.clientHeight],
    overlap:Math.round(Math.min(h.bottom-r.top,h.right-r.left)),
    reachable:controls.length>0&&controls.every(control=>{
        const b=control.getBoundingClientRect();
        return control.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    })};
}"""


def shop(page, args, pilot, rows):
    def frame(label):
        page.wait_for_timeout(450)
        return snap(page, args.folder, label)

    def dialogue(cue, label=None):
        frame(label or cue)
        record = page.evaluate(DIALOGUE)
        rows.append(record)
        assert record["key"] == cue, record
        assert record["line"] in record["visible"], record

    def resume(tab):
        page.reload()
        page.wait_for_function("typeof startPilot==='function'")
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("mode==='station'")
        if page.evaluate("lastPortTab") != tab:
            action(page, "dock:" + tab)

    assert page.evaluate("bellRoom()==='home'")
    if page.evaluate("lastPortTab!=='bell'"):
        frame("concourse")
        action(page, "dock:bell")
    lost = pilot["mission"].get("lostWatch", [])
    names = page.evaluate("lost=>lost.map(i=>bellEscortRoster[i].name)", lost)
    for cue in page.evaluate("bellLines('home')"):
        dialogue(cue)
        if cue in ("losses", "lostPike", "lostWing"):
            shown = rows[-1]["visible"].casefold()
            if cue == "losses" or len(lost) == 1:
                assert all(name.casefold() in shown for name in names)
        if cue == "knock":
            resume("bell")
            dialogue(cue, "knock-reload")
        action(page, "bell:next")

    assert page.evaluate("atKrellOffer() && hasWatchCard() && p.rank>=12")
    assert page.evaluate("p.mineWatchLost") == lost
    for cue in ("decide", "address", "offer"):
        dialogue(cue)
        action(page, "krell:later" if cue == "offer" else "krell:next")
    assert page.evaluate("p.krellDeferred && atKrellOffer()")
    frame("deferred")
    resume("krell")
    dialogue("offer", "reoffer")
    action(page, "krell:sign")
    for cue in ("oldMan", "key", args.promise, args.promise + "Reply", "back"):
        dialogue(cue)
        action(page, "krell:" + (args.promise if cue == "key" else "next"))
    assert page.evaluate("lastPortTab==='concourse'")
    frame("departure")
    resume("concourse")
    saved = frame("continuation")
    assert saved["port"] == "Leeds" and saved["quillReturned"]
    assert saved["chapter"] == saved["mission"]["index"] == 6
    assert saved["mission"]["step"] == 1
    assert saved["credits"] == pilot["credits"]  # Landing paid the balance.
    assert saved["mineWatchLost"] == lost and saved["tobinPromise"] == args.promise
    assert saved["quillProof"] == pilot["quillProof"]
    assert saved["oreApproach"] == pilot["oreApproach"]
    print("Lost:", names, "Next:", page.evaluate("assignmentText()"), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--phone", action="store_true")
    parser.add_argument("--promise", choices=("lock", "call"), default="call")
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["port"] == "Leeds" and pilot["quillAgreed"]
    args.folder.mkdir(parents=True)
    rows, messages = [], []
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            args=[
                "--mute-audio",
                "--disable-webgl" if args.phone else "--enable-unsafe-swiftshader",
            ],
        )
        w, h = (844, 390) if args.phone else (1360, 765)
        page = browser.new_page(
            viewport={"width": w, "height": h}, has_touch=args.phone
        )
        page.set_default_timeout(11000)
        page.on("console", lambda msg: messages.append(f"{msg.type}: {msg.text}"))
        page.on("pageerror", lambda error: messages.append(error.stack or str(error)))
        try:
            kit["restore"](page, base, args.save)
            assert page.evaluate("!!renderer.gl") != args.phone
            shop(page, args, pilot, rows)
            missing = [r["key"] for r in rows if not r["clip"]]
            hidden = [r["key"] for r in rows if not r["reachable"]]
            assert not missing, ("Missing voice clips", missing)
            assert not hidden, ("Controls outside view", hidden)
            assert not page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            (args.folder / "dialogue.json").write_text(json.dumps(rows, indent=2))
            (args.folder / "console.txt").write_text(
                "\n".join(messages) or "No console messages or page errors.\n"
            )
            browser.close()


if __name__ == "__main__":
    main()
