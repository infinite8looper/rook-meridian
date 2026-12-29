import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,copyFileSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Readable} from 'node:stream';
import {medicArt,prepareMedic,registerMedic} from '../scripts/play/medic-measure.mjs';
import {medicModel,exportMedic} from '../scripts/play/medic-portrait.mjs';
import {medicStructure,medicChecks,medicMasks,medicBare} from '../scripts/play/medic-portrait-audit.mjs';
import {medicMaps} from '../scripts/play/medic-pigment.mjs';
import {pigmentAt} from '../scripts/play/cast-islands.mjs';
import {neckPlane} from '../scripts/play/medic-skin.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
import {readShirtArt} from '../scripts/play/cast-garment-sheet.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const site=process.env.MEDIC_PORTRAIT,donor=process.env.ROOK_DONOR;
const audit=JSON.parse(readFileSync(join(medicArt,'..','medic-portrait-03.json')));
const archive=JSON.parse(readFileSync(join(medicArt,'..','neutral-cast-02.json'))).medic;
const review=site?false:'Set MEDIC_PORTRAIT to the frozen study';
const ids=Array.from({length:6},(_,i)=>'face-'+(i+1));

test('Medic 03 leaves both obliques and invisible profile eyes out of the solve',()=>{
 assert.equal(audit.previous,archive.page);
 for(const [file,hash] of Object.entries(audit.sources))assert.equal(digest(readFileSync(join(medicArt,file))),hash);
 const detections=JSON.parse(readFileSync(join(medicArt,'detections.json'))).views;
 const views=Object.fromEntries(ids.map(id=>[id,{name:id,width:512,height:512,cell:detections[id].cell}]));
 const points=registerMedic({views,detections});
 assert.equal(Object.keys(points).length,18);
 for(const j of Object.values(points)){
  assert.ok(j.used.includes('face-1')&&j.used.length>=2);
  for(const id of ['face-2','face-6'])assert.ok(!j.used.includes(id)&&j.residual[id]<13);
 }
 assert.deepEqual(points['face-468'].used,['face-1','face-3']);
 assert.deepEqual(points['face-473'].used,['face-1','face-5']);
 for(const id of ids)assert.deepEqual(views[id].camera,audit.cameras[id].settings);
});

test('Medic 03 measures coverage, visible eyes and the depth of every fibre root',()=>{
 const {roots,head,range,controls}=audit.structure;
 assert.equal(range[0],neckPlane);
 assert.ok(range[1]>1730&&range[1]<1745);
 assert.ok(head.triangles>130000);assert.equal(head.strictCrossings,0);
 assert.deepEqual(Object.keys(controls).sort(),['base','brows','ends','hair','mass']);
 assert.equal(controls.base,4);assert.equal(controls.mass,2);
 assert.equal(Object.values(roots).reduce((s,m)=>s+m.count,0),audit.fibres);
 for(const m of Object.values(roots)){
  assert.equal(m.vertices,3*m.count);
  assert.ok(!m.external&&m.min>.03&&m.max<3.1);
 }
 assert.ok(roots.stray.count>5000&&roots.silver.count>400);
 assert.ok(roots.lash.count>200&&roots.filament.count===9*68);
 assert.equal(Object.keys(audit.structure.rooted).length,9);
 assert.ok(Object.values(audit.structure.rooted).every(n=>n>0));
 for(const id of ids){
  const v=audit.cameras[id];
  assert.equal(v.border,0);
  if(id!=='face-4'){
   const key=id==='face-3'||id==='face-5'?'profilePx':'meanPx';
   assert.ok(audit.bare[id][key]<audit.galleryBare[id][key]);
  }
  const {gallery,portrait}=audit.results[id];
  assert.ok(portrait.iou>.9&&portrait.iou>gallery.iou+.1);
  // The larger gallery silhouette covers the entire right oblique mask.
  assert.equal(gallery.shared+gallery.missing,portrait.shared+portrait.missing);
  for(const sample of [gallery,portrait]){
   const {shared,extra,missing,iou,sharedRGB}=sample;
   assert.ok(shared>0&&extra>=0&&missing>=0&&Number.isFinite(sharedRGB));
   assert.equal(iou,shared/(shared+extra+missing));
  }
  assert.ok(v.globeErrorPx.every(n=>n===null||n<6));
  assert.ok(v.hair[0]>5800);
 }
 assert.ok(audit.cameras['face-1'].eyes.every(n=>n>380));
 assert.deepEqual(audit.cameras['face-4'].eyes,[0,0]);
 for(const [id,index] of [['face-3',0],['face-5',1]]){
  const v=audit.cameras[id];
  assert.ok(v.eyes[index]>55);assert.equal(v.eyes[1-index],0);
  assert.equal(v.globeErrorPx[1-index],null);
 }
 assert.equal(Object.keys(audit.rotations).length,24);
 for(let i=0;i<360;i+=15){
  const v=audit.rotations[i];
  assert.equal(v.gaps,0);assert.equal(v.border,0);
  assert.ok(v.hair[0]>5800&&v.face[1]>2500);
  if(i>=120&&i<=240)assert.deepEqual(v.eyes,[0,0]);
 }
});

