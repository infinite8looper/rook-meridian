import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Ingrid signs the Juniper launch call and log while the original recording still plays and resumes',()=>{
 const {run,updateFlightHud}=game();
 run(`mode='flight';updateFlightConsole=()=>{};
  const [performer,reply]=krellTalk.sail,voice=VoiceBank.key(reply,performer);
  const order={calls:['sail'],heard:[]},plays=[];
  AudioDeck.speak=(line,actor,time)=>plays.push([VoiceBank.key(line,actor),time]);
  AudioDeck.isSpeaking=()=>true;AudioDeck.recordedTime=key=>key===voice?2.25:null;
  radio=null;playFlightOrders(order,krellTalk);rememberFlightOrderRecording();
  radio=null;playFlightOrders(order,krellTalk);`);
 updateFlightHud();
 assert.match(run("$('#comms').innerHTML"),/COMMS \/ Ingrid · Relay operator.*Juniper Hollow calling/);
 assert.ok(run("VoiceBank.clips[voice]&&plays[0][0]===voice&&plays[1][0]===voice&&plays[1][1]===2.25"));
 run("openPage('recorder')");
 assert.match(run('ui.innerHTML'),/Ingrid · Relay operator.*Juniper Hollow calling/);
 run("doAction('playcomm:'+(p.transmissions.length-1))");
 assert.ok(run('plays.length===3&&plays[2][0]===voice'));
 run("mode='flight';radio={time:4,speaker:'Bartender',line:'Welcome to the bar.'}");
 updateFlightHud();
 assert.match(run("$('#comms').innerHTML"),/COMMS \/ Bartender/);
});

test('Concord officers never sign as Krell’s Shear pilots on the radio or in the recorder',()=>{
 const {run,updateFlightHud}=game();
 run(`mode='flight';updateFlightConsole=()=>{};radio=null`);
 for(const [call,name] of [['witnessRadio.order','Red One'],['escapeRadio.arrest','Hearth control'],
  ['wayfarerTalk.pursuitOrder','Red One'],['krellTalk.shearCall','Shear One']]){
  run(`radio=null;say(${call}[1],${call}[0],2)`);updateFlightHud();
  assert.match(run("$('#comms').innerHTML"),new RegExp('COMMS / '+name));
  assert.ok(run(`!!VoiceBank.clips[VoiceBank.key(${call}[1],${call}[0])]`));
  run("openPage('recorder')");
  assert.ok(run('ui.innerHTML').includes('<h3>'+name+'</h3>'));
  run("mode='flight'");
 }
});

test('the projected radio keeps the pilot’s reading position until the next line',()=>{
 const {run,updateFlightHud}=game();
 run(`mode='flight';updateFlightConsole=()=>{};
   const pane=$('#comms');let writes=0,shown='';
   Object.defineProperty(pane,'innerHTML',{get:()=>shown,set:value=>{writes++;shown=value}});
   radio={time:5,speaker:'Kade',line:'I took the first transport out.'};`);
 updateFlightHud();
 assert.match(run('shown'),/Kade.*first transport/);
 run('pane.scrollTop=37;radio.time=4');
 updateFlightHud();
 assert.ok(run('writes===1&&pane.scrollTop===37'));
 run("radio.line='Look for the <signal>.'");
 updateFlightHud();
 assert.ok(run("writes===2&&pane.scrollTop===0&&shown.includes('&lt;signal&gt;')"));
});

test('lateral handles bracket the drift meter and read velocity along the banked pilot axis',()=>{
 const {run}=game();
 run(`flight.direction=V.basis(.4,.7,1.3);
 flight.vel=V.add(V.mul(flight.direction[0],-51),V.mul(flight.direction[2],328));`);
 const html=run("consoleMarkup('Helm')");
 assert.match(html,/flighthold:KeyA.*lateral-display.*flighthold:KeyD/);
 assert.equal(html.match(/flighthold:Key[AD]/g).length,2);
 assert.equal(run('lateralReading(null).value'),'← 51 M/S');
 run('flight.vel=V.mul(flight.direction[0],17)');
 assert.equal(run('lateralReading(null).value'),'→ 17 M/S');
});

