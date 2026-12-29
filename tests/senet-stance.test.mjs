import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {panelEdges,patternRow,trimPanel} from '../scripts/play/cast-pattern.mjs';
import {prepareSenet} from '../scripts/play/senet-measure.mjs';
import {senetSkin} from '../scripts/play/senet-skin.mjs';
import {senetStance} from '../scripts/play/senet-stance.mjs';
import {roundedSenet,senetStandingErrors} from '../scripts/play/senet-stance-audit.mjs';
import {senetTailoring} from '../scripts/play/senet-tailoring.mjs';
import {senetTwill,senetWeave} from '../scripts/play/senet-twill.mjs';
import {shirtMaterials,shirtEdges} from '../scripts/play/senet-shirt-audit.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

const donor=process.env.ROOK_DONOR;
const skip=!donor&&'Set ROOK_DONOR to the verified CC0 donor directory';
let study,shirt;
function fit(){
 if(!study){
  const d=prepareSenet(donor),before=senetSkin(d)[0],original=structuredClone(d.views);
  const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
  const raw=senetStandingErrors(d,before,original);
  const skin=roundedSenet(senetStance(d,weights)[0]);
  study={d,before,skin,original,raw};
 }
 return study;
}
function pattern(){
 return shirt??=senetTailoring().map(roundedSenet);
}

test('Open cloth retains one shared diagonal cut vertex and a continuous edge',()=>{
 const square={vertices:[[-1,0,0],[1,0,0],[1,1,0],[-1,1,0]],triangles:[[0,1,2],[0,2,3]]};
 const half=trimPanel(square,x=>x);
 assert.equal(half.vertices.length,5);
 assert.equal(half.triangles.length,3);
 assert.deepEqual(panelEdges(half).map(r=>r.length),[5]);
 const along=trimPanel(square,(x,y)=>x+1-2*y);
 assert.equal(along.triangles.length,1);
 assert.throws(()=>panelEdges({...square,triangles:[[0,1,2],[0,1,3]]}),/Repeated/);
 assert.deepEqual(patternRow([[0,6,15],[5,8,19],[12,6,22]],5),[8,19]);
});

test('A shirt scan reports both sleeve edges at half coverage',()=>{
 const pixels=Buffer.alloc(4*20);
 for(let i=2;i<18;i++)pixels[i*4+3]=255;
 pixels[4+3]=127;pixels[4*18+3]=128;
 assert.deepEqual(shirtEdges([[[1,0],[19,0],[19,1],[1,1]]],pixels,20,0,0,0),
  {rows:[0,0],samples:2,meanPx:.5,p95Px:1,maxPx:1});
});

test('The 03 portrait remains fixed while the full fitted mesh clears its hands, toes and underarms',{skip},()=>{
 const {skin,before,d,original,raw}=fit();
 assert.equal(skin.areas.length,skin.vertices.length);
 assert.deepEqual(skin.eyes,before.eyes);
 let count=0;
 for(const [i,p] of before.vertices.entries())if(p[1]>=1415){
  count++;assert.deepEqual(skin.vertices[i],p.map(x=>+x.toFixed(3)));
 }
 assert.ok(count>16000);
 assert.deepEqual(crossings(skin,()=>true).hits,[]);
 for(const id in original)if(id.startsWith('face-'))assert.deepEqual(d.views[id],original[id]);
 for(const [id,chain] of Object.entries(skin.digits)){
  const [s,name]=id.split('-');
  const start=1+4*['thumb','index','middle','ring','pinky'].indexOf(name);
  assert.equal(chain.length,4);
  for(const [i,p] of chain.entries())assert.deepEqual(p,d.joints[s+'-hand-'+(start+i)].rest);
 }
 const shape=senetStandingErrors(d,skin,original),reprojected=senetStandingErrors(d,skin,d.views);
 assert.equal(raw.body.fingers.count,200);
 assert.equal(raw.rear.fingers.count,80);
 assert.ok(shape.body.tips.mean<raw.body.tips.mean);
 assert.ok(reprojected.body.tips.mean<4.1);
 assert.ok(reprojected.rear.tips.mean<raw.rear.tips.mean);
});

