import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import {digest,pngInfo} from '../scripts/play/reference-set.mjs';
import {selectMode} from '../scripts/play/cast-stance-audit.mjs';
import {medicArt} from '../scripts/play/medic-measure.mjs';
import {prepareMedicStance,crown,sides} from '../scripts/play/medic-stance.mjs';
import {medicHead,auditMedicStance} from '../scripts/play/medic-stance-audit.mjs';
import {serveMedicStance,exportMedicStance} from '../scripts/play/medic-stance-review.mjs';

const read=name=>JSON.parse(readFileSync(join(medicArt,'..','medic-'+name+'.json')));
const report=read('stance-04'),portrait=read('portrait-03');
const {ROOK_DONOR:donor,MEDIC_PORTRAIT:head,MEDIC_STANCE:site}=process.env;
const review=site?false:'Set MEDIC_STANCE to the archived page';
const page=()=>readFileSync(join(site,'index.html'),'utf8');

test('Medic 04 carries her 03 portrait and one continuous manifold',()=>{
 assert.equal(report.head.page,portrait.page);
 assert.equal(report.head.geometry,portrait.geometry);
 assert.deepEqual(report.head.seam,{coincident:3,collapsed:4});
 assert.equal(report.head.scaleToNominal*crown,1675);
 assert.equal(report.head.crownMm,crown);
 assert.equal(report.head.nominalMm,read('01/reference').height);
 assert.equal(report.head.fibres,portrait.fibres);
 for(const [name,hash] of Object.entries(report.head.sources))assert.equal(digest(readFileSync(join(medicArt,name))),hash);
 const {initial,current,topology}=report.surface;
 assert.equal(topology.euler,2);
 assert.equal(2*topology.edges,3*topology.triangles);
 assert.equal(initial.crossings,345);assert.equal(current.crossings,0);
 assert.ok(Object.values(current.handThighVertexGapMm).every(d=>d>32));
});

test('Medic 04 compares wrist centres, fingers and camera changes on the eight painted cells',()=>{
 assert.deepEqual(report.order,['initial','camerasOnly','stanceOnly','current']);
 const {body,rear}=report.sheets;
 assert.equal(body.current.pose.n,60);
 assert.equal(body.current.fingers.n,200);
 assert.equal(body.current.tips.n,50);
 assert.equal(rear.current.pose.n,22);
 assert.equal(rear.current.fingers.n,60);
 assert.equal(rear.current.tips.n,15);
 for(const sheet of [body,rear])for(const k of ['pose','fingers','tips','shoulders'])
  assert.ok(sheet.current[k].mean<sheet.initial[k].mean,k);
 for(const k of ['wrists','thumbs']){
  assert.ok(body.current[k].mean<body.initial[k].mean);
  // Rear pose and hand detectors disagree, and some thumbs are
  // hidden. Keep the adverse rear measurements in the report.
  assert.ok(rear.current[k].mean>rear.initial[k].mean);
 }
 assert.ok(body.stanceOnly.pose.mean>body.initial.pose.mean);
 const v=report.views;
 assert.deepEqual(Object.values(v).map(r=>r.current[0]),[0,37.25,90,180,-90,-28.25,137.75,-140.25]);
 for(const [id,row] of Object.entries(v)){
  assert.ok(row.spill.current.shoulders<(id.startsWith('rear')?1750:110));
  assert.ok(row.spill.current.feet<(id.startsWith('rear')?850:90));
  for(const landmark of Object.values(row.headCheck||{})){
   if(id.startsWith('body'))assert.ok(Math.abs(landmark.offset[0])<6);
   assert.ok(Math.abs(landmark.offset[1])<8);
  }
  if(row.nearHand){
   const {current,initial}=row.nearHand;
   assert.ok(Math.abs(current.bottomError)<Math.abs(initial.bottomError)&&Math.abs(current.bottomError)<5);
   const d=current.cuff.map((n,j)=>n-current.projectedWrist[j]);
   assert.ok(Math.hypot(...d)<9);
   assert.ok(Math.abs(row.headCheck[current.side].offset[0])>20);
  }
 }
});

test('Medic 04 has ten bent digit chains with internal samples and room above the sole plane',()=>{
 for(const side of sides){
  const hand=report.hands.current[side],foot=report.feet[side];
  assert.deepEqual(report.restMm[side+'-hand-0'],report.restMm[side+'-wrist']);
  assert.ok(hand.wrist.inside);
  assert.equal(Object.keys(hand.fingers).length,5);
  for(const finger of Object.values(hand.fingers)){
   assert.equal(finger.samples,13);assert.equal(finger.outside,0);
   assert.equal(finger.lengthsMm.length,3);assert.ok(finger.lengthsMm.every(x=>x>8));
   assert.ok(finger.minZGapMm>1.9);
  }
  assert.ok(foot.heelGapMm>37&&foot.forefootGapMm>37);
  for(const [id,row] of Object.entries(report.views)){
   const hidden=id===(side==='left'?'body-3':'body-5');
   for(const k of ['gap','heelGap','forefootGap']){
    if(hidden)assert.equal(row.feet[side][k],null);
    else assert.ok(row.feet[side][k]>7);
   }
  }
 }
});

