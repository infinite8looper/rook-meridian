import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {prepareSenet} from '../scripts/play/senet-measure.mjs';
import {senetStance} from '../scripts/play/senet-stance.mjs';
import {senetHands,senetFingers} from '../scripts/play/senet-hands.mjs';
import {handGroups,senetPalms,handPigment} from '../scripts/play/senet-palms.mjs';
import {gearViews} from '../scripts/play/senet-registration.mjs';
import {senetStandingErrors,roundedSenet} from '../scripts/play/senet-stance-audit.mjs';
import {shirtMaterials} from '../scripts/play/senet-shirt-audit.mjs';
import {senetTailoring} from '../scripts/play/senet-tailoring.mjs';
import {senetLegwear} from '../scripts/play/senet-trousers.mjs';
import {senetHarness} from '../scripts/play/senet-harness.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {radialField} from '../scripts/play/cast-strands.mjs';
import {sectionAxes} from '../scripts/play/senet-pigment.mjs';
import {readStanding,hairErrors} from '../scripts/play/senet-standing-audit.mjs';
import {senetDisplay,exportSenetStanding} from '../scripts/play/review-senet-standing.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,SENET_STANDING:site}=process.env;
const skip=!donor&&'Set ROOK_DONOR to the verified donor folder';
const review=!site&&'Set SENET_STANDING to the frozen 07 folder';
let study;
function fit(){
 if(!study){
  const data=prepareSenet(donor);
  const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
  const [before]=senetStance(data,weights);
  const views=gearViews(data.views),previous=senetStandingErrors(data,before,views);
  const after=senetHands(before,data.joints);
  study={data,before,after,views,previous};
 }
 return study;
}

test('Hand refinement preserves wrists and face, seating ten nail regions on the skin',{skip},()=>{
 const {before,after,data}=fit();
 assert.ok(after.vertices.length>before.vertices.length);
 for(const [i,p] of before.vertices.entries())if(p[1]>=878)assert.equal(after.vertices[i],p);
 const fingers=senetFingers(after);
 assert.equal(fingers.length,10);
 for(const [i,{id,chain,t,u,n,width,length}] of fingers.entries()){
  const thumb=id.endsWith('thumb'),side=i<5?'right':'left';
  assert.ok(id.startsWith(side));
  assert.equal(after.plates[i].faces.length,thumb?192:256);
  assert.ok(thumb?n[2]>.6:(i<5?n[0]:-n[0])>.15,id);
  assert.ok(width>1&&length>1);
  for(const v of [t,n,u])assert.ok(Math.abs(Math.hypot(...v)-1)<1e-6);
  for(const [j,p] of chain.entries())assert.deepEqual(data.joints[side+'-hand-'+(1+i%5*4+j)].rest,p);
 }
 const nail=new Set(after.nailFaces),hand=new Set(after.handFaces);
 assert.equal(nail.size,2432);
 assert.ok([...nail].every(i=>hand.has(i)));
 const [skin,palm,plates]=handGroups(after);
 assert.deepEqual([skin,palm,plates].map(m=>m.triangles.length),
  [after.triangles.length-hand.size,hand.size-nail.size,nail.size]);
 const index=new Map(after.vertices.map((p,i)=>[p,i]));
 const seen=new Set(after.triangles.map(t=>t.join()));
 for(const m of [skin,palm,plates])for(const t of m.triangles)
  assert.ok(seen.delete(t.map(i=>index.get(m.vertices[i])).join()));
 assert.equal(seen.size,0);
});

test('Compare finger and tip means at identical cameras and retain the worse rear outliers',{skip},()=>{
 const {data,after,previous,views}=fit();
 const errors=senetStandingErrors(data,after,views);
 for(const key of ['body','rear'])for(const field of ['fingers','tips']){
  const now=errors[key][field],old=previous[key][field];
  assert.equal(now.count,old.count);assert.ok(now.mean<old.mean);
 }
 assert.equal(errors.body.fingers.count,200);
 assert.equal(errors.rear.fingers.count,80);
 assert.ok(errors.body.fingers.mean<3.3&&errors.rear.tips.max<28);
});

