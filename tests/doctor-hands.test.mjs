import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {doctorArt} from '../scripts/play/doctor-measure.mjs';
import {doctorHandsAudit} from '../scripts/play/doctor-hands-audit.mjs';
import {doctorHandStudy,handCards,handRender} from '../scripts/play/doctor-hands-render.mjs';
import {handMaps,handSwatches} from '../scripts/play/doctor-hands-pigment.mjs';
import {exportDoctorHands} from '../scripts/play/doctor-hands-review.mjs';
import {nailAt} from '../scripts/play/doctor-hands.mjs';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';

const {ROOK_DONOR:donor,DOCTOR_04:portrait,DOCTOR_08:review}=process.env;
const read=name=>JSON.parse(readFileSync(join(doctorArt,'..',name+'.json')));
const report=read('doctor-hands-08'),prior=read('doctor-lower-07');

test('Doctor 08 records the fixed dressed fit, ten plates and all visible hand observations',()=>{
 for(const k of ['sheets','standing','jacket','lower'])assert.deepEqual(report[k],prior[k]);
 const hands=Object.values(report.views).filter(r=>r.marks);
 assert.equal(hands.length,14);
 assert.equal(Object.keys(report.views).length,20);
 assert.equal(hands.reduce((n,v)=>n+v.marks,0),280);
 assert.deepEqual(report.contact.cuts,{self:0,cuff:0,trousers:0,collar:0});
 assert.deepEqual(Object.keys(report.plates).sort(),Object.keys(report.nailSamples).sort());
 assert.equal(Object.keys(report.plates).length,10);
 assert.ok(Object.values(report.nailSamples).every(n=>n>500));
 assert.throws(()=>exportDoctorHands(undefined,doctorArt),/new directory/);
});

test('Doctor skin islands exclude the other eight sources, including padded texels',()=>{
 const sheets={};
 for(const source of ['face','body','rear']){
  const {width:w,height:h}=pngInfo(readFileSync(join(doctorArt,source+'.png')));
  sheets[source]={w,pixels:Buffer.alloc(w*h*4,255)};
 }
 for(const [i,[source,x,y,w,h]] of Object.values(handSwatches).entries()){
  const art=sheets[source];
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
   const p=4*(v*art.w+u);
   assert.equal(art.pixels[p],255);
   art.pixels[p]=i;
  }
 }
 const maps=handMaps(sheets,true);
 for(const [i,[key,map]] of Object.entries(maps).entries()){
  assert.ok(map.count>=report.pigment[key].samples);
  for(let j=0;j<map.rgb.length;j+=3)assert.equal(map.rgb[j],i);
 }
});

test('Doctor 04 portrait retained through the neckline',{skip:!portrait},()=>{
 const page=readFileSync(join(portrait,'index.html'),'utf8');
 const {model}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 assert.equal(digest(JSON.stringify(model)),report.portrait);
});

test('Doctor refines only the hands, retaining the fixed face, finger chains and cuff clearances',{skip:!donor},()=>{
 const study=doctorHandStudy(donor),{skin,body}=study;
 const {nailSamples,...expected}=report;
 assert.deepEqual(doctorHandsAudit(study),expected);
 assert.deepEqual(skin.digits,body.digits);
 for(const [i,p] of body.vertices.entries())if(!body.areas[i].endsWith('arm')||p[1]>=865)
  assert.deepEqual(skin.vertices[i],p);
 for(const f of skin.plates){
  const uv=nailAt(f,...f.center);
  assert.equal(uv.r,0);
  assert.ok(!nailAt(f,...f.center.map((x,i)=>x-4*f.n[i])));
  const plate=skin.vertices.filter(p=>nailAt(f,...p)?.r<1);
  assert.ok(plate.length>=8,f.key);
  assert.ok(plate.every(p=>skin.plates.every(q=>q===f||!nailAt(q,...p))));
 }
 const cards=handCards(study);
 const hand=cards.find(c=>c.id==='body-1-right');
 const visible=new Set();
 const rendered=handRender(study,hand,'finished',(_,x,y,z,k)=>{if(k)visible.add(k)});
 assert.ok(visible.has('right-thumb'));
 assert.notDeepEqual(rendered.pixels,handRender(study,hand,'bare').pixels);
 const face=cards.find(c=>c.id==='face-1');
 const neck=handRender(study,face),before=handRender(study,face,'initial');
 // Check the whole mouth and central chin in the front painting
 // (x219–315, y269–329). The sides already include exposed neck.
 for(let row=0;row<120;row++){
  const start=4*(row*neck.w+250),end=start+4*192;
  assert.deepEqual(neck.pixels.subarray(start,end),before.pixels.subarray(start,end));
 }
 assert.notDeepEqual(neck.pixels,before.pixels);
});

test('Doctor review pairs the same crops in each mode and exposes 24 synchronized turns',{skip:!review},()=>{
 const html=readFileSync(join(review,'index.html'),'utf8');
 assert.deepEqual(JSON.parse(readFileSync(join(review,'audit.json'))),report);
 let opacity;
 const el={finish:{value:'finished'},mix:{value:100},amount:{},angle:{},turn:{value:0},rotation:{},
  detail:{},zoom:{showModal(){this.open=true},close(){this.open=false}},close:{}};
 const cards=Array.from(html.matchAll(/<button type="button" data-view="([^"]+)"/g),([,view])=>{
  const img={getAttribute(){return this.src}};
  return {dataset:{view},querySelector:()=>img,innerHTML:view};
 });
 assert.deepEqual(cards.map(c=>c.dataset.view),Object.keys(report.views));
 const document={getElementById:id=>el[id],body:{style:{setProperty:(k,v)=>{opacity=v}}},querySelectorAll:()=>cards};
 runInNewContext(html.match(/<script>(.*?)<\/script>/s)[1],{document});
 const files=['index.html','audit.json'];
 function check(file,w,h){
  files.push(file);
  const {width,height}=pngInfo(readFileSync(join(review,file)));
  assert.deepEqual([width,height],[w,h]);
 }
 for(const card of cards){
  const key=card.dataset.view,[,,w,h]=report.views[key].crop;
  check(key+'-art.png',w,h);
  const zoom=key.startsWith('face')?2:key.startsWith('rear')?3:5;
  for(const mode of ['finished','bare','initial','plain']){
   el.finish.value=mode;el.finish.onchange();
   assert.equal(card.querySelector().src,key+'-'+mode+'.png');
   check(card.querySelector().src,w*zoom,h*zoom);
  }
  card.onclick();assert.ok(el.zoom.open);assert.equal(el.detail.innerHTML,key);el.close.onclick();
 }
 for(const mix of [0,50,100]){el.mix.value=mix;el.mix.oninput();assert.equal(opacity,mix/100)}
 for(let yaw=0;yaw<360;yaw+=15){
  el.turn.value=yaw;el.turn.oninput();
  assert.equal(el.rotation.src,'turn-'+yaw+'.png');
  check(el.rotation.src,900,510);
 }
 assert.deepEqual(readdirSync(review).sort(),files.sort());
});
