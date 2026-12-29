import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {doctorArt} from '../scripts/play/doctor-measure.mjs';
import {digest} from '../scripts/play/reference-set.mjs';
import {radialField,strandAxes} from '../scripts/play/cast-strands.mjs';
import {serveLayers} from '../scripts/play/serve-layers.mjs';
import {roots} from '../scripts/play/doctor-standing-wisps.mjs';
import {bodyRegion,standingFinish} from '../scripts/play/doctor-standing-finish.mjs';
import {exportDoctorStanding,doctorSwitches} from '../scripts/play/doctor-standing.mjs';
import {loadDoctorStanding,auditDoctorStanding} from '../scripts/play/doctor-standing-audit.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {DOCTOR_09:site,DOCTOR_04:head}=process.env;
const read=name=>JSON.parse(readFileSync(join(doctorArt,'..','doctor-'+name+'.json')));
const report=read('standing-09'),previous=read('hands-08');
const hash=x=>digest(JSON.stringify(x));
let cached;
function study(){return cached??=loadDoctorStanding(site)}

test('Doctor 09 checks 14 matched views, eight original cameras and 24 unclipped dressed turns',()=>{
 assert.equal(report.turn.length,24);
 assert.equal(Object.keys(report.views).length,14);
 assert.equal(Object.values(report.views).filter(r=>r.previous).length,8);
 for(const row of Object.values(report.views)){
  assert.equal(row.covered,0);
  assert.ok(row.hair>0&&row.wisps>0&&row.overlap>.7);
  if(row.previous){assert.ok(row.hands>0);assert.equal(row.previous.covered,0)}
 }
 for(const [i,r] of report.turn.entries()){
  assert.equal(r.yaw,i*15);
  assert.equal(r.border,0);assert.equal(r.covered,0);
  for(const name of ['head','hand','hair','upper','lower','wisps'])assert.ok(r[name]>0,name);
 }
 assert.equal(Object.keys(doctorSwitches).length,9);
 assert.throws(()=>exportDoctorStanding('',doctorArt),/new doctor study/);
});

test('Doctor standing export contains one 08 skin, measured standing cameras and unchanged uniform',{skip:!site},()=>{
 const {model,views,joints,page}=study();
 assert.equal(report.log,serveLayers(site).study);
 assert.equal(report.page,page);
 assert.equal(report.comparison,digest(readFileSync(join(site,'check.html'))));
 assert.deepEqual(JSON.parse(readFileSync(join(site,'audit.json'))),report);
 assert.throws(()=>auditDoctorStanding(site,true),/fresh doctor/);
 assert.equal(model.filter(m=>m.kind==='skin').length,1);
 assert.equal(hash(model[0]),previous.skin);
 for(const [layer,key] of [['upper','jacket'],['lower','lower']]){
  const parts=model.filter(m=>m.group===layer).map(({control,parent,group,...piece})=>piece);
  assert.equal(hash(parts),previous[key]);
 }
 for(const [id,v] of Object.entries(read('stance-05').cameras)){
  assert.deepEqual(views[id].previous.camera,v.prior);
  assert.deepEqual(views[id].camera,v.current);
 }
 for(const side of ['right','left'])assert.deepEqual(joints[side+'-hand-9'].rest,model[0].digits[side+'-middle'][0]);
});

test('Doctor 04 non-skin portrait meshes and source angles remain unchanged',{skip:!site||!head},()=>{
 const {model,views}=study();
 const page=readFileSync(join(head,'index.html'),'utf8');
 const old=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 assert.equal(hash(old.model),previous.portrait);
 assert.equal(hash(model.slice(1,old.model.length)),hash(old.model.slice(1)));
 for(const [key,v] of Object.entries(old.views)){
  assert.deepEqual(views[key].camera,v.camera);
  assert.ok(views[key].collar);
 }
});

test('Doctor standing flyaways start in the 04 mass and retain finite tangents',{skip:!site},()=>{
 const {model}=study();
 const pairs=roots.map(({name,center,radii})=>({center,radii,
  field:radialField(model.find(m=>m.name==='Doctor • '+name),center,radii)}));
 const extras=model.filter(m=>m.wisp!==undefined);
 assert.equal(extras.length,482);
 for(const m of extras){
  const {center,radii,field}=pairs[m.wisp];
  for(const p of m.vertices.slice(0,3))assert.ok(field(p.map((x,k)=>(x-center[k])/radii[k]))>1,m.name);
  assert.ok(strandAxes(m).every(a=>a.scale>0&&a.scale<1e6));
 }
});

