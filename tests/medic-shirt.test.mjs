import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {once} from 'node:events';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {medicArt} from '../scripts/play/medic-measure.mjs';
import {prepareMedicStance} from '../scripts/play/medic-stance.mjs';
import {medicShirt} from '../scripts/play/medic-shirt-details.mjs';
import {medicSwatches} from '../scripts/play/medic-shirt-pigment.mjs';
import {topology,gaps,contacts,panelGap,closedSeams,fasteners} from '../scripts/play/medic-shirt-audit.mjs';
import {shirtBase,lining,exportMedicShirt,serveMedicShirt} from '../scripts/play/medic-shirt-review.mjs';

const read=name=>JSON.parse(readFileSync(join(medicArt,'../medic-'+name+'.json')));
const report=read('shirt-05'),prior=read('stance-04'),parts=medicShirt();
const {ROOK_DONOR:donor,MEDIC_PORTRAIT:portrait,MEDIC_SHIRT:site}=process.env;

test('medic 05 joins the neck, shell and two wrist cuffs exactly, including cut vertices',()=>{
 assert.equal(parts.filter(p=>p.kind==='cross').length,3);
 assert.ok(parts.find(p=>p.name==='Throat inset'));
 assert.ok(!parts.find(p=>p.name==='Chest square'));
 assert.ok(parts.filter(p=>p.name.startsWith('Cross')).every(p=>p.vertices.every(([x,y,z])=>z<0)));
 assert.ok(parts.find(p=>p.name==='Left chest welt').vertices.every(([x,y,z])=>x<0&&z>0));
 assert.equal(report.mesh,digest(JSON.stringify(parts)));
 assert.equal(new Set(parts.map(m=>m.name)).size,report.parts);
 assert.deepEqual(closedSeams(parts),report.joined);
 assert.equal(report.joined.euler,-2);
 assert.equal(report.joined.loops.length,4);
 assert.equal(report.triangles,parts.reduce((n,m)=>n+m.triangles.length,0));
 for(const m of parts){
  assert.deepEqual(topology(m),report.topology[m.name]);
  assert.equal(m.layer,'jacket');
  for(const t of m.triangles){
   const [a,b,c]=t.map(i=>m.vertices[i]);
   const [x,y,z]=b.map((n,i)=>n-a[i]),[p,q,r]=c.map((n,i)=>n-a[i]);
   assert.ok(Math.hypot(y*r-z*q,z*p-x*r,x*q-y*p)>1e-12,m.name);
  }
 }
 const inside=lining(parts);
 assert.equal(inside.length,report.lining);
 for(const m of inside){
  const p=parts.find(p=>p.vertices===m.vertices);
  assert.equal(m.kind,'lining');
  assert.deepEqual(m.triangles,p.triangles.map(([a,b,c])=>[a,c,b]));
 }
 const pinch={name:'pinch',vertices:[[],[],[],[],[]],triangles:[[0,1,2],[0,3,4]]};
 assert.throws(()=>topology(pinch),/Pinch/);
});

test('medic 05 retains 04, compares every standing painting and inspects 24 lined turns',()=>{
 assert.equal(report.base.geometry,prior.surface.geometry);
 assert.equal(report.base.head,prior.head.page);
 assert.equal(report.base.stance,prior.page);
 for(const id of ['body','rear'])assert.equal(report.sources[id],digest(readFileSync(join(medicArt,id+'.png'))));
 assert.equal(Object.keys(report.results).length,8);
 for(const [id,v] of Object.entries(prior.views)){
  assert.deepEqual(report.base.cameras[id],v.current);
  const r=report.results[id];
  assert.equal(r.samples,(r.rows[1]-r.rows[0]+1)*2);
  assert.ok(r.meanPx>=Math.abs(r.meanCentreShiftPx)-.001);
  assert.ok(r.meanPx<(id.startsWith('rear')?17:5.2));
 }
 assert.deepEqual(report.turns.map(t=>t.angle),Array.from({length:24},(_,i)=>15*i));
 assert.equal(new Set(report.turns.map(t=>t.png)).size,24);
 for(const t of report.turns){
  assert.ok(t.fabric>87000);
  assert.equal(t.clipped,0);
  assert.equal(t.exposed,0);
  assert.equal(t.missing,0);
 }
});

