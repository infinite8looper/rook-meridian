"""Capture each branch from the actual saved flight, with no simulation edits."""

import argparse
import json
import shutil
from functools import partial
from hashlib import sha256
from pathlib import Path
from runpy import run_path
from threading import Thread

from playwright.sync_api import sync_playwright

server = run_path(str(Path(__file__).with_name("handoff-frames.py")))


def fingerprint(site):
    # The launcher pins game and style hashes and includes the reviewed saves.
    # Include the actual bytes too, so editing a build after capture invalidates it.
    digest = sha256()
    for asset in [
        site / "review-starts.html",
        site / "rounds-starts.json",
        site / "src/rook-meridian.js",
        *sorted((site / "src").glob("*.css")),
    ]:
        digest.update(sha256(asset.read_bytes()).digest())
    return digest.hexdigest()


def record(browser, url, device, folder, branch, digest):
    wide = device == "webgl"
    page = browser.new_page(
        viewport={"width": 1440 if wide else 844, "height": 810 if wide else 390},
        has_touch=not wide,
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    snapshots = []
    try:
        page.goto(url + "review-starts.html?start=" + branch)
        launch = page.locator("#rehearse button[aria-current]")
        launch.click() if wide else launch.tap()
        for index, age in enumerate([0.5, 3.9, 7.85]):
            page.wait_for_function(
                "age=>morningChannel()?.age>=age", arg=age, timeout=20000
            )
            shot = page.evaluate(
                """()=>({name:flightBroadcastName(),age:morningChannel().age,position:renderer.cam.morning.pos,eye:renderer.cam.eye,branch:morningChannel().early,gl:!!renderer.gl})"""
            )
            assert shot["gl"] == wide and shot["branch"] == (branch == "outbound"), shot
            assert shot["age"] - age < 0.55, shot
            page.screenshot(path=folder / f"{device}-{branch}-{index}.jpg", quality=96)
            snapshots.append(shot)
            print(device, branch, index, round(shot["age"], 2), flush=True)
        page.wait_for_function("!p.oltRelay&&!flightBroadcastName()")
        assert page.evaluate(
            "p.paleWatch.ferry.early===" + ("true" if branch == "outbound" else "false")
        )
        assert not errors, errors
        (folder / f"{device}-{branch}.json").write_text(
            json.dumps({"sha256": digest, "frames": snapshots}, indent=2)
        )
    except Exception:
        print(errors, flush=True)
        page.screenshot(path=folder / "failure.jpg")
        raise
    finally:
        page.close()


def gallery(site, folder):
    """Publish a private comparison only when all four recordings match the game."""
    digest = fingerprint(site)
    for renderer in ("webgl", "canvas"):
        for route in ("outbound", "recall"):
            key = renderer + "-" + route
            evidence = json.loads((folder / (key + ".json")).read_text())
            if evidence["sha256"] != digest or len(evidence["frames"]) != 3:
                raise ValueError("Record both routes again from the current build.")
    media = site / "rounds"
    media.mkdir(exist_ok=True)
    shutil.copyfile(
        Path(__file__).resolve().parents[2]
        / "docs/reference/morning-rounds/ferry.webp",
        media / "guide.webp",
    )
    doc = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Morning Rounds · Rook Meridian</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1400px;padding:clamp(18px,4vw,60px);background:#08141e;color:#e6eff3;font:16px/1.55 system-ui}
header{display:grid;grid-template-columns:1.2fr 1fr;align-items:center;gap:4vw}h1{font:italic 750 clamp(30px,5vw,74px)/1.05 system-ui;letter-spacing:-.05em;margin:.18em 0}
p{color:#bed1d9;max-width:56ch}small,figcaption{color:#8cdacb;font:600 12px/1.5 ui-monospace,monospace;letter-spacing:.08em}a{color:#fed294}
img{display:block;width:100%;height:auto;border-radius:4px}figure{margin:0}nav{display:flex;gap:10px;flex-wrap:wrap}
nav a{padding:.6em .9em;border:1px solid #907655;text-decoration:none;border-radius:4px}
a:hover,a:focus-visible{color:white;border-color:white}
h2{font-size:1.2em;margin:1em 0 .3em}section{margin-top:2.5em;border-top:1px solid #35515c;padding-top:1.4em}
.track{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}figcaption{display:block;margin-top:7px}
@media(max-width:760px){header{grid-template-columns:1fr}nav a{padding:.5em}}
@media(max-width:560px){.track{grid-template-columns:1fr}}
</style>
<header><div><small>ROOK MERIDIAN &nbsp; / &nbsp; SUNWARD</small>
<h1>Morning Rounds</h1>
<p>Jori Olt has made it out of the pod. Can you get him home? Scan a marked ship before the reserves arrive to send the hospital ferry the right clearance.</p>
<nav><a href="review-starts.html?start=patrol">Fly the patrol</a><a href="review-starts.html?start=outbound">Watch departure</a><a href="review-starts.html?start=recall">Watch return</a></nav>
<p>Choose the highlighted start to open a temporary pilot. Select any frame below to inspect the full capture.</p></div>
<figure><a href="rounds/guide.webp"><img src="rounds/guide.webp" alt="Side, bow and stern views for the hospital ferry model"></a><figcaption>MODEL REFERENCE &nbsp; / &nbsp; IMAGEGEN</figcaption></figure></header>"""
    for device, label in [
        ("webgl", "WebGL · 1440 × 810"),
        ("canvas", "Canvas · 844 × 390"),
    ]:
        doc += f"<section><small>{label}</small>"
        for route, title in [
            ("outbound", "Clearance confirmed"),
            ("recall", "Turn back to Pale Reach"),
        ]:
            key = device + "-" + route
            shots = json.loads((folder / (key + ".json")).read_text())["frames"]
            doc += f'<h2>{title}</h2><div class="track">'
            for i, shot in enumerate(shots):
                file = f"{key}-{i}.jpg"
                shutil.copyfile(folder / file, media / file)
                doc += f'<figure><a href="rounds/{file}"><img src="rounds/{file}" alt="{title}, {label}, frame {i + 1}"></a><figcaption>+ {shot["age"]:.2f} s</figcaption></figure>'
            doc += "</div>"
        doc += "</section>"
    menu = json.loads((site / "rounds-starts.json").read_text())
    links = "".join(
        f'<a href="review-starts.html?start={key}">{caption}</a>'
        for key, caption in [
            ("ledger", "Read the casualty roll"),
            ("home", "Jori at home"),
            ("waiting", "Jori at the terminal"),
            ("kez", "Meet Kez Marr"),
        ]
        if key in menu
    )
    if links:
        doc += f'<section><h2>Back at Hearth</h2><p>Compare the freight record with Kade’s report, or listen to the two messages Jori can leave after the patrol.</p><nav>{links}</nav></section>'
    (site / "review.html").write_text(
        doc
        + f"<section><small>GAME BUILD &nbsp; / &nbsp; {digest[:12]}</small></section></html>"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    args.folder.mkdir(parents=True)
    digest = fingerprint(args.site)
    handler = partial(server["Quiet"], directory=args.site)
    with (
        server["PreviewServer"](("127.0.0.1", 0), handler) as http,
        sync_playwright() as pw,
    ):
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            url = f"http://127.0.0.1:{http.server_port}/"
            for key, flag in [
                ("webgl", "--enable-unsafe-swiftshader"),
                ("canvas", "--disable-webgl"),
            ]:
                browser = pw.chromium.launch(
                    channel="chrome", args=["--mute-audio", flag]
                )
                try:
                    for branch in ("outbound", "recall"):
                        record(browser, url, key, args.folder, branch, digest)
                finally:
                    browser.close()
            assert digest == fingerprint(args.site)
        finally:
            http.shutdown()
    gallery(args.site, args.folder)


if __name__ == "__main__":
    main()
