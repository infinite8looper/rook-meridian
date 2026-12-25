// Compare two freshly captured 60 Hz takes. Encode the crops together
// so both sides always display the same frame, even on slow devices.
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {markedStage,paintingMix} from './motor-frame-mark.mjs';
import {sleeveReview} from './motor-sleeve-review.mjs';
import {jointReview,shoulderCrop} from './motor-joint-review.mjs';
import {join} from 'node:path';
const [before,current]=process.argv.slice(2);
if(!current)throw Error('Pass the two rehearsal directories');
const glide=process.argv.includes('--glide');
const sheen=process.argv.includes('--sheen');
const locks=sheen||process.argv.includes('--locks');
const gaze=process.argv.includes('--gaze');
const perspective=process.argv.includes('--perspective');
const lean=perspective||process.argv.includes('--lean');
const arc=lean||process.argv.includes('--head-arc');
const seams=process.argv.includes('--seams');
const contour=process.argv.includes('--contour');
const clasp=process.argv.includes('--clasp');
const lookout=process.argv.includes('--lookout');
const posture=process.argv.includes('--posture');
const marked=posture||clasp||lookout;
const armhole=process.argv.includes('--armhole');
const keyArm=process.argv.includes('--key-arm');
const lining=keyArm||armhole||process.argv.includes('--lining');
const crease=lining||process.argv.includes('--crease');
const seamline=crease||process.argv.includes('--seamline');
const binding=seamline||process.argv.includes('--binding');
const twill=binding||process.argv.includes('--twill');
const bevel=twill||process.argv.includes('--bevel');
const socket=bevel||process.argv.includes('--socket');
const listener=process.argv.includes('--listener');
const effort=socket||listener||process.argv.includes('--effort');
const mounts=effort||process.argv.includes('--mounts');
const coat=mounts||process.argv.includes('--coat');
const arms=clasp||coat||process.argv.includes('--arms');
const reachingLink=socket&&existsSync(join(current,'reaching','index.html'))?
 '<a href="reaching/index.html">Reaching shoulder from four angles</a>':'';
const guardLink=arms&&existsSync(join(current,'shoulder','index.html'))?
 '<a href="shoulder/index.html">Shoulder from four angles</a>':'';
const speech=posture||lookout||arms||locks||gaze||contour||seams||arc||process.argv.includes('--speech');
const profiles=speech&&existsSync(join(current,'speech','index.html'));
const traces=existsSync(join(current,'motion.html'));
const temples=process.argv.includes('--temples');
const refit=speech||temples||process.argv.includes('--refit');
const lids=refit||process.argv.includes('--lids');
const portraits=lids||process.argv.includes('--portraits');
const light=portraits||process.argv.includes('--light');
const hands=process.argv.includes('--hands');
const sleeves=process.argv.includes('--sleeves');
const guided=glide||light||hands||sleeves||process.argv.includes('--shoulders');
const focus=lookout?'Rook’s gaze':speech?'Speech':temples?'Hair and ears':refit?'Head alignment':lids?'Expression':glide?'Reach':portraits?'Portrait':light?'Lighting':hands?'Hand':sleeves?'Sleeve':'Shoulder';
// Use the actual segment origins from each take, not preset frames.
function halfway(take,name){
 const rows=JSON.parse(readFileSync(join(take,'sweep.json'))).slice(60);
 const path=rows.map(row=>row.reachMarkers[name]);
 const axis=path.at(-1).map((x,i)=>x-path[0][i]);
 const half=axis.reduce((sum,x)=>sum+x*x,0)/2;
 const i=path.findIndex(p=>p.reduce((sum,x,k)=>sum+(x-path[0][k])*axis[k],0)>=half);
 if(!(half>0)||i<0)throw Error('Missing movement for '+name);
 return 60+i;
}
const beats=lean?[[halfway(current,'RHand'),'Hand halfway'],[halfway(current,'head'),'Head halfway · revised'],
 [halfway(before,'head'),'Head halfway · earlier'],[129,'Collar detail']]:[];
