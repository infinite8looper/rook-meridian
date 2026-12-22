"""Render the patrol comparison and verify the rescue in a private Chrome session."""

import argparse
import json
import shutil
import subprocess
from functools import partial
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright

server = run_path(str(Path(__file__).with_name("handoff-frames.py")))
root = Path(__file__).resolve().parents[2]


def verify(site):
    digest = subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            "import {builtGameFingerprint} from './scripts/previews/build-fingerprint.mjs'; console.log(await builtGameFingerprint(process.argv[1]))",
            str(site.resolve()),
        ],
        cwd=root,
        text=True,
    ).strip()
    assert digest == (site / "intercept-build.txt").read_text(), (
        "Rebuild the menu after any game change."
    )
    return digest


def launch(browser, url, key, w, h, errors):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=h <= 520)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url + "review-starts.html?start=" + key)
    button = page.locator("#rehearse button[aria-current]")
    button.tap() if h <= 520 else button.click()
    return page


def shot(page, folder, name):
    page.screenshot(path=folder / (name + ".jpg"), quality=96)


def record(browser, url, folder, key, width, height):
    errors = []
    page = launch(browser, url, "intercept", width, height, errors)
    frames = []
    try:
        for i, age in enumerate([0.65, 3.4, 6.15]):
            page.wait_for_function(
                "t=>cordonCameraActive()&&escapeState().age-escapeState().flybyAt>=t",
                arg=age,
                timeout=24000,
            )
            row = page.evaluate("""()=>({time:escapeState().age-escapeState().flybyAt,
                 camera:renderer.cam.kite,eye:renderer.cam.eye,gl:!!renderer.gl,
                 formation:escapeShips().filter(e=>e.cordonWing==='Kite').map(e=>e.pos),
                 caption:radio?.line})""")
            assert (
                row["camera"]
                and row["gl"] == (key == "webgl")
                and len(row["formation"]) == 5
            ), row
            assert row["time"] - age < 0.65, row
            frames.append(row)
            shot(page, folder, f"{key}-{i}")
            print(key, i, round(row["time"], 2), flush=True)
        page.wait_for_function("!cordonCameraActive()&&p.havenWarrant")
        assert not errors, errors
        return frames
    except Exception:
        shot(page, folder, "failure-" + key)
        raise
    finally:
        page.close()


def rescue(browser, url, folder):
    errors = []
    page = launch(browser, url, "rescue", 1280, 720, errors)
    try:
        page.wait_for_function("mode==='flight' && escapeShip('flag')")
        page.keyboard.press("n")
        page.keyboard.press("F2")
        page.wait_for_function(
            "flight.autoMode==='track' && dist(escapeShip('flag').pos,flight.pos)<950"
        )
        page.keyboard.press("Escape")
        page.wait_for_function("escapeState().distress==='abandon'", timeout=30000)
        page.wait_for_function(
            "radio?.orbitOrder==='abandon'&&escapeState().boats.length===3"
        )
        shot(page, folder, "abandon")
        page.keyboard.press("b")
        page.wait_for_function("towingResoluteCrew()", timeout=4000)
        page.wait_for_timeout(440)
        shot(page, folder, "tractor")
        page.wait_for_function(
            "escapeState().boats.filter(b=>b.aboard).length===3", timeout=14000
        )
        shot(page, folder, "recovered")
        page.wait_for_function("escapeState().phase==='academy'")
        assert not errors, errors
    except Exception:
        shot(page, folder, "failed-rescue")
        raise
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    site, folder = args.site, args.folder
    folder.mkdir(parents=True)
    digest = verify(site)
    handler = partial(server["Quiet"], directory=site)
    rows = {}
    with (
        server["PreviewServer"](("127.0.0.1", 0), handler) as service,
        sync_playwright() as pw,
    ):
        Thread(target=service.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{service.server_port}/"
        try:
            for device, flag, w, h in [
                ("webgl", "--enable-unsafe-swiftshader", 1440, 810),
                ("canvas", "--disable-webgl", 844, 390),
            ]:
                browser = pw.chromium.launch(
                    channel="chrome", args=["--mute-audio", flag]
                )
                try:
                    rows[device] = record(browser, url, folder, device, w, h)
                    if device == "webgl":
                        rescue(browser, url, folder)
                finally:
                    browser.close()
        finally:
            service.shutdown()
    assert verify(site) == digest
    (folder / "record.json").write_text(
        json.dumps({"game": digest, "shots": rows}, indent=2)
    )
    gallery(site, folder, digest, rows)


def gallery(site, folder, digest, rows):
    media = site / "patrol"
    media.mkdir(exist_ok=True)
    markup = (root / "scripts/play/cordon-review.html.in").read_text()
    for key in ("webgl", "canvas"):
        frames = []
        for i, shot in enumerate(rows[key]):
            image = f"{key}-{i}.jpg"
            shutil.copyfile(folder / image, media / image)
            seconds = shot["time"]
            frames.append(
                f'<figure><a href="patrol/{image}"><img src="patrol/{image}" alt="Kite patrol, {key} at {seconds:.2f} seconds"></a><figcaption>+ {seconds:.2f} s</figcaption></figure>'
            )
        markup = markup.replace(f"@{key}@", "\n".join(frames))
    for file in ["abandon.jpg", "tractor.jpg", "recovered.jpg"]:
        shutil.copyfile(folder / file, media / file)
    for guide in ["hearth-cordon/intercept.webp", "breakwater-patrol/patrol.webp"]:
        shutil.copyfile(root / "docs/reference" / guide, media / Path(guide).name)
    (site / "review.html").write_text(markup.replace("@build@", digest[:12]))


if __name__ == "__main__":
    main()
