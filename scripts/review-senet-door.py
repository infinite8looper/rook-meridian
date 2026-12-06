"""Capture the current playable scene and build a local painting/film comparison."""
import argparse
import json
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
        names.extend(["study-senet-detail","study-senet-detail-turn"])
    result=subprocess.run(["node","scripts/generate-previews.mjs","--only",
        ",".join(names),"--output",str(work)]+
        (["--canvas"] if args.canvas else []),cwd=root,text=True,stdout=subprocess.PIPE)
    print(result.stdout,flush=True)
    result.check_returncode()
    receipt=result.stdout.splitlines()[-1]
    if not receipt.startswith(f"Captured {len(names)} files from browser build "):
        raise RuntimeError("Missing capture receipt")
    films={"study-senet-turn.mp4":(1672,942)}
    if not args.canvas:
        films["study-senet-detail-turn.mp4"]=(3344,1882)
        with Image.open(work/"study-senet-detail.png") as detail:
            if detail.size!=(3344,1882):
                raise ValueError(f"Incorrect native detail dimensions {detail.size}")
            # Keep the live camera pixels intact so a reviewer can distinguish
            # missing material detail from downsampling in the full-scene view.
            regions=[(1370,440),(1255,1100),(2290,1340)]
            crops=Image.new("RGB",(332*len(regions),288))
            for i,(x,y) in enumerate(regions):
                crops.paste(detail.crop((x,y,x+332,y+288)),(i*332,0))
            crops.save(work/"native-material-crops.png")
    for filename,dimensions in films.items():
        probe=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
            "-show_entries","stream=width,height,nb_frames,avg_frame_rate","-of","json",str(work/filename)])
        stream=json.loads(probe)["streams"][0]
        if (stream["width"],stream["height"])!=dimensions or stream["nb_frames"]!="156" or stream["avg_frame_rate"]!="24/1":
            raise ValueError(f"Unexpected video stream in {filename}: {stream}")
    shutil.copyfile(root/"assets/art/tobin-back-door.webp",work/"reference.webp")
    with Image.open(work/"reference.webp") as reference, Image.open(work/"study-senet-door.webp") as live:
        if reference.size!=live.size:
            raise ValueError(f"Camera dimensions {live.size} differ from painting {reference.size}")
        width,height=reference.size
        compare=Image.new("RGB",(2*width,height))
        compare.paste(live,(0,0));compare.paste(reference,(width,0))
        compare.save(work/"comparison.webp",quality=95,method=5)
    page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Senet at the service door · shot review</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:110em;padding:1rem 2vw 3rem;background:#141818;color:#ece3d7;font:1rem/1.45 system-ui}h1{font-size:1.6rem}a{color:#b2d8da}
figure{margin:1rem 0}figure div{position:relative}img,video{display:block;width:100%;height:auto}
#live{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}#rule{position:absolute;top:0;bottom:0;left:50%;width:2px;background:white;pointer-events:none}
input{vertical-align:middle;width:min(30em,75vw)}figcaption{margin-top:.5rem}small{color:#bdc6c4}
</style><h1>Senet at Tobin’s service door</h1>
<figure><div><img src="reference.webp" alt="Painted reference"><img id="live" LIVE_SOURCES src="study-senet-door.webp" alt="Current three-dimensional game frame"><span id="rule"></span></div>
<figcaption><label>Game on the left, painting on the right <input id="wipe" type="range" value="50" min="0" max="100" aria-label="Width of live game image"></label></figcaption></figure>
<p><a href="comparison.webp">Side by side · game on the left</a> · <a href="study-senet-door.webp">Native game frame</a> DETAIL_LINK· <a href="reference.webp">Original painting</a> · <a href="tobin-back-door-phone.webp">Phone with controls</a></p>
<video src="TURN_MOVIE" controls playsinline preload="metadata" aria-label="Senet looks out and then turns back to the cart"></video>
<p><small>RECEIPT. The 6.5-second movement study runs at 24 frames per second and has no audio track.</small></p>
<script>const wipe=document.querySelector('#wipe');wipe.oninput=()=>{document.querySelector('#live').style.clipPath='inset(0 '+(100-wipe.value)+'% 0 0)';document.querySelector('#rule').style.left=wipe.value+'%'}</script></html>"""
    if args.canvas:
        sources=""
        detail_link=""
        movie="study-senet-turn.mp4"
    else:
        sources='srcset="study-senet-door.webp 1672w, study-senet-detail.png 3344w" sizes="min(96vw, 110rem)"'
        detail_link='· <a href="study-senet-detail.png">3344 × 1882 lossless game render</a> · <a href="native-material-crops.png">Face, sleeve and paving at capture resolution</a> · <a href="study-senet-detail-turn.mp4">3344 × 1882 film</a> · <a href="study-senet-turn.mp4">Smaller film</a> '
        movie="study-senet-detail-turn.mp4"
    page=page.replace("RECEIPT",receipt).replace("LIVE_SOURCES",sources).replace("DETAIL_LINK",detail_link).replace("TURN_MOVIE",movie)
    (work/"index.html").write_text(page,encoding="utf-8")
    for path in work.iterdir():
        shutil.copyfile(path,out/path.name)
print(out/"index.html")
