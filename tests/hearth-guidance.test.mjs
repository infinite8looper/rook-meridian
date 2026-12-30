import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Olin keeps each finger on its support as he wipes and pauses',()=>{
 const script=fileURLToPath(new URL('../scripts/play/counter-contact.mjs',import.meta.url));
 execFileSync(process.execPath,[script,'--check']);
});

function open(storage){
 const {run,context,updateFlightHud}=game({storage,startFree:false});
 context.refreshOrders=updateFlightHud;
 run("mountViewer=()=>{};renderPortVista=()=>{};showHome();doAction('campaigns');doAction('slot:classic')");
 return run;
}
const screen=run=>run("DisplayNames.text(ui.innerHTML.replace(/<[^>]*>/g,' '))");
function skip(run){
 run("doAction('skip');if(mode==='cine')doAction('skip')");
 assert.equal(run("p.recruitment?.barPlace"),'entrance');
}

test('Haven survivors have a next step before signing up, through detours and a cold resume',()=>{
 const storage=new Map(),run=open(storage);
 skip(run);
 assert.match(screen(run),/Ask the bartender/);
 assert.match(screen(run),/Silas Lonner/);
 assert.doesNotMatch(screen(run),/Kade/);
 run("doAction('pause')");
 assert.match(screen(run),/Ask the bartender/);
 run("doAction('log')");
 assert.match(screen(run),/Dr Ilyan/);
 assert.match(screen(run),/Ask the bartender/);
 run("stationPage('outfit')");
 assert.match(screen(run),/Go to the bar/);
 run("doAction('dock:bar');doAction('hearth:next')");
 assert.match(screen(run),/Walk to Kade’s table/);
 run("doAction('hearth:next');doAction('hearth:residents')");
 assert.match(screen(run),/Return to the arrivals bar/);
 run("doAction('hearth:residents-back')");
 const cold=open(storage);
 assert.match(screen(cold),/Sit with Kade/);
 cold("doAction('hearth:next');doAction('hearth:window')");
 assert.match(screen(cold),/Tell Kade about Silas/);
 cold("doAction('hearth:skip');doAction('hearth:ship')");
 assert.match(screen(cold),/Follow Kade to Equipment/);
});

test('skipping both discussions still explains the loan and the advertised controls reach Ward',()=>{
 const storage=new Map(),run=open(storage);
 skip(run);
 run("doAction('hearth:skip')");
 assert.match(screen(run),/missing freight/);
 run("doAction('hearth:lonner')");
 assert.match(screen(run),/Meet her at Equipment/);
 run("doAction('dock:outfit');doAction('hearth:view-gun')");
 assert.match(screen(run),/optional/);
 run("doAction('hearth:skip');doAction('hearth:next')");
 assert.match(screen(run),/escort three freighters with Ellis Ward/);
 run("doAction('hearth:accept')");
 assert.match(screen(run),/Launch to meet Ellis Ward above Hearth/);
 const fly=open(storage);
 assert.match(screen(fly),/Launch to meet Ellis Ward above Hearth/);
 fly("doAction('launch')");
 assert.equal(fly('initialPortDisplay()'),'orders');
 fly("finishApproach()");
 assert.match(fly('wardBrief()'),/Objective .*Go To .*240 m/);
 fly("missionTarget();pilotCommand('goto')");
 assert.equal(fly("getE(flight.auto)?.isarGuide"),true);
 assert.match(fly('wardBrief()'),/Closing on Ward/);
 fly("for(let i=0;i<800&&!p.mission.meeting?.met;i++)updateFlight(.05)");
 assert.equal(fly('p.mission.meeting?.met'),true);
 assert.equal(fly('radio.priority'),0);
 assert.match(fly('wardBrief()'),/Formation/);
 fly("pilotCommand('wing')");
 assert.match(fly('wardBrief()'),/On Ward’s wing/);
 fly("for(let i=0;i<650&&step()?.kind==='meet';i++)updateFlight(.05)");
 assert.equal(fly("step().kind"),'incident');
 assert.ok(fly(`['greeting','reception','escort'].every(key=>
  p.transmissions?.some((_,i)=>recorderEntry(i)?.join('\\n')===isarControlCalls[key].join('\\n')))`));
 assert.equal(fly("obj()?.isarRole"),'cruiser');
 // On Ward's wing the approach can complete in the same tick.
 assert.match(fly("isarHint({phase:'approach'})"),/720 m/);
 if(fly("p.mission.isar.phase==='approach'")){
   fly("missionTarget();pilotCommand('goto');for(let i=0;i<1500&&p.mission.isar.phase==='approach';i++)updateFlight(.05)");
 }
 assert.equal(fly("p.mission.isar.phase"),'arrival');
 assert.match(fly("assignmentText()"),/Wait/);
 assert.match(fly("isarHint({phase:'search',time:19.3})"),/10 s/);
 assert.match(fly("isarHint({phase:'lane'})"),/Dock/);
});

test('both rooms share the apron clock and the doctor looks up before turning',()=>{
 const run=open(new Map());
 skip(run);
 run("renderHearthBar(4);doAction('dock:outfit');renderMotorPool(3)");
 assert.equal(run("hearthApronTime({motorPool:true,age:motorPoolVisit.clock})"),7);
 run("doAction('dock:bar');renderHearthBar(2)");
 assert.equal(run("hearthApronTime({age:hearthBarVisit.clock})"),9);
 assert.ok(run('hearthAfterAdmission(7.15).eyeTravel>hearthAfterAdmission(7.15).lookTravel'));
 assert.ok(run('hearthAfterAdmission(8.6).chestTurn<0&&hearthAfterAdmission(17.8).chestTurn>0'));
 assert.ok(run("portAtmospheres.capital.waterSurvey&&portAtmospheres.capital.windows.length>0"));
});
test('both spoken questions drive the correct jaw, then hand the booth back to Kade',()=>{
 for(const choice of ['lonner','ship']){
  const run=open(new Map());
  skip(run);
  run(`doAction('hearth:skip');
    let takes,which=0,at=.45;
    AudioDeck.playConversation=(_,lines)=>{takes=lines};
    AudioDeck.recordedTime=key=>takes&&which<takes.length&&key===VoiceBank.key(takes[which].line,takes[which].speaker)?at:null;
    doAction('hearth:${choice}');`);
  assert.equal(run('takes.length'),2);
  assert.ok(run("takes.every(t=>hearthSpeech[VoiceBank.key(t.line,t.speaker)]&&VoiceBank.clips[VoiceBank.key(t.line,t.speaker)])"));
  assert.equal(run('hearthBarVisit.speaker'),'Elias Rook');
  assert.equal(run('hearthBarVisit.line'),run('hearthConcerns[p.hearthConcern].ask'));
  run("renderHearthBar(.22)");
  assert.equal(run('hearthBarVisit.lineAge'),.45);
  run("which=1;at=.14;renderHearthBar(.08)");
  assert.equal(run('hearthBarVisit.speaker'),'Kade');
  assert.equal(run('hearthBarVisit.line'),run('hearthConcerns[p.hearthConcern].answer'));
  assert.equal(run('hearthBarVisit.lineAge'),.14);
  run("doAction('dock:outfit');doAction('dock:bar')");
  assert.equal(run('hearthBarVisit.exchange'),undefined);
 }
});

test('the controller speaks clearance under the local port’s name',()=>{
 for(const kind of ['station','planet']){
  const spoken=[],{run}=game({spoken});
  run("const port=world.find(e=>e.kind==='"+kind+"');stationTransition('dock',port,()=>{})");
  assert.equal(run('radio.speaker'),run('port.name'));
  assert.equal(spoken.at(-1).speaker,'Lane control');
  assert.equal(spoken.at(-1).line,run('VoiceBank.clearance[port.kind]'));
  assert.ok(run("VoiceBank.clips[VoiceBank.key(radio.line,'Lane control')]"));
 }
});

