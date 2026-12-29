import {digest} from '../scripts/play/reference-set.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {castViewer} from './cast-viewer-vm.mjs';
import {doctorArt,measureDoctor} from '../scripts/play/doctor-measure.mjs';
import {doctorStructure} from '../scripts/play/doctor-measure-audit.mjs';
import {doctorIslands,doctorFinish,doctorFinish04} from '../scripts/play/doctor-pigment.mjs';
import {exportDoctor} from '../scripts/play/review-doctor.mjs';
import {depthField} from '../scripts/play/cast-strands.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';

const {ROOK_DONOR:donor,DOCTOR_BASELINE:baseline,DOCTOR_PORTRAIT:original,DOCTOR_04:revision}=process.env;
const meta=JSON.parse(readFileSync(join(doctorArt,'reference.json')));
const detections=JSON.parse(readFileSync(join(doctorArt,'detections.json'))).views;
const views=Object.fromEntries(meta.rects.face.map((cell,i)=>['face-'+(i+1),{cell,width:512,height:512}]));
const marks=measureDoctor({meta,detections,views});
test('The doctor keeps unedited profile detections and reserves both obliques from triangulation',()=>{
 for(const p of Object.values(marks)){
  assert.ok(p.used.includes('face-1'));
  assert.ok(!p.used.includes('face-2')&&!p.used.includes('face-6'));
  assert.ok(p.xyz.every(Number.isFinite));
 }
 assert.equal(detections['face-3'].face[152][1],332.59);
 assert.equal(marks['face-152'].marks['face-3'][1],341);
 assert.deepEqual(marks['face-473'].used,['face-1','face-5']);
 assert.equal(marks['face-468'].visible[2]-marks['face-468'].xyz[2],16);
 assert.throws(()=>measureDoctor({meta:{role:'wrong'}}),/Arrivals doctor/);
});
test('Doctor pigment traces separate the lips, eyes, forehead, ears and silver hair before colour filters',()=>{
 const pixels=Buffer.alloc(1536*1024*4,255);
 const atlas=doctorIslands({w:1536,pixels},views,true);
 for(const [a,b] of [['face','lips'],['face','throat'],['face','hair'],['right','temple'],['rightEar','temple'],['rightEar','right'],['leftEar','left']]){
  const m=atlas[a],n=atlas[b];
  for(let i=0;i<m.distance.length;i++){
   if(!m.distance[i]&&!n.distance[i])assert.fail(a+' overlaps '+b+' at '+i%512+','+(i>>9));
   if(m.rgb[i*3]!==255)assert.fail('Unfilled texel '+i);
  }
 }
 for(const [x,y] of [[221,192],[310,191],[268,287],[229,165],[315,161]])assert.ok(atlas.face.distance[512*y+x]>0);
});
test('Changing painted features cannot change the skin behind the brow, eyes or mouth',()=>{
 const image={w:1536,pixels:Buffer.alloc(1536*1024*4,255)};
 const charts=doctorIslands(image,views,true);
 const sheets={face:image,doctor:charts};
 function shade(z,finish){
  const result=[];
  for(let y=1540;y<=1630;y+=6)for(let x=-38;x<=38;x+=4){
   const rgba=new Uint8ClampedArray([132,155,180,255]);
   finish([{kind:'skin'}],rgba,[0],[x,y,z],[1],1,1,sheets,views,true);
   result.push(rgba[0]);
  }
  return result;
 }
 const finishes=[doctorFinish,doctorFinish04];
 const cases=finishes.map(f=>[f,shade(-57,f),shade(100,f)]);
 charts.face.rgb.fill(7,3*512*155);
 charts.lips.rgb.fill(7);
 for(const [f,rear,front] of cases){
  assert.notDeepEqual(shade(100,f),front);
  assert.deepEqual(shade(-57,f),rear);
 }
});
for(const [version,site] of [['03',original],['04',revision]]){
const revised=version==='04';
test('Doctor '+version+' structure reproduces the gallery comparison', {skip:!donor||!baseline},()=>{
 const row=doctorStructure(donor,baseline,revised);
 assert.deepEqual(row,JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/doctor-structure-'+(revised?'04':'01')+'.json',import.meta.url))));
 assert.equal(row.structure.strictCrossings,0);
 for(const [key,rec] of Object.entries(row.structure.views)){
  const old=row.gallery.views[key];
  if(rec.profile){
   assert.equal(rec.profile.count,191);
   assert.ok(rec.profile.mean<old.profile.mean);
   assert.ok(rec.lobe.error<old.lobe.error);
   const near=key==='face-3'?0:1;
   assert.ok(rec.eyes[near].irisAndPupil>0&&rec.eyes[near].sclera>0);
   assert.deepEqual(rec.eyes[1-near],{irisAndPupil:0,sclera:0});
  }else assert.ok(rec.features.count===14&&rec.features.mean<old.features.mean);
 }
});
test('Doctor '+version+' exported brow and lash roots sit in skin and the mouth stays inside the lips', {skip:!site},()=>{
 const {model}=JSON.parse(readFileSync(join(site,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const [head]=model,front=depthField(head),inside=model.find(m=>m.kind==='mouth');
 const fibres=model.filter(m=>m.kind==='brow');
 assert.equal(fibres.length,revised?918:894);
 for(const m of fibres){
  const [a,b,c]=m.vertices;
  const [x,y,z]=a.map((v,i)=>(v+b[i]+c[i])/3);
  assert.ok(front(x,y)>z,m.name);
 }
 const mesh={vertices:head.vertices.concat(inside.vertices),
  triangles:head.triangles.concat(inside.triangles.map(t=>t.map(i=>i+head.vertices.length)))};
 const result=crossings(mesh,({hi,lo})=>hi[1]>1520&&lo[1]<1555&&hi[2]>90);
 assert.ok(result.count>4000);
 assert.deepEqual(result.hits,[]);
});
test('Doctor '+version+' supports a bare turn, gaze replay and gallery overlay without using the server log',{skip:!site},async()=>{
 const proof=JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/doctor-portrait-'+version+'.json',import.meta.url)));
 assert.equal(digest(readFileSync(join(site,'check.html'))),proof.comparison);
 assert.equal(digest(readFileSync(join(site,'index.html'))),proof.page);
 assert.throws(()=>exportDoctor('',site),/fresh output/);
 const {notes,el,context,paint,run}=await castViewer(site,'?view=face-1&marks');
 el('fine').checked=true;
 const full=paint();
 assert.equal(el('view').options.length,6);
 el('bare').onclick();
 assert.ok(!paint().equals(full));
 el('view').value='face-3';el('focus').value='gaze';el('view').onchange();
 const gaze=paint();
 el('pinmode').checked=true;el('solid').onclick({clientX:131,clientY:140});
 el('comment').value='Isolated gaze check';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,revised?10:9);
 if(revised){
  assert.equal(notes[0].flags[9],'1');
  el('fine').checked=false;
 }
 el('view').value='face-4';el('view').onchange();paint();
 assert.equal(el('focus').value,'full');
 el('saved').children[0].onclick();assert.ok(paint().equals(gaze));
 assert.equal(el('fine').checked,true);
 const state={};
 context.document.body.classList={toggle:(id,v)=>state[id]=v};
 context.document.body.style={setProperty:(id,v)=>state[id]=v};
 run('check.html');
 el('old').checked=true;el('old').oninput();
 el('mix').value='50';el('mix').oninput();
 assert.deepEqual(state,{old:true,overlay:true,'--opacity':.5});
});
}

test('The doctor’s nape shadow follows the hair switch after a turn',()=>{
 const face={w:1536,pixels:Buffer.alloc(1536*1024*4,255)};
 const sheets={face,doctor:doctorIslands(face,views,true)};
 const skin={kind:'skin'},hair={kind:'hair',control:'mass',vertices:[[43,1557,-30]]};
 function shade(meshes){
  const pixels=new Uint8ClampedArray([122,143,165,255]);
  doctorFinish04(meshes,pixels,[0],[43,1557,-26],[1],1,1,sheets,views,true);
  return pixels[0];
 }
 const bare=shade([skin]);
 assert.ok(shade([skin,hair])<bare);
 assert.equal(shade([skin]),bare);
});
