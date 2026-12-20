import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {medicArt} from '../scripts/play/medic-measure.mjs';
import {medicLower,lowerLining} from '../scripts/play/medic-lower-details.mjs';
import {medicShirt} from '../scripts/play/medic-shirt-details.mjs';
import {prepareMedicStance} from '../scripts/play/medic-stance.mjs';
import {shirtBase} from '../scripts/play/medic-shirt-review.mjs';
import {topology} from '../scripts/play/medic-shirt-audit.mjs';
import {lowerAudit,lowerGroups,volume} from '../scripts/play/medic-lower-audit.mjs';
import {lowerSwatches} from '../scripts/play/medic-lower-pigment.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {feetAt,serveMedicLower,exportMedicLower} from '../scripts/play/medic-lower-review.mjs';

const fixture=id=>JSON.parse(readFileSync(join(medicArt,'../medic-'+id+'.json')));
const report=fixture('lower-06'),prior=fixture('shirt-05'),parts=medicLower();
const {ROOK_DONOR:donor,MEDIC_PORTRAIT:portrait,MEDIC_LOWER:site}=process.env;

test('medic 06 fits one fork and both ankles with all trim attached',()=>{
 assert.equal(digest(JSON.stringify(parts)),report.mesh);
 assert.equal(parts.length,report.parts);
 assert.equal(parts.reduce((n,m)=>n+m.triangles.length,0),report.triangles);
 assert.equal(new Set(parts.map(m=>m.name)).size,parts.length);
 for(const m of parts){
  const shape=topology(m);
  assert.deepEqual(shape,report.topology[m.name]);
  if(!shape.loops.length){
   assert.equal(volume(m),report.closed[m.name]);
   assert.ok(volume(m)>0,m.name);
  }
 }
 const lug=parts.find(m=>m.kind==='lug');
 const inverted={...lug,triangles:lug.triangles.map(([a,b,c])=>[b,a,c])};
 assert.ok(volume(inverted)<0);
 for(const ring of parts.filter(m=>m.kind==='eye')){
  const adjacent=Object.keys(report.joins).map(k=>k.split(' / ')).filter(links=>links.includes(ring.name)).flat();
  assert.ok(adjacent.some(k=>k.startsWith('Lace ')&&!k.startsWith('Lace tab ')));
  assert.ok(adjacent.some(k=>k.startsWith('Lace tab ')));
 }
 assert.equal(report.topology['Cargo trousers'].loops.length,3);
 assert.equal(parts.filter(p=>p.kind==='eye').length,32);
 assert.equal(parts.filter(p=>p.kind==='lace').length,28);
 assert.equal(parts.filter(p=>p.kind==='seat'&&p.name.startsWith('Seat pocket')).length,2);
 for(const kind of ['pouch','flap','hip','knee','stay'])assert.equal(parts.filter(p=>p.kind===kind).length,2);
 assert.equal(parts.filter(p=>p.kind==='lug').length,40);
 const groups=lowerGroups(report.topology,report.joins);
 assert.deepEqual(groups,report.groups);
 assert.equal(Object.values(groups).reduce((a,b)=>a+b),parts.length);
 const disconnected=Object.fromEntries(Object.entries(report.joins).filter(([k])=>!k.includes('Flap fold 1')));
 assert.throws(()=>lowerGroups(report.topology,disconnected),/Detached/);
 for(const m of lowerLining(parts)){
  const p=parts.find(p=>p.vertices===m.vertices);
  assert.deepEqual(m.triangles,p.triangles.map(([a,b,c])=>[a,c,b]));
 }
});

test('medic 06 keeps both heel and forefoot on the floor with room for each foot and hand',()=>{
 assert.deepEqual(report.base,prior.base);
 assert.equal(report.upper,digest(JSON.stringify(medicShirt())));
 assert.deepEqual(report.sources,prior.sources);
 for(const [name,hash] of Object.entries(report.sources))
  assert.equal(digest(readFileSync(join(medicArt,name+'.png'))),hash);
 for(const k of ['self','upper','between','body'])assert.equal(report.counts[k],0);
 for(const k of ['ankle','legs','hands','jacket','seat','footbed','upperBoot','heel','rightHem','leftHem'])
  assert.ok(report.gaps[k].mm>2);
 for(const foot of report.feet.bounds){
  assert.equal(foot.mm[1][0],0);
  assert.ok(foot.heel&&foot.forefoot);
 }
 for(const id of Object.keys(prior.results)){
  const m=report.results[id],r=report.feet.rows[id];
  assert.equal(m.samples,(m.rows[1]-m.rows[0]+1)*2);
  assert.ok(m.meanPx>=Math.abs(m.meanCentreShiftPx)-.001);
  assert.ok(m.meanPx<(id.startsWith('rear')?20:5));
  assert.ok(m.meanAbsoluteWidthErrorPx<(id.startsWith('rear')?15:6));
  for(const [i,observed] of r.painted.entries()){
   if(observed===null)assert.equal(r.differences[i],null);
   else{
    assert.ok(Math.abs(r.soles[i]-observed-r.differences[i])<.001);
    assert.ok(Math.abs(r.differences[i])<(id.startsWith('rear')?15:11));
   }
  }
 }
});

