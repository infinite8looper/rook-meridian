'use strict';
// Rook and Kade at the small round table in the university pub, joined by Voss.
// Project each empty room from the painter's eye.
const pubTable=(()=>{
 const {smooth,mix,swell,roles,step,paintings}=windowBooth.acting,table=.780,contact=.9785,W=1672,H=941,shape=W/H;
 const art='art/university-table-empty.webp',painted='art/university-table.webp',wet='art/horizon-capital-rain.webp',skins=['art/pub-rook-2.webp','art/seated-rook-2.webp','art/seated-kade-2.webp'];
 // The table's painted ellipse and the horizon give the lens and its height.
 const eye=[0,1.118,0],fov=.2797,k=Math.tan(fov/2),tilt=-.0436,middle=[-.092,2.59],radius=.42;
 const [right,up,ahead]=lookAt(eye,V.add(eye,[1,tilt,0]),fov).basis;
 // Marks count metres to the right of the picture, up from the floor and away
 // from the painter.
 const side=Math.sign(right[2]),at=(x,y,z)=>[z,y,x*side],bearing=(x,z)=>Math.atan2(z,x*side);
 const ray=(x,y)=>V.add(ahead,V.add(V.mul(right,(2*x/W-1)*k*shape),V.mul(up,(1-2*y/H)*k)));
 const spot=q=>{const d=V.sub(q,eye),n=V.dot(d,ahead);return [clamp(.5+V.dot(d,right)/n/k/shape/2,.001,.999),clamp(.5-V.dot(d,up)/n/k/2,.001,.999)]};
 const upright=(x,y,depth)=>{const d=ray(x,y);return V.add(eye,V.mul(d,depth/d[0]))};
 const onTable=(x,y,lift=0)=>{const d=ray(x,y);return V.add(eye,V.mul(d,(table+lift-eye[1])/d[1]))};
 // Start with the booth seats, then solve for the narrower table. Keep
 // Rook's near elbow outside his coat and both hands clear of the cup.
 const clasp=[{elbow:at(-.48,.84,2.85),wrist:at(-.35,.81,2.72),aim:bearing(1,-1.32),pitch:-.06,roll:-.25},
  {elbow:at(-.55,.85,2.25),wrist:at(-.325,.818,2.53),aim:-3.19,roll:-1.37,swivel:.30,rest:true}];
 // While they are two she leans on the newspaper. Her arms cross once Voss sits.
 const leaning=[{elbow:at(.34,.845,2.93),wrist:at(.07,.82,2.80),aim:bearing(-.26,-.10),pitch:-.06,roll:-.05,swivel:0},
  {elbow:at(-.10,.85,2.74),wrist:at(.13,.82,2.60),aim:bearing(1,-.10),pitch:-.04,roll:.05,rest:true}];
 const crossed=[{elbow:at(.36,.845,3.06),wrist:at(.09,.82,2.93),aim:bearing(-.26,-.10),pitch:-.06,roll:-.05,swivel:0},
  {elbow:at(-.08,.85,2.93),wrist:at(.155,.858,2.87),aim:bearing(1,.12),pitch:-.10,roll:.05}];
 const people={
  rook:{hands:[-.445,2.60],body:[.82,-.62],arms:clasp,turn:.76,upright:.02,sink:.115,smile:0,brow:.30,look:'kade'},
  kade:{hands:[.19,2.88],body:[-.10,-1],arms:leaning,turn:.84,upright:0,sink:.09,smile:0,brow:.35,look:'rook'}
 };
 function seat(role,plan=people){
  const {hands,body,sink}=plan[role],from=windowBooth.seats[role],turn=normAngle(bearing(...body)-from.chest[0]),c=Math.cos(turn),s=Math.sin(turn);
  const pivot=V.mul(V.add(from.arms[0].wrist,from.arms[1].wrist),.5),to=at(hands[0],0,hands[1]);
  const move=(q,drop=0)=>{const x=q[0]-pivot[0],z=q[2]-pivot[2];return [to[0]+x*c+z*s,q[1]-drop,to[2]-x*s+z*c]};
  return {phase:from.phase,support:from.support||0,belt:move(from.belt,sink),chest:[from.chest[0]+turn,from.chest[1]+plan[role].upright,from.chest[2]],neck:from.neck,roll:from.head[2],feet:from.feet.map(q=>move(q)),
   arms:from.arms.map((arm,i)=>({...arm,rest:false,elbow:move(arm.elbow),wrist:move(arm.wrist),aim:arm.aim+turn,...plan[role].arms?.[i]}))};
 }
 const seats={rook:seat('rook'),kade:seat('kade')};
 // Daylight from the window, against the amber the two were painted under.
 const tones={voss:{skin:[.72,.69,.66],hand:[.82,.76,.72],hair:[.95,.9,.85],cloth:[.81,.79,.76]},rook:{skin:[.88,.84,.76],hand:[.80,.86,.84],hair:[.92,.86,.76],cloth:[.72,.62,.56]},kade:{skin:[.86,.75,.65],hand:[.84,.79,.74],hair:[.86,.80,.74],cloth:[.66,.62,.56]}};
 const lit=new Map();
 function model(role){
  const base=role==='voss'?storyCast.get(role):windowBooth.acting.model(role);
  if(!base||lit.get(role)?.base===base)return base&&lit.get(role).copy;
  const {mesh,xyz}=base,albedo=base.albedo.slice(),surfaceAtlas=role==='rook'?skins[0]:mesh.surfaceAtlas,hands=new Set(base.handPoints),{skin,hand=skin,hair,cloth}=tones[role];
  for(let v=0;v<albedo.length;v+=3){
   const [x,y,z]=xyz.subarray(v,v+3),[r,,b]=albedo.subarray(v,v+3);
   // Leather and canvas are darker or greyer than the neck they stand beside.
   const locks=base.finish[v/3]===1,tint=locks?hair:y>1.40&&base.finish[v/3]>1&&base.finish[v/3]<4?skin:hands.has(v)||base.finish[v/3]===2?hand:cloth;
   // Her scalp shows through above the ear. It takes the colour of the roots.
   const roots=role==='kade'&&base.finish[v/3]===2&&y>1.56?Math.max(smooth(y,1.598,1.612)*(1-smooth(z,.036,.050))*smooth(Math.abs(x),.040,.052)*(1-smooth(Math.abs(x),.071,.073)),1-smooth(z,-.034,-.026)):0;
   // Even out the light and dark clumps, so his hair reads as one head of hair.
   if(role==='rook'&&locks)for(let k=0;k<3;k++)albedo[v+k]=mix(albedo[v+k],[.29,.215,.135][k],.55);
   for(let k=0;k<3;k++)albedo[v+k]=mix(Math.min(1,albedo[v+k]*tint[k]),[.10,.070,.052][k],roots);
  }
  const copy={...base,...(role==='voss'?{}:pilotHair.trim(base,role)),albedo,device:undefined,actor:null,mesh:{...mesh,surfaceAtlas,p:new Float32Array(mesh.p.length),n:new Float32Array(mesh.n.length),c:mesh.c.slice(),castRevision:0,study:mesh.study+' in the pub'}};
  lit.set(role,{base,copy});return copy;
 }
 const eyes={rook:at(-.40,1.13,2.62),kade:at(.14,1.15,3.08)};
 // [start, peak, hold, release, amount] in seconds on the recorded take.
 // The listener has a separate track. Keep both pairs of wrists planted.
 const cues={
  changed:{rook:{down:[2.1,2.6,3.2,3.8,.56]},kade:{smile:[2.7,3.4,4,5,.19]}},
  coat:{kade:{smile:[.4,1,2.6,3.4,.34],lift:[3.8,4.3,5,5.6,.2]},rook:{nod:[2.5,2.8,2.9,3.4,.05]}},
  answer:{rook:{smile:[.2,.6,2.7,3.7,.17],nod:[4,4.4,4.6,5,.045]},kade:{down:[4.5,5,6,7,.6]}},
  ash:{kade:{down:[0,.42,2.1,3.1,.7],lift:[3,3.6,5.4,6.1,-.18],nod:[7.6,8.9,9.9,11,.068]},
   rook:{down:[3.8,4.6,5.8,6.7,.68],lift:[7,8,10,11,-.22]}},
  room:{kade:{nod:[.2,.55,.63,1,.055],down:[4.4,4.9,5.6,6.1,.94]},rook:{down:[5.1,5.5,6,6.6,.75]}},
  offer:{kade:{lift:[3.3,4,5.3,6,.16]},rook:{nod:[1.6,2,2.1,2.5,.06]}},
  declineRook:{rook:{down:[.3,.8,2.1,2.9,.67]},kade:{nod:[5.1,5.6,5.9,6.5,.075]}},
  later:{kade:{nod:[.1,.43,.52,1,.06],smile:[2.9,3.4,4,5,.19]}},
  backAtTable:{kade:{smile:[0,.5,1.9,2.6,.26]},rook:{nod:[.7,1,1.2,1.7,.07]}},
  acceptInterview:{rook:{nod:[0,.3,.4,.75,.08],smile:[2.8,3.6,5,5.8,.22]},kade:{smile:[3.6,4.3,5.4,6,.26]}},
  cover:{kade:{lift:[3,3.5,4.4,5,.22],smile:[5.1,5.8,7,8,.32]},rook:{smile:[5.8,6.4,7,8,.23]}}
 };
 // After the tram arrives the camera cuts to the long side of the table.
 // The docket stays flat. Its reverse is a separate inspection in the log.
 const chart='art/university-docket-empty.webp',mapLevel=.831;
 const interview={
  late:{voss:{lift:[0,.3,1,1.6,.27],down:[2,2.8,4.1,5,.6]},rook:{nod:[.6,.9,1,1.3,.06]}},
  pilot:{kade:{nod:[1,1.35,1.5,1.9,.06]},voss:{down:[2.2,3,4.3,5,.72]}},
  empty:{voss:{smile:[1,2.1,4.2,5.2,.26],down:[4,4.8,6,7,.81]},kade:{smile:[4.2,5,6,7,.18]}},
  askPaper:{rook:{down:[0,.45,1.8,2.3,1]},voss:{down:[.7,1.4,3.9,5,1]}},
  paper:{voss:{down:[0,.65,1.4,2.1,.76],nod:[4,4.4,4.7,5,.063]},rook:{down:[2.4,3.2,5.8,6.5,.94]}},
  askPilot:{rook:{lift:[1,1.4,2.5,3,.22]},kade:{down:[1.8,2.4,3,4,.71]}},
  trust:{voss:{down:[1.6,2.5,4.6,5.4,.83],nod:[6,6.4,6.6,7,.07]},rook:{nod:[5.4,5.8,6,6.4,.05]}},
  found:{kade:{lift:[0,.3,1.6,2.2,.22]},rook:{down:[1,1.7,3.8,4.6,.9]}},
  warning:{voss:{down:[2.3,3.1,4,5,.78]},kade:{down:[3,3.7,5,6,.9]}},
  destination:{voss:{down:[0,.6,4.5,5.2,.95]},kade:{down:[.3,1,4,5,.85]},rook:{down:[0,.7,5,6,.93]}},
  museum:{voss:{down:[0,.5,1.7,2.4,1]},kade:{lift:[2.4,2.9,4,5,.3]}},
  leave:{kade:{nod:[1.5,1.9,2,2.3,.065]},voss:{lift:[2,2.6,3,4,.18]}}
 };
 const group={
  rook:{...people.rook,hands:[-.53,2.63],sink:.069,arms:clasp.map(a=>({...a,wrist:V.add(a.wrist,[0,.054,.105]),elbow:V.add(a.elbow,[0,.052,.07])})),look:'voss'},
  kade:{...people.kade,hands:[-.095,3.01],sink:.036,body:[.28,-1],arms:crossed.map((a,i)=>({...a,lift:i?-.001:-.012,wrist:V.add(a.wrist,[.12,.016,.31]),elbow:V.add(a.elbow,[.09,.046,.31])})),look:'voss'},
  voss:{body:[-.36,-1],turn:.52,look:'rook',smile:0,brow:.12,
   arms:[{elbow:at(.57,.93,3.08),wrist:at(.36,.88,2.76),aim:bearing(-.35,-1),pitch:-.065,roll:.04,rest:true},
    {elbow:at(.124,.93,3.07),wrist:at(.058,.88,2.75),aim:bearing(-.18,-1),pitch:-.065,roll:-.04,rest:true}]}
 };
 const bench={rook:seat('rook',group),kade:seat('kade',group),voss:{
  phase:.63,belt:at(.46,.675,3.41),chest:[bearing(...group.voss.body),-.76,.016],neck:[0,0,0],roll:.074,support:0,
  feet:[at(.62,.115,3.18),at(.24,.115,3.27)],arms:group.voss.arms
 }};
 const companyEyes={rook:at(-.4,1.16,2.64),kade:at(-.18,1.18,3.08),voss:at(.32,1.15,3.06)};
 const vessels={
  iron:[[427,640],[435,623],[438,614],[436,600],[475,595],[533,598],[531,621],[543,710],[540,732],[478,735],[434,730]],
  cup:[[542,616],[551,593],[564,591],[564,581],[606,577],[638,581],[640,656],[629,662],[574,662],[564,650],[553,645],[542,632]],
  steel:[[1482,732],[1489,600],[1533,596],[1583,597],[1580,612],[1594,722],[1591,739],[1490,740]]
 };
 function mapTop(){
  const m=blank(chart);
  grid(m,Array.from({length:26},(_,j)=>Array.from({length:65},(_,i)=>onTable(-40+(W+80)*i/64,644+330*j/20,mapLevel-table))));
  // The wrists stay on their marks while the speakers lean. Ground both
  // palms on the parchment, with wider, softer shadows under the sleeves.
  const hands=group.voss.arms.map(arm=>V.add(arm.wrist,[-.082,0,.022]));
  for(let j=0;j<m.p.length;j+=3){
   const x=m.p[j],z=m.p[j+2];
   let shade=1;
   for(const [a,,b] of hands)shade*=1-.49*Math.exp(-((x-a)**2/.012+(z-b)**2/.004));
   shade*=1-.27*Math.exp(-((x-2.49)**2/.033+(z-.46)**2/.051));
   m.c[j]=m.c[j+1]=m.c[j+2]=shade;m.e[j/3]=shade-1;
  }
  return m;
 }
 function reactions(view){
  const cue=(view.company?interview:cues)[view.key],play={};
  for(const role of Object.keys(view.company?group:people)){
   const value=name=>swell(cue?.[role]?.[name]?[cue[role][name]]:[],view.lineAge);
   const look=role==='voss'&&view.speaker==='Kade'?'kade':view.key==='leave'&&role==='kade'?'rook':(view.company?group:people)[role].look;
   play[role]={target:(view.company?companyEyes:eyes)[look],down:value('down'),nod:value('nod'),lift:value('lift'),smile:value('smile')};
  }
  return view.from&&view.turnAge<.6?mix(view.from,play,smooth(view.turnAge,0,.6)):play;
 }
 function actor(role,view){
  const plan=(view.company?group:people)[role],{smile,brow,turn}=plan;
  const cue=view.play[role];
  const targets=view.company?companyEyes:eyes,s=(view.company?bench:seats)[role],fitted=model(role),t=view.clock,breath=Math.sin(t*1.47+s.phase*9);
  const d=V.sub(cue.target,targets[role]),toward=Math.atan2(d[0],d[2]),yaw=s.chest[0]+clamp(normAngle(toward-s.chest[0]),-1.35,1.35)*turn;
  const talking=(view.speaker==='Voss'?'voss':roles[view.speaker])===role,mouth=talking?windowBooth.acting.speech(view):null;
  const arms=s.arms.map(arm=>({...arm,seat:view.company?0:s.support}));if(role!=='voss')arms[1].contactPad=fitted.bones[1].w;
  const a={role,fitted,feet:s.feet,pos:[s.belt[0],(view.company?mapLevel:table)-contact+s.support,s.belt[2]],yaw:s.chest[0],restHands:true,bareHands:.86,grips:()=>[0,0,0],press:0,phase:s.phase,
   marks:{belt:s.belt.slice(),chest:V.add(s.chest,[0,.0045*breath,0]),neck:s.neck,head:[yaw,(view.company?(role==='voss'?-.23:-.15):-.05)+.008*breath-.16*cue.down-cue.nod,s.roll*.5],arms},
   look:V.mix(cue.target,at(-.06,.8,2.64),cue.down),brow:brow+cue.lift,smile:smile+cue.smile,jaw:0,closed:role==='kade'?(view.company?.14:.34):.06};
  if(mouth){
   a.speech=mouth;a.jaw=mouth.jaw;
  }
  a.pad=arms[1].wrist;
  return a;
 }
 const blank=(from=art)=>({p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:from});
 const put=(m,q)=>{m.p.push(...q);m.n.push(-1,0,0);m.c.push(1,1,1);m.e.push(0);m.uv.push(...spot(q))};
 const grid=(m,rows)=>{for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<rows[j].length;i++)for(const [a,b] of [[j,i],[j+1,i+1],[j,i+1],[j,i],[j+1,i],[j+1,i+1]])put(m,rows[a][b])};
 function room(surface=art){
  const m=blank(surface),nx=40,ny=24;
  grid(m,Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>upright(-40+(W+80)*i/nx,-30+(H+60)*j/ny,8))));
  return m;
 }
 const rim=(a,r=radius,y=table)=>at(middle[0]+r*Math.cos(a),y,middle[1]+r*Math.sin(a));
 function top(){
  const m=blank(),n=72,angles=Array.from({length:n+1},(_,i)=>-2*Math.PI*i/n);
  grid(m,Array.from({length:13},(_,j)=>angles.map(a=>rim(a,radius*j/12))));
  grid(m,[0,.5,1].map(t=>angles.map(a=>rim(a,radius,table-.036*t))));
  return m;
 }
 // The mug and the folded paper are cut from the first painting.
 const mug=[[629,634],[650,627],[700,625],[732,632],[731,742],[712,750],[655,751],[632,744],[631,724],[612,718],[596,700],[593,672],[602,652],[629,645]];
 const paper=[[789,751],[1036,707],[1190,748],[1186,757],[962,789],[790,762]];
 function cutout(outline,place,surface=painted){
  const m=blank(surface);
  for(const i of triangles(outline))put(m,place(...outline[i]));
  return m;
 }
 // Ear clipping is enough for outlines this short.
 function triangles(q){
  const left=q.map((_,i)=>i),out=[],area=(a,b,c)=>(q[b][0]-q[a][0])*(q[c][1]-q[a][1])-(q[b][1]-q[a][1])*(q[c][0]-q[a][0]);
  while(left.length>2){
   const i=left.findIndex((b,i)=>{const a=left[(i+left.length-1)%left.length],c=left[(i+1)%left.length];return area(a,b,c)>0&&!left.some(p=>p!==a&&p!==b&&p!==c&&area(a,b,p)>=0&&area(b,c,p)>=0&&area(c,a,p)>=0)});
   if(i<0)throw Error('The outline crosses itself');
   const a=left[(i+left.length-1)%left.length],c=left[(i+1)%left.length];out.push(a,c,left[i]);left.splice(i,1);
  }
  return out;
 }
 const things={mug:()=>cutout(mug,(x,y)=>upright(x,y,onTable(680,748)[0])),paper:()=>cutout(paper,(x,y)=>onTable(x,y,.004))};
 function party(view){
  view.play=reactions(view);
  const wide=renderer.canvas?.clientWidth/Math.max(1,renderer.canvas?.clientHeight)||shape;
  // Stay on Kade for the bicycle, then cut back on the change of subject.
  const close=view.key==='ash'&&view.lineAge>=6.78;
  // Keep Kade and Voss together for his introduction. The map needs
  // headroom above the dialogue on a short, wide phone.
  const intro=view.key==='pilot'&&wide<1.3,phone=view.company&&wide>1.45&&renderer.canvas?.clientHeight<=520;
  const zoom=intro?clamp(.84/wide,.985,1.14):phone?.985:(close?.58:.985)*Math.min(1,shape/wide);
  const focus={Voss:.70,Kade:.38,'Elias Rook':.26};
  const center=intro?.553:view.company?(wide<1.3?focus[view.speaker]:.5):close?.536:wide<1.3?(roles[view.speaker]==='rook'?.29:.536):.5;
  const aim=V.add(eye,ray(W*center,H*(intro?.548:phone?.53:.5-(close?.30:.4)*(1-zoom))));
  return {cast:Object.keys(view.company?group:people).map(role=>actor(role,view)),camera:Object.assign(lookAt(eye,aim,2*Math.atan(k*zoom)),{enclosedWorkroom:true,closeupDetail:true,surfacePan:.86,surfaceTilt:.42,
   workLamps:[[...at(.55,1.75,1.75),.72],[...at(1.1,1.95,3.7),.80],[...at(-.35,1.55,1.35),.34]]})};
 }
 // The talking is painted, one picture to a feeling. Lines with no picture of
 // their own, such as the docket in his hands, play at the live table.
 const near=[[.98,.5,.2],[.91,.5,.08]],back=[[.91,.5,.08],[.97,.5,.2]],wide=[[1,.5,.5],[.95,.5,.4]];
 const docket=['art/voss-docket',0,wide];
 const canvases=paintings('pub',{
  changed:[['art/university-table',0,wide]],coat:[['kade-dry',0,near]],answer:[['rook-gentle',0,near]],ash:[['kade-tired',0,near]],room:[['kade-plans',0,near]],
  backAtTable:[['kade-dry',0,near]],offer:[['kade-plans',0,back],['kade-dry',3.2,near]],declineRook:[['rook-gentle',0,back]],later:[['kade-dry',0,back]],acceptInterview:[['rook-gentle',0,near]],cover:[['kade-plans',0,near],['kade-dry',4.5,near]],
  late:[['voss-loyal',0,wide]],pilot:[['kade-polite',0,near]],empty:[['voss-dry',0,near]],askPaper:[['rook-curious',0,near]],paper:[['voss-uneasy',0,near]],
  askPilot:[['rook-curious',0,near]],trust:[['voss-loyal',0,near]],found:[['kade-alarmed',0,near]],warning:[['voss-uneasy',0,near]],
  destination:[docket],museum:[['voss-loyal',0,back]],leave:[['kade-alarmed',0,near]]
 },'key');
 function render(view,dt){
  step(view,dt);
  const picture=canvases.plate(view);if(picture)return canvases.render(picture,view);
  if(!ready(view))return renderer.storyFrame(view.company?'art/voss-docket.webp':painted);
  const stage=party(view),r=renderer,draw=(name,make)=>r.mesh('Pub '+name,make,[0,0,0],1,V.basis(),30);
  r.fog=null;r.spaceDust=null;
  r.begin(stage.camera,wet,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,view.clock);
  roomShader.around(r,'hearth',()=>{
   if(view.company){draw('interview',()=>room(chart));draw('map',mapTop);
    for(const [name,outline] of Object.entries(vessels))draw(name,()=>cutout(outline,(x,y)=>upright(x,y,name==='cup'?2.78:2.36),chart));
   }
   else{draw('room',room);draw('table',top);for(const name in things)draw(name,things[name])}
   for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
  });
  r.finish(true);
 }
 function open(speaker,line,previous){
  const key=Object.keys({...cues,...interview}).find(k=>quillTalk[k][1]===line);
  const company=Object.hasOwn(interview,key);
  return {scene:pubTable,company,key,speaker,line,lineAge:0,turnAge:0,clock:previous?.clock??0,from:previous?.company===company?previous.play:null};
 }
 function preload(){canvases.preload();roomShader.prepare(renderer,'hearth');hearthSeated.preload();storyCast.preload('voss');Art.cache(chart);for(const name of [art,painted,wet,...skins])Art.cache(name)}
 const ready=view=>(!view?.company||storyCast.ready('voss')&&!!Art.image(chart))&&hearthSeated.ready()&&[art,painted,...skins].every(name=>Art.image(name));
 return {open,party,render,plate:canvases.plate,pictures:canvases.art,preload,ready,seats,eyes,people,art};
})();