for(const choice of ['lonner','ship'])test('the offer stays open after leaving Equipment and the log remembers the hospital · '+choice,()=>{
 const storage=new Map(),run=open(storage);
 skip(run);
 assert.match(screen(run),/last table.*admissions door/);
 run("doAction('hearth:skip');doAction('hearth:"+choice+"')");
 if(choice==='lonner')assert.match(screen(run),/hospital calls/);
 run("doAction('dock:outfit');doAction('hearth:skip')");
 assert.match(run('hearthBrief()'),/Ask to see the assignment/);
 assert.doesNotMatch(run('hearthBrief()'),/Accept/);
 run("doAction('hearth:next');doAction('dock:bar')");
 const cold=open(storage);
 assert.match(screen(cold),/escort job is still open/);
 cold("doAction('pause');doAction('log')");
 assert.match(screen(cold),/No ship assigned/);
 assert.match(screen(cold),/Dr Ilyan.*cargo/);
 cold("stationPage('outfit');doAction('hearth:accept');doAction('pause');doAction('log')");
 assert.match(screen(cold),/Pilot record\s+Waylark/);
 assert.match(screen(cold),/hospital can reach me through Ward’s convoy roster/);
 assert.match(screen(cold),/Dr Ilyan/);
 assert.doesNotMatch(screen(cold),/No ship assigned/);
});

test('Orders carries a new pilot from Hearth to the first convoy formation, with Isar combat losses supplied',()=>{
 const run=open(new Map());
 skip(run);
 run(`Math.random=seeded('ward departure');
 doAction('hearth:skip');doAction('hearth:ship');doAction('dock:outfit');doAction('hearth:skip');
 doAction('hearth:next');doAction('hearth:accept');doAction('launch');finishApproach();
 focusId=null;
 const taps=[];let staleWardTap;`);
 // A full trip can exceed the VM watchdog on a busy runner. Keep all
 // 330 simulated seconds and the same pilot, yielding every 15 seconds.
 for(let elapsed=0;elapsed<330;elapsed+=15){
  if(run("mode!=='flight'||p.mission?.convoy?.phase==='ride'"))break;
  run(`for(let i=0;i<15&&mode==='flight'&&p.mission?.convoy?.phase!=='ride';i++){
   refreshOrders();
   const tap=offeredOrder();
   if(!tap.hidden){
    const label=tap.textContent,action=tap.dataset.action;
    taps.push(label);
    if(label==='Go To Ward')staleWardTap=action;
    if(staleWardTap&&label!=='Go To Ward')doAction(staleWardTap);
    doAction(action);doAction(action);
   }
   for(let j=0;j<20&&mode==='flight';j++){
    if(p.mission?.isar?.phase==='combat'){
     for(const ship of world.filter(e=>e.isarFoe&&!e.dead))hurt(ship,1e6);
    }
    updateFlight(.05);
   }
  }`);
 }
 assert.match(run("taps.join('|')"),/^Select Ellis Ward.*Go To Ward\|Join Ward’s formation.*Dock with convoy lane.*Join USV Alder$/);
 assert.equal(run("p.mission?.convoy?.phase"),'ride');
});

test('the arrivals host uses his own recording and gestures on its clock',()=>{
 const run=open(new Map());
 skip(run);
 run(`doAction('hearth:next');
 const [host,greeting]=hearthMeetings.bar[0],marrKey=VoiceBank.key(greeting,host);
 const hostAt=time=>hearthBarParty('counter',5,host,greeting,time,5).cast.find(a=>a.role==='bartender');`);
 assert.match(screen(run),/Olin Pruett · Bartender/);
 assert.equal(run('hearthBarVisit.speaker'),'Olin Marr');
 assert.equal(run("VoiceBank.profile(host).id"),'Olin Marr');
 assert.ok(run("VoiceBank.clips[marrKey]&&!VoiceBank.clips[VoiceBank.key(greeting,'Bartender')]"));
 assert.ok(run(`(()=>{
   const visits=[hearthMeetings.bar[0],warningRooms.bar[0],warningRooms.bar[2],warningRooms.bar[4],sphereTalk.toast];
   const paths=visits.map(([speaker,line])=>VoiceBank.clips[VoiceBank.key(line,speaker)]);
   return visits.every(([speaker])=>speaker===host)&&paths.every(Boolean)&&new Set(paths).size===5&&VoiceBank.profile('Bartender').id!==host;
 })()`));
 assert.ok(run('hearthSpeech[marrKey].seconds>9.6&&hostAt(.38).jaw>0&&hostAt(2.2).jaw===0&&hostAt(11).jaw===0'));
 assert.ok(run('hostAt(.9).lookFrom[2]===hearthBarParty("counter",5,"","",0).cast.find(a=>a.role==="kade").pos[2]&&hostAt(3.35).lookFrom[1]<1.12&&hostAt(3.35).lookTravel===0&&hostAt(6).lookTravel===1'));
 assert.ok(run(`['sleeve','forearm'].every(part=>[-1,1].every(side=>{
   const m=Landmarks.hearthSleeve(part,'bartender',side);
   if(!m.p.every(Number.isFinite)||!m.n.every(Number.isFinite)||m.p.length!==m.n.length)return false;
   for(let i=0;i<m.p.length/3;i+=3){
    const mapped=[0,1,2].filter(j=>m.uv[2*(i+j)]!=null);
    if(mapped.length!==0&&mapped.length!==3)return false;
   }
   return true;
 }))`));
});

test('the Hearth boat has fourteen recessed panes clear of the hatch',()=>{
 const run=open(new Map());
 assert.ok(run(`(()=>{
   const {boat}=hearthBoatLanding();
   if(boat===Landmarks.havenBoat()||!boat.p.every(Number.isFinite))return false;
   for(const side of [-1,1]){
     const depth=z=>meshContact(boat,[side*7,.205,z],[-side,0,0])?.distance;
     for(let i=0;i<7;i++){
       const z=-8.96+2.06*i;
       if(!(depth(z)>1.3&&depth(z)<1.34&&depth(z+.835)<1.05))return false;
     }
     if(!(depth(5.62)<1&&depth(4.46)>1))return false;
   }
   return true;
 })()`));
});

test('the rescue stair meets the hatch with a clear path and an outside rail',()=>{
 const run=open(new Map());
 assert.ok(run(`(()=>{
   const {boat,pos,axes,steps,stair}=hearthBoatLanding();
   const sill=mountToWorld([-6.21,-1.63,5.62],pos,axes,1);
   const edge=mountToWorld([.365,pos[1]-1.63,.32],stair,axes,1);
   const rail=x=>meshContact(steps,[x,pos[1],.32],[0,-1,0])?.distance;
   return dist(sill,edge)<.001&&rail(-.34)<1&&rail(.34)>1.6&&
     steps.wheelCentres.length===4&&Math.abs(contactTree(steps).lo[1]+stair[1])<.001;
 })()`));
});

test('the admissions cart stands on the deck and clears the last family bench',()=>{
 const run=open(new Map());
 const bounds=run(`(()=>{
   const i=apronSupplies.findIndex(row=>row[2]==='ward');
   const [x,z,type]=apronSupplies[i],cart=Landmarks.apronServiceCart(type,i),axis=V.basis(.22-i*.13);
   let floor=Infinity,clearance=Infinity;
   for(let j=0;j<cart.p.length;j+=3){
     const v=mountToWorld(cart.p.slice(j,j+3),[x,0,z],axis,1);
     floor=Math.min(floor,v[1]);
     clearance=Math.min(clearance,v[2]-(15+3.13/2));
   }
   return {floor,clearance};
 })()`);
 assert.ok(Math.abs(bounds.floor)<1e-6&&bounds.clearance>.35,JSON.stringify(bounds));
});

