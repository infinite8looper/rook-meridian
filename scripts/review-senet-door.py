"""Capture the current playable scene and build a local painting/film comparison."""
import argparse
import hashlib
import html
import json
import math
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

root=Path(__file__).resolve().parents[1]


def recording_frame_count():
    cues=(root/"src/senet-door-phones.js").read_text()
    clip=json.loads(re.search(r'^const senetDoorRecording=(.+);$',cues,re.MULTILINE)[1])
    digest=json.loads(re.search(r'^const senetDoorClipHash=(.+);$',cues,re.MULTILINE)[1])
    source=root/clip
    if hashlib.sha256(source.read_bytes()).hexdigest()!=digest:
        raise ValueError("The installed recording has changed. Re-align the dialogue before capturing it.")
    seconds=subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration",
                                     "-of","csv=p=0",str(source)],text=True)
    return math.ceil(24*float(seconds))


def verify_doorway_film(movie, still, expected_frames):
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
    # The first 0.9 seconds move from the workshop into the doorway.
    # Compare fixed surfaces only after the camera has reached its mark.
    first_settled=24
    for i in range(first_settled,expected_frames):
        frame=Image.frombytes("L",size,pixels[i*stride:(i+1)*stride])
        for box,patch in zip(walls,fixed):
            error=mean_error(frame.crop(box),patch)
            if error>6:
                raise ValueError(f"{movie.name} frame {i} leaves the doorway framing "
                                 f"(background patch {box}, mean luma error {error:.2f}/255)")
            maximum_error=max(maximum_error,error)
        # The camera settles before the turn. Compare later frames to the
        # opening face so an unchanging doorway still cannot pass as a film.
        current_face=frame.crop(face)
        if i==first_settled:
            first_face=current_face
        else:
            face_steps.append(mean_error(previous_face,current_face))
            if i<first_settled+48:
                head_motion=max(head_motion,mean_error(first_face,current_face))
        previous_face=current_face
    if head_motion<7:
        raise ValueError(f"{movie.name} has insufficient head motion in the two seconds after the camera settles "
                         f"(peak mean luma change {head_motion:.2f}/255)")
    # Calibrate against the turn in this film. The old neck snap put about 90%
    # of its total opening-face difference in one frame; the smooth turn used 25%.
    peak_step=max(face_steps)
    moving=sum(step>head_motion*.07 for step in face_steps[:47])
    if peak_step>.5*head_motion:
        frame_number=first_settled+1+face_steps.index(peak_step)
        raise ValueError(f"{movie.name} frame {frame_number} jumps {peak_step/head_motion:.0%} "
                         "of the opening face change in one frame")
    if moving<12:
        raise ValueError(f"{movie.name} spreads the turn across only {moving} moving frame pairs")
    print(f"Verified {movie.name} across {expected_frames} decoded doorway frames "
          f"(maximum background error {maximum_error:.2f}/255, head motion {head_motion:.2f}/255, "
          f"peak step {peak_step:.2f}/255, {moving} moving pairs)",flush=True)


