"""Capture the current playable scene and build a local painting/film comparison."""
import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

root=Path(__file__).resolve().parents[1]


def verify_doorway_film(movie, still, expected_frames=156):
    # Sample both files in the same luma space. These two fixed patches span
    # the workshop wall and the yard beyond the door, clear of Senet's turn.
    size=(256,144)
    walls=((4,20,64,116),(187,20,252,116))
    face=(76,7,127,68)
    def decode(path):
        return subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(path),
            "-map","0:v:0","-vf","scale=256:144:flags=area","-pix_fmt","gray","-f","rawvideo","pipe:1"])
    def mean_error(first,second):
        return ImageStat.Stat(ImageChops.difference(first,second)).mean[0]

    reference=Image.frombytes("L",size,decode(still))
    fixed=[reference.crop(box) for box in walls]
    pixels=decode(movie)
    stride=size[0]*size[1]
    if len(pixels)!=expected_frames*stride:
        raise ValueError(f"{movie.name} decoded {len(pixels)} bytes, expected {expected_frames} frames")
    maximum_error=0
    head_motion=0
    face_steps=[]
    for i in range(expected_frames):
        frame=Image.frombytes("L",size,pixels[i*stride:(i+1)*stride])
        for box,patch in zip(walls,fixed):
            error=mean_error(frame.crop(box),patch)
            if error>6:
                raise ValueError(f"{movie.name} frame {i} leaves the doorway framing "
                                 f"(background patch {box}, mean luma error {error:.2f}/255)")
            maximum_error=max(maximum_error,error)
        # The turn begins in the first second. Compare later frames to the
        # opening face so an unchanging doorway still cannot pass as a film.
        current_face=frame.crop(face)
        if i==0:
            first_face=current_face
        else:
            face_steps.append(mean_error(previous_face,current_face))
            if i<48:
                head_motion=max(head_motion,mean_error(first_face,current_face))
        previous_face=current_face
    if head_motion<7:
        raise ValueError(f"{movie.name} has insufficient head motion in its opening two seconds "
                         f"(peak mean luma change {head_motion:.2f}/255)")
    # Calibrate against the turn in this film. The old neck snap put about 90%
    # of its total opening-face difference in one frame; the smooth turn used 25%.
    peak_step=max(face_steps)
    moving=sum(step>head_motion*.07 for step in face_steps[:47])
    if peak_step>.5*head_motion:
        frame_number=1+face_steps.index(peak_step)
        raise ValueError(f"{movie.name} frame {frame_number} jumps {peak_step/head_motion:.0%} "
                         "of the opening face change in one frame")
    if moving<12:
        raise ValueError(f"{movie.name} spreads the turn across only {moving} moving frame pairs")
    print(f"Verified {movie.name} across {expected_frames} decoded doorway frames "
          f"(maximum background error {maximum_error:.2f}/255, head motion {head_motion:.2f}/255, "
          f"peak step {peak_step:.2f}/255, {moving} moving pairs)",flush=True)


def write_review_page(work,receipt,canvas):
    page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Senet at the service door · shot review</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:110em;padding:1rem 2vw 3rem;background:#141818;color:#ece3d7;font:1rem/1.45 system-ui}h1{font-size:1.6rem}a{color:#b2d8da}
