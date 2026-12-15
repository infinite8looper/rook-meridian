import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function atIvory(){
 const {run}=game();
 run(`mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  Math.random=seeded('photograph');
  arrive('Galileo');
  p.rep['Lane Hackers']=35;p.rep['Liberty Rogues']=25;p.rep.Hogosha=40;p.hullRegistry=101;
  dockAt(laneRoutePort('Leiden Base'));
  const act=doAction,meet=()=>{act('dock:bar');act('talkresident:maud')};
  const reload=()=>{save();startPilot('free')},key=k=>keyFlight(k,{});
  function travel(){
   let i=0;
   while(mode==='flight'&&flight.auto&&i++<1800)updateFlight(1/30);
   if(i>=1800)throw Error('Could not reach '+target()?.name);
  }
  function settle(){for(let i=0;i<30;i++)updateFlight(1/30)}
  act('dock:bar');`);
 return run;
}

test('Maud keeps the coat hooks, while public services and the two guest seats stay independent',()=>{
 const run=atIvory();
 assert.ok(run("ui.innerHTML.includes('Hear another rumor')&&quietOccupants().length===3"));
 run("act('ivory:take');act('talkresident:maud');act('ivory:file')");
 assert.ok(run("!p.ivoryPrint&&ui.innerHTML.includes('Take the camera')"));
 run(`act('ivory:take');act('residentleave');
  function seat(kind){
   for(let i=0;i<70;i++){
    if(quietOccupants()[0].id!=='maud')throw Error('Lost the counter');
    const guest=quietOccupants().find(r=>r.offer?.kind===kind);
    if(guest)return guest.id;
    act('dock:market');act('dock:bar');
   }
   throw Error('No seat for '+kind);
  }
  const courier=seat('knowledge'),before=p.credits;
  act('talkresident:'+courier);act('residentaccept:'+courier);act('residentaccept:'+courier);`);
 assert.ok(run("courier==='nicob'&&residentReportKnown('ivorySable')&&p.credits===before-650"));
 run("act('residentleave');const clerk=seat('bribe');p.rep['Liberty Rogues']=-1;act('talkresident:'+clerk);act('residentaccept:'+clerk)");
 assert.ok(run("clerk==='dari'&&p.credits===before-650"));
 run(`act('residentleave');const reader=seat('mission');act('talkresident:'+reader);act('residentaccept:'+reader)`);
 assert.ok(run("reader==='fio'&&p.mission&&p.ivoryPrint.views.length===0&&!ivoryTarget()"));
 run(`const job=p.mission.def.key;act('launch');finishApproach();openPage('log')`);
 assert.ok(run("ui.innerHTML.includes('ivory:select')"));
 run("act('ivory:select')");
 assert.ok(run("mode==='flight'&&target()?.ivoryCamera&&p.mission.def.key===job"));
});