test('A single connected field shirt has exactly four openings, a left pocket and twelve snaps',()=>{
 const parts=pattern(),[main]=parts;
 const labels=new Set(parts.map(m=>m.name));
 assert.equal(labels.size,parts.length);
 for(const m of parts){
  assert.equal(m.layer,'shirt');
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)));
  assert.ok(m.triangles.every(t=>new Set(t).size===3&&t.every(i=>m.vertices[i])));
  const {hits}=crossings(m,()=>true);
  assert.equal(hits.length,0,m.name);
 }
 const openings=panelEdges(main);
 assert.equal(openings.length,4);
 assert.equal(openings.filter(edge=>edge.every(p=>p[1]>1350)).length,1);
 assert.equal(openings.filter(edge=>edge.every(p=>p[1]<930&&Math.abs(p[0])<186)).length,1);
 for(const sign of [-1,1])assert.equal(openings.filter(edge=>edge.every(p=>p[0]*sign>196)).length,1);
 const edgeCount=(main.triangles.length*3+openings.reduce((s,r)=>s+r.length,0))/2;
 assert.equal(main.vertices.length-edgeCount+main.triangles.length,-2);
 const links=main.vertices.map(()=>[]);
 for(const t of main.triangles)for(const i of t)links[i].push(...t);
 const seen=new Set([0]);
 for(const i of seen)for(const j of links[i])seen.add(j);
 assert.equal(seen.size,main.vertices.length);
 assert.equal(parts.filter(m=>m.kind==='brass').length,12);
 assert.ok(parts.find(m=>m.kind==='pocket').vertices.every(p=>p[0]<0&&p[2]>60));
 for(const side of ['Left','Right'])for(const part of ['folded collar','collar lining','gauntlet strip','cuff band','cuff snap','sleeve snap'])
  assert.ok(labels.has(side+' '+part));
});

test('Skin clears the shirt including inside return, bound edges, pocket and buttons after rounding',{skip},()=>{
 const {skin}=fit();
 const vertices=skin.vertices.slice(),triangles=skin.triangles.slice();
 for(const part of pattern()){
  const start=vertices.length;
  for(const p of part.vertices)vertices.push(p);
  for(const t of part.triangles)triangles.push(t.map(i=>i+start));
 }
 const n=skin.vertices.length;
 const result=crossings({vertices,triangles},({lo,hi})=>hi[1]>830&&lo[1]<1500,
  (a,b)=>(a.t[0]<n)!==(b.t[0]<n));
 assert.ok(result.count>200000);
 assert.deepEqual(result.hits,[]);
});

test('Sweeping the uncovered shirt through a turn never exposes the mannequin through cloth',{skip},()=>{
 const {skin}=fit(),parts=[skin,pattern()[0]];
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
  const project=([x,y,z])=>[284+z*S-x*C,1485-y,x*S+z*C];
  let exposed=0,covered=0;
  shadeConstruction(parts,project,{skin:'#aaaabb',ochre:'#444433'},568,652,S,C,(m,p,ids,xyz,depth)=>{
   for(let i=0;i<depth.length;i++){
    if(!depth[i])continue;
    if(ids[i]){covered++;continue}
    const y=xyz[i*3+1];
    if(y>924&&y<1355)exposed++;
   }
  });
  assert.ok(covered>98000);
  assert.equal(exposed,0,'angle '+yaw);
 }
});

test('Worn twill samples only the four traced fabric swatches',()=>{
 const sheets=shirtMaterials(),views={'rear-1':{cell:[0,0]},'rear-2':{cell:[543,0]}};
 const maps=senetTwill(sheets,views);
 assert.ok(maps.every(m=>m.count>.95*m.w*m.h));
 const marked=Buffer.alloc(sheets.rear.pixels.length);
 // Cyan would be rejected by the classifier. A bright orange impostor
 // also passes the colour test, so it must be excluded spatially.
 for(let i=0;i<marked.length;i+=4)marked.set([250,96,36,255],i);
 for(const [x,y,w,h] of [[264,584,74,82],[748,564,81,114],[355,362,47,106],[684,356,43,111]]){
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)marked.set([151,104,51,255],4*(u+v*1086));
 }
 const safe=senetTwill({rear:{w:1086,pixels:marked}},views);
 for(const m of safe)assert.ok(m.rgb.every((x,i)=>x===[151,104,51][i%3]));
 const out=[0,0,0],tmp=[];
 for(const m of pattern())for(let i=0;i<m.vertices.length;i+=131){
  senetWeave(maps,m.kind,...m.vertices[i],.82,out,tmp);
  assert.ok(out.every(Number.isFinite));
 }
});
