"""Build and fly a fresh Copper Reach escort review with both renderers."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
from pathlib import Path
from runpy import run_path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
helpers = run_path(str(Path(__file__).with_name("sunward-frames.py")))
fingerprint = run_path(str(Path(__file__).with_name("iceworks-review.py")))["fingerprint"]
ROUTES = [
    ("border", "Through the border", "borderlaunch", "Launch from Copper Reach", [
        ("01-brief", "Read the convoy plan"),
        ("02-launch", "Leave the ice works"),
        ("06-midway", "Follow the marker to ring 51"),
        ("08-control", "Wait for clearance"),
        ("11-form", "Close to formation range"),
        ("14-evidence", "File Iona’s cargo scan"),
    ]),
    ("ships", "The two transports", "aldermeet", "Join the carriers", [
        ("wing-bow", "Iona’s forked bow"),
        ("wing-quarter", "Cooling vanes and rescue stripes"),
        ("wing-beam", "Charge lines and inspection seals"),
        ("wing-stern", "Larch’s engine boots"),
        ("lead-bow", "The tug under Alder’s bridge"),
        ("lead-beam", "Four bays per side"),
        ("lead-quarter", "White rendezvous light"),
        ("lead-stern", "Twin drives before the ambush"),
    ]),
    ("depot", "The distress call", "depotwatch", "Defend the convoy", [
        ("approach", "Follow the second buoy"),
        ("warning", "Hear Iona’s warning"),
        ("start", "Continue from the saved warning"),
        ("mine", "Check Alder’s hull"),
        ("covered", "Call for cover"),
        ("marked", "Mark the attacker"),
        ("free", "Break formation"),
        ("backup", "Linden answers"),
    ]),
    ("impact", "The port drive", "depotwatch", "Fly the attack", [
        ("intact", "Both drives firing"),
        ("contact", "Mine closes on the cooling vent"),
        ("breach", "Shutters break loose"),
        ("fragments", "Port drive cuts out"),
        ("trail", "Pressure escapes"),
        ("isolated", "Alder on one drive"),
    ]),
    ("receipt", "The paper trail", "stridertable", "Meet Strider", [
        ("attach", "Offer evidence from the crossing"),
        ("signed", "Read Strider’s receipt"),
    ]),
]


def table(site, work, phone):
    with helpers["preview"](str(site)) as base, sync_playwright() as pw:
        flags = ["--mute-audio", "--disable-webgl" if phone else "--enable-unsafe-swiftshader"]
        browser = pw.chromium.launch(channel="chrome", headless=True, args=flags)
        try:
            for w,h in ([(844,390),(568,320)] if phone else [(1280,720)]):
                page = browser.new_page(viewport=dict(width=w,height=h),is_mobile=phone,has_touch=phone)
                errors = []
                page.on("pageerror",lambda e: errors.append(str(e)))
                page.goto(base+"review-starts.html?start=stridertable")
                helpers["press"](page,page.locator("#rehearse button[aria-current]"))
                def act(key):
                    helpers["action"](page,"captain:"+key)
                act("open")
                for _ in range(5):
                    act("next")
                page.wait_for_function("copperStage?.live||document.querySelector('.captain-frame')?.naturalWidth>0")
                page.wait_for_function("!!document.querySelector('[data-action=\"captain:attach\"]')")
                prefix = "compact-" if w==568 else ""
                page.screenshot(path=work/(prefix+"attach.jpg"),quality=95)
                act("attach")
                page.wait_for_function("p.greyfinRecord==='scan' && !document.querySelector('[data-action=\"captain:attach\"]')")
                page.screenshot(path=work/(prefix+"signed.jpg"),quality=95)
                act("next")
                page.wait_for_function("!!document.querySelector('[data-action=\"captain:duty\"]')")
                assert not errors, errors
                page.close()
        finally:
            browser.close()


def gallery(site, work):
    dest = site/"passage-frames"
    dest.mkdir()
    for key in ("larch","drive"):
        shutil.copyfile(ROOT/"docs/reference/copper"/(key+".webp"),dest/(key+".webp"))
    html = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Convoy 42 · Rook Meridian</title><style>
body{background:#08141e;color:#f7f0df;font:16px/1.5 system-ui;margin:0 auto;padding:4vw;max-width:1900px}
h1,h2{font-weight:530;letter-spacing:-.04em;margin:.25em 0}h1{font-size:clamp(34px,5vw,74px)}
h2{font-size:clamp(25px,3.4vw,52px)}p{max-width:75ch;color:#baccd6}
nav,header{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:1.4rem 0}
header{justify-content:space-between;border-top:1px solid #466470;padding-top:1rem}
nav a,header a{border:1px solid #506675;border-radius:6px;padding:.55em .92em;color:#bde2eb;text-decoration:none}
a{color:#ffc482}header a,nav a:hover{background:#ffd38d;color:#08141e;border-color:transparent}
small,figcaption{font:13px/1.65 ui-monospace,monospace;color:#9fc7c8}
div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.1vw;margin:0 0 2.75rem}
figure{margin:0}img{display:block;width:100%;margin-top:.4rem;border-radius:4px}
@media(max-width:680px){div{grid-template-columns:1fr}figure+figure{margin-top:.6em}}
</style>"""
    html += f'<small>ROOK MERIDIAN &nbsp; / &nbsp; FLIGHT REVIEW &nbsp; / &nbsp; {fingerprint(site)[:12]}</small>'
    html += """<h1>Through Sable Passage</h1>
<p>Two captains, a disputed manifest and a distress call at an abandoned depot.
Select a chapter to compare live frames or use its flight button to try a temporary pilot.
Your usual saves stay separate.</p><nav>"""
    for route,title,*_ in ROUTES:
        html += f'<a href="#{route}">{title}</a>'
    html += '</nav><p>Open any frame at full size. Chrome rendered both flights. Landscape touch uses phone emulation.</p>'
    for i,(route,title,start,action,frames) in enumerate(ROUTES,1):
        html += f'<section id="{route}"><header><h2>{i:02} &nbsp; {title}</h2>'
        html += f'<a href="review-starts.html?start={start}">{action} →</a></header>'
        if route in ("ships","impact"):
            guide = "larch" if route=="ships" else "drive"
            html += f'<p>External camera following the live ship. Compare the <a href="passage-frames/{guide}.webp">generated art reference</a> with the flight renders below.</p>'
        if route=="receipt":
            html += '<p>This separate pilot saved both crews, signed the scan at <a href="review-starts.html?start=paledesk">Pale Reach</a> and returned to Copper Reach.</p>'
        for key,label in frames:
            html += f'<h3>{label}</h3><div>'
            for device,caption in [("desk","WebGL · 1280 × 720"),("phone","Canvas · touch · 844 × 390")]:
                path = f'passage-frames/{route}-{device}-{key}.jpg'
                shutil.copyfile(work/device/route/(key+".jpg"),site/path)
                html += f'<figure><figcaption>{caption}</figcaption><a href="{path}"><img src="{path}" alt="{label} · {caption}"></a></figure>'
            html += '</div>'
        html += '</section>'
    (site/"review.html").write_text(html+"</html>",encoding="utf8")