test('Medic 03 rebuilds the measured head with only its own pigment islands',
 {skip:donor?false:'Set ROOK_DONOR to the verified CC0 donor'},()=>{
 const data=prepareMedic(donor),model=medicModel(data);
 assert.equal(digest(JSON.stringify(model)),audit.geometry);
 assert.deepEqual(medicStructure(model),audit.structure);
 assert.deepEqual(medicBare({...data,model}),audit.bare);
 const maps=medicMaps(readShirtArt(medicArt,['face']).face,data.views);
 assert.deepEqual(maps.scalp.map(x=>x.count),audit.swatches.scalp);
 assert.ok(maps.scalp.every(m=>m.count>3000));
 assert.ok(maps.front.distance[184*512+210]>0);
 assert.ok(maps.front.distance[300*512+268]>0);
 assert.ok(maps.front.distance[155*512+198]>0);
 assert.equal(maps.front.distance[241*512+201],0);
 const overlap=medicMasks(maps);
 assert.deepEqual(overlap,audit.materialConflicts);
 assert.ok(Object.values(overlap).every(n=>n===0));
});

// Replace measured brow, iris and lip samples with impossible
// magenta. A tap padded through the iris must stay on the skin island.
test('Medic 03 pads the clipped eye opening only from measured skin',()=>{
 const detections=JSON.parse(readFileSync(join(medicArt,'detections.json'))).views;
 const views=Object.fromEntries(ids.map(id=>[id,{cell:detections[id].cell}]));
 const sheet=readShirtArt(medicArt,['face']).face;
 const initial=medicMaps(sheet,views);
 for(let i=0;i<512*512;i++)if(!initial.brows.distance[i]||
  !initial.iris.distance[i]||!initial.mouth.distance[i]){
  const at=4*(i%512+Math.floor(i/512)*sheet.w);
  sheet.pixels.set([255,0,255,255],at);
 }
 // Preserve one texel in each other island so their builders can run.
 for(const m of [initial.iris,initial.brows,initial.mouth]){
  const i=m.distance.indexOf(0);
  sheet.pixels.set([...m.rgb.slice(3*i,3*i+3),255],4*(i%512+Math.floor(i/512)*sheet.w));
 }
 const after=medicMaps(sheet,views);
 assert.ok(after.front.rgb.every((n,i)=>n===initial.front.rgb[i]));
 const sample=[];
 assert.ok(pigmentAt(after.front,210.5,184.5,sample)>0);
 assert.ok(sample[0]>sample[1]&&sample[1]>sample[2]);
});

test('Medic 03 replays six exported views and all twenty-four turns',{skip:review},()=>{
 assert.throws(()=>exportMedic('',site),/fresh portrait/);
 const html=readFileSync(join(site,'index.html'),'utf8');
 assert.equal(digest(html),audit.page);
 const {views,joints}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 assert.deepEqual(Object.keys(views),ids);
 assert.equal(views['face-3'].picks.length,16);assert.equal(views['face-5'].picks.length,16);
 assert.ok(Object.keys(joints).every(k=>k.startsWith('face-')));
 const scaled=JSON.parse(readFileSync(join(site,'joints.json')));
 for(const [k,j] of Object.entries(joints))for(const key of ['xyz','apex'])if(j[key])
  assert.deepEqual(scaled[k][key],j[key].map(n=>+(n*1675/1743).toFixed(4)));
 assert.doesNotMatch(readFileSync(join(site,'wardrobe.obj'),'utf8'),/^v /m);
 const data=medicChecks(site);
 for(const key of Object.keys(data))assert.deepEqual(data[key],audit[key]);
});

