"""Build an isolated Greyfin rehearsal and record both live renderers."""

import argparse
import json
import shutil
import subprocess
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
from hashlib import sha256
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
flight = run_path(str(Path(__file__).with_name("greyfin-flight.py")))
STILLS = [
    ("call", "recall", 0.08, "Strider opens the private channel"),
    ("beam", "recall", 0.50, "Bridge, lit cabins and forward gun"),
    ("pass", "recall", 0.90, "The service deck passes under the camera"),
    ("wing", "query", 0.42, "Three hulls on the recall order"),
    ("yard", "yard", 0.77, "The squadron holds formation"),
    ("mayday", "mayday", 0.30, "Pale Reach breaks in on the cockpit radio"),
]
STATE = """() => {
 const s=p.mission.sunwardFlight,ship=returnShip('cruiser0');
 return {cue:s.air,progress:1-s.wait/(striderSeconds[s.air]+.3),phase:s.phase,view:flightBroadcastName(),
 pilot:flight.auto===ship.id&&flight.autoMode==='formation',distance:dist(ship.pos,flight.pos),
 camera:renderer.cam.eye,lead:ship.pos,strip:p.greyfinTrace,scan:p.greyfinRecord,time:simTime,
 depth:!!renderer.hullRaster};
}"""


def capture(site, work, device):
    folder = work / device
    folder.mkdir()
    canvas = device == "canvas"
    with flight["preview"](str(site)) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome",
            headless=True,
            args=[
                "--mute-audio",
                "--disable-webgl" if canvas else "--enable-unsafe-swiftshader",
            ],
        )
        try:
            page = browser.new_page(viewport={"width": 1440, "height": 810})
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.goto(base + "review-starts.html?start=greyfin")
            press = flight["press"]
            press(page, page.locator("#rehearse button[aria-current]"))
            page.wait_for_function("mode==='menu' && page==='pause'")
            assert page.evaluate("!!renderer.gl") != canvas
            build = sha256(
                page.request.get(base + "src/rook-meridian.js").body()
            ).hexdigest()
            press(page, page.get_by_role("button", name="Resume", exact=True))
            shots = {}
            for name, cue, progress, _ in STILLS:
                page.wait_for_function(
                    """([cue,t])=>{const s=p.mission.sunwardFlight;
                 return mode==='flight'&&s.air===cue&&s.wait<=(striderSeconds[cue]+.3)*(1-t)}""",
                    arg=[cue, progress],
                    timeout=75000,
                )
                shot = shots[name] = page.evaluate(STATE)
                assert (
                    shot["pilot"] and shot["scan"] == "scan" and shot["strip"]["signed"]
                ), shot
                assert bool(shot["view"]) == (cue != "mayday"), shot
                if canvas and name == "beam":
                    assert shot["depth"], shot
                page.screenshot(path=folder / (name + ".jpg"), quality=96)
                print(device, name, round(shot["progress"], 2), flush=True)
            assert not errors, errors
            (folder / "frames.json").write_text(
                json.dumps({"build": build, "frames": shots}, indent=2)
            )
        finally:
            browser.close()


