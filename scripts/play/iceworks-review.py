"""Build an isolated site, fly the Copper route in Chrome and compare fresh captures."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]

STOPS = [
    ("copperinbound", "Fly from Sunward"),
    ("iceworks", "Land at the works"),
    ("copperbrief", "Report to Kade"),
    ("borderlaunch", "Launch for the convoy"),
    ("aldermeet", "Meet Alder"),
]
PAIRS = [
    ("Inbound", "01-plot", "Plot the course"),
    ("Inbound", "04-outer", "Kade calls from the ice works"),
    ("Inbound", "08-continued", "Continue with Dock engaged"),
    ("Inbound", "10-berth", "Line up with the ring"),
    ("Inbound", "13-berth", "Clear the throat"),
    ("Inbound", "15-lift-0", "Over the heat exchangers"),
    ("Inbound", "15-lift-4", "Turn toward the glasshouses"),
    ("Inbound", "15-lift-6", "Settle onto the pad"),
    ("Inbound", "16-station", "Find the canteen"),
    ("Inbound", "17-canteen", "Look for Kade"),
    ("Departure", "brief", "Trace the route to Pale Reach"),
    ("Departure", "launch", "Start on the deck"),
    ("Departure", "lift", "Rise above the floodlights"),
    ("Departure", "climb", "Acquire the ring"),
    ("Departure", "collar", "Pass through the collar"),
    ("Departure", "orders", "Select ring 42"),
    ("Alder", "01-clearance", "Read the clearance"),
    ("Alder", "02-roster", "Open the convoy roster"),
    ("Alder", "04-arrival", "Form up on Alder"),
    ("Alder", "05-scan", "Inspect Iona’s manifest"),
    ("Alder", "06-filed", "Keep the evidence on file"),
]


def fingerprint(site):
    return sha256((site/"src/rook-meridian.js").read_bytes()).hexdigest()


def gallery(site, inbound, departure, alder):
    """Write to the new review build only after every route succeeds."""
    if not (site/"review-starts.html").is_file():
        raise ValueError("Missing temporary pilots")
    target = site/"review.html"
    folder = site/"iceworks-frames"
    if target.exists() or folder.exists():
        raise FileExistsError("Choose a fresh review site")
    folder.mkdir()
    page = """<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Copper Reach · Rook Meridian</title>
<style>
body{font:16px/1.5 system-ui;background:#07131b;color:#ebf4f6;margin:4vw auto;width:min(94vw,1820px)}
h1,h2{font-weight:540;letter-spacing:-.035em;margin:.18em 0}
h1{font-size:clamp(32px,5vw,68px)}h2{font-size:clamp(22px,2vw,36px)}
small,figcaption{color:#9ed3d2;font:13px/1.6 ui-monospace,monospace}
p{max-width:72ch;color:#b7d1df}nav{display:flex;flex-wrap:wrap;gap:.65em;margin:1.6em 0}
nav a{color:#ffd798;text-decoration:none;border:1px solid #866541;background:#211e1a;padding:.66em 1em}
section{border-top:1px solid #294453;padding:1.4em 0 2em}
div{display:grid;grid-template-columns:1fr 1fr;gap:1vw;margin-top:.7em}
figure{margin:0}img{display:block;width:100%;margin-top:.55em}
a:focus-visible,img:hover{outline:2px solid #ffc06b;outline-offset:3px}
@media(max-width:850px){div{grid-template-columns:1fr;gap:1em}}
</style><body>"""
    page += f'<small>ROOK MERIDIAN · CHAPTER 3 &nbsp; / &nbsp; {fingerprint(site)[:12]}</small>'
    page += """<h1>The northern ice works</h1>
<p>Start in the cockpit after the permit relay, or jump to a temporary pilot below.
For a short landing, choose Land at the works, press Resume, then Dock at Copper Reach.
Your regular pilots are separate.</p><nav>"""
    for key, title in STOPS:
        page += f'<a href="review-starts.html?start={key}">{title}</a>'
    page += """</nav><p>These are frames from two Chrome flights. The phone layout uses touch emulation.
Select an image to inspect it at the captured resolution.</p>"""
    for n, (stage, frame, title) in enumerate(PAIRS):
        page += f'<section><small>{n+1:02} &nbsp; / &nbsp; {stage}</small><h2>{title}</h2><div>'
        for col, label in enumerate(["WebGL", "Canvas · landscape touch"]):
            if stage == "Departure":
                width = [1440,568][col]
                height = [810,320][col]
                src = departure/f"{width}-{frame}.jpg"
            else:
                width, height = [(1280,720),(844,390)][col]
                src = (alder if stage == "Alder" else inbound)[col]/f"{frame}.jpg"
            dest = folder/f"{n:02}-{col}.jpg"
            shutil.copyfile(src,dest)
            path = dest.relative_to(site).as_posix()
            page += f'<figure><figcaption>{label} · {width} × {height}</figcaption>'
            page += f'<a href="{path}"><img src="{path}" alt="{title} · {label}"></a></figure>'
        page += "</div></section>"
    target.write_text(page+"</body></html>",encoding="utf-8")
    print(target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site",type=Path,help="A new directory outside the checkout")
    parser.add_argument("--parallel",action="store_true",help="Fly desktop and touch routes concurrently")
    args = parser.parse_args()
    site = args.site.resolve()
    if site.is_relative_to(ROOT):
        parser.error("Use a new directory outside the checkout")
    site.mkdir(parents=True)
    def run(*command):
        subprocess.run(command,cwd=ROOT,check=True)
    run("node","scripts/build.mjs","--output",site)
    run("node","scripts/play/review-opening.mjs",site,"--copper")
    build = fingerprint(site)
    with TemporaryDirectory(prefix="rook-iceworks-") as temp:
        work = Path(temp)
        inbound = [work/"desktop",work/"phone"]
        alder = [work/"alder-desktop",work/"alder-phone"]
        def flight(col):
            flags = [] if col == 0 else ["--phone","--canvas"]
            run(sys.executable,"scripts/play/inbound-frames.py",site,inbound[col],
                "--restore","--require-voices",*flags)
            run(sys.executable,"scripts/play/alder-frames.py",site,alder[col],*flags)
            if col == 0:
                run(sys.executable,"scripts/play/convoy-brief.py",site,work/"departure")
        with ThreadPoolExecutor(max_workers=2 if args.parallel else 1) as pool:
            list(pool.map(flight,range(2)))
        if build != fingerprint(site):
            raise RuntimeError("Build changed during capture")
        gallery(site,inbound,work/"departure",alder)


if __name__ == "__main__":
    main()