test('the night rack supports its stock and leaves the window camera clear',()=>{
 const run=open(new Map());
 const data=run(`(()=>{
   const room=Landmarks.hearthBarRoom(),contact=new Set();
   let clearance=Infinity;
   const pilot=hearthBarParty('booth',3,'Kade','',0).cast[0];
   const eye=V.add(pilot.pos,[.64,1.46,-.33]);
   for(let i=0;i<room.p.length;i+=3){
     const pt=V.add(room.p.slice(i,i+3),hearthBarOrigin);
     const [x,y,z]=pt;
     if(x< -13.16||x> -12.949||z<20.58||z>21.29)continue;
     clearance=Math.min(clearance,dist(eye,pt));
     if(room.e[i/3]!==-5||Math.abs(y-hearthRackTop)>1e-6)continue;
     for(const [at,h,r] of hearthNightStock){
       if(Math.hypot(x+13.057,z-at)<=r)contact.add(at);
     }
   }
   let gap=1;
   for(const [i,[z,h,r]] of hearthNightStock.entries()){
     gap=Math.min(gap,z-20.615-.019-1.07*r,21.253-z-.019-1.07*r,1.547-hearthRackTop-1.028*h);
     for(const [other,,radius] of hearthNightStock.slice(i+1))gap=Math.min(gap,other-z-1.07*(radius+r));
   }
   return {count:contact.size,stock:hearthNightStock.length,clearance,gap};
 })()`);
 assert.equal(data.count,data.stock);
 assert.ok(data.stock>0&&data.clearance>.20&&data.gap>0,JSON.stringify(data));
});

test('ward cases sit on the deck, wheels clear the chassis and the bench meets the apron',()=>{
 const run=open(new Map());
 const data=run(`(()=>{
   const m=Landmarks.apronServiceCart('ward',2),bench=Landmarks.hearthArrivalHall();
   const cases=new Set(),cards=new Set(),feet=new Set();
   // At the crown of each tire a 10 mm gap separates it from the
   // carrying deck. Check across the chassis, including the side rail.
   for(const side of [-1,1])for(const z of [-.65,.65]){
     const gap=[side*.55,.405,z];
     for(const direction of [-1,1]){
       const hit=meshContact(m,gap,[0,direction,0],.02);
       if(!hit||Math.abs(hit.distance-.005)>1e-5)throw Error('Wheel gap at '+gap);
     }
     if(meshContact(m,[side*.70,.405,z],[-side,0,0],.224))throw Error('Blocked wheel at '+gap);
   }
   for(let i=0;i<m.p.length;i+=3){
     const [x,y,z]=m.p.slice(i,i+3);
     const u=m.uv[2*i/3];
     if(Math.abs(y-.53)<1e-6&&Math.abs(Math.abs(x)-.461)<1e-6)cases.add(Math.sign(z));
     if(u>0&&u<.5&&Math.abs(x)>.48&&y>.68)cards.add(Math.sign(x)+'/'+Math.sign(z));
   }
   for(let i=0;i<bench.p.length;i+=3){
     const [x,y,z]=bench.p.slice(i,i+3);
     if(Math.abs(x+7.205)>.33||Math.abs(y+.005)>1e-6)continue;
     for(const side of [-1,1])if(Math.abs(z-15-side*1.18)<.13)feet.add(side);
   }
   return [cases.size,cards.size,feet.size];
 })()`);
 assert.deepEqual(Array.from(data),[2,4,2]);
});

test('Rook turns into the window seat without snapping around at the cut',()=>{
 const run=open(new Map());
 assert.ok(run(`(()=>{
   const pose=t=>hearthBarParty('aisle',t,'','',0).cast[0];
   let prev=pose(0);
   for(let i=1;i<=210;i++){
     const a=pose(i/30);
     if(Math.abs(normAngle(a.yaw-prev.yaw))>.34)return false;
     prev=a;
   }
   const sit=hearthBarParty('booth',0,'','',0).cast[0];
   return dist(sit.pos,prev.pos)<.001&&Math.abs(normAngle(sit.yaw-prev.yaw))<.001;
 })()`));
});

test('the aisle camera clears Rook and finishes facing through the last window',()=>{
 const run=open(new Map());
 assert.ok(run(`(()=>{
   for(let i=0;i<=168;i++){
     const {camera,cast}=hearthBarParty('aisle',i/24,'','',0);
     const [x,,z]=cast[0].pos;
     if(Math.hypot(camera.eye[0]-x,camera.eye[2]-z)<.38)return false;
   }
   const {eye,basis}=hearthBarParty('aisle',7,'','',0).camera;
   const atWindow=V.add(eye,V.mul(basis[2],(-12.48-eye[0])/basis[2][0]));
   return atWindow[2]>19.1&&atWindow[2]<21.91&&atWindow[1]>.81;
 })()`));
});