def make_speech_comparison(movie, dimensions, output):
    # Coordinates measured on the settled 1672 × 942 gameplay camera.
    # Select decoded frame numbers to match the review player's 24 fps steps.
    samples=[(2.47,"tram · vowel"),(2.72,"tram · M"),(3.02,"sentence break"),
             (3.84,"left · F"),(4.25,"apron · P"),(5.15,"them · M")]
    select="+".join(f"eq(n,{math.floor(t*24)})" for t,_ in samples)
    w,h=dimensions
    crop=[round(w*315/1672),round(h*171/942),round(w*702/1672),round(h*250/942)]
    filters=f"select='{select}',crop={':'.join(map(str,crop))},scale=420:228:flags=lanczos"
    pixels=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(movie),
        "-map","0:v:0","-vf",filters,"-fps_mode","passthrough","-pix_fmt","rgb24","-f","rawvideo","pipe:1"])
    stride=420*228*3
    if len(pixels)!=len(samples)*stride:
        raise ValueError(f"Missing speech comparison frames in {movie.name}")
    sheet=Image.new("RGB",(1260,520),"#141818")
    labels=ImageDraw.Draw(sheet)
    for i,(time,word) in enumerate(samples):
        x,y=(i%3)*420,(i//3)*260
        sheet.paste(Image.frombytes("RGB",(420,228),pixels[i*stride:(i+1)*stride]),(x,y))
        labels.text((x+8,y+234),f"{time:.2f} s   {word}",fill="#ece3d7",font=ImageFont.load_default())
    sheet.save(output)


def check_take(path,dimensions,frames):
    probe=subprocess.check_output(["ffprobe","-v","error","-show_entries",
        "stream=codec_type,width,height,nb_frames,avg_frame_rate,duration","-of","json",str(path)])
    streams=json.loads(probe)["streams"]
    audio,=[s for s in streams if s["codec_type"]=="audio"]
    video,=[s for s in streams if s["codec_type"]=="video"]
    if (video["width"],video["height"],video["avg_frame_rate"],int(video["nb_frames"]))!=(*dimensions,"24/1",frames):
        raise ValueError(f"Mismatched video size, rate or duration in {path.name}")
    if abs(float(audio["duration"])-frames/24)>1/24:
        raise ValueError(f"Dialogue duration mismatch in {path.name}")


def verify_paired_detail(close,wide,pair):
    """Check the extra encode independently from the comparison with the artwork."""
    crops=json.loads((root/"scripts/art/door51.json").read_text())["materials"]
    # Run the same inspection during the quick turn and both pauses.
    # These are the frames shown on the comparison sheet, numbered from 1.
    template=(root/"scripts/senet-frame-review.html.in").read_text(encoding="utf-8")
    frames=json.loads(re.search(r'\bcues=(\[[\d, ]+\])',template)[1])
    if sorted(set(frames))!=frames or not all(c["frame"] in frames for c in crops.values()):
        raise ValueError("Review frames must include the original measured pose in film order")

    def luma(path,height):
        select="+".join(f"eq(n\\,{frame-1})" for frame in frames)
        data=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(path),
            "-vf",f"select={select},extractplanes=y","-fps_mode","passthrough","-f","rawvideo","pipe:1"])
        stride=1672*height
        if len(data)!=stride*len(frames):
            raise ValueError(f"Missing comparison frames in {path.name}")
        return [Image.frombytes("L",(1672,height),data[i:i+stride]) for i in range(0,len(data),stride)]

    def grain(patch):
        w,h=patch.size
        horizontal=ImageChops.difference(patch.crop((1,0,w,h)),patch.crop((0,0,w-1,h)))
        vertical=ImageChops.difference(patch.crop((0,1,w,h)),patch.crop((0,0,w,h-1)))
        return (ImageStat.Stat(horizontal).sum[0]+ImageStat.Stat(vertical).sum[0])/(2*w*h-w-h)

    regions={key:c["rect"] for key,c in crops.items()}
    regions["listeners"]=[42,292,670,270]
    for frame,source,room,combined in zip(frames,luma(close,942),luma(wide,942),luma(pair,1884)):
        changes={}
        for key,(x,y,w,h) in regions.items():
            bottom=key=="listeners"
            before=(room if bottom else source).crop((x,y,x+w,y+h))
            y+=942 if bottom else 0
            after=combined.crop((x,y,x+w,y+h))
            changes[key]=abs(grain(before)-grain(after))
        worst=max(changes,key=changes.get)
        print(f"Frame {frame} · largest change in adjacent luma after pairing {changes[worst]:.3f} ({worst})")
        if changes[worst]>.4:
            raise ValueError(f"Pairing changed detail in {worst} at frame {frame}. Inspect the original camera and review export.")


def paired_performance(work,frames,receipt):
    """Join the same frame indices, keeping the recorded take on one track."""
    close=work/"study-senet-turn.mp4"
    wide=work/"study-senet-listeners.mp4"
    pair=work/"workshop.mp4"
    for path in (close,wide):
        check_take(path,(1672,942),frames)
    verify_doorway_film(close,work/"study-senet-door.webp",frames)
    subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",str(close),"-i",str(wide),
        "-filter_complex","[0:v][1:v]vstack=inputs=2[v]","-map","[v]","-map","0:a:0",
        "-c:v","libx264","-crf","6","-pix_fmt","yuv420p","-c:a","copy","-movflags","+faststart",str(pair)],check=True)
    check_take(pair,(1672,1884),frames)
    verify_paired_detail(close,wide,pair)
    shutil.copyfile(root/"assets/art/tobin-back-door.webp",work/"reference.webp")
    with Image.open(work/"reference.webp") as painting:
        if painting.size != (1672,941):
            raise ValueError("Survey the comparison regions again for this painting size")
    page=(root/"scripts/senet-frame-review.html.in").read_text(encoding="utf-8")
    (work/"index.html").write_text(page.replace("FRAMES",str(frames)).replace("RECEIPT",html.escape(receipt)),encoding="utf-8")


def write_review_page(work,receipt,canvas,stills_only=False,study_label=""):
    page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><title>Senet at the service door · shot review</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:110em;padding:1rem 2vw 3rem;background:#141818;color:#ece3d7;font:1rem/1.45 system-ui}h1{font-size:1.6rem}a{color:#b2d8da}
