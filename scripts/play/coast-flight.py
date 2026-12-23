"""Take both chart-room keys, then fly to Azure Coast using the Orders display.

uv run --with playwright python scripts/play/coast-flight.py SITE arrival.json OUT
Run once per refuge-flight.py arrival. Ink asks about names; brass asks about
the rescuers. Use --chart-only to stop after reloading the departure checkpoint.
Pass that departure save to fly the rest in a new browser context.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

tools = run_path(str(Path(__file__).with_name("krell-flight.py")))
kit, action, cockpit, snap = (tools[k] for k in ("kit", "action", "cockpit", "snap"))

ROOM = """()=>{
 const m=p.mission, room=krellRoom(),line=m?.krellLine||0,
 body=document.querySelector('.hearth-dialogue'),cue=room&&body&&krellLines(room)[line];
 const [speaker,text]=krellTalk[cue]||[];
 return {mode,room,port:p.port,step:m?.step,line,cue,tab:lastPortTab,
   leg:expeditionLeg(),question:p.krellQuestion,shelter:p.krellShelter,met:p.metHasumi,
   speaker,text,clip:text&&VoiceBank.clips[VoiceBank.key(text,speaker)],
   caption:body?.querySelector('.eyebrow')?.textContent,subtitle:body?.querySelector('p')?.innerText,
   prompt:document.querySelector('.hearth-top p')?.innerText,order:m?assignmentText():independentBrief(),
   choices:body&&Array.from(body.querySelectorAll('button'),b=>b.dataset.action)};
}"""


def resume(page):
    page.reload()
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='station'")


def enter(page):
    if not page.locator('[data-action="krell:next"]:visible').count():
        action(page, "dock:krell")


def check_room(page, folder, pilot, label, cue=None):
    page.wait_for_timeout(500)
    row = page.evaluate(ROOM)
    with (folder / "rooms.jsonl").open("a") as trace:
        print(json.dumps(dict(frame=label, **row)), file=trace)
    saved = snap(page, folder, label)
    assert not page.page_errors(), page.page_errors()
    assert row["mode"] == "station" and saved["port"] == row["port"], row
    for key in (
        "mineWatchLost",
        "krellWire",
        "quillProof",
        "cargo",
        "tobinPromise",
        "juniperReceipt",
    ):
        assert saved.get(key) == pilot.get(key), key
    for key, field in [
        ("krellQuestion", "question"),
        ("krellShelter", "shelter"),
        ("metHasumi", "met"),
    ]:
        assert saved.get(key) == row.get(field), row
    m = saved.get("mission")
    if m:
        assert m["step"] == row["step"] and m.get("krellLine", 0) == row["line"], row
        assert m["krellLost"] == pilot["mission"]["krellLost"]
    if cue:
        assert row["cue"] == cue and row["subtitle"] == row["text"], row
        assert row["caption"] == row["speaker"] and m, row
    return row


def chart(page, folder, pilot):
    choice = "names" if pilot["krellWire"] == "ink" else "debt"
    reply = "list" if choice == "names" else "crew"

    def record(cue, suffix=""):
        return check_room(page, folder, pilot, cue + suffix, cue)

    assert page.evaluate("krellRoom()==='refuge'")
    enter(page)
    for cue in ("mask", "halt", "stand", "arrive", "thanks", "child"):
        record(cue)
        action(page, "krell:next")
    assert check_room(page, folder, pilot, "chart-entry")["room"] == "archive"
    enter(page)
    for cue in ("refuge", "room", "ask", "vigil"):
        record(cue)
        action(page, "krell:next")
    assert set(record("choice")["choices"]) == {"krell:names", "krell:debt"}
    action(page, "krell:" + choice)
    assert record(choice)["question"] == choice
    resume(page)
    enter(page)
    assert record(choice, "-reloaded")["question"] == choice
    for cue in (reply, "book", "agent", "go", "together"):
        action(page, "krell:next")
        record(cue)
    action(page, "krell:next")
    sheltered = check_room(page, folder, pilot, "sheltered")
    assert sheltered["shelter"] and "Hasumi" in sheltered["order"], sheltered
    resume(page)
    depart = check_room(page, folder, pilot, "depart")
    assert depart["order"] == sheltered["order"] and depart["question"] == choice
    assert depart["leg"] == "coastRun", depart


FLIGHT = (
    """()=>{
 const state=("""
    + tools["STATE"]
    + """)();
 const s=p.mission.expeditionState||{},r=s.azureFlight||s.coastGuide;
 return {...state,route:s.route,waiting:r?.waiting,course:r?.course,heard:r?.heard,tides:r?.tides,
   harbour:r?.harbour,turning:r?.turning,question:p.krellQuestion,wire:p.krellWire,
   landing:flight.sequence?.surfaceAge,fraction:flight.sequence&&flight.sequence.t/flight.sequence.duration};
}"""
)


def fly(page, folder, pilot, redock):
    seen = set()
    stop = monotonic() + 900

    def frame(name, row):
        if name in seen:
            return
        seen.add(name)
        page.screenshot(path=folder / (name + ".jpg"), quality=94)
        # A video frame can fall between autosaves. Only publish a matching
        # checkpoint if its actual leg, lane and clock agree with this frame.
        raw = page.evaluate("localStorage.getItem(slotKey('classic'))")
        saved = json.loads(raw)
        m = saved.get("mission") or {}
        s = m.get("expeditionState") or {}
        if (
            m.get("step") == row["step"]
            and not saved.get("port")
            and s.get("leg") == row.get("leg")
            and s.get("route") == row.get("route")
            and s.get("phase") == row.get("phase")
            and "clock" in row
            and abs(s.get("age", -100) - row["clock"]) < 0.8
            and not (row.get("sequence") or row["lane"] or row["warp"])
        ):
            (folder / (name + ".json")).write_text(raw)
        print(name, flush=True)

    with (folder / "flight.jsonl").open("w") as trace:
        while True:
            r = page.evaluate(FLIGHT)
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < stop and r["mode"] != "dead", r
            assert r["wire"] == pilot["krellWire"] and r["question"] == (
                "names" if r["wire"] == "ink" else "debt"
            ), r
            leg = str(r.get("leg") or "ferry") + "-" + str(r.get("route", 0))
            print(json.dumps(r), file=trace, flush=True)
            if r["mode"] == "station":
                assert r["room"] == "ferry" and r["port"] == "Kyushu", r
                return
            if r.get("call"):
                frame("hail-" + r["call"], r)
            if r.get("waiting"):
                frame(leg + "-waiting", r)
            if r.get("sequence"):
                if r.get("landing") is not None:
                    if r["landing"] >= 0.35 and "pier" not in seen:
                        # Rehearse from an actual clearance. A stale orbital
                        # autosave would return the viewer to the ring.
                        raw = page.evaluate("()=>{save();return localStorage.getItem(slotKey('classic'))}")
                        lock = json.loads(raw)["cobaltClearance"]
                        assert lock["portName"] == "Kyushu" and lock["kind"] == "dock"
                        assert lock["sequence"]["surfaceAge"] >= 0.35
                        (folder / "pier.json").write_text(raw)
                        seen.add("pier")
                    for second in (0, 1, 2, 4, 6, 8, 10):
                        if r["landing"] >= second:
                            frame(leg + "-pier-" + str(second), r)
                for pct in (0, 30, 65, 90):
                    if (r.get("fraction") or 0) >= pct / 100:
                        frame(leg + "-" + r["sequence"] + str(pct), r)
            elif r["warp"] or r["lane"]:
                frame(leg + ("-jump" if r["warp"] or r["gate"] else "-lane"), r)
            elif r["mode"] == "flight":
                if pilot.get("projectorIntegrity") == 0:
                    assert r["online"], r
                frame(leg, r)
                key = r.get("action")
                if r["step"] == 11 and not key and not r.get("lock"):
                    frame("after-clearance", r)
                    assert redock, (
                        "Landing lost its lock at clearance. Use --redock to retry via N and F3."
                    )
                    redock = False
                    page.keyboard.press("n")
                    page.keyboard.press("F3")
                    page.wait_for_timeout(500)
                    continue
                if key:
                    if not page.locator(f'[data-action="{key}"]:visible').count():
                        cockpit(page, "deckpage:orders")
                        page.wait_for_timeout(220)
                    frame(leg + "-orders-" + key.split(":")[-1].split("/")[0], r)
                    if page.evaluate(FLIGHT).get("action") == key:
                        cockpit(page, key)
                elif r.get("auto") == "dock" and (r.get("gap") or 0) > 0:
                    for distance in (4500, 800):
                        if r["gap"] < distance:
                            frame(leg + "-approach-" + str(distance), r)
            page.wait_for_timeout(180)


def ferry(page, folder, pilot):
    arrival = check_room(page, folder, pilot, "arrival")
    assert arrival["room"] == "ferry" and arrival["step"] == 11, arrival
    enter(page)
    for cue in ("ticket", "reply", "case", "memory", "later"):
        check_room(page, folder, pilot, cue, cue)
        action(page, "krell:next")
    contact = check_room(page, folder, pilot, "contact")
    assert contact["met"] and contact["port"] == "Kyushu", contact
    resume(page)
    onward = check_room(page, folder, pilot, "continued")
    assert onward["met"] and onward["order"] and contact["order"] == onward["order"], (
        onward
    )
    saved = json.loads((folder / "continued.json").read_text())
    assert saved["chapter"] == 7 and saved["rank"] >= 13 and not saved.get("mission")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--chart-only", action="store_true")
    parser.add_argument(
        "--redock",
        action="store_true",
        help="Allow a second docking order after Kade clears the harbour.",
    )
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert pilot["krellWire"] in ("ink", "brass") and pilot["chapter"] == 6
    args.folder.mkdir(parents=True, exist_ok=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        try:
            page = browser.new_page(viewport={"width": 1360, "height": 765})
            page.set_default_timeout(12000)
            kit["restore"](page, base, args.save)
            assert page.evaluate("!!renderer.gl")
            if not pilot.get("krellShelter"):
                chart(page, args.folder, pilot)
            if not args.chart_only:
                if page.evaluate("mode==='station'&&p.port==='Cali Base'"):
                    action(page, "launch")
                    page.wait_for_function("mode==='flight'&&!p.port", timeout=45000)
                if page.evaluate("mode!=='station'"):
                    fly(page, args.folder, pilot, args.redock)
                ferry(page, args.folder, pilot)
        except Exception:
            page.screenshot(path=args.folder / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