def run(*args):
    subprocess.run(args,cwd=ROOT,check=True)


def fly(site,work,device):
    root = work/device
    phone = device=="phone"
    flags = ["--phone","--canvas"] if phone else []
    for name,script,options in [
        ("border","border-run",["--require-voices"]),
        ("ships","passage-hulls",[]),
        ("depot","depot-frames",[]),
        ("impact","passage-hulls",["--impact"]),
    ]:
        run(sys.executable,f"scripts/play/{script}.py",site,root/name,*options,*flags)
    (root/"receipt").mkdir()
    table(site,root/"receipt",phone)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site",type=Path)
    parser.add_argument("--evidence",type=Path,help="New directory for the flight logs and raw review frames")
    parser.add_argument("--parallel",action="store_true")
    args = parser.parse_args()
    site = args.site.resolve()
    if site.is_relative_to(ROOT):
        parser.error("Use a new directory outside the checkout")
    if args.evidence:
        if args.evidence.resolve().is_relative_to(ROOT) or args.evidence.resolve().is_relative_to(site):
            parser.error("Keep raw flight logs outside the checkout and game build")
        args.evidence.mkdir(parents=True)
    site.mkdir(parents=True)
    run("node","scripts/build.mjs","--output",site)
    run("node","scripts/play/review-opening.mjs",site,"--copper")
    build = fingerprint(site)
    scratch = nullcontext(args.evidence) if args.evidence else TemporaryDirectory(prefix="rook-passage-")
    with scratch as temp:
        work = Path(temp)
        (work/"bundle.sha256").write_text(build+"\n")
        with ThreadPoolExecutor(max_workers=2 if args.parallel else 1) as pool:
            jobs = [pool.submit(fly,site,work,d) for d in ("desk","phone")]
            for job in jobs:
                job.result()
        if build != fingerprint(site):
            raise RuntimeError("Gameplay changed during capture")
        gallery(site,work)
    print(site/"review.html")


if __name__ == "__main__":
    main()