test('the short windshield can carry a full echo above the sight with the lower glass blocked',()=>{
 const {run}=game();
 const slot=run(`echoCaptionSlot(667,375,102,(x,y,half,tall)=>
  y+tall<75&&x-half>12&&x+half<655,[{x:333,y:26,half:40}])`);
 assert.ok(slot&&slot.y<66&&Math.abs(slot.x-333)>142);
});

test('Backspace closes each open panel and reopens both from folded flight',()=>{
 const {run}=game();
 run("const berth=world.find(e=>e.kind==='station');focusId=berth.id;maneuver('goto',berth);flight.showSchematic=true;flight.weaponPanel=true");
 const state=()=>run('foldedFlightPanels()'),key=()=>run("keyFlight('Backspace',{})");
 assert.equal(state(),0);
 for(const side of ['target','status']){
  run("doAction('hudpanel:"+side+"')");
  assert.equal(state(),side==='target'?1:2);
  assert.match(run("consoleMarkup('Ship')"),new RegExp('Expand '+(side==='target'?'target':'weapons')+' panel'));
  key();assert.equal(state(),3);
  assert.ok(run("flight.auto===berth.id&&flight.autoMode==='goto'&&target()===berth&&flight.weaponPanel&&flight.showSchematic"));
  key();assert.equal(state(),0);
 }
 run("flight.consolePage='Ship'");key();
 assert.ok(run("flight.consolePage===null&&target()===berth&&foldedFlightPanels()===3"));
});

test('folded targeting and both supplies still dispatch to real flight controls',()=>{
 const {run}=game();
 run("doAction('hudpanel:target');doAction('hudpanel:status');p.bats=p.bots=3;p.shield=20;p.hull=45");
 run("doAction('flightcmd:KeyF');doAction('flightcmd:KeyG')");
 assert.ok(run('p.bats===1&&p.bots===1&&p.shield>20&&p.hull>45'));
 run("const pod=add('salvage','Drifting alloy',V.add(flight.pos,[0,0,25]),{good:'Water',amount:1,r:3,scale:2});focusId=pod.id");
 assert.match(run('compactTargetTools(pod)'),/data-action="tractortarget"/);
 run("doAction('tractortarget')");
 assert.ok(run('!!pod.tractor&&foldedFlightPanels()===3'));
});

test('a pilot keeps its independent panel switches on cold Continue and portable restore',async()=>{
 const first=game();
 first.run("doAction('hudpanel:status')");
 const bytes=first.storage.get('sirius.pilot.3.free');
 assert.equal(JSON.parse(bytes).foldedPanels,2);
 const second=game({storage:first.storage,startFree:false});
 second.run("startPilot('free')");
 assert.ok(second.run("mode==='flight'&&foldedFlightPanels()===2"));
 const fresh=game({startFree:false});
 const portable=JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(bytes)});
 await fresh.run(`let importPicker;document.createElement=()=>importPicker={click(){},files:[{size:100,text:async()=>${JSON.stringify(portable)}}]};restorePilot();importPicker.onchange()`);
 fresh.run("startPilot('free')");
 assert.ok(fresh.run("mode==='flight'&&foldedFlightPanels()===2"));
 const legacy=JSON.parse(bytes);delete legacy.foldedPanels;
 fresh.storage.set('sirius.pilot.3.free',JSON.stringify(legacy));
 fresh.run("startPilot('free')");
 assert.equal(fresh.run('foldedFlightPanels()'),0);
});

