"""Build Pale Reach from a fresh checkout and compare both live flight renderers.

uv run --with playwright python scripts/play/pale-review.py SITE [--evidence PATH] [--parallel]
Only the exterior study freezes the chapter clock. The two landings use the
actual cockpit, receipt choices, repair buttons and running traffic controller.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
from hashlib import sha256
from pathlib import Path
from runpy import run_path
import json
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
helpers = run_path(str(Path(__file__).with_name("sunward-frames.py")))

STUDY = """async () => {
  // Match the original approach guide's camera. Render a bare frame
  // of the chapter scene, then inspect the mesh from the service side.
  window.requestAnimationFrame=()=>0;
  AudioDeck.speak=()=>{};
  p=newPilot('classic');p.chapter=2;
  const chapter=allStory()[2];p.system=chapter.system;p.port=null;spawnLocal();enterFlight();
  playScene(chapter.scenes,chapter,()=>{});
  for(let i=0;i<6;i++)advanceScene(false);
  if(cinema.frames[cinema.index].shot!=='station')throw Error('Station cue moved');
  cinema.age=1.2;cinema.shotAge=cinema.age+(cinema.index-(cinema.shotIndex||0))*5.4;
  const lab=defenseStation(),b=berthFrame(lab);
  const local=xyz=>mountToWorld(xyz,lab.pos,b.basis,b.scale);
  const views={
    cue:cinemaCam(),
    mast:lookAt(local([1.8,.79,2]),local([.45,.43,.78]),.77),
    tanks:lookAt(local([-1.48,.14,2]),local([-.47,0,1.02]),.77),
    back:lookAt(local([.38,.02,-3.8]),lab.pos,.77)
  };
  window.studyView=key=>{renderWorld(views[key],true);resizeOverlay()};
  studyView('cue');
  await Promise.all([...Art.images.values()].filter(i=>i.decode).map(i=>i.decode()));
  return {views,gl:!!renderer.gl};
}"""


def fingerprint(site):
    return sha256((site / "src/rook-meridian.js").read_bytes()).hexdigest()


def study(site, folder, canvas):
    folder.mkdir(parents=True)
    build = fingerprint(site)
    with helpers["preview"](str(site)) as base, sync_playwright() as pw:
        flags = [
            "--mute-audio",
            "--disable-webgl" if canvas else "--enable-unsafe-swiftshader",
        ]
        browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
        try:
            page = browser.new_page(viewport=dict(width=1280, height=720))
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(base)
            page.wait_for_function("typeof enterFlight==='function'")
            state = page.evaluate(STUDY)
            assert state["gl"] != canvas
            page.add_style_tag(
                content="body>*:not(#space){visibility:hidden!important}#space{visibility:visible!important;opacity:1!important}"
            )
            for view in state["views"]:
                page.evaluate("k=>studyView(k)", view)
                page.screenshot(path=folder / (view + ".jpg"), quality=96)
            assert not errors, errors
            assert fingerprint(site) == build
            (folder / "camera.json").write_text(json.dumps(state, indent=2))
            (folder / "bundle.sha256").write_text(build + "\n")
        finally:
            browser.close()


CHAPTERS = [
    (
        "rock",
        "The research station",
        "Details from three inspection angles with the same station mesh and lighting.",
        [
            ("mast", "Antenna deck and weighhouse"),
            ("tanks", "Coolant feeds and pressure vessels"),
            ("back", "The far side of the asteroid"),
        ],
    ),
    (
        "traffic",
        "The arrival queue",
        "The cameras follow the pilot’s seat. The convoy lands in ticket order, with Rook waiting clear of the door.",
        [
            ("hold", "Kade checks in with the patrol"),
            ("near", "Request acknowledged"),
            ("lead-88", "Alder on one drive"),
            ("lead-94", "The lead transport enters the lock"),
            ("wing-88", "Iona brings Larch around"),
            ("wing-94", "Larch clears the sill"),
            ("kade-88", "Kade follows the cargo in"),
        ],
    ),
    (
        "lock",
        "The final turn",
        "Watch the heading strip as the ship turns onto the rail. The white lamps flank the outer door. The amber windows belong to the inner pressure wall.",
        [
            ("latch-0", "Clearance"),
            ("latch-2", "Sliding onto the centreline"),
            ("latch-5", "Aligned with the aperture"),
            ("latch-8", "Inside the pressure lock"),
            ("latch-9", "Final metres"),
        ],
    ),
    (
        "freight",
        "A name on the manifest",
        "Both crews are aboard. Rook can record what the captain saw or put his own name on Iona’s cargo scan.",
        [
            ("receipt", "The freight clerk’s copy"),
            ("signature", "Rook offers the scan"),
            ("signed", "The captain replies"),
            ("repairs", "Hull work estimate"),
            ("repaired", "Back in service"),
        ],
    ),
]


def gallery(site, work):
    build = fingerprint(site)
    for device in ["desk", "phone"]:
        for path in [work / device, work / (device + "-study")]:
            if (path / "bundle.sha256").read_text().strip() != build:
                raise ValueError(f"Stale capture at {path}")
        frames = json.loads((work / device / "frames.json").read_text())
        assert (
            frames["signed"]["arrival"] == "both" and frames["repaired"]["hull"] == 100
        )
    media = site / "arrival"
    media.mkdir()
    shutil.copyfile(
        ROOT / "docs/reference/pale-reach/approach.webp", media / "guide.webp"
    )
    for device in ["desk", "phone"]:
        shutil.copyfile(
            work / (device + "-study") / "cue.jpg", media / (device + ".jpg")
        )
    doc = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pale Reach · Rook Meridian</title>
<style>
*{box-sizing:border-box}
body{margin:auto;background:#08131d;color:#f8f2e6;padding:4vw;max-width:1790px;font:16px/1.5 system-ui}
small,figcaption{color:#a9ccd0;font:13px/1.6 ui-monospace,monospace}
h1,h2{letter-spacing:-.04em;font-weight:530;line-height:1.1;margin:.4em 0}
h1{font-size:clamp(36px,6vw,78px)}h2{font-size:clamp(27px,3vw,50px)}
p{color:#c4d2dd;max-width:76ch}section{margin:3em 0;border-top:1px solid #395466;padding-top:1em}
nav,header,.tools{display:flex;align-items:center;gap:.75em;flex-wrap:wrap}header{justify-content:space-between}
nav a,header a,button{border:1px solid #658398;color:#d7eff6;background:#102330;padding:.55em .9em;border-radius:5px;text-decoration:none;font:inherit;cursor:pointer}
header a,button[aria-pressed=true],nav a:hover{background:#ffd191;color:#101b24;border-color:transparent}
a{color:#ffcd92}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.5vw}
figure{margin:0 0 1em}img{display:block;width:100%;margin-top:.45rem}
#compare{position:relative;aspect-ratio:16/9;overflow:hidden;max-width:1250px;margin:1.5rem 0;--split:45%}
#compare img{position:absolute;inset:0;height:100%;object-fit:cover;margin:0}
#guide{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#compare:after{content:"";position:absolute;inset:0 auto 0 var(--split);width:2px;background:#ffda9e}
input{accent-color:#ffc174;width:min(46vw,460px);min-height:32px}
@media(max-width:700px){.pair{grid-template-columns:1fr}}
</style>"""
    doc += f"<small>ROOK MERIDIAN &nbsp; / &nbsp; FLIGHT REVIEW &nbsp; / &nbsp; {build[:12]}</small>"
    doc += """<header><h1>Pale Reach</h1><a href="review-starts.html?start=palefinal">Fly the approach →</a></header>
<p>Drag the slider to compare the reference on the left with the Chapter Three camera on the right. Switch renderers to see the same shot in Canvas. Both views use the live station model.</p>
<div class="tools"><button aria-pressed="true" data-view="desk">WebGL</button><button aria-pressed="false" data-view="phone">Canvas</button>
<label for="wipe">Reference</label><input id="wipe" type="range" value="45" min="0" max="100"></div>
<div id="compare"><img id="shot" src="arrival/desk.jpg" alt="Live chapter camera"><img id="guide" src="arrival/guide.webp" alt="Pale Reach design reference"></div>
<script>
const wipe=document.querySelector('#wipe'),buttons=document.querySelectorAll('[data-view]');
wipe.oninput=()=>document.querySelector('#compare').style.setProperty('--split',wipe.value+'%');
for(const button of buttons)button.onclick=()=>{
 for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));
 document.querySelector('#shot').src='arrival/'+button.dataset.view+'.jpg';
};
</script>
<p>Open any still below at full size. Both flights begin 4.5 km out, after the ambush. Chrome emulates a landscape phone for the second cockpit. To fly the battle, <a href="review-starts.html?start=depotwatch">start at the second buoy</a>.</p>"""
    doc += (
        "<nav>"
        + "".join(f'<a href="#{key}">{title}</a>' for key, title, _, _ in CHAPTERS)
        + "</nav>"
    )
    for i, (key, title, description, shots) in enumerate(CHAPTERS, 1):
        doc += f'<section id="{key}"><small>0{i} &nbsp; / &nbsp; SUNWARD</small><h2>{title}</h2><p>{description}</p>'
        for name, label in shots:
            doc += f'<h3>{label}</h3><div class="pair">'
            for device, caption in [
                ("desk", "WebGL · 1280 × 720"),
                (
                    "phone",
                    "Canvas · 1280 × 720"
                    if key == "rock"
                    else "Canvas · touch · 844 × 390",
                ),
            ]:
                path = f"arrival/{device}-{name}.jpg"
                folder = device + "-study" if key == "rock" else device
                shutil.copyfile(work / folder / (name + ".jpg"), site / path)
                doc += f'<figure><figcaption>{caption}</figcaption><a href="{path}"><img src="{path}" alt="{label} · {caption}"></a></figure>'
            doc += "</div>"
        doc += "</section>"
    (site / "review.html").write_text(doc + "</html>", encoding="utf8")