test('bar glass and metal stay rounded and each shelf carries its own contact shadows',()=>{
 const run=open(new Map());
 skip(run);
 run(`const barMesh=Landmarks.hearthBarRoom(),lighting=hearthBarFurnitureLight(hearthBarParty('counter',5,'','',0));
 const shadowAt=(x,z)=>{
   const u=Math.floor((x-hearthBarOrigin[0]-lighting.x0)*lighting.density);
   const v=Math.floor((z-hearthBarOrigin[2]-lighting.z0)*lighting.density);
   return lighting.lamps[v*lighting.w+u];
 };`);
 assert.ok(run(`barMesh.p.every(Number.isFinite)&&barMesh.n.length===barMesh.p.length&&barMesh.n.every(Number.isFinite)`));
 assert.ok(run(`hearthBarShelves.every((y,level)=>{
   const stock=[];
   stockHearthShelf(level,(x,height,z)=>stock.push([x,height,z]));
   return stock.length>0&&stock.every(([x,height,z])=>height===y&&shadowAt(-19.51+(x+21.54)*.5+level*.47,z)<150);
 })`));
 assert.ok(run(`hearthBarShelves.every((y,level)=>{
   const bottles=[];
   stockHearthShelf(level,(x,height,z,h,r,type,reserve)=>bottles.push({x,z,r,reserve}));
   return bottles.some(b=>b.reserve)&&bottles.every(({x,z,r},i)=>
    bottles.slice(i+1).every(b=>Math.hypot(b.x-x,b.z-z)>(b.r+r)*1.04)&&
    hearthBarRisers.every(pipe=>Math.hypot(pipe-z,-21.808-x)>r*1.05+.061));
 })`));
 assert.ok(run(`(()=>{
   const tile=(y,z)=>lighting.base[Math.floor((z-9.1)*40)*lighting.w+Math.floor((1.9+(y-.74)*.82)*40)];
   return tile(1.37,12.87)<80&&tile(1.45,15.01)<160&&tile(3.18,16.15)===255;
 })()`));
 assert.ok(run('shadowAt(-17.56,14.59)<100&&shadowAt(-16.44,14.59)===255'));
 // The exposed end of the last bench used to sample a single column of
 // leather. Verify that both dimensions survive on every mapped triangle.
 assert.ok(run(`(()=>{
   let count=0;
   for(let i=0;i<barMesh.p.length;i+=9){
     if(Math.abs(barMesh.p[i+2]+hearthBarOrigin[2]-19.351)>1e-5||
        barMesh.p[i]+hearthBarOrigin[0]<-13.49||
        [3,6].some(k=>barMesh.p[i+k+2]!==barMesh.p[i+2]))continue;
     const start=i/3*2;
     const [a,b,c,d,e,f]=barMesh.uv.slice(start,start+6);
     if(Math.abs((c-a)*(f-b)-(e-a)*(d-b))<1e-8)return false;
     count++;
   }
   return count>=16;
 })()`));
 // Look for the lit glass at both rack lights and three booth lamps.
 // Check the nearest drink has a raised meniscus and a handle on the
 // aisle side, with the cup sitting inside the edge of the table.
 assert.ok(run(`(()=>{
   const rack=new Set(),lamps=new Set(),drink=new Set(),glass=new Set();
   const {x:lx,y:ly,z:lz,glassZ}=hearthWindowLight;
   let handle=false;
   for(let i=0;i<barMesh.e.length;i++){
     const material=barMesh.e[i];if(material> -4)continue;
     const x=barMesh.p[3*i]+hearthBarOrigin[0],y=barMesh.p[3*i+1]+hearthBarOrigin[1],z=barMesh.p[3*i+2]+hearthBarOrigin[2];
     if(material===-7)rack.add([13.94,16.99].find(center=>Math.hypot(x+21.135,z-center)<.068));
     if(material===-8){
       const base=z>19?ly:.78;
       if(y-base<.023||y-base>.129)return false;
       lamps.add([11.48,15.28,lz].find(center=>Math.hypot(x-(center===lz?lx:-13.86),z-center)<.050));
     }
     if(material===-12){
       if(Math.hypot(x-lx,z-glassZ)>.0411||Math.hypot(x-lx,z-lz)<.055)return false;
       glass.add(Math.round((y-ly)*1000));
     }
     const cup=hearthBoothCups[0];
     if(Math.abs(x-cup.x)>.13||Math.abs(z-cup.z)>.13)continue;
     if(material===-9)drink.add(Math.round(y*1000));
     if(material===-4&&z>cup.z+.09&&z<cup.z+.13&&y>.83&&y<.89)handle=true;
   }
   return glass.has(0)&&glass.has(145)&&rack.size===2&&!rack.has(undefined)&&lamps.size===3&&!lamps.has(undefined)&&drink.has(894)&&drink.has(896)&&handle;
 })()`));
 // A low eye can see the far edge of the drink. Both its geometric
 // winding and shading normals must face up, including the curved edge.
 assert.ok(run(`(()=>{
   const {x,z}=hearthBoothCups[0],{p:pos,n,e}=barMesh;
   const slopes=new Set();let crown=0,liquid=0;
   for(let i=0;i<pos.length;i+=9){
     const dx=pos[i]+hearthBarOrigin[0]-x,dz=pos[i+2]+hearthBarOrigin[2]-z;
     if(Math.hypot(dx,dz)>.062)continue;
     const y=pos[i+1]+hearthBarOrigin[1];
     // The handle socket used to show through the far inner wall.
     if(e[i/3]===-4&&y>.895&&y<.905&&Math.hypot(dx,dz)<.055)return false;
     if(e[i/3]===-4&&Math.abs(y-.911)<1e-6){
       if(n[i+1]<.99)return false;
       crown++;
     }
     if(e[i/3]!==-9)continue;
     const up=(pos[i+5]-pos[i+2])*(pos[i+6]-pos[i])-(pos[i+3]-pos[i])*(pos[i+8]-pos[i+2]);
     if(up<=0||n[i+1]<=0)return false;
     slopes.add(Math.round(n[i+1]*100));liquid++;
   }
   return slopes.size>=4&&liquid>=600&&crown>=88;
 })()`));
 // Every side normal on the long part of the boiler should radiate
 // from its axis. The end plates and raised fittings are separate parts.
 assert.ok(run(`(()=>{
   let seen=0;
   for(let i=0;i<barMesh.p.length;i+=3){
     const x=barMesh.p[i]+hearthBarOrigin[0]+21.5,y=barMesh.p[i+1]+hearthBarOrigin[1]-1.51;
     if(Math.abs(Math.hypot(x,y)-.175)>.00001||Math.abs(barMesh.n[i+2])>.001||barMesh.e[i/3]!==-4)continue;
     if(Math.abs(Math.abs(barMesh.p[i+2]+hearthBarOrigin[2]-12.87)-.47)>.00001)continue;
     if(x*barMesh.n[i]+y*barMesh.n[i+1]<.17499)return false;
     seen++;
   }
   return seen>=84;
 })()`));
 assert.ok(run(`[-1,1].every(s=>{
   const wrist=Landmarks.hearthSleeve('forearm','bartender',s).wrist;
   const hand=Landmarks.restingCrewHand(s,true);
   return hand!==Landmarks.restingCrewHand(s)&&[wrist,hand].every(m=>m.uv.length===m.p.length*2/3&&
     m.uv.every((v,i)=>i%2?v>0&&v<.5:v>.5&&v<1));
 })`));
});

test('pressure panes fit the clear bays, face into the bar and use their own depth pass',()=>{
 const run=open(new Map());
 const report=run(`(()=>{
   const panes=Landmarks.hearthBarRoom().panes,areas=[0,0,0,0];
   for(let j=0;j<panes.p.length;j+=9){
     const pt=k=>V.add(panes.p.slice(j+3*k,j+3*k+3),hearthBarOrigin);
     const a=pt(0),b=pt(1),c=pt(2),center=(a[2]+b[2]+c[2])/3;
     const index=[10.48,13.52,17.48,20.52].findIndex(z=>Math.abs(z-center)<1.47);
     if(index<0||a[0]>=-12.155||a[0]<=-12.437||panes.n[j]>-.999||panes.e[j/3]!==-2)throw Error('misplaced pane');
     areas[index]+=.5*V.len(V.cross(V.sub(b,a),V.sub(c,a)));
   }
   const room=hearthBarParty('booth',4,'Kade','',0,8);
   const map=hearthBarFurnitureLight(room),cup=hearthBoothCups[0];
   const shade=(x,z)=>map.base[Math.floor((z-hearthBarOrigin[2]-map.z0)*map.density)*map.w+Math.floor((x-hearthBarOrigin[0]-map.x0)*map.density)];
   return {areas,center:shade(cup.x,cup.z),outside:shade(cup.x-.1,cup.z),inside:shade(cup.x+.1,cup.z)};
 })()`);
 const area=2*1.47*(2.70-.822)+Math.PI*1.47**2*.65/2;
 assert.ok(report.areas.every(a=>Math.abs(a-area)<.01),JSON.stringify(report));
 assert.ok(report.center<report.outside&&report.outside<report.inside,JSON.stringify(report));
});

