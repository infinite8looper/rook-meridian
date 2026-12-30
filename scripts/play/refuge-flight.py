"""Fly from Ingrid's reply through the Sundial ambush to Verdant Gate in muted Chrome.

uv run --with playwright python scripts/play/refuge-flight.py SITE continued.json OUT
Start with either message from juniper-counter.py or a later saved flight.
"""

import argparse
import json
from pathlib import Path
from runpy import run_path
from time import monotonic

from playwright.sync_api import sync_playwright

pilot_tools = run_path(str(Path(__file__).with_name("krell-flight.py")))
kit, cockpit, snap = (pilot_tools[k] for k in ("kit", "cockpit", "snap"))

STATE = (
    """()=>{
 const status=("""
    + pilot_tools["STATE"]
    + """)();
 const s=p.mission?.expeditionState||{},field=s.fieldDeparture||{},flag=expeditionShip('sundial');
 const shots=Object.values(s.salvo||{});
 return {...status,fight:s.phase==='fleet'&&!!field.battle,cinema:!!shearCameraActive(),
   shear:expeditionShip('shear0')?.health,sundial:flag?.health,cloak:flag?.cloak,
   shots:shots.length,hits:shots.filter(x=>x.hit).length,breach:field.hitAt==null?null:s.age-field.hitAt,
   battleAge:field.battle?s.age-field.battleAt:null,wire:p.krellWire,losses:p.mission.krellLost,
   queued:!!s.verdantApproach?.waiting,cleared:!!s.verdantApproach?.cleared};
}"""
)


def verify_sample(pilot, r):
    assert r["wire"] == pilot["krellWire"]
    assert r.get("lost") == pilot.get("mineWatchLost")
    if pilot.get("projectorIntegrity") == 0 and r["mode"] in ("flight", "approach"):
        assert r["online"], r
    if r["mode"] == "station":
        assert r.get("room") == "refuge" and r["port"] == "Cali Base", r


def fly(page, args, pilot):
    seen = set()
    firing = False

    def mark(label):
        if label not in seen:
            seen.add(label)
            snap(page, args.folder, label)

    def release():
        nonlocal firing
        if firing:
            page.mouse.up()
            firing = False

    stop = monotonic() + args.timeout
    with (args.folder / "flight.jsonl").open("w") as trace:
        while True:
            r = page.evaluate(STATE)
            print(json.dumps(r), file=trace, flush=True)
            assert not page.page_errors(), page.page_errors()
            assert monotonic() < stop and r["mode"] != "dead", r
            verify_sample(pilot, r)
            if r["mode"] == "station":
                page.wait_for_timeout(1000)
                mark("arrival")
                return
            phase = r.get("phase", "launch")
            prefix = r.get("leg", "departure") + "-" + phase
            if r.get("sequence") or r["lane"] or r["warp"] or r["mode"] != "flight":
                release()
                label = (
                    "jump" if r["gate"] or r["warp"] else r.get("sequence") or "lane"
                )
                mark(prefix + "-" + label)
                page.wait_for_timeout(240)
                continue
            if phase == "fleet" and not r["fight"]:
                for at in (1.5, 4, 10, 18):
                    if r["clock"] >= at:
                        mark("reveal-" + str(at))
                if r["shots"]:
                    mark("torpedo-" + str(r["shots"]))
                if r["hits"]:
                    mark("impact-" + str(r["hits"]))
                    if r["breach"] > 4:
                        mark("sundial-breach")
            if r["queued"]:
                mark("verdant-clear" if r["cleared"] else "verdant-queue")
            if r.get("call"):
                mark("hail-" + r["call"])
            else:
                mark(prefix)
            if r["fight"] and not r["cinema"] and r["foes"] and r.get("host"):
                if not r["panel"]:
                    cockpit(page, "console:Helm")
                elif r["lean"] > 0.95 and r["panel"] != "Combat":
                    cockpit(page, "console:Combat")
                elif r["panel"] == "Combat":
                    cmd = next(
                        (
                            k
                            for k, v in [
                                ("KeyF", r["battery"]),
                                ("KeyG", r["repair"]),
                                ("track", r["track"] and not r["locked"]),
                            ]
                            if v
                        ),
                        None,
                    )
                    if cmd:
                        release()
                        cockpit(page, "flightcmd:" + cmd)
                    elif not r["held"]:
                        release()
                        button = page.locator(
                            '[data-action="flighthold:KeyJ"]:visible'
                        ).first
                        # The panel rocks with the ship throughout combat.
                        box = button.bounding_box()
                        if not box:
                            continue
                        page.mouse.move(
                            box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
                        )
                        page.mouse.down()
                        firing = True
                    else:
                        mark(prefix + "-hostiles-" + str(r["foes"]))
                page.wait_for_timeout(130)
                continue
            release()
            if r["panel"]:
                cockpit(page, "console:close")
                page.wait_for_timeout(250)
                continue
            key = r.get("action")
            if key:
                if not page.locator(f'[data-action="{key}"]:visible').count():
                    cockpit(page, "deckpage:orders")
                    page.wait_for_timeout(200)
                mark(prefix + "-orders-" + key.split("/")[0].split(":")[1])
                if page.evaluate(STATE).get("action") == key:
                    cockpit(page, key)
            page.wait_for_timeout(190)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--timeout", type=int, default=1440)
    args = parser.parse_args()
    pilot = json.loads(args.save.read_text())
    assert (
        pilot["chapter"] == 6
        and pilot["mission"]["index"] == 6
        and pilot["quillReturned"]
        and pilot["krellWire"] in ("ink", "brass")
        and not pilot.get("port")
    )
    args.folder.mkdir(parents=True)
    with kit["preview"](args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(viewport={"width": 1360, "height": 765})
        page.set_default_timeout(15000)
        page.on("pageerror", lambda err: print(err.stack, flush=True))
        try:
            kit["restore"](page, base, args.save)
            assert page.evaluate("!!renderer.gl")
            fly(page, args, pilot)
            saved = json.loads((args.folder / "arrival.json").read_text())
            for key in [
                "mineWatchLost",
                "quillProof",
                "cargo",
                "juniperReceipt",
                "krellWire",
                "tobinPromise",
            ]:
                assert pilot.get(key) == saved.get(key), key
            assert set(pilot["mission"].get("krellLost", [])).issubset(
                saved["mission"].get("krellLost", [])
            )
            assert saved["port"] == "Cali Base" and saved["system"] == "Tau-23"
            assert not page.page_errors()
        except Exception:
            snap(page, args.folder, "failure")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