def fly(site, work, device):
    phone = device == "phone"
    study(site, work / (device + "-study"), phone)
    subprocess.run(
        [
            sys.executable,
            "scripts/play/pale-flight.py",
            site,
            work / device,
            "--inbound",
        ]
        + (["--phone"] if phone else []),
        cwd=ROOT,
        check=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument(
        "--evidence",
        type=Path,
        help="New directory for the flight logs and raw review frames",
    )
    parser.add_argument("--parallel", action="store_true")
    args = parser.parse_args()
    site = args.site.resolve()
    if site.is_relative_to(ROOT):
        parser.error("Use a new directory outside the checkout")
    if args.evidence:
        if args.evidence.resolve().is_relative_to(
            ROOT
        ) or args.evidence.resolve().is_relative_to(site):
            parser.error("Keep raw flight logs outside the checkout and game build")
        args.evidence.mkdir(parents=True)
    site.mkdir(parents=True)
    subprocess.run(
        ["node", "scripts/build.mjs", "--output", site], cwd=ROOT, check=True
    )
    subprocess.run(
        ["node", "scripts/play/review-opening.mjs", site, "--copper"],
        cwd=ROOT,
        check=True,
    )
    build = fingerprint(site)
    scratch = (
        nullcontext(args.evidence)
        if args.evidence
        else TemporaryDirectory(prefix="rook-pale-")
    )
    with scratch as temp:
        work = Path(temp)
        (work / "bundle.sha256").write_text(build + "\n")
        with ThreadPoolExecutor(max_workers=2 if args.parallel else 1) as pool:
            jobs = [pool.submit(fly, site, work, d) for d in ("desk", "phone")]
            for job in jobs:
                job.result()
        if build != fingerprint(site):
            raise RuntimeError("Gameplay changed during capture")
        gallery(site, work)
    print(site / "review.html")


if __name__ == "__main__":
    main()