test('cockpit numerals keep a registered, solid edge against bright planets even on dashed pitch marks',()=>{
 const {run}=game();
 run(`flight.view='cockpit';flight.pitch=0;
 const glyphs=[],styles=[];let dashed=false;
 const ink=new Proxy({
  save(){styles.push(dashed)},restore(){dashed=styles.pop()},
  setLineDash(pattern){dashed=!!pattern.length},
  strokeText(...args){glyphs.push({edge:true,dashed,args})},
  fillText(...args){glyphs.push({edge:false,dashed,args})}
 },{get:(obj,k)=>obj[k]??(()=>{})});
 drawFlightInstruments(1440,900,ink);drawPitchLadder(1440,900,ink,[]);`);
 const glyphs=JSON.parse(run('JSON.stringify(glyphs)'));
 assert.ok(glyphs.some(g=>g.args[0].startsWith('SPD ')));
 assert.ok(glyphs.some(g=>g.args[0]==='-10'&&!g.edge&&g.dashed));
 for(let i=0;i<glyphs.length;i+=2){
  const edge=glyphs[i],letter=glyphs[i+1];
  assert.ok(edge.edge&&!edge.dashed&&!letter.edge);
  assert.deepEqual(edge.args,letter.args);
 }
});

test('the rolling pitch scale clears the Cedar range on one side without relocating ink',()=>{
 const {run}=game();
 run(`flight.view='cockpit';flight.pitch=0;flight.roll=0;flight.controlBank=0;
 const ticks=(box,w=1440)=>{
  const rows=[];
  const ink=new Proxy({fillText(name,x){if(name==='-10')rows.push([Math.sign(x),this.globalAlpha])}},
   {get:(obj,k)=>obj[k]??(()=>{})});
  drawPitchLadder(w,900,ink,[box]);
  return rows;
 };
 const range={x:613,y:496,half:88,clearance:22};
 const normal=ticks({x:0,y:0,half:1}),clear=ticks(range);
 const partial=ticks({...range,y:474});`);
 assert.ok(run('normal.length===2&&clear.length===1&&clear[0][0]===1&&clear[0][1]===normal[1][1]'));
 assert.ok(run('partial.length===2&&partial[0][1]>0&&partial[0][1]<normal[0][1]'));
 assert.ok(run('range.x===613&&range.y===496&&ticks(range,390).length===0'));
 run('flight.roll=Math.PI/2+.1;flight.controlBank=.2');
 assert.ok(run('ticks(range).length===1&&ticks(range)[0][0]===-1'));
 run('flight.view="chase"');
 assert.ok(run('ticks(range).length===0'));
});

test('a side pillar moves the caption only as far as the glass above its bracket',()=>{
 const {run}=game();
 run('const pane=(x,y,r,h)=>x-r>=1240&&x+r<=1380&&y-h>=80');
 assert.equal(run('glassCaptionX(pane,1260,200,45)'),1287);
 assert.equal(run('glassCaptionX(pane,1360,200,45)'),1333);
 assert.equal(run('glassCaptionX(pane,1234,200,45)'),1285);
 assert.equal(run('glassCaptionX(pane,1300,200,45)'),1300);
 assert.equal(run('glassCaptionX(pane,1200,200,45)'),1200);
 assert.equal(run('glassCaptionX(null,1260,200,45)'),1260);
});

