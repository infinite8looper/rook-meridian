"""Check both questions on the Hearth apron using signed Morning Rounds saves."""

import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

flights = run_path(str(Path(__file__).with_name("greyfin-flight.py")))
action, preview = flights["action"], flights["preview"]


def play(page, site, args):
    page.goto(site)
    page.wait_for_function("typeof startPilot==='function'")
    page.evaluate(
        "s=>localStorage.setItem(slotKey('classic'),s)", args.save.read_text()
    )

    def enter():
        action(page, "campaigns")
        action(page, "slot:classic")
        page.wait_for_function("atDeparturePad() && lastPortTab==='departure'")

    def save(label):
        (args.folder / (label + ".json")).write_text(
            page.evaluate("localStorage.getItem(slotKey('classic'))")
        )

    enter()
    page.wait_for_function("p.mission.departure.room==='accepted'")
    records = []
    seen = set()
    for _ in range(32):
        page.wait_for_function(
            "document.querySelector('.dialogue-frame')?.naturalWidth"
        )
        row = page.evaluate("""()=>{
          const s=p.mission.departure,frame=document.querySelector('.dialogue-frame');
          const buttons=[...document.querySelectorAll('.hearth-dialogue button')];
          const art=frame.getBoundingClientRect();
          const caption=document.querySelector('.hearth-dialogue').getBoundingClientRect();
          return {room:s.room,line:s.line,question:s.question,shot:frame.dataset.shot,
             actions:buttons.map(b=>b.dataset.action),
             overlap:caption.left<art.right-1 && caption.top<art.bottom-1,
             clipped:buttons.some(b=>{const r=b.getBoundingClientRect();
               return r.bottom>innerHeight+1||r.right>innerWidth+1||r.left<0||
                  !b.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-3))}),
             scroll:ui.scrollHeight-ui.clientHeight,
             text:document.querySelector('.hearth-dialogue').innerText}
        }""")
        key = row["room"] + "-" + str(row["line"])
        assert key not in seen
        seen.add(key)
        records.append(row)
        (args.folder / "checks.json").write_text(json.dumps(records, indent=2))
        page.screenshot(path=args.folder / (key + ".jpg"), quality=94)
        if row["line"] == 0 or row["shot"] == "stone-reveal":
            save(key)
        if "departure:leave" in row["actions"]:
            action(page, "departure:leave")
            break
        if "departure:buyer" in row["actions"]:
            action(page, "departure:" + args.question)
            page.reload()
            enter()
            assert page.evaluate("p.mission.departure.question") == args.question
        else:
            action(page, "departure:next")
    expected = "ticket" if args.question == "buyer" else "ladder"
    assert page.evaluate("p.havenStone?.evidence") == expected
    save("stowed")
    page.reload()
    action(page, "campaigns")
    action(page, "slot:classic")
    page.wait_for_function("mode==='station'&&p.havenStone?.witness==='Kez Marr'")
    assert page.evaluate("p.havenStone.evidence") == expected
    page.screenshot(path=args.folder / "departure.jpg", quality=94)
    cropped = [(r["room"], r["line"]) for r in records if r["clipped"] or r["overlap"]]
    print(expected, len(records), "lines, clipping or overlap", cropped, flush=True)
    assert not cropped


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("save", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--question", choices=["ledger", "buyer"], default="buyer")
    parser.add_argument("--size", default="1280x720")
    args = parser.parse_args()
    w, h = map(int, args.size.split("x"))
    args.folder.mkdir(parents=True)
    with preview(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--mute-audio", "--disable-webgl"]
        )
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=h <= 520)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        try:
            play(page, base, args)
            assert not errors, errors
        except Exception:
            page.screenshot(path=args.folder / "failure.jpg")
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
