import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import {doctorArt} from '../scripts/play/doctor-measure.mjs';
import {doctorShirtControls} from '../scripts/play/doctor-shirt-review.mjs';
import {lowerMaps,lowerSwatches} from '../scripts/play/doctor-lower-pigment.mjs';
import {doctorLowerAudit,topology} from '../scripts/play/doctor-lower-audit.mjs';
import {exportDoctorLower} from '../scripts/play/doctor-lower-review.mjs';
import {pngInfo,digest} from '../scripts/play/reference-set.mjs';

const {ROOK_DONOR:donor,DOCTOR_07:review}=process.env;
const read=name=>JSON.parse(readFileSync(join(doctorArt,'..',name+'.json')));
const report=read('doctor-lower-07'),prior=read('doctor-shirt-06');

test('Doctor 07 holds the stance, jacket and eight paintings fixed across a fully covered turn',()=>{
 assert.equal(report.standing,prior.stance);
 assert.equal(report.jacket,prior.shirt);
 assert.deepEqual(report.sheets,prior.sheets);
 assert.deepEqual(Object.keys(report.views),Object.keys(prior.views));
 assert.deepEqual(report.turn.map(r=>r.yaw),Array.from({length:24},(_,i)=>15*i));
 assert.ok(report.turn.every(r=>!r.visible&&!r.missing));
 assert.ok(report.turn.some(r=>r.underside>0));
 for(const [id,row] of Object.entries(report.views)){
  assert.ok(row.rows>435&&row.mean>0&&row.mean<(id.startsWith('rear')?11:6));
  assert.ok(row.overlap.boots>.64&&row.overlap.knees>.79&&row.overlap.hips>.87);
  assert.ok(Math.abs(row.soleDelta)<11);
 }
 assert.throws(()=>exportDoctorLower('unused',doctorArt),/new directory/);
});

test('Doctor 07 vertex link check detects two sealed fans sharing a point',()=>{
 const tetra=[[0,1,2],[0,3,1],[0,2,3],[1,3,2]];
 const other=tetra.map(t=>t.map(j=>j?j+3:0));
 const shape=topology({vertices:Array(7),triangles:[...tetra,...other]});
 assert.equal(shape.connected,true);
 assert.deepEqual(shape.rings,[]);
 assert.equal(shape.pinches,1);
});

test('Doctor cargo fabric, stitches, hardware, leather and rubber have independent pigment taps',()=>{
 const sheets={};
 for(const source of ['body','rear']){
  const {width:w,height:h}=pngInfo(readFileSync(join(doctorArt,source+'.png')));
  sheets[source]={w,pixels:Buffer.alloc(w*h*4,255)};
 }
 for(const [i,[source,x,y,w,h]] of Object.values(lowerSwatches).entries()){
  const art=sheets[source];
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
   const p=4*(v*art.w+u);
   assert.equal(art.pixels[p],255);
   art.pixels[p]=i;
  }
 }
 const maps=lowerMaps(sheets);
 for(const [i,[kind,map]] of Object.entries(maps).entries()){
  assert.equal(report.pigment[kind].samples,map.count);
  for(let j=0;j<map.rgb.length;j+=3)assert.equal(map.rgb[j],i);
 }
});

