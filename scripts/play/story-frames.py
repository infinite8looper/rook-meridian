"""Sample the actual in-engine chapter camera cues on a disposable pilot.
Usage: uv run --with playwright python scripts/play/story-frames.py <new-directory>
A staged cue does not count as playing the mission or reviewing the resulting picture.
"""
import argparse
from functools import partial
from hashlib import sha256
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import tempfile
import subprocess
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class PreviewServer(ThreadingHTTPServer):
    request_queue_size = 96


class Files(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *_):
        pass


def capture(page, folder, campaign, errors, options):
    # Isolate each chapter. Set up local space before calling the real scene
    # compositor and let the current artwork decode before recording it.
    records = []
    chapters = page.evaluate("""slot=>{
        window.requestAnimationFrame=()=>0; AudioDeck.speak=()=>{};
        p=newPilot(slot);
        return allStory().map(c=>[c.scenes.length,c.outro.length]);
    }""", campaign)
    for index, counts in enumerate(chapters):
        if options.chapter and index+1 not in options.chapter:
            continue
        for kind, count in zip(('scenes', 'outro'), counts):
            if not count:
                continue
            count = page.evaluate("""([slot,i,key])=>{
                p=newPilot(slot);p.chapter=i;
                const chapter=allStory()[i];
                p.system=key==='outro'?chapter.steps.at(-1).system||chapter.system:chapter.system;
                p.port=null;spawnLocal();enterFlight();
                if(slot==='classic'&&i===0&&key==='outro'){
                    // The landing builds its own playlist, including calls
                    // that a fast pilot has not heard on the way home.
                    p.mission={source:'story',index:i,step:chapter.steps.findIndex(s=>s.homeward),
                        system:p.system,n:0,advancePaid:1500,foundryRevision:3};
                    buildStage(false);dockAt(obj());
                    if(homewardCue()?.id!==0)throw Error('Missing Foundry return');
                }else if(slot==='classic'&&i===1&&key==='outro'){
                    const step=chapter.steps.findIndex(s=>s.ashbyHandoff);
                    p.mission={source:'story',index:i,step,system:p.system,n:0,
                        ashbyRevision:9,prisoner:true,wardRelieved:true};
                    p.ashbyQuestion='windows';p.ashbyClearance=true;
                    startHomebound();homeboundState().laneMarked=true;
                    spawnLocal();enterFlight();dockAt(receivingShip());
                    if(!cinema||!p.mission.transferDeck)throw Error('Missing Slate transfer');
                }else playScene(chapter[key],chapter,()=>{});
                return cinema.frames.length;
            }""", [campaign, index, kind])
            landed = campaign == 'classic' and index == 0 and kind == 'outro'
            transfer = campaign == 'classic' and index == 1 and kind == 'outro'
            if transfer:
                page.wait_for_function('slateDeck.ready() && !!Art.image(SlateCase.art)', polling=100, timeout=90000)
            if landed or transfer:
                # Let the one-time landing notification expire. The camera
                # sampler freezes only simulation time, not CSS or timers.
                page.wait_for_function("!document.querySelector('#toast.show')", polling=100)
            for n in range(count):
                cue = page.evaluate("""async ([n,age])=>{
                    if(n){
                        if(p.mission?.transferDeck){
                            const last=cinema.frames[n-1];
                            cinema.deckAge=Math.max(last.holdDeckUntil||0,cinema.deckAge-cinema.age+Math.max(5.4,last.line.length*.073+1.5));
                        }
                        advanceScene(false);
                    }
                    const f=cinema.frames[cinema.index];
                    if(cinema.index!==n)throw Error('Cue drift');
                    const key={title:DisplayNames.text(cinema.title),speaker:f.speaker,
                        line:DisplayNames.text(f.line),shot:f.shot,system:DisplayNames.text(p.system)};
                    if(p.mission?.transferDeck)cinema.deckAge+=age;
                    cinema.age=age;cinema.shotAge=age+(cinema.index-(cinema.shotIndex||0))*5.4;
                    const home=homewardCue();
                    function draw(){
                        if(home)renderHomeward(home);
                        else if(f.shot==='deck'||f.shot==='receipt'){
                            const receipt=custodyReceiptCue();
                            if(receipt)renderCustodyCase(receipt);
                            else renderCustodyDeck();
                        }else renderWorld(cinemaCam(),true);
                    }
                    draw();
                    await Promise.all([...Art.images].map(async ([key,i])=>{
                        if(!i.decode)return; // Generated canvases are already available.
                        try{await i.decode()}
                        catch(error){throw Error('Decode failed for '+key+' ('+i.src+'): '+error.message)}
                    }));
                    if(Art.faults.size)throw Error('Missing images: '+[...Art.faults].join(', '));
                    await document.fonts.ready;
                    draw();resizeOverlay();
                    const camera=renderer.cam;
                    if(![...camera.eye,...camera.basis.flat(),camera.fov].every(Number.isFinite))
                        throw Error('Invalid '+f.shot+' camera');
                    for(const a of document.getAnimations())if(Number.isFinite(a.effect?.getTiming()?.iterations))a.finish();
                    const sub=document.querySelector('.cinesub'),bounds=sub?.getBoundingClientRect();
                    if(!sub||bounds.bottom>innerHeight+1||bounds.left<0||bounds.right>innerWidth+1||
                      sub.scrollWidth>sub.clientWidth+1||sub.scrollHeight>sub.clientHeight+1)key.overflow=true;
                    return key;
                }""", [n,options.age])
                cue.update(chapter=index+1, section=kind, frame=n)
                if landed:
                    cue['source'] = 'Foundry landing'
                elif transfer:
                    cue['source'] = 'Slate receiving deck'
                elif campaign == 'classic' and index < 3:
                    cue['source'] = 'Script study only'
                records.append(cue)
                path = folder / f'{campaign}-{index+1:02}-{kind}-{n}.jpg'
                data = page.screenshot(path=path, type='jpeg', quality=94)
                cue.update(image=path.name, code=sha256(data).hexdigest()[:12])
                if cue.get('overflow'):
                    errors.append('Caption bounds ' + path.name)
            print(campaign, index+1, kind, count, flush=True)
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--width', type=int, default=1440)
    parser.add_argument('--height', type=int, default=900)
    parser.add_argument('--slot', choices=['classic', 'register'])
    parser.add_argument('--chapter', action='append', type=int, choices=range(1,14))
    parser.add_argument('--age', type=float, default=1.2, help='Seconds into each cue')
    args = parser.parse_args()
    args.output.mkdir(parents=True)
    errors, rows = [], []
    root = Path(__file__).resolve().parents[2]
    build = tempfile.TemporaryDirectory(prefix='rook-shot-review-')
    subprocess.run(['node','scripts/build.mjs','--output',build.name], cwd=root, check=True)
    server = PreviewServer(('127.0.0.1', 0), partial(Files, directory=build.name))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel='chrome', headless=True,
                args=['--mute-audio', '--enable-unsafe-swiftshader'])
            for slot in ([args.slot] if args.slot else ['classic', 'register']):
                page = browser.new_page(viewport={'width':args.width, 'height':args.height})
                page.on('pageerror', lambda error: (print(error,flush=True),errors.append(str(error))))
                page.on('response', lambda r: errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                rows.extend(capture(page, args.output, slot, errors,args))
                page.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        build.cleanup()
    cards = []
    for item in rows:
        if 'image' not in item:
            continue
        name = item['image'] + '?v=' + item['code']
        source = escape(item.get('source', 'Staged cue'))
        cards.append(f'<figure><a href="{name}"><img loading="lazy" src="{name}" alt="{escape(item["line"])}"></a>'
                     f'<figcaption>{source} · {escape(item["title"])} · {escape(item["speaker"])} · {item["code"]}</figcaption></figure>')
    (args.output/'index.html').write_text('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        '<title>Rook Meridian · Camera review</title><style>body{background:#071522;color:#e6edf2;font:16px system-ui;padding:2vw}'
        'main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:2vw}figure{margin:0}img{width:100%}</style>'
        '<h1>Chapter camera review</h1><p>Staged space shots · select for full size. Dedicated room scenes are reviewed separately.</p>'
        '<main>'+''.join(cards)+'</main>')
    (args.output/'shots.json').write_text(json.dumps(dict(rows=rows, errors=errors), indent=2))
    if errors:
        raise SystemExit(errors)


if __name__ == '__main__':
    main()