// Non-adjacent faces must not pass through one another as fingers curl.
// Sweep along the palm width, then test both sets of edges against the
// other triangle. Shared vertices are part of the donor topology.
function checkFingerClearance({open,closed,faces,secondHand,curved},weight){
 const vertices=secondHand?open:open.map((x,i)=>x+(closed[i]-x)*weight);
 if(curved)for(let i=0;i<open.length;i+=6){
   const f=4*weight*(1-weight)*open[i+3];
   vertices[i+1]+=f*(closed[i+2]-open[i+2]);
   vertices[i+2]-=f*(closed[i+1]-open[i+1]);
 }
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function hits(a,b,[x,y,z]){
  const d=sub(b,a),e=sub(y,x),f=sub(z,x),t=sub(a,x),p=cross(d,f),det=dot(p,e);
  if(!det)return false;
  const u=dot(t,p)/det;
  if(u<0||u>1)return false;
  const q=cross(t,e),v=dot(q,d)/det;
  if(v<0||u+v>1)return false;
  const distance=dot(q,f)/det;
  return distance>=0&&distance<=1;
 }
 const triangles=[];
 for(let i=0;i<faces.length;i+=3){
  const ids=faces.slice(i,i+3),p=ids.map(j=>vertices.slice(j*6,j*6+3));
  const bounds=[0,1,2].map(j=>[Math.min(...p.map(a=>a[j])),Math.max(...p.map(a=>a[j]))]);
  triangles.push({ids,p,bounds});
 }
 triangles.sort((a,b)=>a.bounds[0][0]-b.bounds[0][0]);
 for(let i=0;i<triangles.length;i++)for(let j=i+1;j<triangles.length;j++){
  const a=triangles[i],b=triangles[j];
  if(a.bounds[0][1]<b.bounds[0][0])break;
  if(a.bounds.some(([lo,hi],k)=>lo>b.bounds[k][1]||hi<b.bounds[k][0]))continue;
  if(secondHand&&(a.ids[0]<secondHand)===(b.ids[0]<secondHand))continue;
  if(a.ids.some(id=>b.ids.includes(id)))continue;
  for(let k=0;k<3;k++){
   const next=(k+1)%3;
   if(hits(a.p[k],a.p[next],b.p)||hits(b.p[k],b.p[next],a.p))
    assert.fail('Grip '+weight+' crosses faces '+a.ids+' and '+b.ids);
  }
 }
}

test('Haven Seven ink follows the tapered band and cuff sides stop at the back seam',()=>{
 const run=open(new Map());
 const check=run(`(()=>{
  const {wrist,p,uv}=Landmarks.admissionsSleeve();
  let distance=0,marks=0,span=0;
  for(let i=0;i<wrist.p.length;i+=3){
   if(Math.abs(wrist.c[i]-0x45/255)>1e-6||Math.abs(wrist.c[i+1]-0x3c/255)>1e-6)continue;
   const [x,y,z]=wrist.p.slice(i,i+3),r=.038+.002*(y+.221)/.023;
   distance=Math.max(distance,Math.abs(Math.hypot(x/r,z/(r-.007))-1)*r);
   marks++;
  }
  for(let i=0;i<p.length;i+=9){
   if(p[i+1]===p[i+4]&&p[i+1]===p[i+7])continue;
   const j=i/3*2,u=[uv[j],uv[j+2],uv[j+4]];
   span=Math.max(span,Math.max(...u)-Math.min(...u));
  }
  return {distance,marks,span};
 })()`);
 assert.ok(check.marks>300&&check.distance<.0002&&check.span<.012,JSON.stringify(check));
});

// Exercise the exact surface sent to the renderer, including the extra
// curved edges. Restore indexed vertices for the intersection checks.
function boothSkinGeometry(run,build){
 return JSON.parse(run(`JSON.stringify((()=>{
   const m=${build},open=[],closed=[],faces=m.skinFaces;
   for(const [i,id] of faces.entries()){
     if(open[id])continue;
     const p=m.p.slice(i*3,i*3+3);
     open[id]=[...p,m.poseShape?gripArc(p[0],p[2]):0,0,0];
     closed[id]=[...p.map((x,k)=>x+(m.poseShape?.[6*i+k]||0)),0,0,0];
   }
   if(open.flat().length!==open.length*6)throw Error('hole in vertex indices');
   return {open:open.flat(),closed:closed.flat(),faces,curved:!!m.poseShape};
 })())`));
}

test('the heel of Rook’s palm stays tucked under the bracelet through the wrist turn',()=>{
 const run=open(new Map());
 // Clip every nearby mesh edge at the ends of the sleeve and the
 // two printed rims. Checking corner positions alone misses the taper.
 const fit=run(`(()=>{
 const hand=Landmarks.boothCupHand(),edges=new Map();
 for(let i=0;i<hand.skinFaces.length;i++){
   const j=i%3===2?i-2:i+1;
   if(Math.min(hand.p[3*i+2],hand.p[3*j+2])>.065)continue;
   const a=hand.skinFaces[i],b=hand.skinFaces[j];
   edges.set(Math.min(a,b)*65536+Math.max(a,b),[i,j]);
 }
 let clearance=1,closest=0,frames=0;
 for(let frame=0;frame<=180;frame++){
   const t=frame/60;
   let arm;
   renderer.mesh=(key,b,pos,scale,basis,material)=>{
     if(key==='arrival forearm rook1 rolled wrist')arm={pos,scale,basis};
     if(key!=='booth cup grip')return;
     frames++;
     const samples=new Map();
     function point(i){
       const id=hand.skinFaces[i];
       if(!samples.has(id)){
         const q=hand.p.slice(3*i,3*i+3).map((x,k)=>x+material.poseWeight*hand.poseShape[6*i+k]);
         const p=V.sub(mountToWorld(q,pos,basis,scale),arm.pos);
         samples.set(id,arm.basis.map(v=>V.dot(v,p)/arm.scale));
       }
       return samples.get(id);
     }
     function measure([x,y,z]){
       const r=.038+.002*clamp((y+.221)/.023,0,1)-2*Math.max(0,-.221-y,y+.198);
       const d=(1-Math.hypot(x/r,z/(r-.007)))*(r-.007);
       if(d<clearance){clearance=d;closest=t}
     }
     for(const [i,j] of edges.values()){
       const a=point(i),b=point(j);
       if(a[1]>=-.222&&a[1]<=-.197)measure(a);
       if(b[1]>=-.222&&b[1]<=-.197)measure(b);
       for(const y of [-.222,-.221,-.198,-.197]){
         if((a[1]-y)*(b[1]-y)<0)measure(V.mix(a,b,(y-a[1])/(b[1]-a[1])));
       }
     }
   };
   arrivalActor(hearthBarParty('booth',t,'','',0,t).cast[0],t);
 }
 return {clearance,closest,frames};
})()`);
 assert.equal(fit.frames,181);
 assert.ok(fit.clearance>0&&fit.clearance<.01,JSON.stringify(fit));
});

test('the fingers stay separate as Rook curls them around the handle',()=>{
 const run=open(new Map());
 const hand=JSON.parse(run('JSON.stringify({open:crewHandVertices,closed:crewCupHand,faces:crewHandFaces})'));
 assert.equal(hand.open.length,hand.closed.length);
 const fitted=boothSkinGeometry(run,'Landmarks.boothCupHand()');
 assert.ok(fitted.faces.length>hand.faces.length);
 for(const weight of [.1,.3,.5,.7,.8,.9,.95,.99,1]){
   checkFingerClearance(hand,weight);
   checkFingerClearance(fitted,weight);
 }
});

test('Kade’s individual digits remain separate in both supported poses',()=>{
 const run=open(new Map());
 for(const name of ['kadeUpperHand','kadeLowerHand']){
   const hand=JSON.parse(run('JSON.stringify({open:crewHandVertices,closed:'+name+',faces:crewHandFaces})'));
   checkFingerClearance(hand,1);
   checkFingerClearance(boothSkinGeometry(run,'Landmarks.crossedHand('+(name==='kadeUpperHand'?-1:1)+')'),1);
 }
});