figure{margin:1rem 0}figure div{position:relative}img,video{display:block;width:100%;height:auto}
#live{position:absolute;inset:0;clip-path:inset(0)}#rule{position:absolute;top:0;bottom:0;left:100%;width:2px;background:white;pointer-events:none}
.select-detail{cursor:crosshair;touch-action:none}.detail-marker{position:absolute;border:1px solid #f5d9a2;box-shadow:0 0 0 1px #182323;pointer-events:none}
details{margin:1rem 0}.crop-tools{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}.crop-tools button,.crop-tools select{min-height:2.75rem;padding:.4rem .7rem;background:#263030;color:#ece3d7;border:1px solid #546661;font:inherit}.crop-tools select{margin-left:.4rem}summary{cursor:pointer}.crop-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.crop-pair canvas{width:100%;height:clamp(8rem,24vh,16rem);display:block}.crop-pair figure{margin:.3rem 0}.crop-pair figcaption{margin-bottom:.4rem}
@media(max-width:36rem){.crop-pair{grid-template-columns:1fr}}
input{vertical-align:middle;width:min(30em,75vw)}figcaption{margin-top:.5rem}small{color:#bdc6c4}
</style><h1>Senet at Tobin’s service door</h1>
<figure><div><img src="reference.webp" alt="Painted reference"><img id="live" src="LIVE_STILL" alt="Current three-dimensional game frame"><span id="rule"></span></div>
<figcaption><label>Slide to compare the game (left) and painting (right) <input id="wipe" type="range" value="100" min="0" max="100" aria-label="Width of live game image"></label></figcaption></figure>
DETAIL_INSPECTOR
<p><a href="comparison.webp">Side by side · game on the left</a> · <a href="study-senet-door.webp">Smaller game frame</a> DETAIL_LINK· <a href="study-senet-detail-canvas.png">3344 × 1882 lossless Canvas frame</a> · <a href="reference.webp">Original painting</a> · <a href="tobin-back-door-phone.webp">1170 × 2532 phone frame with controls</a></p>
<video src="TURN_MOVIE" controls playsinline preload="metadata" aria-label="Senet watches the yard and turns toward Rook"></video>
<p><small>RECEIPT. The 6.5-second movement study runs at 24 frames per second and has no audio track.</small></p>
<script>const wipe=document.querySelector('#wipe');wipe.oninput=()=>{document.querySelector('#live').style.clipPath='inset(0 '+(100-wipe.value)+'% 0 0)';document.querySelector('#rule').style.left=wipe.value+'%'}</script></html>"""
    if canvas:
        still="study-senet-detail-canvas.png"
        detail_link=""
        inspector=""
        movie="study-senet-turn.mp4"
    else:
        still="study-senet-detail.png"
        detail_link='· <a href="study-senet-detail.png">5016 × 2823 lossless game render</a> · <a href="native-material-crops.png">Face, sleeve, paving and rail reflection at capture resolution</a> · <a href="study-senet-detail-turn.mp4">3840 × 2160 film</a> · <a href="study-senet-turn.mp4">Smaller film</a> '
        movie="study-senet-detail-turn.mp4"
        shutil.copyfile(root/"scripts/senet-detail-inspector.js",work/"senet-detail-inspector.js")
        inspector='''<details id="detail-inspector" open><summary>Inspect the lossless render at native resolution</summary>
<p>Select a region in the image above, or focus the image and use the arrow keys.</p>
<div class="crop-tools"><label>Renderer<select id="study-renderer"><option value="study-senet-detail.png">WebGL</option><option value="study-senet-detail-canvas.png">Canvas</option></select></label>
<button type="button" data-centre="1490,495">Eyes</button><button type="button" data-centre="1540,575">Face</button><button type="button" data-centre="1310,969">Collar and harness</button><button type="button" data-centre="1421,1244">Sleeve</button><button type="button" data-centre="3040,1030">Door jamb</button><button type="button" data-centre="1956,1582">Rail reflection</button></div>
<div class="crop-pair"><figure><figcaption>Game · one capture pixel per display pixel</figcaption><canvas aria-label="Native-resolution game crop"></canvas></figure>
<figure><figcaption>Painting · same framing</figcaption><canvas aria-label="Corresponding painting crop"></canvas></figure></div><output></output></details>
<script defer src="senet-detail-inspector.js"></script>'''
    page=page.replace("RECEIPT",receipt).replace("LIVE_STILL",still).replace("DETAIL_LINK",detail_link).replace("TURN_MOVIE",movie).replace("DETAIL_INSPECTOR",inspector)
    (work/"index.html").write_text(page,encoding="utf-8")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=None)
    parser.add_argument("--canvas",action="store_true",help="capture the software renderer")
    args=parser.parse_args()
    out=(args.output or root/"dist/review"/("senet-door-canvas" if args.canvas else "senet-door")).resolve()
    out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="senet-door-study-") as temp:
        work=Path(temp)
        names=["study-senet-door","study-senet-turn","tobin-back-door-phone","study-senet-detail-canvas"]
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
        with Image.open(work/"study-senet-detail-canvas.png") as software:
            if software.size!=(3344,1882):
                raise ValueError(f"Incorrect software close-up dimensions {software.size}")
        with Image.open(work/"tobin-back-door-phone.webp") as phone:
            if phone.size!=(1170,2532):
                raise ValueError(f"Incorrect portrait capture dimensions {phone.size}")
        films={"study-senet-turn.mp4":(1672,942)}
        if not args.canvas:
            films["study-senet-detail-turn.mp4"]=(3840,2160)
            with Image.open(work/"study-senet-detail.png") as detail:
                if detail.size!=(5016,2823):
                    raise ValueError(f"Incorrect native detail dimensions {detail.size}")
                # Keep the live camera pixels intact so a reviewer can distinguish
                # missing material detail from downsampling in the full-scene view.
                regions=[(1370,440),(1255,1100),(2290,1340),(1790,1438)]
                crops=Image.new("RGB",(332*len(regions),288))
                for i,(x,y) in enumerate(regions):
                    # Regions were surveyed in the 2x renderer. Keep their
                    # centres on the same features in the new 3x capture.
                    x=round((x+166)*1.5)-166
                    y=round((y+144)*1.5)-144
                    crops.paste(detail.crop((x,y,x+332,y+288)),(i*332,0))
                crops.save(work/"native-material-crops.png")
        for filename,dimensions in films.items():
            probe=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
                "-show_entries","stream=width,height,nb_frames,avg_frame_rate","-of","json",str(work/filename)])
            stream=json.loads(probe)["streams"][0]
            if (stream["width"],stream["height"])!=dimensions or stream["nb_frames"]!="156" or stream["avg_frame_rate"]!="24/1":
                raise ValueError(f"Unexpected video stream in {filename}: {stream}")
            still="study-senet-detail.png" if filename=="study-senet-detail-turn.mp4" else "study-senet-door.webp"
            verify_doorway_film(work/filename,work/still)
        shutil.copyfile(root/"assets/art/tobin-back-door.webp",work/"reference.webp")
        with Image.open(work/"reference.webp") as reference, Image.open(work/"study-senet-door.webp") as live:
            if reference.size!=live.size:
                raise ValueError(f"Camera dimensions {live.size} differ from painting {reference.size}")
            width,height=reference.size
            compare=Image.new("RGB",(2*width,height))
            compare.paste(live,(0,0));compare.paste(reference,(width,0))
            compare.save(work/"comparison.webp",quality=95,method=5)
        write_review_page(work,receipt,args.canvas)
        for path in work.iterdir():
            shutil.copyfile(path,out/path.name)
    print(out/"index.html")


if __name__=="__main__":
    main()
