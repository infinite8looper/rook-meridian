import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {mairGear} from '../scripts/play/mair-apron-gear.mjs';
import {mairBibFront} from '../scripts/play/mair-apron.mjs';
import {mairWrap} from '../scripts/play/mair-wrap.mjs';
import {mairGearColors,mairGearMaps,mairGearHelpers,mairGearFinish} from '../scripts/play/mair-gear-pigment.mjs';
import {mairHideColors,mairHideMaps,mairHideHelpers,mairHideFinish} from '../scripts/play/mair-hide-pigment.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {mairArt} from '../scripts/play/mair-measure.mjs';
import {prepareMairStance} from '../scripts/play/mair-stance-review.mjs';

const gear=mairGear(mairBibFront);
const bib=mairWrap().find(p=>p.name.endsWith('apron breast'));
const sheets=readShirtArt(mairArt,['body','rear','face']);

test('Mair 05 closed bib hardware, turned cloth and pocket clear the real bib and one another at 0.001 mm',()=>{
 assert.equal(new Set(gear.map(m=>m.name)).size,gear.length);
 assert.equal(gear.filter(m=>m.name.endsWith('pocket rivet')).length,2);
 const vertices=[],triangles=[],index=new Map(),edges=new Set();
 for(const m of [...gear,bib]){
  assert.equal(m.layer,'apron');
  if(m!==bib)assert.equal(mairGearColors[m.kind],'#808080');
  const ids=m.vertices.map(p=>{
   const v=p.map(x=>+x.toFixed(3)),key=v.join();
   assert.ok(v.every(Number.isFinite));
   if(!index.has(key))index.set(key,vertices.push(v)-1);
   return index.get(key);
  });
  for(const face of m.triangles){
   const t=face.map(i=>ids[i]);
   assert.equal(new Set(t).size,3);
   triangles.push(t);
   if(m===bib||m.kind==='gearStitch')continue;
   for(let i=0;i<3;i++){
    const key=t[i]+'/'+t[(i+1)%3];
    assert.ok(!edges.has(key),m.name+' duplicate edge');
    edges.add(key);
   }
  }
 }
 for(const k of edges)assert.ok(edges.has(k.split('/').reverse().join('/')),'open edge '+k);
 const {hits}=crossings({vertices,triangles},()=>true);
 assert.deepEqual(hits.slice(0,3),[]);
 for(const kind of ['gearOchre','gearSilver']){
  const tool=gear.find(p=>p.kind===kind);
  const clearances=tool.vertices.map(([x,y,z])=>z-mairBibFront(x,y));
  assert.ok(Math.min(...clearances)>4&&Math.max(...clearances)<18);
  assert.ok(tool.vertices.some(p=>p[1]<1210)&&tool.vertices.some(p=>p[1]>1250));
 }
});

test('Mair 05 gear and wrap preserve separate islands, scuffs, surface ownership and offline replay',()=>{
 const m=mairGearMaps(sheets),h=mairHideMaps(sheets);
 const swatch=map=>[map.count,...map.base.map(Math.round)];
 assert.deepEqual([m.pocket,m.shaft,m.silver,m.linen,m.brass].map(swatch),
  [[870,79,61,49],[4,248,186,92],[6,161,154,146],[78,141,116,95],[30,159,127,100]]);
 assert.deepEqual([h.back,h.patch,h.skirt,h.nick,h.shirt,h.brass,h.horn].map(swatch),
  [[15035,88,67,55],[7830,88,67,54],[5896,79,62,52],[8,37,34,33],
   [130,135,110,91],[36,169,133,109],[36,121,96,78]]);
 const names=[...Object.keys(mairGearColors),...Object.keys(mairHideColors)];
 const n=names.length;
 const meshes=[...names.map(kind=>({kind,layer:'apron'})),
  {kind:'hide',layer:'coat'},{kind:'gearBuff',layer:'hair'},{kind:'wool',layer:'coat'}];
 const pixels=Uint8ClampedArray.from(meshes.flatMap(()=>[128,128,128,255]));
 const helpers=[...new Set([...mairGearHelpers,...mairHideHelpers]),mairGearFinish,mairHideFinish];
 const replay=runInNewContext(helpers.join('\n')+'\n;[mairGearFinish,mairHideFinish]');
 function dye(finishers,textured){
  const out=pixels.slice();
  const xyz=meshes.flatMap(m=>m.kind==='hide'?[75,618,162]:[-65,1184,211]);
  const ids=meshes.map((_,i)=>i);
  for(const fn of finishers)fn(meshes,out,ids,xyz,null,ids.length,1,sheets,{},textured,0,1);
  return out;
 }
 const offline=dye([mairGearFinish,mairHideFinish],true);
 assert.deepEqual(offline,dye(replay,true));
 assert.deepEqual(offline,dye(replay.slice().reverse(),true));
 assert.deepEqual(dye(replay,false),pixels);
 assert.deepEqual(offline.slice(n*4),pixels.slice(n*4));
 assert.deepEqual([...offline.slice(names.indexOf('hide')*4,names.indexOf('hide')*4+3)],[37,34,33]);
 for(let i=0;i<n;i++)assert.notDeepEqual(offline.slice(i*4,i*4+4),pixels.slice(0,4),names[i]);
});

