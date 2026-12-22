import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function play(index=7){
 const r=game();
 r(`p=newPilot('register');p.chapter=${index};p.port=null;p.system=Story[p.chapter].system;
 spawnLocal();enterFlight();startMission('story',p.chapter);advanceScene(true);
 const at=e=>flight.pos=V.add(e.pos,[0,0,-55]);
 const parcels=()=>world.filter(e=>e.wardCase&&!e.dead);
 const scan=()=>{at(obj());interact(obj())};
 const active=()=>[...flight.tractorTargets||[]].filter(e=>!e.dead).length;`);
 return r;
}
test('unplaced Azure pilot is clear of the suns and must approach the recorder',()=>{
 const r=play();
 assert.ok(r('azureSuns.every(s=>dist(s.pos,flight.pos)>s.atmosphere)'));
 assert.equal(r('obj().wardRig'),'intake');
 assert.ok(r('dist(obj().pos,flight.pos)>1500'));
 assert.equal(r('parcels().length'),0);
 r(`const gantry=world.find(e=>e.wardRig==='berths');at(gantry);interact(gantry)`);
 assert.equal(r('step().kind'),'scan');
 r('scan()');
 assert.equal(r('parcels().length'),3);
 assert.equal(r('new Set(parcels().map(e=>e.wardCase)).size'),3);
 assert.ok(r("world.some(e=>e.wardOpen)&&world.some(e=>e.wardRig==='berths')"));
});
test('area tractor settles physical cases only once and keeps the queued calls in order',()=>{
 const r=play();
 r('let playing=true;AudioDeck.isSpeaking=()=>playing;scan();collect(false);updateSalvageTractor(.37)');
 assert.equal(r('active()'),3);
 assert.equal(r('p.mission.n'),0);
 assert.equal(r('radio.speaker'),'Ada');
 assert.ok(r("parcels().every(e=>e.tractor.haul>0&&e.tractor.haul<1)"));
 r('updateSalvageTractor(1)');
 assert.equal(r("step().kind"),'dock');
 assert.equal(r("active()"),0);
 assert.ok(r('p.mission.wardSite.cases.every(q=>q.aboard)'));
 r('playing=false;updateRadio(.01)');
 assert.equal(r('radio.speaker'),'Vale');
 r('updateRadio(.01)');
 assert.equal(r('radio.speaker'),'Ena');
 r('buildStage(false)');
 assert.equal(r('parcels().length'),0);
 assert.equal(r("obj().name"),'Kyushu');
});
test('third case can go first and a pre-upgrade pilot still gets the remaining cases',()=>{
 const r=play();
 r(`scan();focusId=parcels()[2].id;collect(true);updateSalvageTractor(2);save();buildStage(false)`);
 assert.equal(r("parcels().map(e=>e.wardCase).join()"),'1,2');
 r("delete p.mission.wardSite;buildStage(false)");
 assert.equal(r("parcels().length"),2);
 assert.ok(r("parcels().includes(obj())"));
});
test('the anchor has real open bays and individual solid fingers',()=>{
 const r=play();
 r(`const rig=world.find(e=>e.wardRig==='berths'),axes=V.basis(rig.yaw,rig.pitch);
 const probe=(x,y,d)=>weaponRayContact(mountToWorld([x,y,-85],rig.pos,axes,1),axes[2],rig,d);`);
 for(const x of [-64,0,64]){
  assert.ok(r('probe('+(x-11)+',-6,50)&&probe('+(x+11)+',-6,50)'));
  assert.equal(r('!!probe('+x+',-6,50)'),false);
  assert.ok(r('probe('+x+',0,70)'));
 }
});
test('the courier drops a physical seal and Ada finishes across the cut before the next assignment',()=>{
 const r=play(8);
 assert.match(r('registerHint(step())'),/R targets hostiles/);
 r(`progressStage();const drop=p.mission.bearerDrop.pos.slice();for(let i=0;i<4;i++)progressStage();
 const seal=obj(),pay=p.credits;at(seal);AudioDeck.isSpeaking=()=>true;
 collect(true);updateSalvageTractor(.35)`);
 assert.ok(r("seal.bearerSeal&&seal.tractor.haul>0&&dist(seal.pos,drop)>0"));
 r("updateSalvageTractor(1)");
 assert.ok(r("cinema.frames[0].inProgress&&cinema.frames[0].speaker==='Ada'"));
 assert.equal(r("radio"),null);
 r('advanceScene(true);updateSalvageTractor(1)');
 assert.ok(r('p.credits===pay+Story[8].reward&&p.chapter===9&&!p.mission'));
});
test('both paper cameras carry paper UVs on a curved physical surface',()=>{
 const r=play();
 for(const sheet of ['sheet','orders','bond']){
  assert.ok(r(`(()=>{const m=Landmarks.ward('${sheet}');
   return m.uv.length===2*m.p.length/3&&m.uv.every(v=>v>=0&&v<=1)&&
    m.surfaceAtlas.startsWith('paper/')&&new Set(m.p.filter((x,i)=>i%3===2)).size>10})()`));
 }
});
test('fallback registry shots paint both sheets in front of the desk and show the seal only after recovery',()=>{
 const r=play(8);
 const stack=r(`(closing,t)=>{
  const chapter=Story[8],frames=closing?chapter.outro:chapter.scenes;
  const c=wardCamera({chapter,frames,number:9,index:closing?0:1},t);
  const faces=[];
  renderWard({gl:null,begin(){},finish(){},glow(){},mesh(key,build,pos,scale,basis,mode,color,texture,light,reveal,center){
   faces.push({key,depth:V.dot(c.basis[2],V.sub(center||pos,c.eye))});
  }},c);
  return faces.sort((a,b)=>b.depth-a.depth).map(f=>f.key).join(' ');
 }`);
 for(const t of [0,1.25,5.4,12]){
  assert.equal(stack(false,t),'ward-registry ward-file ward-file ward-orders ward-orders');
  assert.equal(stack(true,t),'ward-registry ward-file ward-file ward-orders ward-bond ward-seal');
 }
});