test('Rook keeps the free fingertips outside the other palm as the grip closes',()=>{
 const run=open(new Map());
 const faces=JSON.parse(run("JSON.stringify(crewHandFaces)"));
 const grip=boothSkinGeometry(run,'Landmarks.boothCupHand()').faces;
 const size=Math.max(...faces)+1;
 const joined=faces.concat(grip.map(i=>size+i));
 run(`function palmPair(frame){
   const t=frame/60,actor=hearthBarParty('booth',t,'Kade','',0,t).cast[0];
   const points=[];
   renderer.mesh=(key,build,pos,scale,basis,material)=>{
     if(key!=='booth cup grip'&&key!=='resting hand oak -1')return;
     const m=build(),bend=material.poseWeight||0;
     const hand=[];
     const surface=m.poseShape?new DeckJointSkin(m).pose([0,0,0,1],bend):m;
     const topology=m.skinFaces||crewHandFaces;
     for(let i=0;i<topology.length;i++){
       const id=topology[i];
       if(hand[id])continue;
       const local=surface.p.slice(3*i,3*i+3);
       hand[id]=[...mountToWorld(local,pos,basis,scale),0,0,0];
     }
     points.push(...hand.flat());
   };
   arrivalActor(actor,t);
   return points;
 }`);
 for(const frame of [108,121,144,154,158,161,164,167,170,180]){
   const points=Array.from(run('palmPair('+frame+')'));
   assert.equal(points.length,6*(size+Math.max(...grip)+1));
   checkFingerClearance({open:points,faces:joined,secondHand:size},'frame '+frame);
 }
});

test('Rook reaches around the rolled handle, with the thumb above it and finger pads behind it',()=>{
 const run=open(new Map());
 const result=run(`(()=>{
  const mesh=Landmarks.boothCupHand(),{x,z,angle}=hearthBoothCups[0];
  const c=Math.cos(angle),s=Math.sin(angle);
  const indices=[...new Map(mesh.skinFaces.map((id,i)=>[id,i])).values()];
  const skin=new DeckJointSkin(mesh);
  let gap=Infinity,closest=Infinity,cup=Infinity,edge=Infinity,tips=0,thumb=0;
  for(let frame=0;frame<=84;frame++){
   const t=frame/30,actor=hearthBarParty('booth',t,'Kade','',0,t).cast[0];
   renderer.mesh=(key,build,pos,scale,basis,material)=>{
    if(key!=='booth cup grip')return;
    const bent=material.poseWeight;
    const cpu=skin.pose([0,0,0,1],bent);
    for(const i of indices){
     const q=mesh.p.slice(i*3,i*3+3).map((v,j)=>v+bent*mesh.poseShape[i*6+j]);
     const f=4*bent*(1-bent)*gripArc(mesh.p[3*i],mesh.p[3*i+2]);
     q[1]+=f*mesh.poseShape[i*6+2];q[2]-=f*mesh.poseShape[i*6+1];
     if(q.some((v,j)=>Math.abs(v-cpu.p[i*3+j])>1e-6))throw Error('Software grip differs at frame '+frame);
     const [a,y,b]=mountToWorld(q,pos,basis,scale);
     if(a< -13.88&&Math.abs(b-20.30)<.875)edge=Math.min(edge,y-.78);
     const u=(a-x)*c+(b-z)*s,w=-(a-x)*s+(b-z)*c,v=y-.78;
     cup=Math.min(cup,Math.max(Math.hypot(u,w)-.061,y-.911));
     if(v>.15||u>.14||u<.045||Math.abs(w)>.025)continue;
     if(frame===84&&w<-.010&&u<.112&&v<.105&&v>.025)tips++;
     if(frame===84&&v>.121&&u<.109&&Math.abs(w)<.01)thumb++;
     for(let j=1;j<hearthCupHandle.length;j++){
      const [h,k]=hearthCupHandle[j-1],[l,m]=hearthCupHandle[j],dx=l-h,dy=m-k;
      const r=clamp(((u-h)*dx+(v-k)*dy)/(dx*dx+dy*dy),0,1);
      // Distance in units of the elliptical cross section of the strap.
      const clearance=Math.hypot(Math.hypot(u-h-dx*r,v-k-dy*r)/.0048,w/.010)-1;
      gap=Math.min(gap,clearance);
      if(frame===84)closest=Math.min(closest,clearance);
     }
    }
   };
   arrivalActor(actor,t);
  }
  return {edge,cup,gap,closest,tips,thumb};
 })()`);
 assert.ok(result.cup>.002&&result.edge>=0&&result.gap>0,JSON.stringify(result));
 assert.ok(result.closest<.20&&result.tips>15&&result.thumb>0,JSON.stringify(result));
});

test('both pilots clear the booth edge while sitting and the cuffs rest on the oak',()=>{
 const run=open(new Map());
 const stats=run(`(()=>{
   let fingers=1,cup=1,bulb=1,compression=0,poses=0,spacing=1;
   for(const t of [0,.75,.8,.9,1.6,1.98,2.083,2.11,2.167,2.21,2.25,2.3,2.35,2.4,2.49,3.6,5]){
     let rookEdge=Infinity,kadeEdge=-Infinity;
     const room=hearthBarParty('booth',t,'Kade','',0,t);
     for(const actor of room.cast.filter(a=>a.role==='rook'||a.role==='kade')){
       renderer.mesh=(key,build,pos,scale,basis,material)=>{
         const palm=key.startsWith('resting hand');
         if(!palm&&!key.startsWith('arrival forearm')&&!key.startsWith('arrival sleeve'))return;
         const mesh=typeof build==='function'?build():build;
         const plane=material.cuffPlane,edge=material.cuffEdge;
         const compressed=plane&&deckCuffContact(mesh,plane,edge);
         if(plane)poses++;
         for(let i=0;i<mesh.p.length;i+=3){
           const local=mesh.p.slice(i,i+3);
           const [x,y,z]=mountToWorld(local,pos,basis,scale);
           if(actor.role==='rook')rookEdge=Math.min(rookEdge,z);
           else kadeEdge=Math.max(kadeEdge,z);
           if(y>=.78&&y<.911){
             for(const vessel of hearthBoothCups){
               cup=Math.min(cup,Math.hypot(x-vessel.x,z-vessel.z)-.061);
               if(y>.798&&y<.891)for(const r of [.07,.08,.09,.097]){
                 cup=Math.min(cup,Math.hypot(x-vessel.x-r*Math.cos(vessel.angle),z-vessel.z-r*Math.sin(vessel.angle))-.008);
               }
             }
             }
           const light=hearthWindowLight;
           if(y>=light.y&&y<light.y+.145){
             bulb=Math.min(bulb,Math.hypot(x-light.x,z-light.z)-.055,Math.hypot(x-light.x,z-light.glassZ)-.041);
           }
           if(Math.abs(x+14.34)>.46||Math.abs(z-20.30)>.875)continue;
           if(palm)fingers=Math.min(fingers,y-.780);
           if(y>=.780)continue;
           if(!plane)throw Error(key+' crosses the tabletop at '+t);
           // Only material facing the inside of the rim may be compressed.
           const h=V.dot(local,plane)-plane[3],inset=V.dot(local,edge)-edge[3];
           if(Math.abs(h*scale-(y-.780))>1e-6||inset<0)throw Error(key+' support plane');
           const at=compressed.p.subarray(i,i+3);
           const supported=mountToWorld(at,pos,basis,scale);
           if(Math.abs(supported[1]-(.780+.0002*scale))>1e-6)throw Error(key+' failed to compress at '+t);
           if(Math.abs(V.len(compressed.n.subarray(i,i+3))-1)>1e-5)throw Error(key+' contact normal');
           compression=Math.max(compression,.78-y);
         }
       };
       arrivalActor(actor,t);
     }
     if(t>=1.98)spacing=Math.min(spacing,rookEdge-kadeEdge);
   }
   return {fingers,cup,bulb,compression,poses,spacing};
 })()`);
 assert.ok(stats.spacing>.025,JSON.stringify(stats));
 assert.ok(stats.poses>25&&stats.fingers<.005&&stats.fingers>=0,JSON.stringify(stats));
 assert.ok(stats.cup>.002&&stats.bulb>.01&&stats.compression>0&&stats.compression<.025,JSON.stringify(stats));
});