test('Mair 05 pencil and cloth sit at measured front heights and remain visible on both obliques',
 {skip:!process.env.ROOK_DONOR&&'Set ROOK_DONOR'},()=>{
 const {views}=prepareMairStance(process.env.ROOK_DONOR);
 for(const [kind,target] of [['gearHide',[208,260,212,266]],['gearBuff',[251,282,203,272]]]){
  const pts=gear.find(p=>p.kind===kind).vertices.map(p=>project(views['body-1'],p));
  const ext=[0,1].flatMap(i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))]);
  assert.ok(ext.every((q,i)=>Math.abs(q-target[i])<2),kind+' '+ext);
 }
 // The obliques in 01 put the pencil closer to the axis. Preserve this
 // discrepancy at the 04 registration. Tolerances cover 21/12/18 px
 // horizontal residuals without recentring or deforming the tools.
 for(const [id,source,tolerance] of [['body-1',213.5,2],['body-2',198,23],['body-3',210,14],['body-6',129.5,20]]){
  const v=views[id],{sin:S,cos:C}=v;
  const at=p=>{
   const [x,y]=project(v,p);
   return [3*x,3*(y-188),p[0]*S+p[2]*C];
  };
  const model=[bib,...gear];
  shadeConstruction(model,at,{...mairHideColors,...mairGearColors},v.width*3,276,S,C,(_,p,ids,xyz,d,w)=>{
   const band=[];
   let silver=0,linen=0;
   for(let i=0;i<ids.length;i++){
    const kind=model[ids[i]].kind;
    if(kind==='gearOchre'&&Math.floor(i/(3*w))===19)band.push((i%w+.5)/3);
    if(kind==='gearBuff')linen++;
    if(kind==='gearSilver')silver++;
   }
   assert.ok(silver>80&&linen>3500&&band.length>8,id);
   const centre=(Math.min(...band)+Math.max(...band))/2;
   assert.ok(Math.abs(centre-source)<tolerance,id+' x207 = '+centre);
  });
 }
});

test('Mair 05 horn hole shading follows its own centre and seams affect nearby leather only',()=>{
 const button={kind:'brownHorn',layer:'apron',vertices:[[-153,1060,160],[-125,1088,175]]};
 const seam={kind:'wax',layer:'apron',vertices:[...Array(7).fill([30,720,160]),...Array(7).fill([30,740,160])]};
 const panel={kind:'hide',layer:'apron'};
 const replay=runInNewContext([...mairHideHelpers,mairHideFinish,'mairHideFinish'].join('\n'));
 const sample=(fn,wax)=>{
  const px=Uint8ClampedArray.from(Array(4).fill([128,128,128,255]).flat());
  fn([button,panel,...wax],px,[0,0,1,1],[-139,1074,167,-133,1074,167,30,730,159,72,730,159],
   null,4,1,sheets,{},true,0,1);
  return px;
 };
 const dyed=sample(replay,[seam]),plain=sample(replay,[]);
 assert.deepEqual(dyed,sample(mairHideFinish,[seam]));
 assert.ok(dyed[0]<dyed[4]*.5);
 assert.ok(dyed[8]<plain[8]*.8);
 assert.equal(dyed[12],plain[12]);
});