for(const ending of ['file','shade']){
 test('Six windows · fly both exposures, reload en route and deliver once · '+ending,()=>{
  const run=atIvory();
  run("act('talkresident:maud');act('ivory:take');act('launch');finishApproach();key('KeyN');key('KeyO')");
  assert.ok(run("target()?.name.startsWith('West')&&!p.ivoryPrint.views.length"));
  run("key('F2');for(let i=0;i<24;i++)updateFlight(1/30);reload()");
  assert.ok(run("flight.auto===target().id&&target().ivoryCamera"));
  run("travel();key('KeyO')");
  assert.ok(run("!p.ivoryPrint.views.length&&ivoryOrders()[1].includes('Slow')"));
  run("settle()");
  assert.ok(run("ivoryOrders()[1].includes('Camera steady')"));
  run(`const lamps=()=>Landmarks.lensQuarter('B').rooms.map(room=>lensRoomLit(room,worldClock));
   const west=lamps().slice(0,3);key('KeyO');const first=JSON.stringify(p.ivoryPrint.views);
   reload();key('KeyO');`);
  assert.ok(run("target().name.startsWith('East')&&JSON.stringify(p.ivoryPrint.views)===first"));
  run("key('KeyN');key('F2');travel();settle();const east=lamps().slice(3,6);key('KeyO')");
  assert.ok(run(`JSON.stringify(p.ivoryPrint.views.map(v=>v.lamps))===JSON.stringify([west,east])
   &&!world.some(e=>e.ivoryCamera&&!e.dead)`));
  run("key('KeyN');key('F3');travel()");
  assert.equal(run("mode"),'approach');
  run("finishApproach();meet();const credits=p.credits,prints=JSON.stringify(p.ivoryPrint.views)");
  assert.ok(run("ui.innerHTML.includes('data-ivory-print')&&ui.innerHTML.includes('Flat 6')"));
  if(ending==='file')checkPhotographs(run);
  run(`act('ivory:${ending}');act('ivory:file');act('ivory:shade');act('ivory:take');reload();meet()`);
  assert.ok(run(`p.credits===credits+900&&p.ivoryPrint.ending==='${ending}'&&prints===JSON.stringify(p.ivoryPrint.views)
   &&!ivoryLog()&&!ui.innerHTML.includes('ivory:shade')`));
  assert.ok(run(`[10,50,100,150].every(t=>Landmarks.lensQuarter('B').rooms.every((r,i)=>
   ivoryRoomLight(i,r,t)===([2,5].includes(i)?${ending==='file'}:lensRoomLit(r,t))))`));
 });
}

function checkPhotographs(run){
 // The view uses the actual position at shutter time, including the
 // distance left by Go To. Test both panes of every selected window.
 run(`const q=Landmarks.lensQuarter('B'),rock=Landmarks.lensFragment('B');
  const cv={el:{clientWidth:450,clientHeight:300},ivory:{index:0}};
  let draws=0,plates=[],view,scale;
  const r={images:new Map(),begin(cam){plates=[];view=cam;scale=null},
   mesh(key,make,pos,size){
    if(scale&&size!==scale)throw Error('Mismatched glass and lamps');
    plates.push(make());scale=size;
   },finish(){draws++}};
  for(const [side,{eye,lamps}] of p.ivoryPrint.views.entries()){
   for(const aspect of [.72,1.5,3.7])for(let ci=0;ci<4;ci++){
    const index=side*4+ci,camera=ivoryCamera(eye,index,aspect,q.rooms);
    cv.el.clientWidth=300*aspect;cv.ivory.index=index;
    drawIvoryPrint(cv,r);drawIvoryPrint(cv,r);
    if(dist(view.eye,V.mul(eye,scale))>.000001)throw Error('Wrong camera scale');
    if(!plates.includes(q)||!plates.includes(rock))throw Error('Missing facade');
    for(let i=side*3;i<side*3+3;i++){
     const lamp=q.rooms[i].light;
     if(plates.includes(lamp)!==lamps[i%3])throw Error('Wrong exposure');
     if(ci&&ci!==i%3+1)continue;
     for(const j of [0,18]){
      const end=V.mul(V.add(lamp.p.slice(j,j+3),lamp.p.slice(j+6,j+9)),.5);
      const dir=V.unit(V.sub(end,eye)),limit=dist(end,eye)-.002;
      if(meshContact(rock,eye,dir,limit)||meshContact(q,eye,dir,limit))throw Error('Hidden pane');
      const [x,y,z]=camera.basis.map(a=>V.dot(a,dir));
      // Check that 3 cm of relief survives the GPU depth projection.
      const depth=m=>Math.round((1-.15/(m*z*scale))*(2**24-1));
      if(depth(limit+.03)<=depth(limit)||limit*z*scale<=.15)throw Error('Unresolved glass depth');
      if(Math.max(Math.abs(x/aspect),Math.abs(y))>=z*Math.tan(camera.fov/2))throw Error('Cropped pane');
     }
    }
   }
  }`);
 assert.equal(run("draws"),24);
}