test('the sill hands clipped names to the shell and bearing captions clear printed names',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const printed=new Set(),occupied=[],pane=(x,y,r,h)=>y+h<530;
  const row=(id,y)=>({id,name:'Escort '+id,d:id,x:180,y,color:'#ffc481',formation:'relief'});
  const text=[],write=(name,x,y)=>text.push([name,x,y]);
  drawDesignatedFlightLabels([row(1,450),row(2,530)],occupied,write,pane,printed);
  drawEdgeContactLabels([row(3,450)],800,write,pane,occupied,printed);
  return JSON.stringify([[...printed],text])
 })()`);
 const [ids,labels]=JSON.parse(result);
 assert.deepEqual(ids,[1,3]);
 assert.ok(Math.abs(labels[0][2]-labels[1][2])>=14||Math.abs(labels[0][1]-labels[1][1])>62);
});

test('captions clear the gunsight without moving the bracket or printing through the sill',()=>{
 const {run}=game();
 run(`const sight=[{x:720,y:454,half:18,clearance:25}],pane=(x,y,r,h)=>y+h<530;
  const name=flightCaptionSlot(pane,sight,719,447,75,-1);
  const range=flightCaptionSlot(pane,sight,719,470,36,1);`);
 assert.ok(run('name.x===719&&name.y<=429&&range.x===719&&range.y>=479'));
 assert.equal(run('flightCaptionSlot(pane,sight,720,585,45,-1)'),undefined);
});

test('a contact below the windscreen leaves room for its bearing arrow when the name moves up',()=>{
 const {run}=game();
 run(`let result;drawEdgeContactLabels([{name:'Rim listening post',x:850,arrowY:510,y:528,priority:3}],
  1440,(_,x,y)=>result={x,y},(x,y,w,h)=>y+h<530)`);
 assert.ok(run("result.y+4<530&&(Math.abs(result.y-4-510)>=14||Math.abs(result.x-850)>67)"));
});

test('a narrow side pane keeps the displaced passage caption on the side of the bearing',()=>{
 const {run}=game();
 run(`const pane=(x,y,w,h)=>y-h>100&&y+h<500&&(
  x-w>305&&x+w<1135||x-w>1250&&x+w<1350||x-w>90&&x+w<190);
 function bearing(side){
  const rows=[];
  drawEdgeContactLabels([{id:7,x:720+side*580,arrowY:450,y:470,name:'Silent Arch jump hole',
   priority:3,detail:'AFT  15.5 km'}],1440,(s,x,y)=>rows.push([s,x,y]),pane,[],new Set(),900);
  return rows;
 }`);
 for(const side of [-1,1]){
  const rows=JSON.parse(run('JSON.stringify(bearing('+side+'))'));
  assert.equal(rows.length,2);
  assert.ok(rows.every(([,x,y])=>(x-720)*side>300&&Math.abs(450-y)<45));
  assert.equal(rows[1][0],(side<0?'←':'→')+'  AFT  15.5 km');
 }
});

test('a passing hull can extend onto the pane from behind a post without losing the selected bearing',()=>{
 const {run}=game();
 run(`const rows=[],printed=new Set(),freighter={x:1190,y:413,half:100,clearance:32};
 drawEdgeContactLabels([{id:7,x:1290,arrowY:450,y:470,name:'Silent Arch jump hole',
  priority:3,detail:'AFT  15.5 km'}],1440,(s,x,y)=>rows.push([s,x,y]),
  (x,y,w,h)=>y-h>108&&y+h<500&&x-w>270&&x+w<1190,[],printed,900,null,[freighter]);`);
 assert.ok(run('printed.has(7)&&rows.length===2'));
 assert.ok(run('rows.every(([,x,y])=>x>720&&(Math.abs(y-freighter.y)>freighter.clearance||Math.abs(x-freighter.x)>180))'));
});

test('portrait heading and the copied bearing fit above the forward sight',()=>{
 const {run}=game();
 run(`flight.view='cockpit';flight.yaw=0;copiedChannelCourse=()=>91*Math.PI/180;
 const words=[],ink=new Proxy({fillText(...args){words.push(args)}},{get:(obj,k)=>obj[k]??(()=>{})});
 drawFlightInstruments(390,844,ink);`);
 assert.ok(run("words.some(([s,x])=>s==='000°'&&x===195)&&words.some(([s,x])=>s==='ONDA 091°'&&x>260&&x<350)"));
 assert.ok(run('words.every(([,x,y])=>x>18&&x<372&&y<210)'));
});

test('a lock over the console keeps its name and bearing together on glass',()=>{
 const {run}=game();
 run(`const pane=(x,y,w,h)=>x-w>190&&x+w<610&&y-h>90&&y+h<320;
 const sights=[{x:400,y:300,half:18,clearance:25}],seen=new Set(),rows=[];
 function cue(x,y){
  const label=(s,u,v)=>rows.push([s,u,v]);
  drawEdgeContactLabels([{id:7,x,y:Math.min(y-57,300),arrowY:y,name:'Sable Anchor Station',
   priority:3,onPanel:true,detail:'2.7 km'}],800,label,pane,sights.slice(),seen,600);
 }
 cue(400,520);cue(90,215);cue(710,215);`);
 assert.ok(run("seen.has(7)&&rows.length===6&&rows.every(([,x,y])=>pane(x,y-4,70,8))"));
 assert.ok(run("rows[0][0]==='Sable Anchor Station'&&rows[1][0]==='↓  2.7 km'&&rows[0][1]===rows[1][1]"));
 assert.ok(run("rows[3][0].startsWith('←')&&rows[5][0].startsWith('→')"));
});

test('a displaced lock points back at the true bearing even when its caption is clamped at the screen edge',()=>{
 const {run}=game();
 run(`const words=[];
  drawEdgeContactLabels([{id:7,x:21,y:170,arrowY:186,name:'Passage through the gas',
   priority:3,onPanel:true,detail:'8.1 km'}],800,s=>words.push(s),()=>true,[],new Set(),600)`);
 assert.equal(run('words[1]'),'←  8.1 km');
});

test('an unselected waypoint drops its caption when all four rows are occupied',()=>{
 const {run}=game();
 run('const fullRows=[0,1,2,3].map(i=>({x:400,y:300-15*i,half:80}));');
 assert.equal(run('flightCaptionSlot(null,fullRows,410,300,65,-1,false)'),undefined);
 assert.equal(run('fullRows.length'),4);
 assert.ok(run('flightCaptionSlot(null,fullRows,410,300,65,-1,true)'));
});

test('bearing arrows clear the moving heading tape without changing direction',()=>{
 const {run}=game();
 run(`flight.view='cockpit';
 const clearTape=(w,h,lean,margin)=>{
  flight.consoleLean=lean;
  const occupied=[];drawFlightInstruments(w,h,pen,occupied);
  const pane=(x,y,a,b)=>y-b>=margin;
  const dx=lean?-.63:.1,dy=-Math.sqrt(1-dx*dx);
  const p=edgeBearing(w,h,dx,dy,pane,true,occupied);
  const offset=V.sub([p.x,p.y,0],[w/2,h/2,0]);
  return V.dot(V.unit(offset),[dx,dy,0])>.99999&&pane(p.x,p.y,11,11)&&
   !occupied.some(q=>Math.abs(q.x-p.x)<11+q.half&&Math.abs(q.y-p.y)<23);
 };`);
 assert.ok(run('clearTape(1440,900,0,48)'));
 assert.ok(run('clearTape(1440,900,0,125)'));
 assert.ok(run('clearTape(1440,900,1,48)'));
 assert.ok(run('clearTape(390,844,0,50)'));
});

test('pursuit cues on a shallow landscape canopy leave the selected route and range clear',()=>{
 const {run}=game();
 run(`const pane=(x,y,a,b)=>y+b<=228,locked=[{x:422,y:199,half:48,clearance:28}];
 const cue=dx=>edgeBearing(844,390,dx,Math.sqrt(1-dx*dx),pane,false,locked);`);
 for(const dx of [-.15,.15]){
  const {x,y}=run('cue('+dx+')');
  assert.ok((x-422)*Math.sign(dx)>=59&&y>=195&&y+11<=228);
 }
 assert.equal(run('edgeBearing(844,390,0,1,pane,false).x'),422);
 assert.ok(run('const low=edgeBearing(844,390,0,1,(x,y,a,b)=>y+b<=218,false,locked);low.x>=481&&low.y<=207'));
 assert.ok(run(`const pack=[];
  for(let i=0;i<4;i++){
   const {x,y}=edgeBearing(844,390,.05,.99875,pane,false,locked,pack);
   pack.push({x,arrowY:y});
  }
  pack.every((p,i)=>p.x>480&&(!i||p.x>=pack[i-1].x+16))`));
});

test('the navigation rim stays at the fix and combines its readings above low glass',()=>{
 const {run}=game();
 run(`const pane=(x,y,a,b)=>y+b<=450;
 const flightFit=routeLockFit(1360,765,680,382,pane);
 const phone=routeLockFit(844,390,422,195,pane);
 const nearSill=routeLockFit(1360,765,680,420,pane);
 const positions=[],radii=[];
 const ctx=new Proxy({translate:(x,y)=>positions.push([x,y]),arc:(x,y,r)=>radii.push(r)},{
  get:(o,k)=>o[k]??(()=>{})
 });
 drawRouteLock(ctx,714,340,flightFit.rx,flightFit.ry,'#c99aff');
 drawSight(ctx,680,382,'#8fe0bd',false,1,0);`);
 assert.ok(run('phone.combined&&nearSill.combined&&!flightFit.combined'));
 assert.ok(run('phone.ry<20&&flightFit.bottom>382+flightFit.ry+14'));
 assert.ok(run('positions[0].join()==="714,340"&&positions[1].join()==="680,382"'));
 assert.ok(run('radii.filter(r=>r===31).length===4&&radii.at(-1)===9'));
});

test('the sight comes into focus without shifting aim or animating in reduced motion',()=>{
 const {run}=game();
 run(`const arcs=[],positions=[];
 const g={save(){},restore(){},translate(...xy){positions.push(xy)},beginPath(){},moveTo(){},lineTo(){},stroke(){},
  arc(x,y,r){arcs.push(r)},globalAlpha:1};
 drawSight(g,72,63,'white',false,.6);
 drawSight(g,72,63,'white',false,1);
 globalThis.matchMedia=()=>({matches:true});
 drawSight(g,72,63,'white',false,.6)`);
 assert.ok(run('arcs.length===7&&arcs[0]===9&&arcs[5]===9&&arcs[6]===9'));
 assert.ok(run('arcs.slice(1,5).every(r=>r>11&&r<19)&&positions.length===3&&positions.every(([x,y])=>x===72&&y===63)'));
});

test('the selected bearing reserves its outlined chevron and larger two-line caption on wide glass',()=>{
 const {run}=game();
 run(`const pane=(x,y,w,h)=>x-w>240&&x+w<1200&&y-h>100&&y+h<506;
 const marker=edgeBearing(1440,900,.9,.44,pane,true);
 const rows=[];drawEdgeContactLabels([{id:7,x:marker.x,arrowY:marker.y,y:marker.y+20,
  name:'Sable Anchor Station',detail:'AFT  432 m',priority:3}],1440,
  (s,x,y,color,size)=>rows.push([s,x,y,size]),pane,[],new Set(),900);`);
 assert.ok(run('pane(marker.x,marker.y,16,16)'));
 assert.ok(run('rows.length===2&&rows[0][3]===14&&rows[1][3]===13'));
 assert.ok(run('rows.every(([s,x,y,size])=>Math.abs(y-4-marker.y)>=24||Math.abs(marker.x-x)>s.length*size*.30+16)'));
 assert.ok(run('rows.every(([s,x,y,size])=>pane(x,y-4,s.length*size*.30,8))'));
});

test('the selected rear contact gets a range and a bearing clear of the aiming reticle even with a narrow side window',()=>{
 const {run}=game();
 run(`const pane=(x,y,w,h)=>x-w>258&&x+w<970&&y-h>110&&y+h<390;
 const cue=edgeBearing(1280,720,-.08,.997,pane,true);
 const printed=new Set(),text=[];
 drawEdgeContactLabels([{id:7,x:cue.x,arrowY:cue.y,y:cue.y+20,name:'Sable Anchor Station',detail:'AFT  432 m',priority:3}],
  1280,(s,x,y)=>text.push([s,x,y]),pane,[{x:640,y:360,half:18,clearance:25}],printed,720);`);
 assert.ok(run('Math.hypot(cue.x-640,cue.y-360)>100&&pane(cue.x,cue.y,10,10)'));
 assert.ok(run("printed.has(7)&&text[0][0]==='Sable Anchor Station'&&text[1][0]==='AFT  432 m'&&text.every(([,x,y])=>pane(x,y-4,70,8))"));
});

test('the exposure warning avoids the selected hull, sight and solid cockpit frame',()=>{
 const {run}=game();
 run(`const pane=(x,y,r,h)=>x-r>115&&x+r<885&&y-h>100&&y+h<400;
  const sight=[{x:500,y:300,half:18,clearance:25}];
  const place=(lock,visible=pane)=>cautionSlot(1000,[500,300],70,visible,sight,lock);
  const left=place(null),lock={x:left[0],y:left[1],radius:42},right=place(lock);
  const narrow=place(null,(x,y,r,h)=>pane(x,y,r,h)&&x-r>400&&x+r<600);`);
 assert.ok(run('left[0]<400&&right[0]>600&&left[1]===right[1]'));
 assert.ok(run('narrow[0]===500&&Math.abs(narrow[1]-300)>25'));
 assert.ok(run('place(lock,()=>false).join()==="500,300"'));
});

test('a banked coast shows transverse drift separately from signed axial speed and yields to powered flight',()=>{
 const {run}=game();
 run(`const axes=flight.direction=V.basis(.4,.9,1.2);
  flight.engineKill=true;
  flight.vel=V.add(V.mul(axes[0],-115),V.mul(axes[2],-16.5));
  const marks=[],glass=new Proxy({fillText:text=>marks.push(text)},{get:(o,k)=>o[k]??(()=>{})});
  drawFlightInstruments(1440,900,glass);`);
 assert.equal(run("pilotSpeedReading()"),-16);
 assert.equal(run('pilotDriftReading()'),'← 115 m/s');
 assert.ok(run("marks.includes('AXIAL -16 m/s')&&marks.includes('DRIFT ← 115 m/s')"));
 run("flight.vel=V.add(V.mul(axes[0],30),V.mul(axes[1],30))");
 assert.equal(run('pilotSpeedReading()'),0);
 assert.match(run('flightDriveStatus()'),/ENGINE KILL · ↗ 42 m\/s/);
 run('flight.vel=V.mul(axes[1],-62)');
 assert.equal(run('pilotDriftReading()'),'↓ 62 m/s');
 run('flight.boost=true');assert.equal(run('pilotDriftReading()'),'');
 run('flight.boost=false;adjustPilotThrottle(.75);marks.length=0;drawFlightInstruments(1440,900,glass)');
 assert.ok(run("!pilotDriftReading()&&marks.includes('THR 75%')&&!flightDriveStatus().includes('↓')"));
});

test('the sight distinguishes a recent burst, power cutoff and recovery',()=>{
 const {run}=game();
 run('const craft={energy:1.15}');
 assert.equal(run('gunChargeReadout(craft,0)'),null);
 assert.equal(run('craft.gunShotAt=1;gunChargeReadout(craft,1).text'),'GUNS AUX 1%');
 assert.equal(run("prefs.difficulty='Ace';gunChargeReadout(craft,1).text"),'GUNS 1%');
 assert.equal(run("prefs.difficulty='Pilot';craft.energy=10;gunChargeReadout(craft,1).text"),'GUNS 10%');
 assert.equal(run('craft.gunLimitedAt=1.1;gunChargeReadout(craft,1.2).text'),'RELEASE TO CHARGE');
 assert.equal(run('craft.energy=22.6;gunChargeReadout(craft,1.9).text'),'GUNS 22%');
 assert.equal(run('gunChargeReadout(craft,3.2)'),null);
 assert.equal(run('craft.cruise=true;gunChargeReadout(craft,1.2)'),null);
 assert.equal(run('craft.cruise=false;craft.energy=100;gunChargeReadout(craft,1.2)'),null);
});