test('Rounded hands clear each other, cuffs, thigh pockets and equipment',{skip},()=>{
 const {after}=fit();
 const vertices=[],triangles=[];
 for(const m of [after,...senetTailoring(),...senetLegwear(),...senetHarness()]){
  const offset=vertices.length;
  for(const p of roundedSenet(m).vertices)vertices.push(p);
  for(const t of m.triangles){
   const pts=t.map(i=>m.vertices[i]);
   if(pts.every(p=>p[1]<680)||pts.every(p=>p[1]>920)||pts.every(p=>Math.abs(p[0])<155))continue;
   triangles.push(t.map(i=>i+offset));
  }
 }
 const {hits,count}=crossings({vertices,triangles},()=>true,
  (a,b)=>a.t[0]<after.vertices.length||b.t[0]<after.vertices.length);
 assert.ok(count>50000);assert.deepEqual(hits,[]);
});

test('Finger materials use four masked crops, stay finite and lose cuff shadow when uncovered',{skip},()=>{
 const {after,views}=fit();
 const patches=senetPalms(shirtMaterials(['rear']),views);
 assert.deepEqual(Object.values(patches).map(p=>p.count),[1576,1454,1140,920]);
 const rows=senetFingers(after);
 for(const side of [1,-1]){
  const fingers=side===1?rows.slice(0,5):rows.slice(5);
  function shade(p,nail,cuffs){
   const out=[];
   handPigment(patches,fingers,...p,.8,nail,cuffs,out,[]);
   assert.equal(out.length,3);assert.ok(out.every(Number.isFinite));return out;
  }
  const wrist=[234*side,861,54];
  assert.ok(shade(wrist,false,true)[0]<shade(wrist,false,false)[0]);
  for(const f of fingers)assert.notDeepEqual(shade(f.base,true,true),shade(f.base,false,true));
 }
});

test('Hair error uses the total visible area of the 16-sample target',()=>{
 assert.deepEqual(hairErrors([1,0],[.5,.5],[.5,.5]),{area:1,one:1,four:0});
 assert.throws(()=>hairErrors([1],[1],[0]),/No visible hair/);
});

test('Outer curls grow from the fitted tie, and offscreen occluders survive cropping',{skip:review},()=>{
 const {model}=readStanding(site);
 const centre=[3,1623,-76],r=[81,90,61];
 const mass=model.find(m=>m.section==='tie');
 const ray=radialField(mass,centre,r);
 const coils=model.filter(m=>m.control==='coils');
 assert.equal(coils.length,104);
 for(const m of coils){
  const axes=sectionAxes(m);
  assert.ok(ray(axes[0].p.map((x,i)=>(x-centre[i])/r[i]))>1,m.name);
  assert.ok(axes.every(a=>a.scale>0&&a.scale<1e6),m.name);
 }
 const display=senetDisplay(model),off=()=>[-20,-20,0];
 const crop=display(()=>true,off,60,60,false);
 assert.equal(crop.filter(m=>m.layer==='harness').length,286);
 assert.equal(crop.filter(m=>m.section).length,2);
 assert.equal(display(k=>!['mass','harness'].includes(k),off,60,60,false).length,0);
});

test('Actual standing viewer restores pin, cameras, outer curls, fine sampling and comparison',{skip:review},async()=>{
 assert.throws(()=>exportSenetStanding('',site),/new study folder/);
 const {notes,el,context,paint,run}=await castViewer(site,'?view=rear-1&focus=right&marks&previous&fast');
 assert.equal(el('view').options.length,14);
 assert.equal(el('previous').checked,true);
 assert.equal(el('fine').checked,false);
 const frame=paint(),solid=el('solid');
 el('pinmode').checked=true;solid.onclick({clientX:123,clientY:149});
 el('comment').value='Synthetic hand';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,16);assert.equal(notes[0].focus,'right');
 el('previous').checked=false;el('previous').oninput();
 assert.ok(!paint().equals(frame));
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 const portrait=paint();
 el('coils').checked=false;el('coils').oninput();assert.ok(!paint().equals(portrait));
 el('fine').checked=true;el('fine').oninput();assert.ok(!paint().equals(portrait));
 el('saved').children[0].onclick();assert.ok(paint().equals(frame));
 assert.ok(el('previous').checked&&el('coils').checked&&!el('fine').checked);
 const state={};
 context.document.body.classList={toggle:(id,v)=>state[id]=v};
 context.document.body.style={setProperty:(id,v)=>state[id]=v};
 run('check.html');el('mix').value='42';el('mix').oninput();
 assert.equal(state.overlay,true);assert.equal(state['--mix'],.42);
 const html=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(html.split('data:image/png;base64,').length-1,40);
});