const tip=posture?
 'Compare each head with its shoulders in the full shot. Open Kade at Reach and step through Push to follow her cheek, ear and collar. Switch views at the same frame or use Mark frame to share a spot on this view.':keyArm?
 'Watch Kade’s shoulder on the left as she moves the key. Show joints traces the rig with solid dots. Pause at Opening, Reach or Push to see dashed rings estimating joint positions in the painting. Use Mark frame to flag a spot.':armhole?
 'Watch the seam below the plate on the left as Kade pushes the key. Use Show joints to trace her upper arm or Mark frame to flag a bend. Open Sleeve close-ups to see the seam from behind.':lining?
 'Follow the key arm on the left. Look above the rolled cuff at Opening, then below the shoulder plate at Push. Show joints follows the arm beneath the jacket. Use Mark frame to flag a spot on either take.':crease?
 'Watch the inside of the elbow above the rolled cuff. Compare the deep fold at Opening with the release at Reach and Push. Show joints follows the bones. Fade in a painted pose with the slider or use Mark frame to flag a spot.':seamline?
 'Follow the sleeve from the plate to the elbow. At Reach or Push, drag Painting over revised take to check the silhouette. Show joints marks the shoulder in gold and the elbow and wrist in blue. Use Mark frame to share a spot.':lookout?
 'Watch Rook follow Kade’s eyes and then the key. The lower view enlarges the same frame. Check the blink at 28 and the downward glance at 40. Choose Mark frame, click a spot on either take and share the link with your note.':clasp?
 'Watch the thumb follow the clasp as the wrist turns. Compare the two fingertips on the stripes at Reach and Push. To flag a spot, choose Mark frame, click either take and share the link with your note.':binding?
 'Watch the sleeve between the shoulder plate and the turned cuff as Kade moves the key. Use Show joints to follow the shoulder in gold and the elbow and wrist in blue. To flag a spot, choose Mark frame, click either take and share the resulting link with your note.':twill?
 'Follow the outside of the sleeve below Kade’s guard as she starts the push. Compare the folds inside her elbow with the painting at Reach. Show joints marks the shoulder in gold and the elbow and wrist in blue.':bevel?
 'Watch the arm moving the key, on the left of the full shot. Compare the edge of the plate and the sleeve beneath it as Kade reaches. Show joints marks the shoulder in gold and the elbow and wrist in blue.':socket?
 'Watch the line from Kade’s collar through her sleeve as she pushes the key. Toggle Show joints to track the shoulder in gold and the elbow and wrist in blue. The marks follow the skeleton beneath the cloth.':listener?
 'Use normal speed to watch Kade start and brake above. Check the height of her shoulder plates as the key moves. Below, Rook holds still. Compare the bend of his elbows and the band around his wrist. Open Rook’s hands to check the fit from four angles.':effort?
 'Play at normal speed first. Compare how Kade starts the push and how her elbow slows before the key stops. The cyan line tracks wrist speed and the gold line tracks elbow speed. Check the lower shoulder plates in Push and the four shoulder views.':mounts?
 'Watch the brass sliders as the arm reaches. At Closest pass, check the strap beside the plate on the left of the picture. The lower view enlarges the other shoulder and its padded attachment. Use the four shoulder views to check depth.':coat?
 'Follow both straps through the lean. The lower view enlarges the collar and the two pocket flaps. Check the knit at the throat in Opening and the brass sliders in Push. The shoulder link shows four angles at Reach.':arms?
 'Top to bottom, check the fit of Kade’s shoulder pads, Rook’s crossed arms and Kade’s reaching wrist. Use Push for the end of the slide. Watch where the sleeve meets the left shoulder pad on the right of the picture.':perspective?
 'Follow Kade’s nose, chin and ear through the turn. Compare the timing with her wrist in the lower panel. Between shows an independent painting that was left out of the fit.':sheen?
 'Watch the lit strands as Kade turns. At Crown detail, step back and forward one frame. Compare the bright loops at the top and the darker locks above the ear. Both takes use the same geometry.':locks?
 'Check the sweep over the forehead in the full portrait. The lower panel doubles the scale of the backlit hair. Play at normal speed, then step through Between and Push to check the light on individual strands.':
 gaze?
 'Compare the eyes as Kade looks from Rook to the key. The lower panel shows the same shot at twice the scale. Use Reach to compare both pupils with the painting. Step through the last turn to check the far eye.':
 lean?'Follow the head above and the moving key below. Compare the timing at normal speed, then step through the three midpoints. Check the far side of the shirt at Collar detail. The painting stays fixed.':contour?'Compare the fold of the upper lip and the line of the lower lip at Rounded. Step forward to Push to watch them relax. The guide is fixed while the two filmed takes move. The same voice, timing and camera drive both.':seams?'Compare the rim of the jacket and the strap as she leans. The detail below follows the same frames at double size. Choose Rounded to check the far corner of her mouth and the shape under her ear. Both takes have identical motion and audio cues.':arc?'Compare the turn from Reach to Push. The four fitted poses, the voice and the hand are fixed. Watch her head pass frame 132 and settle as the key stops. Between is an independent painting. Its key moves past the endpoint.':speech?'Compare Kade’s full face and the same close-up below. Open uses the painting that guided the dental fit. Rounded checks the closing turn. Between shows a fresh painting made after motion was fixed at frame 144. The recording is unchanged.':temples?'Rook is above Kade. Check where the forelock ends and how the hair clears each ear. Follow the stud as Kade looks down and turns back. The guide stays on the selected pose.':refit?'Rook is above Kade in each column. Watch where their eyes settle, then follow Kade’s chin and ear through the push. The guide stays on the last painted pose you selected.':lids?'Rook is above Kade. Compare the inner corners of the eyes as they glance down, the lower lid when Rook blinks, and the corners of Kade’s mouth as she speaks. The painting stays on the last selected pose.':glide?'Compare the elbow and the wrist as the key moves. Both takes pass through the same four painted poses. The cyan curve tracks wrist speed and the gold curve tracks elbow speed.':portraits?'Watch the temples, fringe and eyelids in the turn. The two movies use the same head and body poses. Rook is above Kade.':light?'Check the edge of each hairline, the eyes as the pilots look down, and the shadows on the key and worktop. The same four poses and motion are used throughout.':hands?'Watch the thumb turn in toward the clasp, then follow the fingertips as the key slides across the counter.':sleeves?'Look at the width of the arm below the worn plate and the folds just above the turned cuff.':'Watch the gap under the plate on the right of the picture and the tilt of the other rim as Kade reaches.';