def gallery(site, work):
    build = sha256((site / "src/rook-meridian.js").read_bytes()).hexdigest()
    for device in ["webgl", "canvas"]:
        record = json.loads((work / device / "frames.json").read_text())
        if record["build"] != build:
            raise ValueError(f"Old {device} capture. Record both renderers again.")
    media = site / "recall"
    media.mkdir()
    shutil.copyfile(ROOT / "docs/reference/greyfin/recall.webp", media / "guide.webp")
    doc = (
        """<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Greyfin · Private channel · Rook Meridian</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#07121b;color:#f7eddc;font:16px/1.55 system-ui;max-width:1600px;padding:4vw}
small,figcaption{font:14px/1.5 ui-monospace,monospace;color:#a4cacf}
h1,h2{font-weight:500;letter-spacing:-.04em;line-height:1.05;margin:.4em 0}
h1{font-size:clamp(34px,6vw,86px)}h2{font-size:clamp(24px,3vw,43px)}
nav,.tools{display:flex;flex-wrap:wrap;align-items:center;gap:.65em}nav{margin:1.4em 0}
nav a,button{font:inherit;color:#e0f6fb;border:1px solid #496378;background:#0d2332;padding:.54em 1em;cursor:pointer;text-decoration:none;border-radius:.28em}
a{color:#ffd28d}nav a:first-child,button[aria-pressed=true],nav a:hover{background:#ffcf8e;color:#0b1824}
p{max-width:78ch;color:#b7cfd9}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.5vw}
section{margin:2.6em 0;border-top:1px solid #344857;padding-top:1.25em}
figure{margin:0}img{display:block;width:100%;margin-top:.5em}
#stage{position:relative;aspect-ratio:16/9;--split:42%;margin:1em 0}
#stage img{position:absolute;inset:0;height:100%;object-fit:cover;margin:0}
#art{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#stage:after{content:"";position:absolute;inset:0 auto 0 var(--split);width:2px;background:#ffcf8e}
input{width:min(39vw,590px);accent-color:#ffcf8e;min-height:40px}
@media(max-width:820px){.pair{grid-template-columns:1fr;gap:1em}}
</style>
<small>SUNWARD &nbsp; / &nbsp; ROOK MERIDIAN &nbsp; / &nbsp; BUILD """
        + build[:12]
        + """</small>
<h1>Greyfin · Private channel</h1>
<p>Three cruisers have orders to report for maintenance. Strider has three signed inspection sheets. Before he can get the yard to name a fault, the station calls for help.</p>
<nav><a href="review-starts.html?start=greyfin">Watch the recall</a><a href="review-starts.html?start=palerelief">Fly the relief mission</a><a href="review-starts.html?start=paledesk">Start at the freight desk</a></nav>
<p>Choose Resume to fly on Greyfin’s wing with a temporary pilot. Stay in formation to watch the camera move from the bridge to the squadron. The distress call returns you to your cockpit.</p>
<section><small>01 &nbsp; / &nbsp; THE BRIDGE</small>
<h2>Compare the reference with the flight</h2>
<p>Move the divider to compare the painted guide on the left with the running game on the right. Look at the masts, bridge glass, gun seats and rows of cabin windows.</p>
<div class="tools"><button aria-pressed="true" data-view="webgl">WebGL</button><button aria-pressed="false" data-view="canvas">Canvas</button><input type="range" id="wipe" value="42" aria-label="Show more of the painting"><a href="recall/guide.webp">Open the painting</a></div>
<div id="stage"><img id="live" src="recall/webgl-beam.jpg" alt="Greyfin on Strider’s private channel"><img id="art" src="recall/guide.webp" alt="Painted composition guide"></div></section>
<script>
const range=document.querySelector('#wipe'),buttons=document.querySelectorAll('[data-view]');
range.oninput=()=>document.querySelector('#stage').style.setProperty('--split',range.value+'%');
for(const b of buttons)b.onclick=()=>{
 for(const choice of buttons)choice.setAttribute('aria-pressed',String(choice===b));
 document.querySelector('#live').src='recall/'+b.dataset.view+'-beam.jpg';
};
</script>
<small>02 &nbsp; / &nbsp; FLIGHT RECORDINGS</small>
<h2>From recall to distress call</h2>
<p>Both cameras follow the same saved formation in real time. Each browser recorded its own frames, so the timing can differ slightly. Open a still for the full 1440 × 810 view.</p>"""
    )
    for key, _, _, title in STILLS:
        doc += f'<h3>{title}</h3><div class="pair">'
        for device, label in (("webgl", "WebGL"), ("canvas", "Canvas")):
            path = f"recall/{device}-{key}.jpg"
            shutil.copyfile(work / device / (key + ".jpg"), site / path)
            doc += f'<figure><figcaption>{label}</figcaption><a href="{path}"><img alt="{title} · {label}" src="{path}"></a></figure>'
        doc += "</div>"
    (site / "review.html").write_text(doc + "</html>")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("--evidence", type=Path)
    parser.add_argument("--parallel", action="store_true")
    args = parser.parse_args()
    site = args.site.resolve()
    if args.evidence:
        args.evidence.mkdir(parents=True)
    subprocess.run(
        ["node", "scripts/build.mjs", "--output", site], cwd=ROOT, check=True
    )
    subprocess.run(
        ["node", "scripts/play/review-opening.mjs", site, "--copper"],
        cwd=ROOT,
        check=True,
    )
    with (
        nullcontext(args.evidence)
        if args.evidence
        else TemporaryDirectory(prefix="rook-greyfin-") as temp
    ):
        work = Path(temp)
        with ThreadPoolExecutor(max_workers=2 if args.parallel else 1) as pool:
            jobs = [pool.submit(capture, site, work, d) for d in ["webgl", "canvas"]]
            for job in jobs:
                job.result()
        gallery(site, work)
    print(site / "review.html")


if __name__ == "__main__":
    main()