test('Doctor trousers fit under the hem and over the boots with clear hands, heels and laces',{skip:!donor},()=>{
 const {model,views,report:actual}=doctorLowerAudit(donor);
 assert.deepEqual(actual,report);
 const {body,lower,shirt}=model;
 assert.equal(digest(JSON.stringify({body,views})),prior.stance);
 assert.equal(digest(JSON.stringify(shirt)),prior.shirt);
 const {structure,clearance}=actual;
 assert.deepEqual(structure.cuts,{skin:0,hands:0,jacket:0,self:0,trim:0,ankle:0,sole:0});
 assert.equal(structure.pinches,0);
 assert.deepEqual(structure.disconnected,[]);
 assert.deepEqual(structure.shells.map(m=>[m.euler,m.rings.length]),[[-1,3],[0,2],[1,1],[0,2],[1,1]]);
 for(const [k,v] of Object.entries(clearance))if(k!=='ground')assert.ok(v>1,k);
 assert.equal(clearance.ground,0);
 for(const side of ['Right','Left']){
  const get=name=>lower.find(m=>m.name===side+' '+name);
  const upper=get('boot'),sole=get('sole');
  assert.deepEqual(upper.vertices.slice(0,128),sole.vertices.slice(-128));
  for(const end of [-1,1])assert.ok(sole.vertices.some(([,y,z])=>y===0&&z*end>55));
  for(const piece of ['heel counter','cargo flap','cargo pouch','toe cap seam','seat pocket'])assert.ok(get(piece));
 }
 const laces=lower.filter(m=>m.layer==='laces');
 assert.equal(laces.length,24);
 assert.equal(lower.filter(m=>m.kind==='stud07').length,28);
 assert.ok(laces.every(m=>topology(m).rings.length===0));
});

test('Doctor lower review replays layer choices, overlays, enlargement and turn in the exported page',{skip:!review},()=>{
 const html=readFileSync(join(review,'index.html'),'utf8');
 assert.deepEqual(JSON.parse(readFileSync(join(review,'audit.json'))),report);
 assert.ok(html.includes(doctorShirtControls.toString()));
 const files=['index.html','audit.json'];
 let opacity;
 const el={finish:{value:'finished'},mix:{value:100},amount:{},angle:{},turn:{value:0},rotation:{},
  detail:{},zoom:{showModal(){this.open=true},close(){this.open=false}},close:{}};
 const image={getAttribute(){return this.src}};
 const card={dataset:{view:'rear-2'},querySelector:()=>image,innerHTML:'pair'};
 const document={getElementById:id=>el[id],body:{style:{setProperty:(k,v)=>{opacity=v}}},querySelectorAll:()=>[card]};
 runInNewContext(html.match(/<script>(.*?)<\/script>/s)[1],{document});
 for(const mode of ['finished','plain','unlaced','base']){
  assert.ok(html.includes('value="'+mode+'"'));
  el.finish.value=mode;el.finish.onchange();
  assert.equal(image.src,'rear-2-'+mode+'.png');
  for(const id of Object.keys(report.views))files.push(id+'-'+mode+'.png');
 }
 for(const mix of [0,50,100]){el.mix.value=mix;el.mix.oninput();assert.equal(opacity,mix/100)}
 card.onclick();assert.ok(el.zoom.open);assert.equal(el.detail.innerHTML,'pair');el.close.onclick();
 for(const id of Object.keys(report.views))files.push(id+'-art.png');
 for(const {yaw} of report.turn){
  el.turn.value=yaw;el.turn.oninput();
  assert.equal(el.rotation.src,'turn-'+yaw+'.png');
  files.push(el.rotation.src);
 }
 assert.deepEqual(readdirSync(review).sort(),files.sort());
});

test('Doctor cargo flaps show no background through thigh panels in either profile',{skip:!review},()=>{
 for(const angle of [90,270]){
  const buf=readFileSync(join(review,'turn-'+angle+'.png'));
  const {width,height}=pngInfo(buf);
  assert.deepEqual([width,height],[560,1040]);
  const stride=width*4+1;
  assert.equal(buf.toString('ascii',37,41),'IDAT');
  const pixels=inflateSync(buf.subarray(41,41+buf.readUInt32BE(33)));
  for(let y=60;y<=850;y++){
   assert.equal(pixels[y*stride],0);
   let last=-1;
   for(let x=0;x<width;x++){
    if(!pixels[y*stride+x*4+4])continue;
    if(last!==-1&&last+1!==x)assert.fail('Clear pixel at '+angle+'° row '+y);
    last=x;
   }
   assert.ok(last>0);
  }
 }
});