test('the shadows under Kade’s fingertips move with the reach and clear lifted skin',()=>{
 const run=open(new Map());
 const rows=run(`[0,4].map(t=>{
   const actor=hearthBarParty('booth',t,'','',0,t).cast.find(a=>a.role==='kade');
   const samples=[],lifted=[];
   for(const side of [-1,1]){
     const at=actor.grips(side),yaw=actor.palmYaw(side);
     hearthFingerShadows(actor,side,at,yaw,(x,z)=>samples.push(z));
     hearthFingerShadows(actor,side,V.add(at,[0,.1,0]),yaw,(x,z)=>lifted.push(z));
   }
   return {count:samples.length,z:samples.reduce((a,b)=>a+b,0)/samples.length,raised:lifted.length};
 })`);
 for(const row of rows)assert.ok(row.count>3&&row.raised===0,JSON.stringify(row));
 assert.ok(Math.abs(rows[0].z-rows[1].z-.044)<.001,JSON.stringify(rows));
});

function palmClearance(upper,lower){
 let min=Infinity;
 // Interpolate the supporting surface directly underneath each pad.
 // Neighbouring sample points can be millimetres apart on a sloping fold.
 function probe(source,dest,sign){
   const cells=new Map(),cell=(x,z)=>Math.floor(x*100)*100000+Math.floor(z*100);
   for(const p of source){
     const id=cell(p[0],p[2]);
     if(!cells.has(id))cells.set(id,[]);
     cells.get(id).push(p);
   }
   for(let j=0;j<dest.length;j+=3){
     const [a,b,c]=dest.slice(j,j+3);
     const u=b[0]-a[0],v=b[2]-a[2],s=c[0]-a[0],t=c[2]-a[2],d=u*t-v*s;
     if(Math.abs(d)<1e-12)continue;
     const x1=Math.floor(Math.max(a[0],b[0],c[0])*100),z1=Math.floor(Math.max(a[2],b[2],c[2])*100);
     for(let x=Math.floor(Math.min(a[0],b[0],c[0])*100);x<=x1;x++)
      for(let z=Math.floor(Math.min(a[2],b[2],c[2])*100);z<=z1;z++){
       for(const p of cells.get(x*100000+z)||[]){
         const dx=p[0]-a[0],dz=p[2]-a[2],l=(dx*t-dz*s)/d,r=(dz*u-dx*v)/d;
         if(l<0||r<0||l+r>1)continue;
         min=Math.min(min,sign*(p[1]-a[1]-l*(b[1]-a[1])-r*(c[1]-a[1])));
       }
      }
   }
 }
 probe(upper,lower,1);
 probe(lower,upper,-1);
 return min*1000;
}

test('Kade rests her upper fingers on her other hand through the lean',()=>{
 const run=open(new Map());
 const measures=run(`(()=>{
   const results=[];
   for(const t of [0,.73,1.35,1.56,1.94,2.12,4.3,5.2]){
    const hands={};
    renderer.mesh=(key,build,pos,scale,basis)=>{
     if(!key.startsWith('resting hand crossed '))return;
     const mesh=typeof build==='function'?build():build;
     const points=hands[key.endsWith('-1')?'upper':'lower']=[];
     for(let i=0;i<mesh.p.length;i+=3){
      const q=mountToWorld(mesh.p.slice(i,i+3),pos,basis,scale);
      points.push(q);
     }
    };
    arrivalActor(hearthBarParty('booth',t,'Kade','',0,t).cast.find(c=>c.role==='kade'),t);
    results.push(hands);
   }
   return results;
 })()`);
 for(const {upper,lower} of measures){
   const gap=palmClearance(upper,lower);
   assert.ok(gap>=0&&gap<=3,'Kade palm clearance in mm '+gap);
 }
});


test('the booth camera sees enamel only through parted lips and no exposed eyes at peak blink',()=>{
 const run=open(new Map());
 const report=run(`(()=>{
   renderer.canvas={width:1672,height:941};
   const {camera,cast}=hearthBarParty('booth',4,'','',0,4);
   const [right,up,axis]=camera.basis,f=470.5/Math.tan(camera.fov/2);
   const report={};
   for(const actor of cast.filter(a=>a.boothPortrait)){
     renderer.mesh=(key,build,pos,scale,basis,material)=>{
       if(!key.startsWith('arrival head '))return;
       const head=build(),skin=new DeckJointSkin(head);
       const mouth=head.mouthFaces||crewMouthFaces;
       const headEnd=(head.headFaces||hearthHeadFaces).length,mouthEnd=headEnd+mouth.length;
       const rook=actor.role==='rook';
       function expose(jaw,performance,eyes=false,angle=null){
         const width=angle===null?174:768,height=89,left=rook?475:1130,top=(rook?249:266)+(eyes?0:80);
         const sin=Math.sin(angle),cos=Math.cos(angle);
         const p=skin.pose(material.neck,jaw,performance).p;
         function project(i){
           if(angle!==null){
             // Close orbit around the eyes, in the head frame.
             const x=p[3*i],y=p[3*i+1]-boothEyeHeight[actor.role],z=p[3*i+2]-.101;
             const inv=1/(.79-x*sin-z*cos);
             return [width/2+3500*inv*(x*cos-z*sin),height/2-3500*inv*y,inv];
           }
           const v=V.sub(mountToWorld(p.slice(3*i,3*i+3),pos,basis,scale),camera.eye);
           const inv=1/V.dot(v,axis);
           return [836-left+f*V.dot(v,right)*inv,470.5-top-f*V.dot(v,up)*inv,inv];
         }
         // Sample the actual two-shot. A straight-on view misses the outer
         // crowns when the head turns toward the other pilot.
         const depth=new Float32Array(width*height),visible=new Uint8Array(depth.length);
         for(let i=0;i<mouthEnd;i+=3){
           const [ax,ay,az]=project(i),[bx,by,bz]=project(i+1),[cx,cy,cz]=project(i+2);
           const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
           if(Math.abs(det)<1e-7)continue;
           const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.max(ax,bx,cx));
           const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(height-1,Math.max(ay,by,cy));
           for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
             const b=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
             const c=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
             if(b<0||c<0||b+c>1)continue;
             const z=az+b*(bz-az)+c*(cz-az),index=y*width+x;
             if(z<depth[index])continue;
             depth[index]=z;
             const globe=head.uv[i*2]>.819&&head.uv[i*2+1]>.51&&head.uv[i*2+1]<.70;
             const enamel=i>=headEnd&&crewMouthVertices[13*mouth[i-headEnd]+12]!==2;
             visible[index]=Number(eyes?globe:enamel);
           }
         }
         // The painted smile rises toward the incisors. Comparing total
         // area alone missed a reversed slope that read as a grimace.
         if(rook&&!eyes&&performance===material.performance){
           const upperEdge=(x0,x1)=>{
             for(let y=0;y<height;y++)for(let x=x0;x<=x1;x++){
               if(visible[y*width+x-left])return y+top;
             }
             throw Error('missing visible tooth row at '+x0);
           };
           const back=upperEdge(570,577),front=upperEdge(591,599);
           if(back-front<2||back-front>9)throw Error('smile slope '+back+' to '+front);
           // At 4 s there should be shade below the upper incisors.
           // A nearly solid strip extending onto the lip reads as a plate.
           let edge=0;
           for(let x=579;x<=591;x++)for(let y=370;y<=372;y++)edge+=visible[(y-top)*width+x-left];
           if(edge>10)throw Error('incisors reach the lip at '+edge+' samples');
         }
         return visible.reduce((a,b)=>a+b,0);
       }
       const at=rook?1.78:2.55;
       const blink=hearthBarParty('booth',4,'','',0,at).cast.find(a=>a.role===actor.role).performance;
       const smile=material.performance;
       for(const angle of [-.61,0,.61]){
         const relaxed={...blink,smile:0};
         const counts=[expose(1,smile,true,angle),expose(1,blink,true,angle),expose(1,relaxed,true,angle)];
         if(counts[0]<2000||counts[1]||counts[2])throw Error(actor.role+' blink at '+angle+' '+counts);
       }
       // Freeze the camera and neck so we can isolate the lip seal
       // in “mouth” and “missing”, and the vowel that follows.
       const spoken=t=>hearthBarParty('booth',4,...hearthMeetings.bar[rook?5:2],t,4)
         .cast.find(a=>a.role===actor.role).performance;
       if(expose(1,spoken(rook?2.09:.47)))throw Error(actor.role+' exposed teeth on M');
       if(!expose(1,spoken(rook?2.16:.93)))throw Error(actor.role+' lost the vowel opening');
       const neutral=[0,.338,.83].map(jaw=>expose(jaw));
       // Raising the upper lip exposes enamel independently of jaw angle.
       // Compare apertures at the same cheek and lip pose.
       report[actor.role]=[...neutral,expose(1,{...smile,jaw:0}),expose(1,smile),
         expose(1,{...smile,jaw:.83}),expose(1,smile,true),expose(1,blink,true),expose(1,smile,true)];
     };
     arrivalActor(actor,4);
   }
   return report;
 })()`);
 for(const [role,counts] of Object.entries(report)){
   const [closed,parted,open,sealed,smiling,wide,looking,blink,again]=counts;
   assert.equal(sealed,0,role+' smile with closed jaw');
   if(role==='rook')assert.ok(smiling>30&&smiling<wide,JSON.stringify(counts));
   assert.ok(looking>50&&looking===again,role+' eye must reopen');
   assert.equal(blink,0,role+' at full closure');
   assert.equal(closed,0,role+' at rest');
   assert.ok(parted>0&&open>parted,role+' '+counts);
 }
 assert.deepEqual(Object.keys(report).sort(),['kade','rook']);
});