const [start,last,crop]=glide?[0,159,'888:626:578:236']:light?[0,159,'1672:940:0:0']:guided?[0,159,hands?'604:384:542:504':sleeves?'928:452:694:268':'800:340:820:266']:[68,149,'744:650:604:190'];
function speeds(take){
 const sweep=JSON.parse(readFileSync(join(take,'sweep.json')));
 if(sweep.length!==160)throw Error('Expected full sweep in '+take);
 const keys=arc?['head','yaw']:['RHand','RFArm'];
 const lines=keys.map((key,i)=>{
  const points=sweep.map((f,j)=>{
   const prev=sweep[Math.max(0,j-1)];
   if(key==='yaw')return j+','+(60-60*60*Math.abs(f.motion[3]-prev.motion[3])).toFixed(2);
   const p=f.reachMarkers[key],q=prev.reachMarkers[key];
   const speed=Math.hypot(...p.map((x,k)=>x-q[k]))*60;
   return j+','+(60-(arc?750:effort?200:240)*speed).toFixed(2);
  });
  return '<polyline stroke="'+['#99e3ea','#edb76d'][i]+'" fill="none" points="'+points.join(' ')+'"/>';
 });
 const label=arc?'Head speed and turning rate':'Wrist and elbow speed in metres per second';
 return '<div><svg role="img" aria-label="'+label+' over 160 frames" viewBox="0 0 159 64" style="width:100%;display:block;background:#16232b">'+
  lines.join('')+'<path stroke="#f9f3e6" stroke-width=".45" d="M0 0V64" class="cursor"/></svg></div>';
}
const inputs=[];
for(const take of [before,current]){
 const file=join(take,'turn.mp4');
 const {streams:[s]}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
  '-show_entries','stream=width,height,nb_frames,r_frame_rate','-of','json',file]));
 if(s.width!==1672||s.height!==942||s.r_frame_rate!=='60/1'||s.nb_frames!=='160')
  throw Error('Expected the 160-frame handover in '+take);
 inputs.push('-i',file);
}
const heads=lookout?
 'split[wide][close];[wide]crop=504:426:200:0[f];[close]crop=210:140:400:158,scale=504:336:flags=lanczos[m];[f][m]vstack':clasp?'crop=572:360:534:502':socket?shoulderCrop:listener?
 'split[reach][arms];[reach]crop=1008:610:604:214,scale=672:406:flags=lanczos[k];[arms]crop=672:324:0:478[r];[k][r]vstack':effort?'crop=1056:816:568:56':mounts?
 'split[wide][detail];[wide]crop=680:410:938:224[a];[detail]crop=340:176:1268:324,scale=680:352:flags=lanczos[b];[a][b]vstack':coat?
 'split[wide][detail];[wide]crop=680:410:938:224[a];[detail]crop=340:176:1108:398,scale=680:352:flags=lanczos[b];[a][b]vstack':arms?
 'split=3[shoulders][rook][reach];[shoulders]crop=640:224:962:316[s];[rook]crop=640:316:38:478[r];[reach]crop=640:256:554:548[k];[s][r][k]vstack=inputs=3':locks?
 'split[wide][close];[wide]crop=528:422:984:24[f];[close]crop=264:148:1060:62,scale=528:296[m];[f][m]vstack':
 gaze?
 'split[wide][close];[wide]crop=528:364:976:94[f];[close]crop=264:132:1080:208,scale=528:264[m];[f][m]vstack':
 lean?
 'split[upper][lower];[upper]crop=632:422:950:112[f];[lower]crop=632:248:554:596[m];[f][m]vstack':
 contour?
 'split[wide][close];[wide]crop=528:360:998:130[f];[close]crop=192:88:1116:322,scale=528:242[m];[f][m]vstack':
 seams?
 'split[wide][close];[wide]crop=528:360:998:130[f];[close]crop=264:100:1116:330,scale=528:200[m];[f][m]vstack':
 speech?'split[face][mouth];[face]crop=404:366:1064:80[f];[mouth]crop=202:76:1104:334,scale=404:152[m];[f][m]vstack':lids&&!refit?'split[rook][kade];[rook]crop=292:254:344:130[r];[kade]crop=292:254:1100:176[k];[r][k]vstack':'split[rook][kade];[rook]crop=492:436:208:0[r];[kade]crop=492:436:1060:0[k];[r][k]vstack';
