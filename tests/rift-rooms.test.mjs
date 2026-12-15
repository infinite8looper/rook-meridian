import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function shift(i){
 const {run}=game();
 run(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
  Math.random=seeded('post');
  function enterShift(i){
   const dest=letterOffices[i];arrive(dest.system);dockAt(laneRoutePort(dest.port));
   doAction('dock:bar');
  }
  const meetCook=()=>doAction('talkresident:'+residentRoom().people[0].id);
  const sing=()=>doAction('box27:song');
  const reloadShift=()=>{save();doAction('slot:'+p.slot);doAction('dock:bar')};
  enterShift(${i});`);
 return run;
}

for(const i of [0,1]){
 const home=i?'Brass':'Slate';
 test(home+' keeps the public clerk, changes shifts and retains the local contacts',()=>{
  const run=shift(i);
  assert.ok(run(`residentRoom()===riftRooms[${i}]&&quietOccupants().length===4&&ui.innerHTML.includes('box27:ask')
   &&ui.innerHTML.includes('box27:crew')&&ui.innerHTML.includes('dock:dispatch')`));
  run(`const initialRoster=JSON.stringify(quietOccupants());meetCook();doAction('box27:ask');sing()`);
  assert.ok(run(`!p.box27&&!ui.innerHTML.includes('box27:ask')&&!ui.innerHTML.includes('box27:song')`));
  run(`doAction('residentleave');doAction('box27:ask');reloadShift()`);
  assert.ok(run(`p.box27.phase==='watch'&&initialRoster===JSON.stringify(quietOccupants())
   &&pilotAddresses().people.some(e=>e.person===residentRoom().people[0])`));
  run(`const metHere=new Set();for(let n=0;n<20;n++){
   for(const r of quietOccupants())metHere.add(r.id);
   quietEnterRoom('concourse');quietEnterRoom('bar');
  }`);
  assert.ok(run('metHere.size===5'));
  assert.ok(run(`residentRoom().people.filter(q=>q.misn).every(q=>
   residentMissionOffer(q,seeded('abc'+q.id),q.id)?.barPatron.base===p.port)`));
  run(`p.slot='classic';p.chapter=12`);
  assert.ok(run('!residentRoom()'));
  assert.ok(run('p.chapter=13;!!residentRoom()'));
 });
 test(home+' can supply either half of the song across two saves without spending the receipt',()=>{
  const run=shift(i);
  run(`p.box27={phase:'open',plan:'${i?'keys':'lamps'}',proof:{to:${1-i}},waiting:{${i}:{to:${i},ship:'Special',load:'Tea',seal:3}}};
   const savedBag=JSON.stringify(p.box27.waiting);
   sing();`);
  assert.ok(run('!p.box27.song'));
  run('meetCook();sing();sing();doAction("box27:claim");reloadShift()');
  assert.ok(run(`p.box27.song?.from===${i}&&!p.box27.song.reply&&savedBag===JSON.stringify(p.box27.waiting)`));
  run(`enterShift(${1-i});meetCook()`);
  assert.match(run('ui.innerHTML'),/Carry the answer back/);
  run('sing();sing();reloadShift()');
  assert.ok(run('p.box27.song.reply&&!p.box27.song.finished'));
  run(`enterShift(${i});meetCook();sing();const count=p.log.length;sing()`);
  assert.ok(run(`count===p.log.length&&p.box27.song.finished&&ui.innerHTML.includes(riftVerse.join(' '))
   &&!riftSongLead(p.box27.song)&&savedBag===JSON.stringify(p.box27.waiting)`));
 });
 test(home+' offers a full room view with reduced motion and no animation canvas',()=>{
  const run=shift(i);
  run(`let watching=false;const panel={},ret={focus(){},remove(){}};
   ui.querySelector=key=>key==='.panel'?panel:ret;
   ui.classList.toggle=()=>watching=!watching;
   ui.insertAdjacentHTML=()=>{};
   toggleApronView()`);
  assert.ok(run('!dockVista&&watching&&panel.inert'));
  assert.ok(run('toggleApronView();!watching&&!panel.inert'));
 });
 test(home+' draws moving traffic every frame and releases the aperture on the way to the concourse',()=>{
  const run=shift(i);
  run(`let draws=0,frames=[];
   const c=residentRoom();
   renderer={canvas:{getContext(){},height:1080}};
   renderPortVista=()=>{draws++};
   openRiftBar(c);
   const quay=dockVista,at=worldClock;
   const tanker=createAsterTrader(1,'transport',0,32,false,true,berthFrame(quay.port).inside.slice());
   const b=berthFrame(quay.port);
   Object.assign(tanker,{docked:true,npcPort:{phase:'launchqueue',age:0,duration:3,
    port:quay.port.id,axis:b.axis,ticket:++portQueueTicket,berthRoute:{frame:b}}});
   for(let k=0;k<120;k++){
    const before=worldClock;
    updatePortDeparture(1/60);updatePortVista(1/60,worldClock===before);
    frames.push(draws);
   }`);
  assert.ok(run("quay.canteen===c&&quay.camera.interiorPort===quay.port&&tanker.npcPort.phase==='launch'"));
  assert.ok(run('Math.abs(worldClock-at-2)<1e-6&&frames.every((n,k)=>n===k+2)'));
  run(`delete renderer.canvas.getContext;doAction('dock:concourse')`);
  assert.ok(run('dockVista!==quay&&!dockVista.canteen'));
 });
 test(home+' launches cross the painted window after the bow clears the jamb',()=>{
  const run=shift(i);
  run(`const port=laneRoutePort(p.port),berth=berthFrame(port);
   const plan=portVistaPlan(sys(),port,portVistaRecord(p.port)),cam=riftBarCamera(port,plan,residentRoom());
   const rail={phase:'launch',axis:berth.axis,velocity:[0,0,0],start:berth.inside,end:berth.exit,duration:3};
   function pass(width,height){
    const vertical=Math.min(Math.tan(cam.fov/2),cam.maxHorizontalLens*height/width);
    const scale=Math.max(width/1672,height/941);
    const flightPath=[];
    for(let tick=0;tick<=180;tick++){
     const pos=npcPortPose(rail,tick/60).pos,d=V.sub(pos,cam.eye),z=V.dot(d,cam.basis[2]);
     const k=height/(2*vertical*z);
     const x=(width*(.5-.75)+k*V.dot(d,cam.basis[0]))/scale+.75*1672;
     const y=(height*(.5-.48)-k*V.dot(d,cam.basis[1]))/scale+.48*941;
     const visible=z>0&&(${i}?x>915&&x<1544&&y>163&&y<348:Math.hypot((x-1297)/190,(y-316)/194)<1);
     flightPath.push({x,y,visible,range:V.len(d)});
    }
    return flightPath;
   }`);
  assert.ok(run('cam.interiorPort===port'));
  for(const [width,height] of [[1920,1080],[1313,678],[667,275],[844,390]]){
   const path=run(`pass(${width},${height})`),through=path.filter(v=>v.visible);
   assert.equal(path[0].visible,false);
   assert.ok(path.every(v=>v.range>120));
   assert.ok(through.length>2,width+'px '+JSON.stringify(path.at(-1)));
   for(let j=1;j<through.length;j++)assert.ok(through[j].x<through[j-1].x&&through[j-1].x-through[j].x<10);
  }
 });
}