test('Medic 04 rebuild preserves the original observations and exact portrait boundary',
 {skip:donor&&head?false:'Set ROOK_DONOR and MEDIC_PORTRAIT'},()=>{
 const fit=prepareMedicStance(donor);
 assert.equal(selectMode(fit,'camerasOnly').skin,fit.baseline);
 assert.equal(selectMode(fit,'stanceOnly').views,fit.original);
 for(const [name,j] of Object.entries(fit.joints))assert.deepEqual(j.xyz,fit.data.joints[name].xyz);
 for(const j of Object.values(fit.measured))assert.ok(j.used.every(id=>id.startsWith('body-')));
 const original=JSON.parse(readFileSync(join(medicArt,'detections.json'))).views;
 for(const id of Object.keys(fit.views)){
  for(const key of ['body','hands'])assert.deepEqual(fit.data.detections[id][key],original[id][key]);
 }
 const rear=original['rear-2'];
 assert.ok(Math.hypot(...rear.hands.left[0].slice(0,2).map((n,k)=>n-rear.body[15][k]))>25);
 assert.ok(fit.marks['rear-2']['right-hand-20']);
 assert.ok(!fit.marks['rear-1']['left-hand-0']);
 for(const [id,side] of [['body-3','right'],['body-5','left']])
  assert.ok(Object.keys(fit.marks[id]).every(k=>k.startsWith(side)));
 const {proof}=medicHead(fit,head),expected=structuredClone(report);
 delete expected.page;
 for(const row of Object.values(expected.views)){
  delete row.spill;delete row.crown;delete row.overlays;
 }
 assert.deepEqual(auditMedicStance(fit,proof),expected);
});

test('Medic 04 exports 32 flat opaque blue masks and two source sheets only',{skip:review},()=>{
 const html=page();
 assert.equal(digest(html),report.page);
 assert.doesNotMatch(html,/\.obj|"vertices"|"triangles"|fetch\(/);
 assert.match(html,/<image id="body" width="2172" height="724"/);
 assert.match(html,/<image id="rear" width="1086" height="1448"/);
 const observations=JSON.parse(readFileSync(join(medicArt,'detections.json'))).views;
 assert.equal(html.split('data-cell=').length-1,37);
 const matches=[...html.matchAll(/<g id="((?:body|rear)-\d)-(\w+)" [^>]+><image class="blue"[^>]+base64,([^"]+)"/g)];
 assert.equal(matches.length,32);
 for(const [,id,mode,src] of matches){
  const image=Buffer.from(src,'base64');
  assert.equal(digest(image),report.views[id].overlays[mode]);
  const {width,height}=pngInfo(image);
  const [,,w,h]=observations[id].cell;
  const k=id.startsWith('body')?2:1;
  assert.deepEqual([width,height],[w*k,h*k]);
  // cast-png emits one IDAT chunk and unfiltered RGBA8 rows.
  assert.equal(image.toString('ascii',37,41),'IDAT');
  const pixels=inflateSync(image.subarray(41,41+image.readUInt32BE(33)));
  let covered=0;
  for(let y=0;y<height;y++){
   const offset=y*(width*4+1);
   assert.equal(pixels[offset],0);
   for(let x=0;x<width;x++){
    const rgba=pixels.readUInt32BE(offset+1+x*4);
    if(rgba===0x419dddff)covered++;
    else if(rgba!==0)assert.fail('Unexpected non-blue or translucent pixel');
   }
  }
  assert.ok(covered>150000);
 }
 assert.throws(()=>exportMedicStance('','',site,'unused'),/fresh/);
});

test('Medic 04 restores all four combinations on a local read-only page',{skip:review},async()=>{
 const controls={},changes={};
 const overlay={setAttribute:(k,v)=>changes[k]=v};
 const card={dataset:{cell:'rear-2'},querySelector:key=>key==='use.overlay'?overlay:{cloneNode:()=>({})}};
 const rows=report.order.map(summary=>({dataset:{summary}}));
 const document={getElementById:k=>controls[k]??={dataset:{label:k}},
  querySelectorAll:k=>k==='[data-cell]'?[card]:rows,body:{style:{setProperty:(k,v)=>changes[k]=v},
   classList:{toggle:(k,t)=>changes[k]=t}}};
 document.getElementById('opacity').value=56;
 runInNewContext(page().match(/<script>([\s\S]+)<\/script>/)[1],{document});
 for(const mode of report.order){
  controls.raw.checked=['initial','camerasOnly'].includes(mode);
  controls.prior.checked=['initial','stanceOnly'].includes(mode);
  controls.prior.oninput();
  assert.equal(changes.href,'#rear-2-'+mode);
  assert.equal(rows.find(r=>!r.hidden).dataset.summary,mode);
 }
 controls.points.checked=true;controls.points.oninput();
 for(const value of [0,50,100]){
  controls.opacity.value=value;controls.opacity.oninput();
  assert.equal(changes['--mix'],value/100);
 }
 assert.equal(changes['--mix'],1);assert.ok(changes.show);
 controls.zoom={replaceChildren:()=>changes.zoom=true};
 controls.enlarged.showModal=()=>changes.open=true;
 controls.enlarged.close=()=>changes.open=false;
 card.textContent='Left rear';card.onclick();
 assert.ok(changes.zoom&&changes.open);
 controls.close.onclick();assert.ok(!changes.open);
 const server=serveMedicStance(site);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 try{
  const root='http://127.0.0.1:'+server.address().port;
  assert.equal(digest(await (await fetch(root)).text()),report.page);
  assert.equal((await fetch(root,{method:'POST'})).status,403);
  for(const path of ['/body.obj','/notes'])assert.equal((await fetch(root+path)).status,404);
 }finally{server.close()}
});
