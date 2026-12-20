import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {inflateSync} from 'node:zlib';
import {pngInfo,digest} from '../scripts/play/reference-set.mjs';
import {panelEdges} from '../scripts/play/cast-pattern.mjs';
import {doctorArt} from '../scripts/play/doctor-measure.mjs';
import {doctorShirtMaps,doctorSwatches} from '../scripts/play/doctor-shirt-pigment.mjs';
import {doctorShirtAudit} from '../scripts/play/doctor-shirt-audit.mjs';
import {doctorShirtControls} from '../scripts/play/doctor-shirt-review.mjs';

const {ROOK_DONOR:donor,DOCTOR_06:review}=process.env;
const report=JSON.parse(readFileSync(join(doctorArt,'../doctor-shirt-06.json')));
const prior=JSON.parse(readFileSync(join(doctorArt,'../doctor-stance-05.json')));

test('Doctor 06 uses the same eight views and checks 13 independent fasteners and all 24 yaw steps',()=>{
 assert.deepEqual(report.sheets,prior.sheets);
 assert.deepEqual(Object.keys(report.views),Object.keys(prior.cameras));
 for(const [id,row] of Object.entries(report.views)){
  assert.ok(row.rows>225&&row.mean>0&&row.mean<=row.max);
  if(id.startsWith('body'))assert.ok(row.mean<5);
 }
 assert.equal(report.fasteners.marks.length,13);
 assert.ok(report.fasteners.mean<1&&report.fasteners.marks.every(m=>m.error<3));
 assert.deepEqual(report.coverage.map(r=>r.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.ok(report.coverage.every(r=>r.visible===0&&r.cloth>100000));
});

test('Doctor uniform swatches and their filter taps remain inside their own material',()=>{
 const sheets={};
 for(const key of ['body','rear']){
  const {width:w,height:h}=pngInfo(readFileSync(join(doctorArt,key+'.png')));
  sheets[key]={w,pixels:Buffer.alloc(w*h*4,255)};
 }
 for(const [i,[file,x,y,w,h]] of Object.values(doctorSwatches).entries()){
  const sheet=sheets[file];
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
   const j=4*(sheet.w*v+u);
   assert.equal(sheet.pixels[j],255);
   sheet.pixels[j]=i;
  }
 }
 const maps=doctorShirtMaps(sheets);
 for(const [i,key] of Object.keys(doctorSwatches).entries()){
  const map=maps[key];
  assert.equal(map.count,report.pigment[key].samples);
  for(let j=0;j<map.rgb.length;j+=3)assert.equal(map.rgb[j],i);
 }
});

test('Doctor shirt rebuild clears the fixed stance with four openings, a connected shell and matching tape ends',{skip:!donor},()=>{
 const {model:{body,shirt},views,report:actual}=doctorShirtAudit(donor);
 assert.deepEqual(actual,report);
 assert.equal(digest(JSON.stringify({body,views})),report.stance);
 for(const [id,v] of Object.entries(views))assert.deepEqual(v.camera,prior.cameras[id].current);
 assert.deepEqual(actual.structure.cuts,{skin:0,shellSelf:0,trimToShell:0,trim:0,hardware:0});
 assert.equal(actual.structure.euler,-2);
 assert.equal(actual.structure.openings.length,4);
 const shell=shirt[0],adj=shell.vertices.map(()=>[]);
 for(const [a,b,c] of shell.triangles){adj[a].push(b,c);adj[b].push(c,a);adj[c].push(a,b)}
 const seen=new Set([0]);
 for(const i of seen)for(const j of adj[i])seen.add(j);
 assert.equal(seen.size,shell.vertices.length);
 for(const m of shirt){
  assert.ok(m.vertices.every(p=>p.every(Number.isFinite)));
  if(m.layer==='hardware')assert.equal(panelEdges(m).length,0);
  if(/ (pocket|flap|facing|armhole|shoulder seam|sleeve seam)$/.test(m.name))assert.equal(panelEdges(m).length,1,m.name);
 }
 const vertices=name=>shirt.find(m=>m.name===name).vertices;
 const back=vertices('Back identification band');
 for(const side of [1,-1]){
  const yoke=vertices('Yoke return '+side);
  const tape=vertices((side>0?'Right':'Left')+' pale shoulder tape');
  for(let j=0;j<=8;j++){
   assert.deepEqual(yoke[37*j],back[103*j+(side>0?102:0)]);
   assert.deepEqual(yoke[37*j+36],tape[36-j]);
  }
 }
});

test('Doctor uniform overlay, finish controls, turn and enlarged card run without writes',()=>{
 const el={zoom:{showModal(){this.open=true},close(){this.open=false}},close:{},detail:{},amount:{},angle:{},
  finish:{value:'finished'},mix:{value:'100'},turn:{value:'0'},rotation:{}};
 let mix;
 const image={getAttribute(){return this.src}};
 const card={dataset:{view:'body-1'},querySelector:()=>image,innerHTML:'pair'};
 const document={body:{style:{setProperty:(name,value)=>{mix=value}}},getElementById:id=>el[id],querySelectorAll:()=>[card]};
 runInNewContext('('+doctorShirtControls.toString()+')(document)',{document});
 assert.equal(image.src,'body-1-finished.png');
 el.mix.value='35';el.mix.oninput();
 assert.equal(mix,.35);
 for(const value of ['plain','noStuds','shell']){
  el.finish.value=value;el.finish.onchange();
  assert.equal(image.src,'body-1-'+value+'.png');
 }
 card.onclick();assert.equal(el.detail.innerHTML,'pair');assert.ok(el.zoom.open);
 el.close.onclick();assert.ok(!el.zoom.open);
 el.turn.value='345';el.turn.oninput();assert.equal(el.rotation.src,'turn-345.png');
});

test('Doctor read-only site has all reference pairs, layer choices and turn images',{skip:!review},()=>{
 const html=readFileSync(join(review,'index.html'),'utf8');
 assert.ok(html.includes(doctorShirtControls.toString()));
 assert.deepEqual(JSON.parse(readFileSync(join(review,'audit.json'))),report);
 const files=['index.html','audit.json'];
 for(const id of Object.keys(report.views)){
  assert.ok(html.includes('data-view="'+id+'"'));
  for(const mode of ['art','finished','noStuds','plain','shell'])files.push(id+'-'+mode+'.png');
 }
 for(const step of report.coverage)files.push('turn-'+step.yaw+'.png');
 assert.deepEqual(readdirSync(review).sort(),files.sort());
 for(const name of files)if(name.endsWith('.png')){
  const {width,height}=pngInfo(readFileSync(join(review,name)));
  if(name.startsWith('turn-'))assert.deepEqual([width,height],[580,732]);
  else assert.ok(width>=295&&height>=360);
 }
});

test('Doctor turn keeps the pockets and profile button stand against the jacket',{skip:!review},()=>{
 for(const {yaw} of report.coverage){
  // cast-png writes one IDAT with unfiltered RGBA rows.
  const buf=readFileSync(join(review,'turn-'+yaw+'.png'));
  const {width,height}=pngInfo(buf),stride=1+4*width;
  assert.equal(buf.toString('ascii',37,41),'IDAT');
  const data=inflateSync(buf.subarray(41,41+buf.readUInt32BE(33)));
  assert.equal(data.length,stride*height);
  // Outside the profiles there can be space between each arm and
  // the torso below the pocket. In profile check down to the hem band.
  const profile=yaw===90||yaw===270;
  const [first,last]=profile?[124,580]:[195,320];
  for(let y=first;y<=last;y++){
   const offset=y*stride;
   assert.equal(data[offset],0);
   let prior=-1;
   for(let x=0;x<width;x++){
    if(!data[offset+4*x+4])continue;
    if(prior!==-1&&prior+1!==x)assert.fail('Gap at '+yaw+'° x='+ (prior+1)+' y='+y);
    prior=x;
   }
   assert.ok(prior>=0);
  }
 }
});