test('medic 06 independently samples cloth, sole, heel and laces over 24 turns',()=>{
 for(const id of ['front','rearPocket','leg','knee','shaft','heel','toe','sole','lace','eye'])
  assert.ok(report.swatches[id]>30);
 assert.equal(report.turns.length,24);
 assert.equal(new Set(report.turns.map(t=>t.png)).size,24);
 for(const [i,t] of report.turns.entries()){
  assert.equal(t.angle,i*15);
  assert.equal(t.exposed,0);
  assert.equal(t.clipped,0);
  assert.ok(t.fabric>60000&&t.reverse>=0&&t.extraCoverage<=t.reverse);
 }
 assert.ok(report.turns.some(t=>t.extraCoverage>0));
 assert.deepEqual(report.details.map(d=>d.angle),[0,45,90,180,270,'floor']);
});

test('regenerate medic 06 shell clearances, groups, shoe projections and material samples',
 {skip:!donor||!portrait},()=>{
 const fit=prepareMedicStance(donor);
 assert.deepEqual(shirtBase(fit,portrait).base,report.base);
 const audit=lowerAudit(fit.skin,medicShirt(),parts);
 for(const [key,value] of Object.entries(audit))assert.deepEqual(value,report[key]);
 assert.deepEqual(feetAt(fit.views,parts),report.feet);
 const maps=lowerSwatches(readShirtArt(medicArt),fit.views);
 assert.deepEqual(Object.fromEntries(Object.entries(maps).map(([id,m])=>[id,m.count])),report.swatches);
 assert.equal(Object.keys(maps).length,16);
 for(const map of Object.values(maps))assert.ok(map.mean.every(c=>c>=25&&c<153));
 assert.ok(maps.knee.mean[0]>maps.front.mean[0]+24);
 assert.ok(maps.toe.mean[0]>maps.shaft.mean[0]+7);
 for(const [a,b] of [['seat','rearPocket'],['cargo','grain'],['shaft','sole'],['knee','lace']])
  assert.ok(maps[a].distance.every((d,i)=>d||maps[b].distance[i]));
});

test('medic 06 read-only inspection includes eight pairs, 24 turns and six detail plates',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportMedicLower(null,null,site,null),/fresh/);
 assert.doesNotMatch(html,/"vertices"|"triangles"|\.obj|fetch\(/);
 const images=[...html.matchAll(/data:image\/png;base64,([\w+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
 assert.equal(images.length,46);
 for(let i=0;i<8;i++){
  const {width,height}=pngInfo(images[2*i]),render=pngInfo(images[2*i+1]);
  assert.equal(render.width,width*2);
  assert.equal(render.height,height*2);
 }
 for(const [i,view] of [...report.turns,...report.details].entries())assert.equal(digest(images[i+16]),view.png);
 const ui={overlay:{},mix:{value:'50'},large:{}},state={},out={};
 const document={getElementById:id=>ui[id],querySelector:()=>out,body:{
  classList:{toggle:(key,value)=>state[key]=value},style:{setProperty:(k,v)=>state[k]=v}}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 for(const value of [0,50,100]){
  ui.mix.value=String(value);ui.mix.oninput();
  assert.equal(out.textContent,value+'%');
  assert.equal(state['--amount'],value/100);
  assert.ok(state.overlay);
 }
 ui.large.checked=true;ui.large.oninput();assert.ok(state.large);
 ui.overlay.checked=false;ui.overlay.oninput();assert.equal(state.overlay,false);
 const server=serveMedicLower(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),report.page);
 assert.equal((await fetch(url+'/index.html',{method:'HEAD'})).status,200);
 assert.equal((await fetch(url+'/notes')).status,404);
 assert.equal((await fetch(url+'/body.obj')).status,404);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
});