test('medic 05 keeps skin clear and fasteners seated, recording the patch offsets separately',()=>{
 const base=[[0,0,0],[8,0,0],[0,8,0]];
 assert.equal(panelGap(base,[[1,1,3],[2,1,4],[1,2,4]]),3);
 assert.equal(panelGap(base,[[3,-1,4],[5,-1,4],[4,-3,6]]),Math.sqrt(17));
 const {counts,details}=report.contacts;
 for(const k of ['body','shell','self'])assert.equal(counts[k],0);
 for(const pair of ['Pull bar 0 / Slider','Cuff tab 1 / Snap 1','Cuff tab -1 / Snap -1','Slider / Zipper facing','Bottom stop / Teeth 1','Teeth -1 / Zipper facing',
  'Back square / Badge vertical 0','Back square / Badge fold 1','Left chest welt / Orange piping'])
  assert.ok(details[pair]>0,pair);
 for(const row of Object.values(report.clearance.body))assert.ok(row.mm>=1);
 for(const [part,[min,max]] of Object.entries(report.clearance.attachments)){
  assert.ok(min>=0&&max>=min&&max<=14,part);
  if(!part.startsWith('Pull'))assert.ok(min<3.4&&max<8,part);
 }
 assert.equal(report.hardware.length,7);
 for(const m of report.hardware)assert.ok(m.error<(['body-1','body-4'].includes(m.id)?1.5:13));
});

test('medic 05 regenerates contact, source isolation, pose and pigment from local inputs',
 {skip:!donor||!portrait},()=>{
 const fit=prepareMedicStance(donor);
 assert.deepEqual(shirtBase(fit,portrait).base,report.base);
 assert.deepEqual(contacts(fit.skin,parts),report.contacts);
 assert.deepEqual(gaps(fit.skin,parts),report.clearance);
 assert.deepEqual(fasteners(parts,fit.views),report.hardware);
 const sheets=readShirtArt(medicArt),maps=medicSwatches(sheets,fit.views);
 assert.equal(Object.keys(report.swatches).length,16);
 for(const [key,m] of Object.entries(maps)){
  assert.equal(m.count,report.swatches[key]);assert.ok(m.count>74);
 }
 for(const [one,two] of [['badge','cross'],['sleeve','weave'],['chest','pipe'],['chest','tape'],['cap','stand'],['band','weave']])
  assert.ok(maps[one].distance.every((d,i)=>d||maps[two].distance[i]));
 // Mark the cutout of the cross on body-4 with an otherwise valid
 // contrast colour. No tap on the padded back may inherit that dye.
 const {pixels,w}=sheets.body,[l,t]=fit.views['body-4'].cell;
 for(let y=154;y<=182;y++)for(let x=156;x<=187;x++)
  pixels.set([254,227,70,255],4*(l+x+(t+y)*w));
 assert.deepEqual(medicSwatches(sheets,fit.views).back,maps.back);
});
test('medic 05 frozen controls, turn images and read-only routes',{skip:!site},async t=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),report.page);
 assert.throws(()=>exportMedicShirt(null,null,site,null),/fresh/);
 assert.doesNotMatch(html,/"vertices"|"triangles"|\.obj|fetch\(/);
 const images=[...html.matchAll(/data:image\/png;base64,([\w+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
 assert.equal(images.length,40);
 for(let i=0;i<8;i++){
  const {width,height}=pngInfo(images[2*i]),render=pngInfo(images[2*i+1]);
  assert.equal(render.width,width*2);
  assert.equal(render.height,height*2);
 }
 for(const [i,view] of report.turns.entries())assert.equal(digest(images[i+16]),view.png);
 const ui={overlay:{},mix:{value:'50'},large:{}},state={},out={};
 const document={getElementById:id=>ui[id],querySelector:()=>out,body:{
  classList:{toggle:(key,value)=>state[key]=value},style:{setProperty:(k,v)=>state[k]=v}}};
 runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document});
 ui.mix.value='73';ui.mix.oninput();ui.large.checked=true;ui.large.oninput();
 assert.equal(out.textContent,'73%');
 assert.deepEqual(state,{'--amount':.73,overlay:true,large:true});
 ui.overlay.checked=false;ui.overlay.oninput();assert.equal(state.overlay,false);
 const server=serveMedicShirt(site);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal(digest(await (await fetch(url)).text()),report.page);
 assert.equal((await fetch(url+'/index.html',{method:'HEAD'})).status,200);
 assert.equal((await fetch(url+"/notes")).status,404);
 assert.equal((await fetch(url+'/body.obj')).status,404);
 assert.equal((await fetch(url,{method:'POST'})).status,403);
});