figure{margin:1rem 0}figure div{position:relative}img,video{display:block;width:100%;height:auto}
#live{position:absolute;inset:0;clip-path:inset(0)}#rule{position:absolute;top:0;bottom:0;left:100%;width:2px;background:white;pointer-events:none}
.select-detail{cursor:crosshair;touch-action:none}.detail-marker{position:absolute;border:1px solid #f5d9a2;box-shadow:0 0 0 1px #182323;pointer-events:none}
details{margin:1rem 0}.crop-tools{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}.crop-tools button,.crop-tools select{min-height:2.75rem;padding:.4rem .7rem;background:#263030;color:#ece3d7;border:1px solid #546661;font:inherit}.crop-tools select{margin-left:.4rem}summary{cursor:pointer}.crop-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.crop-pair canvas{width:100%;height:clamp(8rem,24vh,16rem);display:block}.crop-pair figure{margin:.3rem 0}.crop-pair figcaption{margin-bottom:.4rem}
@media(max-width:36rem){.crop-pair{grid-template-columns:1fr}}
input{vertical-align:middle;width:min(30em,75vw)}figcaption{margin-top:.5rem}small{color:#bdc6c4}
</style><h1>Senet at Tobin’s service door</h1>
STUDY_LABEL
<figure><div><img src="reference.webp" alt="Painted reference"><img id="live" src="LIVE_STILL" alt="Current three-dimensional game frame"><span id="rule"></span></div>
<figcaption><label>Slide to compare the game (left) and painting (right) <input id="wipe" type="range" value="100" min="0" max="100" aria-label="Width of live game image"></label></figcaption></figure>
DETAIL_INSPECTOR
<p><a href="comparison.webp">Side by side · game on the left</a> · <a href="study-senet-door.webp">Smaller game frame</a> DETAIL_LINK· <a href="study-senet-detail-canvas.png">3344 × 1882 lossless Canvas frame</a> · <a href="reference.webp">Original painting</a> · <a href="tobin-back-door-phone.webp">1170 × 2532 phone frame with controls</a></p>
PERFORMANCE
<p><small>RECEIPT.</small></p>
<script>
const wipe=document.querySelector('#wipe');wipe.oninput=()=>{document.querySelector('#live').style.clipPath='inset(0 '+(100-wipe.value)+'% 0 0)';document.querySelector('#rule').style.left=wipe.value+'%'};
</script></html>"""
    performance = "" if stills_only else """<h2 id="performance">Spoken performance</h2>
<p>Watch Senet finish “tram” at 2.7 seconds, rest between sentences, and close her lips on “them” at 5.1 seconds. A timestamp and the part of the face or body that reads wrong are enough for feedback.</p>
<p>After the camera settles, slide the painting over the film to compare the doorway, shoulder, hair and eyeline. The painting shows one pose. Watch the complete turn with the slider fully right.</p>
<div class="crop-tools"><label>Game on the left <input type="range" min="0" max="100" value="100" id="film-wipe" aria-label="Width of the animated game view"></label><button type="button" id="split-film">Split at the shoulder</button><button type="button" id="clear-film">Full film</button><button type="button" id="play-film">Play full view</button></div>
<div style="position:relative">
<video id="turn" src="TURN_MOVIE" controls playsinline muted preload="metadata" aria-label="Senet watches the yard and turns toward Rook"></video>
<img alt="" aria-hidden="true" src="reference.webp" id="film-reference" style="position:absolute;inset:0;height:100%;object-fit:cover;pointer-events:none;clip-path:inset(0 0 0 100%)">
<span id="film-rule" style="position:absolute;top:0;bottom:0;width:2px;background:#ffdda8;pointer-events:none" hidden></span></div>
<div class="crop-tools" id="film-tools"><button disabled type="button" data-step="-1">Previous frame</button><button disabled type="button" data-step="1">Next frame</button><button disabled type="button" data-time="2.72">“tram”</button><button disabled type="button" data-time="3.02">Sentence break</button><button disabled type="button" data-time="5.15">“them”</button><output id="film-position"></output></div>
<div class="crop-tools"><button type="button" disabled id="mark-frame">Link to this frame</button><input type="text" readonly hidden id="frame-url" aria-label="Link to this frame"></div>
<p>Use the speaker control to hear Senet. The frame controls pause the film. For feedback, copy a frame link and describe what seems wrong. A local link works on this review machine.</p>
<details><summary>Compare six speech frames</summary><a href="speech-frames.png"><img src="speech-frames.png" loading="lazy" alt="Senet’s mouth while speaking tram, left, apron and them, with the rest between sentences"></a></details>
<p><small>The film begins at the first frame of Senet’s dialogue and includes her complete recorded take at 24 frames per second.</small></p>
<script>
const turn=document.querySelector('#turn'),buttons=document.querySelectorAll('#film-tools button');
const filmWipe=document.querySelector('#film-wipe'),markFrame=document.querySelector('#mark-frame');
const frameURL=document.querySelector('#frame-url'),filmRule=document.querySelector('#film-rule');
function compareFilm(value){
 filmWipe.value=value;
 turn.controls=filmWipe.value==='100';
 if(!turn.controls)turn.pause();
 document.querySelector('#film-reference').style.clipPath='inset(0 0 0 '+filmWipe.value+'%)';
 filmRule.hidden=filmWipe.value==='0'||filmWipe.value==='100';
 filmRule.style.left=filmWipe.value+'%';
 frameURL.hidden=true;
}
filmWipe.oninput=()=>compareFilm(filmWipe.value);
document.querySelector('#split-film').onclick=()=>compareFilm(47);
document.querySelector('#clear-film').onclick=()=>compareFilm(100);
const lastFrame=()=>Math.max(0,Math.round(turn.duration*24)-1);
const frame=()=>Math.min(lastFrame(),Math.floor(turn.currentTime*24+.00001));
function reportFrame(){if(Number.isFinite(turn.duration))document.querySelector('#film-position').textContent=turn.currentTime.toFixed(2)+' s · frame '+(1+frame());}
function seekFrame(next){
 turn.pause();
 turn.currentTime=(Math.max(0,Math.min(lastFrame(),next))+.5)/24;
 frameURL.hidden=true;
}
function enableControls(){
 for(const button of buttons)button.disabled=false;
 markFrame.disabled=false;
 const query=new URLSearchParams(location.search);
 if(query.has('frame')&&Number.isInteger(Number(query.get('frame')))){
  seekFrame(Number(query.get('frame')));
  compareFilm(query.get('split')||100);
 }
 reportFrame();
}
markFrame.onclick=()=>{
 turn.pause();
 const url=new URL(location.href);
 url.searchParams.set('frame',frame());url.searchParams.set('split',filmWipe.value);url.hash='performance';
 frameURL.value=url.href;frameURL.hidden=false;frameURL.select();
};
const playFilm=document.querySelector('#play-film');
playFilm.onclick=()=>turn.paused?turn.play():turn.pause();
turn.addEventListener('play',()=>{compareFilm(100);playFilm.textContent='Pause'});
turn.addEventListener('pause',()=>{playFilm.textContent='Play full view'});
turn.addEventListener('loadedmetadata',enableControls);
if(turn.readyState>=1)enableControls();
turn.addEventListener('timeupdate',reportFrame);turn.addEventListener('seeked',reportFrame);
for(const button of buttons)button.onclick=()=>{
 const next=button.dataset.step?frame()+Number(button.dataset.step):Math.floor(Number(button.dataset.time)*24);
 seekFrame(next);
};</script>"""
    if canvas:
        still="study-senet-detail-canvas.png"
        detail_link=""
        inspector=""
        movie="study-senet-turn.mp4"
    else:
        still="study-senet-detail.png"
        detail_link='· <a href="study-senet-detail.png">5016 × 2823 lossless game render</a> · <a href="native-material-crops.png">Face, sleeve, paving and rail reflection at capture resolution</a> '
        if not stills_only:
            detail_link+='· <a href="study-senet-detail-turn.mp4">3840 × 2160 film</a> · <a href="study-senet-turn.mp4">Smaller film</a> '
        movie="study-senet-detail-turn.mp4"
        shutil.copyfile(root/"scripts/senet-detail-inspector.js",work/"senet-detail-inspector.js")
        inspector='''<details id="detail-inspector" open><summary>Inspect the lossless render at native resolution</summary>
<p>Select a region in the image above, or focus the image and use the arrow keys.</p>
<div class="crop-tools"><label>Renderer<select id="study-renderer"><option value="study-senet-detail.png">WebGL</option><option value="study-senet-detail-canvas.png">Canvas</option></select></label>
<button type="button" data-centre="1490,495">Eyes</button><button type="button" data-centre="1540,575">Face</button><button type="button" data-centre="1310,969">Collar and harness</button><button type="button" data-centre="1421,1244">Sleeve</button><button type="button" data-centre="3040,1030">Door jamb</button><button type="button" data-centre="2040,1570">Wet quay</button><button type="button" data-centre="465,676">Pressure gauge</button><button type="button" data-centre="2720,324">Bridge</button><button type="button" data-centre="2770,595">Ship</button></div>
<div class="crop-pair"><figure><figcaption>Game · one capture pixel per display pixel</figcaption><canvas aria-label="Native-resolution game crop"></canvas></figure>
<figure><figcaption>Painting · same framing</figcaption><canvas aria-label="Corresponding painting crop"></canvas></figure></div><output></output></details>
<script defer src="senet-detail-inspector.js"></script>'''
    page=page.replace("PERFORMANCE",performance).replace("RECEIPT",receipt).replace("LIVE_STILL",still).replace("DETAIL_LINK",detail_link).replace("TURN_MOVIE",movie).replace("DETAIL_INSPECTOR",inspector)
    label=f"<p><strong>{html.escape(study_label)}</strong></p>" if study_label else ""
    (work/"index.html").write_text(page.replace("STUDY_LABEL",label),encoding="utf-8")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=None)
    parser.add_argument("--study-label",default="",help="Identify an experimental study above the comparison")
    parser.add_argument("--angles",action="store_true",help="Record the game and room cameras together for a listener review")
    parser.add_argument("--canvas",action="store_true",help="capture the software renderer")
    parser.add_argument("--stills-only",action="store_true",help="build a silent reference comparison without capturing movies")
    args=parser.parse_args()
    if args.angles and (args.canvas or args.stills_only):
        parser.error("--angles requires both WebGL movies")
    folder="senet-door"+("-canvas" if args.canvas else "")+("-stills" if args.stills_only else "")
    if args.angles:
        folder+="-angles"
    out=(args.output or root/"dist/review"/folder).resolve()
    out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="senet-door-study-") as temp:
        work=Path(temp)
        names=["study-senet-door","tobin-back-door-phone","study-senet-detail-canvas"]
        films={}
        if not args.stills_only:
            names.append("study-senet-turn")
            films["study-senet-turn.mp4"]=(1672,942)
        if not args.canvas:
            names.append("study-senet-detail")
            if not args.stills_only:
                names.append("study-senet-detail-turn")
                films["study-senet-detail-turn.mp4"]=(3840,2160)
        if args.angles:
            names=["study-senet-listeners","study-senet-turn","study-senet-room","study-senet-door"]
        result=subprocess.run(["node","scripts/generate-previews.mjs","--only",
            ",".join(names),"--output",str(work)]+
            (["--canvas"] if args.canvas else []),cwd=root,text=True,stdout=subprocess.PIPE)
        print(result.stdout,flush=True)
        result.check_returncode()
        receipt=result.stdout.splitlines()[-1]
        if not receipt.startswith(f"Captured {len(names)} files from browser build "):
            raise RuntimeError("Missing capture receipt")
        if args.angles:
            paired_performance(work,recording_frame_count(),receipt)
            for path in work.iterdir():
                shutil.copyfile(path,out/path.name)
            print(out/"index.html")
            return
        with Image.open(work/"study-senet-detail-canvas.png") as software:
            if software.size!=(3344,1882):
                raise ValueError(f"Incorrect software close-up dimensions {software.size}")
        with Image.open(work/"tobin-back-door-phone.webp") as phone:
            if phone.size!=(1170,2532):
                raise ValueError(f"Incorrect portrait capture dimensions {phone.size}")
        if not args.canvas:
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
        expected_frames=recording_frame_count() if films else 0
        for filename,dimensions in films.items():
            check_take(work/filename,dimensions,expected_frames)
            still="study-senet-detail.png" if filename=="study-senet-detail-turn.mp4" else "study-senet-door.webp"
            verify_doorway_film(work/filename,work/still,expected_frames)
        if films:
            filename=next(reversed(films))
            make_speech_comparison(work/filename,films[filename],work/"speech-frames.png")
        shutil.copyfile(root/"assets/art/tobin-back-door.webp",work/"reference.webp")
        with Image.open(work/"reference.webp") as reference, Image.open(work/"study-senet-door.webp") as live:
            if reference.size!=live.size:
                raise ValueError(f"Camera dimensions {live.size} differ from painting {reference.size}")
            width,height=reference.size
            compare=Image.new("RGB",(2*width,height))
            compare.paste(live,(0,0));compare.paste(reference,(width,0))
            compare.save(work/"comparison.webp",quality=95,method=5)
        write_review_page(work,receipt,args.canvas,args.stills_only,args.study_label)
        for path in work.iterdir():
            shutil.copyfile(path,out/path.name)
    print(out/"index.html")


if __name__=="__main__":
    main()
