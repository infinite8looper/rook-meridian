import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const common=`const w=world.find(e=>e.name==='Aster Chain');
 const slots=()=>wreckSelectableFittings(w).filter(m=>m.bay!=null);
 const sight=bay=>slots().find(m=>m.bay===bay);
 const loose=()=>world.filter(q=>!q.dead&&q.kind==='salvage'&&q.burialSerial===w.burialSerial);
 const ray=bay=>{const m=sight(bay),point=wreckFittingPosition(w,m),dir=[bay%2?-1:1,0,0];
  return {point,dir,origin:V.sub(point,V.mul(dir,100))}};
 const impact=(bay,damage,beam=false)=>{const {dir,origin}=ray(bay);
  if(beam){fireBeam(origin,dir,{range:150,damage,color:'#abc',kind:'laser',name:'survey'},0);return}
  const b={who:'player',damage,weaponKind:'laser'},hit=projectileImpact(b,origin,V.add(origin,V.mul(dir,150)),flight.pos);
  if(hit.entity!==w||hit.mount?.wreckBay!==bay)throw Error('wrong socket');
  resolveProjectileContact(b,hit)};
 const root=damage=>damageDawnStores(w,w.pos,damage);
`;
test('separate case damage, selected bay, one loose stack, then the hull fuse survive cold flight with partial recovery',()=>{
 const storage=new Map();let run=game({storage}).run;
 run("arrive('Omega-7');"+common+`flight.pos=V.add(w.pos,[0,40,-180]);focusId=w.id;updateEnvironment(0);updateDiscoveries();
 selectTargetFitting(w,sight(1));impact(0,250,true);impact(1,250);save();`);
 run=game({storage}).run;run("doAction('slot:free');"+common);
 assert.ok(run("w.trackedGun==='wreck-pod-1'&&graveState(w).podDamage[0]===250&&graveState(w).podDamage[1]===250&&!graveState(w).open&&loose().length===0"));
 run(`impact(0,350);save();const count=sight(1).integrity;`);
 assert.ok(run("w.trackedGun==='wreck-pod-1'&&!sight(0)&&slots().length===3&&count===59&&loose().length===1&&loose()[0].name==='Engine Components × 5'&&loose()[0].trainBay===undefined"));
 run=game({storage}).run;run("doAction('slot:free');"+common);
 run(`const item=loose()[0];p.cargo={Water:holdSize()-2};focusId=item.id;keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(3);save();`);
 assert.ok(run("p.cargo['Engine Components']===2&&loose()[0].name==='Engine Components × 3'&&!graveState(w).open"));
 run=game({storage}).run;run("doAction('slot:free');"+common);
 run("root(.75);const shut=!graveState(w).open;root(.75);save();");
 assert.ok(run("shut&&graveState(w).open&&slots().length===0&&loose().length===4&&loose().filter(q=>q.trainBay!=null).length===3&&loose()[0].name==='Engine Components × 3'"));
 run=game({storage}).run;run("doAction('slot:free');"+common);
 assert.deepEqual(Array.from(run("loose().map(q=>q.name)")),['Engine Components × 3','Engine Components × 5','Engine Components × 5','Engine Components × 4']);
});

test('an older pilot with an opened train and one collected pod resumes only its remaining freight',()=>{
 const storage=new Map(),run=game({storage}).run;
 run("arrive('Omega-7');"+common+`flight.pos=V.add(w.pos,[0,40,-180]);
 p.outerWreckStores={'Omega-7':{5:{open:true,claimed:2,bays:{0:3,1:0},bayReleaseAge:.25}}};save();`);
 const cold=game({storage}).run;cold("doAction('slot:free');"+common);
 assert.equal(cold('slots().length'),0);
 assert.deepEqual(Array.from(cold("loose().map(q=>q.trainBay+':'+q.name)")),['0:Engine Components × 3','2:Engine Components × 5','3:Engine Components × 4']);
 cold("damageDawnStores(w,w.pos,800,{wreckBay:1});root(100)");
 assert.equal(cold('loose().length'),3);
});