const part='trim=start_frame='+start+':end_frame='+(last+1)+',crop='+crop+',setpts=4*(PTS-STARTPTS)';
// Keep the original pixels in the close-ups. Both sides and the
// painted guide use the same aperture, even when the subject moves.
const views=posture?[
 ['timing','Both seats','crop=1672:940:0:0'],
 ['kade','Kade','crop=662:558:956:30'],
 ['rook','Rook','crop=662:558:32:0']
]:[['timing','',heads]];
for(const [view,title,filter] of views){
const prefix=view==='timing'?'':view+'-';
const stage=marked?markedStage():socket?jointReview(before,current,keyArm):null;
const pane=(i,label)=>'['+i+':v]'+part+(portraits?','+filter.replace(/\[(\w+)\]/g,'[$1'+i+']'):'')+'['+label+']';
execFileSync('ffmpeg',['-v','error','-y',...inputs,'-filter_complex',
 pane(0,'a')+';'+pane(1,'b')+';[a][b]hstack=inputs=2[out]',
 '-map','[out]','-r','15','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','14',
 '-movflags','+faststart',join(current,view+'.mp4')]);
// Keep the guide and both takes at identical scale. Leave the controls
// directly below the three columns so stepping never hides the reference.
const refitLayout=`
body{width:min(96vw,max(820px,calc(165vh - 415px)),1476px);display:grid;grid-template-columns:1fr 2fr}
body>*{grid-column:1/-1;min-width:0}
header{grid-row:1}
header+nav{grid-row:2;margin-bottom:.7em}
figure{grid-row:3/5;grid-column:1;width:100%;margin:0;color:#f6b76c}
section{grid-row:3;grid-column:2}
section b:last-child{color:#99e3ea}
video{grid-row:4;grid-column:2}
figure img,video{margin:.4em 0 .8em}
video+nav+nav{margin-top:.6em}
.speed{grid-row:auto;grid-column:2;gap:4px;margin-top:.6em}
.legend{grid-column:2;font-size:.9rem}
button:hover,button:focus-visible{background:#3e5665;cursor:pointer}
@media(max-width:740px){
 body{display:block}
 figure{width:50%;margin:1em auto}
}`;
const guides=guided?[[0,'Opening',''],...(light||glide?[[64,'Glance','attention/']]:[]),...(speech?[[103,'Open','vowel.png']]:[]),[132,'Reach','reach/'],...(speech?[[144,'Between','inbetween.png'],[155,'Rounded','rounded.png']]:[]),[159,'Push','slide/']]:[];
if(lining)sleeveReview(before,current,armhole,keyArm);
if(seamline||posture){
 stage.close='<div id="paintLayer">'+guides.map(([n,name])=>
  '<img hidden id="guide'+n+'" src="'+prefix+name+'.png" alt="">').join('')+'</div>'+stage.close;
 stage.style+='#paintLayer{position:absolute;inset:0 0 0 50%;opacity:0;pointer-events:none}#paintLayer img{width:100%;height:100%;margin:0}#paintLayer img[hidden]{display:none}#mix{max-width:260px}';
 stage.script+='\nconst blend=('+paintingMix+')(v,el,'+JSON.stringify(guides)+');';
}
for(const [,name,path] of guides){
 execFileSync('ffmpeg',['-v','error','-y','-i',path.endsWith('.png')?join('docs/reference/motor-pool',path):join(current,path,'reference.png'),
  '-vf',portraits?'scale=1672:941,'+filter:light?'scale=1672:941,crop='+crop:'crop='+crop,join(current,prefix+name+'.png')]);
}
writeFileSync(join(current,view+'.html'),`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hearth · ${posture?title:keyArm?"Kade’s reach":armhole?"Kade’s shoulder seam":lining?"Kade’s key arm":crease?"Kade’s elbow fold":seamline?"Kade’s upper sleeve":lookout?"Rook’s gaze":clasp?"Kade’s grip":binding?"Kade’s key hand":twill?"Reaching sleeve":bevel?"Fitted shoulder guard":socket?"Working shoulder":listener?"Braced arms":effort?"Loaded reach":mounts?"Shoulder mounts":coat?"Coat and harness":arms?"Arms and shoulders":perspective?"Head perspective":sheen?"Hair lighting":locks?"Hair detail":gaze?"Downward gaze":lean?"Head and hand":contour?"Lip contour":seams?"Collar and mouth":arc?"Head motion":guided?focus:"Timing"} comparison</title>
<style>
*{box-sizing:border-box}
body{background:#10171c;color:#ede9de;font:16px/1.5 system-ui;margin:2vh auto;width:min(96vw,${portraits?1040:1488}px)}
header,nav{display:flex;align-items:center;flex-wrap:wrap;gap:.6rem}
h1{font-size:1.25rem;margin-right:auto}
a,output{color:#99e3ea}
section{display:grid;grid-template-columns:1fr 1fr;text-align:center;color:#c2d4dd}
video{display:block;width:100%;margin:.5em auto}
button{font:inherit;color:inherit;background:#263942;padding:.35rem .8rem;border:1px solid #4e6979;border-radius:.3rem}
input{flex:1;min-width:120px;accent-color:#9fd5e3}
p{max-width:85ch}
figure{margin:1em auto;width:min(100%,${portraits?492:800}px);text-align:center}
img{display:block;width:100%;height:auto;margin:.5em auto}
${refit?refitLayout:""}
${stage?.style||''}
</style>
<header><h1>${posture?"Hearth · "+title:keyArm?"Hearth · Kade’s reach":armhole?"Hearth · Kade’s shoulder seam":lining?"Hearth · Kade’s key arm":crease?"Hearth · Kade’s elbow fold":seamline?"Hearth · Kade’s upper sleeve":lookout?"Hearth · Rook’s gaze":clasp?"Hearth · Kade’s grip":socket?"Hearth · Kade’s reaching arm":listener?"Hearth · The handover":effort?"Hearth · The key slide":mounts?"Hearth · Shoulder mounts":coat?"Hearth · Coat and harness":arms?"Hearth · Arms and shoulders":perspective?"Hearth · Kade’s turn":sheen?"Hearth · Hair lighting":locks?"Hearth · Kade’s hair":gaze?"Hearth · Kade’s gaze":lean?"Hearth · Head and hand":contour?"Hearth · Lip contour":seams?"Hearth · Collar and mouth":arc?"Hearth · Kade’s turn":speech?"Hearth · Kade’s speech":temples?"Hearth · Hair and ears":refit?"Hearth · Head alignment":lids?"Hearth · Eyes and speech":portraits?"Hearth · Portrait study":light?"Hearth · Lighting study":"Kade · "+(guided?focus+" fit":"The reach")}</h1>${speech||temples?'<a href="vowel.html">Open vowel ↗</a>':''}${lids?'<a href="proportions.html">Check proportions ↗</a>':''}${contour?'<a href="proportions.html#vowel-rounded/lips">Lip contours ↗</a>':''}${profiles?'<a href="speech/index.html">Front and profile ↗</a>':''}${traces?'<a href="motion.html">Motion capture ↗</a>':''}${lining?'<a href="sleeve.html">Sleeve close-ups ↗</a>':''}<a href="index.html">Full shot and painted guides ↗</a></header>
${posture?'<nav aria-label="Framing">'+views.map(([file,label])=>file===view?'<b>'+label+'</b>':'<a data-view href="'+file+'.html">'+label+'</a>').join('')+'<a href="voice.mp4">Full shot with dialogue</a></nav>':
 glide||hands||light?'<nav><a href="grip/index.html">Kade’s hand from four angles</a><a href="rook/index.html">Rook’s hands</a><a href="voice.mp4">Full shot with dialogue</a></nav>':''}
<section><b>${speech||temples?'Earlier take':refit?'Earlier poses':lids?'Earlier expressions':glide?'Earlier reach':portraits?'Apron lighting':light?'Earlier lighting':guided?'Earlier fit':'Earlier timing'}</b><b>${posture?'Revised posture':keyArm?'Revised shoulder motion':armhole?'Revised shoulder seam':lining?'Refitted sleeve':crease?'Revised elbow fold':seamline?'Revised sleeve':lookout?'Rook’s revised gaze':clasp?'Thumb, fingers and enamel':binding?'Fuller upper sleeve and turned cuff':twill?'Fitted sleeve and pocket':bevel?'Shorter rim and tucked padding':socket?'Steadier shoulder mount':listener?'Revised reach and braced arms':effort?'Lower plates and revised reach':mounts?'Fitted harness and rigid hardware':coat?'Revised coat and harness':arms?'Revised arms and shoulder padding':perspective?'Refitted head turn':sheen?'Revised hair lighting':locks?'Individually fitted locks':gaze?'Refitted eyelids':lean?'Earlier lean and fitted collar':contour?'Revised lip contour':seams?'Reseated harness and neck':arc?'Continuous turn':speech?'Head turn and lip rounding':temples?'New hair and ears':refit?'Refitted poses':lids?'Corrected lid and lip motion':glide?'Recorded timing fit':portraits?'Refitted hair and skin lighting':light?'Apron light and contact shadows':hands?'Full hand mesh and revised grip':sleeves?'Shaped sleeves':guided?'Padded mount':'Elbow follows wrist'}</b></section>
${stage?.open||''}<video controls playsinline muted loop preload="auto" src="${view}.mp4"></video>${stage?.close||''}
${glide?'<section>'+[before,current].map(speeds).join('')+'</section><nav><span>Speed · 0 to 0.25 m/s</span><span style="color:#99e3ea">Wrist</span><span style="color:#edb76d">Elbow</span></nav>':''}
<nav>
${light||glide?'<button id="rate">Play at normal speed</button>':''}
${stage?.button||''}<button id="back">−1</button><button id="next">+1</button>
<input id="seek" type="range" min="${start}" max="${last}" value="${start}" aria-label="Source frame">
<output id="frame">Frame ${start}</output>
${guided?guides.map(([f,name])=>'<button data-frame="'+f+'">'+name+'</button>').join(''):'<button id="middle">Wrist halfway</button><button id="guide">Painted pose</button>'}
</nav>
${seamline||posture?'<nav><label for="mix">Painting over revised take</label><input type="range" min="0" max="100" id="mix" value="0"><output id="opacity" for="mix">0%</output></nav>':''}
${lookout?'<nav aria-label="Gaze detail"><button data-sample="24">Lids closing</button><button data-sample="28">Blink</button><button data-sample="40">Looking down</button><a href="slide/index.html">Full push frame</a><a href="reaching/index.html">Kade’s reaching shoulder</a></nav>':
 clasp?'<nav aria-label="Grip detail"><button data-sample="91">First movement</button><button data-sample="112">Thumb clearance</button><button data-sample="147">Braking</button><a href="slide/index.html">Full push frame</a><a href="reaching/index.html">Reaching shoulder</a></nav>':
 socket?'<nav aria-label="Shoulder detail"><button data-sample="110">Wrist peak</button><button data-sample="119">Elbow halfway</button><button data-sample="131">Shoulder high point</button><button data-sample="147">Braking</button><a href="slide/index.html">Full push frame</a>'+reachingLink+'</nav>':
 effort?'<nav aria-label="Reach detail"><button data-sample="91">Start</button><button data-sample="110">Wrist peak</button><button data-sample="128">Plate clearance</button><button data-sample="147">Braking</button><a href="slide/index.html">Full push frame</a>'+guardLink+'</nav>':
 coat?'<nav aria-label="Clothing detail"><button data-sample="18">Throat seam</button><button data-sample="112">Shoulder turn</button><button data-sample="121">Chest straps</button>'+(mounts?'<button data-sample="128">Closest pass</button>':'')+'<a href="slide/index.html">Full push frame</a>'+guardLink+'</nav>':
 arms?'<nav aria-label="Arm detail"><button data-sample="112">Shoulder turn</button><button data-sample="116">Wrist halfway</button><button data-sample="120">Elbow halfway</button><a href="slide/index.html">Full push frame</a>'+guardLink+'</nav>':
 locks?'<nav aria-label="Hair detail"><button data-sample="30">First turn</button><button data-sample="119">Mid-lean</button><button data-sample="150">Crown detail</button></nav>':
 gaze?'<nav aria-label="Gaze samples"><button data-sample="16">Eyes turn</button><button data-sample="23">Eyes settle</button><button data-sample="119">Mid-lean</button></nav>':
 lean?'<nav aria-label="Lean samples">'+beats.map(([frame,label])=>'<button data-sample="'+frame+'">'+label+'</button>').join('')+'</nav>':seams?'<nav aria-label="Detail samples"><button data-sample="91">Rear buckle</button><button data-sample="120">Shoulder strap</button><button data-sample="136">Painted stripe</button><button data-sample="153">Neck turn</button></nav>':speech?'<nav aria-label="Speech samples"><button data-sample="28">Lip seal</button><button data-sample="84">Jaw open</button><button data-sample="110">Tongue lift</button><button data-sample="149">Before rounding</button></nav>':lids?'<nav aria-label="Expression samples"><button data-sample="18">Kade looks down</button><button data-sample="32">Rook blinks</button><button data-sample="105">Mouth corners</button><button data-sample="155">Last glance</button></nav>':''}
${effort?'<section class="speed" aria-label="Earlier and revised speeds">'+[before,current].map(speeds).join('')+'</section><nav class="legend">0–0.30 m/s <span style="color:#99e3ea">Wrist</span><span style="color:#edb76d">Elbow</span></nav>':
 arc?'<section class="speed" aria-label="Earlier and revised speeds">'+[before,current].map(speeds).join('')+'</section><nav class="legend"><span style="color:#99e3ea">Head speed · 0–80 mm/s</span><span style="color:#edb76d">Turn rate · 0–1 rad/s</span></nav>':''}
${guided?'<figure><figcaption id="label">Painted opening · frame 0</figcaption><img id="painting" src="'+prefix+'Opening.png" alt="Painted guide for the selected pose"></figure><p>Both takes start at quarter speed. Pick a pose above to compare the same frame with its painting. '+tip+'</p>':'<p>Both sides play at quarter speed. Follow the elbow above the brass key. The wrist reaches half its travel at frame 116 on both sides. The elbow reaches halfway at frame 117 on the left and 119 on the right. The next painted pose is frame 132.</p>'}
<script>
const v=document.querySelector('video'),el=id=>document.getElementById(id);
const start=${start},last=${last};
const frame=(seconds=v.currentTime)=>Math.min(last,start+Math.floor(seconds*15+.0001));
function move(f){v.pause();v.currentTime=(Math.max(start,Math.min(f,last))-start+.25)/15}
el('seek').oninput=e=>move(+e.target.value);
if(el('rate'))el('rate').onclick=()=>{
 v.playbackRate=v.playbackRate===1?4:1;
 el('rate').textContent=v.playbackRate===1?'Play at normal speed':'Play at quarter speed';
 v.play();
};
el('back').onclick=()=>move(frame()-1);
el('next').onclick=()=>move(frame()+1);
if(el('middle')){
 el('middle').onclick=()=>move(116);
 el('guide').onclick=()=>move(132);
}
function showGuide(b){
 el('painting').src='${prefix}'+b.textContent+'.png';
 el('label').textContent='Painted '+b.textContent.toLowerCase()+' · frame '+b.dataset.frame;
}
for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>{
 move(+b.dataset.frame);
 showGuide(b);
};
for(const b of document.querySelectorAll('[data-sample]'))b.onclick=()=>move(+b.dataset.sample);
${stage?.script||''}
function display(seconds){
 const f=frame(seconds);
 ${posture?'for(const link of document.querySelectorAll("[data-view]"))link.hash="frame="+f;':''}
 ${seamline||posture?`blend(f);
 if(!el('mix').disabled){
  for(const b of document.querySelectorAll('[data-frame]'))if(+b.dataset.frame===f)showGuide(b);
 }`:''}
 ${marked?'paintMark(f);':socket?'projectJoints(f);':''}
 el('seek').value=f;el('frame').textContent='Frame '+f;
 ${glide||arc||effort?'for(const line of document.querySelectorAll(".cursor"))line.setAttribute("transform","translate("+f+" 0)");':''}
}
if(v.requestVideoFrameCallback){
 // A four-times clock can be several frames ahead of the pixels on screen.
 const update=(_,meta)=>{display(meta?.mediaTime);v.requestVideoFrameCallback(update)};
 v.requestVideoFrameCallback(update);
}else v.ontimeupdate=()=>display();
v.onseeked=()=>display();
</script>
</html>`);
}