test('The settled Hearth camera keeps both faces and the cup registered to the painting',()=>{
 const run=open(new Map());
 const report=run(`(()=>{
   renderer.canvas={width:1672,height:941};
   const {camera,cast}=hearthBarParty('booth',4,'','',0);
   const [right,up,axis]=camera.basis,f=470.5/Math.tan(camera.fov/2);
   function pixel(pt){
     const delta=V.sub(pt,camera.eye),k=f/V.dot(delta,axis);
     return [Math.round(836+k*V.dot(delta,right)),Math.round(470.5-k*V.dot(delta,up))];
   }
   const cup=hearthBoothCups[0],marks={mug:pixel([cup.x,.85,cup.z])};
   for(const actor of cast.filter(a=>a.boothPortrait)){
     renderer.mesh=(key,build,pos,scale,basis)=>{
       if(!key.startsWith('arrival head '))return;
       const head=build(),project=q=>pixel(mountToWorld(q,pos,basis,scale));
       marks[actor.role]=project([0,.115,.123]);
       let top=Infinity;
       for(let i=0;i<head.e.length;i++)if(head.e[i]===-10){
         top=Math.min(top,project(head.p.slice(3*i,3*i+3))[1]);
       }
       marks[actor.role+'Crown']=top;
     };
     arrivalActor(actor,4);
   }
   return marks;
 })()`);
 // Painted centres in hearth-bar.webp. Bounds stop a camera or pose
 // regression. A matching anchor says nothing about skin or expression.
 for(const [id,x,y] of [['rook',619,327],['kade',1191,367],['mug',630,699]]){
   assert.ok(Math.hypot(report[id][0]-x,report[id][1]-y)<(id==='mug'?55:20),JSON.stringify(report));
 }
 assert.ok(Math.abs(report.rookCrown-115)<24&&Math.abs(report.kadeCrown-132)<24,JSON.stringify(report));
});

test('the aisle camera holds both pilots, the mug and the rear lamp as Rook sits and keeps his eyeline on the cut',()=>{
 const run=open(new Map());
 run(`function boothFrame(t,speaker){
   const room=hearthBarParty('booth',t,speaker,'',t,t),{camera,cast}=room,heads={};
   const [right,up,axis]=camera.basis,lens=Math.tan(camera.fov/2);
   function project(point){
     const v=V.sub(point,camera.eye),d=V.dot(v,axis);
     return [V.dot(v,right)/(1.6*d*lens),V.dot(v,up)/(d*lens),d];
   }
   renderer.mesh=(key,build,pos,scale,basis)=>{
     if(!key.startsWith('arrival head '))return;
     const nose=mountToWorld([0,.13,.11],pos,basis,scale);
     heads[key.slice(13).split(' ')[0]]={nose:project(nose),crown:project(mountToWorld([0,.267,0],pos,basis,scale)),
       facing:V.dot(right,basis[2])};
   };
   for(const who of cast.filter(a=>a.role==='rook'||a.role==='kade'))arrivalActor(who,t);
   return {...heads,table:[...hearthBoothCups.map(c=>[c.x,.78,c.z]),room.lamps[2].slice(0,3)].map(project)};
 }`);
 for(const time of [0,.5,1,1.55,2.1,2.5,4]){
   const shot=run("boothFrame("+time+",'Kade')");
   const {rook,kade,table}=shot;
   for(const [x,y,d] of [rook.nose,rook.crown,kade.nose,kade.crown,...table]){
     assert.ok(d>0&&Math.abs(x)<.97&&Math.abs(y)<.98,time+' '+JSON.stringify(shot));
   }
   assert.ok(rook.nose[0]<0&&kade.nose[0]>0);
   if(time>=2.5)assert.ok(rook.facing>0&&kade.facing<0);
 }
 const close=run("boothFrame(4,'Elias Rook')").rook;
 assert.ok(close.facing>0&&Math.abs(close.nose[0])<.55&&Math.abs(close.crown[1])<.98,JSON.stringify(close));
});

// scripts/play/hearth-next-step.mjs clicks through the same step in Chrome.
test('the handover close-up keeps its caption and the button that moves the story on',()=>{
 const run=open(new Map());skip(run);
 run("doAction('hearth:skip');doAction('hearth:lonner');doAction('dock:outfit');doAction('hearth:skip')");
 assert.equal(run('p.recruitment.bayView'),'pair');
 assert.match(run('ui.className'),/\bhearth-inspecting\b.*\bhearth-handover\b/);
 assert.match(run('ui.innerHTML'),/class="act primary"[^>]*data-action="hearth:next"|data-action="hearth:next"[^>]*class="act primary"/);
 const css=readFileSync(new URL('../src/interface-theme.css',import.meta.url),'utf8');
 const hides=css.indexOf('>button:not([data-action^="hearth:view-"]){display:none}');
 const shows=css.indexOf('.hearth-inspecting .actions>button.primary[data-action^="hearth:"]{display:inline-block}');
 assert.ok(hides>0&&shows>hides,'the later rule wins at equal specificity');
 assert.ok(css.includes('.hearth-handover .hearth-dialogue>:is(p,.eyebrow){display:block}'));
});