test('Medic 03 replays a turned eye pin with ten switches in the frozen viewer',{skip:review},async()=>{
 const {el,paint,context,notes,run}=await castViewer(site,'?view=face-2&focus=gaze&marks&fast');
 assert.equal(el('view').options.length,6);
 assert.ok(el('focus').options.some(o=>o.value==='gaze'));
 assert.ok(!el('fine').checked);
 el('focus').value='full';el('focus').onchange();
 const whole=paint();
 for(const key of ['base','mass','hair','ends','brows','skin','fine']){
  const control=el(key);
  control.checked=!control.checked;control.oninput();
  assert.ok(!paint().equals(whole),key);
  control.checked=!control.checked;
 }
 el('ends').checked=false;el('fine').checked=true;
 el('focus').value='gaze';el('focus').onchange();el('zoom').value=1.25;
 el('solid').onkeydown({key:'ArrowRight',preventDefault(){}});
 const before=paint();
 el('pinmode').checked=true;el('solid').onclick({clientX:144,clientY:179});
 el('comment').value='Isolated gaze';await el('pin').onsubmit({preventDefault(){}});
 const [note]=notes;
 assert.equal(note.focus,'gaze');assert.equal(note.turn,5);assert.equal(note.zoom,1.25);
 assert.equal(note.flags,'1110101011');
 el('view').value='face-4';el('view').onchange();assert.equal(el('focus').value,'full');
 el('ends').checked=true;el('fine').checked=false;paint();
 el('saved').children[0].onclick();assert.ok(paint().equals(before));
 assert.ok(!el('ends').checked&&el('fine').checked);
 const state={};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 run('check.html');
 for(const value of [0,50,100,73]){
  el('mix').value=value;el('mix').oninput();assert.equal(state['--mix'],value/100);
 }
 el('old').checked=true;el('old').oninput();
 assert.ok(state.overlay&&state.old);assert.equal(state['--mix'],.73);
 const html=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(digest(html),audit.comparison);
 assert.equal(html.split('data:image/png;base64,').length-1,54);
});

test('Medic 03 accepts portrait notes only on a disposable private copy',{skip:review},async()=>{
 const root=mkdtempSync(join(tmpdir(),'medic-portrait-pin-')),copy=join(root,'study');
 let server;
 try{
  mkdirSync(copy);
  for(const name of ['index.html','check.html','body.png','rear.png','face.png','joints.json','body.obj','wardrobe.obj','hair.obj'])
   copyFileSync(join(site,name),join(copy,name));
  const service=serveLayers(copy);
  server=service.server;
  assert.equal(service.study,audit.study);assert.equal(server.listening,false);
  server.address=()=>({port:0});
  const request=body=>new Promise((resolve,reject)=>{
   const req=Readable.from(body?[JSON.stringify(body)]:[]);
   Object.assign(req,{method:body?'POST':'GET',url:'/notes',headers:{host:'127.0.0.1:0',origin:'http://127.0.0.1:0','content-type':'application/json'}});
   const res={setHeader(){},writeHead(code){this.status=code;return this},
    end(payload){try{resolve({status:this.status,body:JSON.parse(payload)})}catch(e){reject(e)}}};
   server.emit('request',req,res);
  });
  const pin={study:audit.study,view:'face-2',focus:'gaze',surface:'solid',text:'Isolated eyelid',
   zoom:1.25,turn:5,x:144,y:179,flags:'1110101011'};
  for(const patch of [{view:'body-1'},{view:'face-4'},{focus:'torso'},{flags:pin.flags.slice(1)}])
   assert.equal((await request({...pin,...patch})).status,400);
  assert.equal((await request(pin)).status,200);
  const {body}=await request();assert.equal(body.notes.length,1);
  const {time,...stored}=body.notes[0];assert.ok(time);assert.deepEqual(stored,pin);
 }finally{server?.close();rmSync(root,{recursive:true,force:true})}
});