test('Doctor assembly keeps hidden anatomy blue, including the thigh beside the thumb',{skip:!site},()=>{
 const {model,display,sheets,views}=study();
 const show=()=>[1,1,0];
 const bare=display(k=>k==='base',show,16,16);
 assert.equal(bare[0].triangles.length+bare[1].triangles.length,model[0].triangles.length);
 const blue=[132,171,193,255];
 const pixels=new Uint8ClampedArray([...blue,...blue,...blue,...blue]);
 const xyz=[184,770,17,199,887,1,0,1231,66,-231,811,29];
 const ids=[0,1,0,1];
 for(let i=0;i<3;i++)assert.equal(bodyRegion(bare[ids[i]],xyz[3*i],xyz[3*i+1]),'covered');
 standingFinish(bare,pixels,ids,xyz,[1,1,1,1],4,1,sheets,views,true,0,1);
 assert.deepEqual([...pixels.slice(0,12)],[...blue,...blue,...blue]);
 assert.notDeepEqual([...pixels.slice(12)],blue);
 const open=display(k=>!['jacket','boots','mass'].includes(k),show,16,16);
 assert.ok(open.every(m=>!m.parent||m.parent==='trousers'));
 assert.ok(!open.some(m=>m.inside||m.group==='upper'||m.control==='mass'));
});

test('Doctor 09 pin restores hand camera, turn, zoom, layers and sampling in the frozen viewer',{skip:!site},async()=>{
 const {el,notes,paint,run,context}=await castViewer(site,'?view=rear-1&focus=right&marks&previous&fast');
 assert.equal(el('view').options.length,14);
 const solid=el('solid');
 el('zoom').value=1.2;
 solid.onkeydown({key:'ArrowRight',preventDefault(){}});
 const hand=paint();
 el('pinmode').checked=true;
 solid.onclick({clientX:136,clientY:171});
 el('comment').value='Isolated right hand';
 await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes.length,1);
 const note=notes[0];
 assert.equal(note.flags.length,16);assert.equal(note.flags.slice(-2),'10');
 assert.equal(note.turn,5);assert.equal(note.zoom,1.2);assert.equal(note.focus,'right');
 el('previous').checked=false;el('previous').oninput();
 assert.ok(!paint().equals(hand));
 el('view').value='face-4';el('view').onchange();
 assert.equal(el('focus').value,'full');
 el('focus').value='collar';el('focus').onchange();
 const nape=paint();
 el('mass').checked=false;el('mass').oninput();
 assert.ok(!paint().equals(nape));
 el('fine').checked=true;el('fine').oninput();
 el('saved').children[0].onclick();
 assert.equal(el('view').value,'rear-1');
 assert.ok(el('previous').checked&&el('mass').checked&&!el('fine').checked);
 assert.ok(paint().equals(hand));
 el('view').value='face-3';el('focus').value='gaze';el('view').onchange();
 const eye=paint();
 el('fine').checked=true;el('fine').oninput();
 assert.ok(!paint().equals(eye));
 const state={},a={dataset:{standing:'body-2'}};
 context.document.body.classList={toggle:(k,v)=>state[k]=v};
 context.document.body.style={setProperty:(k,v)=>state[k]=v};
 context.document.querySelectorAll=()=>[a];
 run('check.html');
 el('mix').value=47;el('mix').oninput();assert.equal(state['--opacity'],.47);
 el('old').checked=true;el('old').oninput();assert.equal(state.old,true);
 assert.equal(a.href,'./?view=body-2&previous');
 const frames=new Set();
 for(let yaw=0;yaw<360;yaw+=15){
  el('turn').value=yaw;el('turn').oninput();
  assert.equal(el('angle').textContent,yaw+'°');
  assert.ok(el('frame').src.startsWith('data:image/png;base64,'));
  frames.add(digest(el('frame').src));
 }
 assert.equal(frames.size,24);
});
