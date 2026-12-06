"""Capture the current playable scene and build a local painting/film comparison."""
import argparse
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output",type=Path,default=root/"dist/review/senet-door")
parser.add_argument("--canvas",action="store_true",help="capture the software renderer")
args=parser.parse_args()
out=args.output.resolve()
out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix="senet-door-study-") as temp:
    work=Path(temp)
    names=["study-senet-door","study-senet-turn","tobin-back-door-phone"]
    if not args.canvas:
        names.append("study-senet-detail")
    result=subprocess.run(["node","scripts/generate-previews.mjs","--only",
        ",".join(names),"--output",str(work)]+
        (["--canvas"] if args.canvas else []),cwd=root,text=True,stdout=subprocess.PIPE)
    print(result.stdout,flush=True)
    result.check_returncode()
    receipt=result.stdout.splitlines()[-1]
    if not receipt.startswith(f"Captured {len(names)} files from browser build "):
        raise RuntimeError("Missing capture receipt")
    shutil.copyfile(root/"assets/art/tobin-back-door.webp",work/"reference.webp")
    with Image.open(work/"reference.webp") as reference, Image.open(work/"study-senet-door.webp") as live:
        if reference.size!=live.size:
            raise ValueError(f"Camera dimensions {live.size} differ from painting {reference.size}")
        width,height=reference.size
        compare=Image.new("RGB",(2*width,height))
        compare.paste(reference,(0,0));compare.paste(live,(width,0))
        compare.save(work/"comparison.webp",quality=95,method=5)
    page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Senet at the service door · shot review</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:110em;padding:1rem 2vw 3rem;background:#141818;color:#ece3d7;font:1rem/1.45 system-ui}h1{font-size:1.6rem}a{color:#b2d8da}
figure{margin:1rem 0}figure div{position:relative}img,video{display:block;width:100%;height:auto}
#live{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}#rule{position:absolute;top:0;bottom:0;left:50%;width:2px;background:white;pointer-events:none}
input{vertical-align:middle;width:min(30em,75vw)}figcaption{margin-top:.5rem}small{color:#bdc6c4}
</style><h1>Senet at Tobin’s service door</h1>
<figure><div><img src="reference.webp" alt="Painted reference"><img id="live" src="study-senet-door.webp" alt="Current three-dimensional game frame"><span id="rule"></span></div>
<figcaption><label>Game on the left, painting on the right <input id="wipe" type="range" value="50" min="0" max="100" aria-label="Width of live game image"></label></figcaption></figure>
<p><a href="comparison.webp">Side by side at full size</a> · <a href="study-senet-door.webp">Native game frame</a> DETAIL_LINK· <a href="reference.webp">Original painting</a> · <a href="tobin-back-door-phone.webp">Phone with controls</a></p>
<video src="study-senet-turn.mp4" controls playsinline preload="metadata" aria-label="Senet looks out and then turns back to the cart"></video>
<p><small>RECEIPT. The 6.5-second movement study runs at 24 frames per second and has no audio track.</small></p>
<script>const wipe=document.querySelector('#wipe');wipe.oninput=()=>{document.querySelector('#live').style.clipPath='inset(0 '+(100-wipe.value)+'% 0 0)';document.querySelector('#rule').style.left=wipe.value+'%'}</script></html>"""
    (work/"index.html").write_text(page.replace("RECEIPT",receipt).replace("DETAIL_LINK",'· <a href="study-senet-detail.webp">3344 × 1882 game render</a> ' if not args.canvas else ""),encoding="utf-8")
    for path in work.iterdir():
        shutil.copyfile(path,out/path.name)
print(out/"index.html")
