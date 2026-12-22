// Write a local review index. Link to the actual products of each build,
// never a frozen screenshot copied into a second documentation tree.
import {existsSync,statSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const folder=process.argv[2];
if(!folder)throw Error('Supply the local review root');
const out=resolve(folder);
const file=link=>join(out,link.split('#')[0]+(link.endsWith('/')?'index.html':''));
const available=link=>existsSync(file(link))&&statSync(file(link)).size>0;
// Old clips with a superseded wrist fit should not be linked from a new
// opening pose. Require the actual rendered frame, not a take label.
const hasStroke=['turn/press-00.png','turn/press-18.png','turn/turn.mp4','turn/',
 'turn/mair-skeleton.json','turn/kade-skeleton.json','study.png'].every(k=>available('lantern/'+k))&&
 readFileSync(file('lantern/turn/press-00.png')).equals(readFileSync(file('lantern/study.png')));
const hasHand=['hand/prior.png','study.png','reference.webp','errors.json',
 'turn/kade-main.png','turn/kade-side.png','turn/kade-reverse.png'].every(k=>available('lantern/'+k))&&
 !readFileSync(file('lantern/hand/prior.png')).equals(readFileSync(file('lantern/study.png')));
if(hasHand){
 const source=readFileSync(new URL('lantern-hand-review.html.in',import.meta.url),'utf8');
 const id=JSON.parse(readFileSync(file('lantern/errors.json'))).take;
 if(!/^[a-f0-9]{12}$/.test(id))throw Error('Invalid Lantern take ID');
 const digests=['reference.webp','hand/prior.png','study.png'].map(path=>
  createHash('sha256').update(readFileSync(file('lantern/'+path))).digest('hex'));
 writeFileSync(file('lantern/hand/'),source.replaceAll('@@TAKE@@',id).replace('@@DIGESTS@@',JSON.stringify(digests))
  .replace('<!--stroke-->',hasStroke?'<a href="../turn/">Watch the pull</a>':''));
}
const shots=[
 ['Lantern Anchor','Repair press','lantern/study.png','Watch the fitted clerk lift the pencil and turn toward the board. The game uses a dial close-up at the press. The separate grip study shows Kade bracing the clamp.',
  [...(hasHand?[['Grip comparison','lantern/hand/']]:[]),...(hasStroke?[['Loaded stroke','lantern/turn/']]:[]),['Live dial','lantern/live/'],...(available('lantern/live/desk.mp4')?[['The sixth entry','lantern/live/index.html#ledger']]:[]),['Fitted scene','lantern/']]],
 ['Waylark','Steering and braking','strafe/12.png','Compare frames 12 and 28 with the paintings. Check the old jets as the opposite pair starts at 24.',
  [['Live replay','practice/practice.html#strafe'],['Compare','strafe/'],['Rear quarter','strafe/rear/']]],
 ['Flight Dart','Release and ignition','dart/12.png','Check the gap at the nozzle through ignition and the last gas clearing the lip after frame 165.',
  [['Live replay','practice/practice.html#dart'],['Compare','dart/'],['Rear quarter','dart/rear/']]],
 ['Flight Dart','Shield impact','impact/12.png','Compare the flash with the projected hull. Follow the hot fragments and the light on the nose as the gas fades. Switch to frame 18 for the shield.',
  [['Live replay','practice/practice.html#impact'],['Compare','impact/'],['Second angle','impact/rear/']]],
 ['Salvage tractor','The catch','tractor/18.png','Compare the latches at rest and the first arcs at frame 18. Turn the view around to check that the contact stays on the far panel.',
  [['Live replay','practice/practice.html#tractor'],['Compare','tractor/'],['Second angle','tractor/rear/']]],
 ['Beckford','Reading the stone','beckford/turn/front.png','Follow Van Esch’s eyes, fingertips and the lamp beam as he turns the stone. Check the grip in the side views.',
  [['Play','beckford/turn/index.html#film'],['Turn','beckford/turn/'],['First pose','beckford/'],['Left','beckford/turn/left.png'],['Right','beckford/turn/right.png']]],
 ['Slate','Receiving deck three','slate/stride/32.png','Watch both boots as weight shifts from heel to toe, then check the push bar and gloves against the end cap in profile.',
  [['Walk','slate/stride/'],['First pose','slate/'],['Hands','slate/grips.png'],['Profile','slate/side.png']]],
 ['Motor pool','Kade lets go','release/release/render.png','Watch the hand lift from the key after frame 159. Only the preceding seated handover has been accepted.',
  [['Play with voice','release/voice.mp4'],['Compare','release/release/'],['Earlier take','posture/timing.html#frame=159']]],
 ['Hearth apron','Stretcher transfer','apron/transfer/fitted.png','Follow the elbows, gloves, planted heel and trailing toe. Use the overhead view to check the apparent overlap with the blanket.',
  [['Compare','apron/transfer/'],['60 fps walk','apron/transfer/walk.mp4'],['First walk','apron/crew/']]],
 ['Arrivals bar','At the window','booth/listen/frame-24.png','Watch Rook and Kade exchange glances. Check the fit around the cup handle, both elbows, and Kade’s fingers at the cuff.',
  [['Reaction','booth/listen/'],['First pose','booth/']]],
 ['Tobin’s workshop','Senet turns','doorfit/neck/take-20.png','A third of a second at 60 fps. Follow the gaze and chin above the collar, then check the shoulder and harness.',
  [['Turn','doorfit/neck/'],['Previous turn','doorfit/motion/'],['First pose','doorfit/']]]
];
const cards=shots.map(([place,title,still,focus,links])=>{
 const ready=links.filter(([,link])=>available(link));
 if(!available(still)||!ready.length)throw Error('Missing review for '+place);
 const date=statSync(file(still)).mtime.toISOString();
 return `<article><a href="${ready[0][1]}"><img alt="${place} motion study" src="${still}?v=${Date.parse(date)}"></a>
 <div><small>${place}</small><h2>${title}</h2><p>${focus}</p>
 <nav>${ready.map(([label,url])=>'<a href="'+url+'">'+label+'</a>').join('')}</nav></div></article>`;
}).join('\n');
if(!available('practice/practice.html'))throw Error('Build the practice flight first');
writeFileSync(join(out,'motion.html'),`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Rook Meridian · Motion review</title>
<style>
*{box-sizing:border-box}body{background:#0b1018;color:#f1ede3;font:16px/1.45 system-ui;margin:2rem auto;padding:0 1.3rem;max-width:1160px}
small{color:#e8b776;text-transform:uppercase;letter-spacing:.13em;font-size:12px;font-weight:650}
h1,h2,p{margin:0}h1{font-size:clamp(32px,5vw,50px);letter-spacing:-.04em}
p{color:#c2cdd9;font-size:15px;max-width:74ch;margin:.4rem 0 1rem}
a{color:#bce4ee;text-underline-offset:4px}a:focus-visible,a:hover{color:white}
header,nav{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}header{justify-content:space-between;margin-bottom:1.6rem}
header a{padding:.65em 1em;color:#102232;background:#faCA83;border-radius:5px;font-weight:650;text-decoration:none}
header a:hover{background:#ffe1aa;color:#102232}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr));gap:1.4rem}
article{display:flex;flex-direction:column;background:#151e2a;border:1px solid #273648;border-radius:9px;overflow:hidden}
article div{padding:1.15rem;flex:1;display:flex;flex-direction:column}nav{margin-top:auto;font-weight:600;font-size:15px}
img{width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;display:block;background:#0b131e}
</style>
<header><div><small>Rook Meridian · Development</small><h1>Motion review</h1>
<p>The studies compare fitted models with painted guides. They include unfinished animation and explicitly marked historical comparisons. For feedback, include the shot, camera and frame. Practice runs the game with a temporary pilot and muted sound.</p></div>
<nav>${available('vale-service/review-starts.html')?'<a href="vale-service/review-starts.html?start=crossing">Frostline convoy</a> · ':''}${available('seat-review/motor-pool.html')?'<a href="seat-review/motor-pool.html?view=pair&amp;t=2.2">Motor pool</a> · ':''}${available('story-cameras/')?'<a href="story-cameras/">Chapter cameras</a> · ':''}${available('rooms/')?'<a href="rooms/">Room review</a> · ':''}<a href="practice/practice.html">Fly the Waylark ↗</a></nav></header>
<main>${cards}</main></html>`);
