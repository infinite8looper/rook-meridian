import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {castViewer} from './cast-viewer-vm.mjs';
import {depthField,radialField} from '../scripts/play/cast-strands.mjs';
import {pigmentIsland,pigmentAt} from '../scripts/play/cast-islands.mjs';
import {senetIslands,senetCurls,senetSkinLight,senetContact,sectionAxes} from '../scripts/play/senet-pigment.mjs';
import {senetMouth} from '../scripts/play/senet-skin.mjs';
import {crossings} from '../scripts/play/cast-crossings.mjs';
import {exportSenet} from '../scripts/play/review-senet.mjs';

test('Inside and outside depth queries distinguish the skull from a second surface',()=>{
 const vertices=[1,3].flatMap(z=>[[-1,-1,z],[1,-1,z],[0,1,z]]);
 const mesh={vertices,triangles:[[0,1,2],[3,4,5]]};
 assert.equal(depthField(mesh)(0,0),3);
 const ray=radialField(mesh,[0,0,0],[1,1,1]);
 assert.equal(ray([0,0,1]),1);
 assert.throws(()=>ray([0,0,-1]),/Open section/);
});

test('Occluded skin fills from the same region without crossing the sheet boundary or overwriting measured texels',()=>{
 const pixels=Buffer.alloc(12*9*4);
 for(let i=0;i<12*9;i++)pixels.set([255,0,255,255],i*4);
 for(let x=4;x<10;x++)for(let y=2;y<7;y++)pixels.set([119,89,51,255],4*(x+y*12));
 pixels.set([255,0,255,255],4*(6+12*4));
 const m=pigmentIsland({pixels,w:12},[3,1,8,7],[[[1,1],[7,1],[7,6],[1,6]]],[[[3,3],[4,3],[4,4],[3,4]]]);
 assert.equal(m.count,29);
 for(const [x,y] of [[-1,7],[.15,.26],[3.1,3.7],[6,4],[27,20]]){
  const p=[];pigmentAt(m,x,y,p);assert.deepEqual(p.map(Math.round),[119,89,51]);
 }
 assert.throws(()=>pigmentIsland({pixels,w:12},[3,1,8,7],[]),/Empty/);
});

test('Senet hair and skin charts never use the same source pixel, including brows, ears and neckline',()=>{
 const pixels=Buffer.alloc(1536*1024*4);
 const views=Object.fromEntries(Array.from({length:6},(_,i)=>['face-'+(i+1),{cell:[512*(i%3),i<3?0:512,512,512]}]));
 // A colour accepted as either material makes an overlap in the
 // spatial masks observable even if the actual reference is dark.
 for(let i=0;i<pixels.length;i+=4)pixels.set([128,81,61,255],i);
 const sheets={face:{pixels,w:1536}},a=senetIslands(sheets,views),h=senetCurls(sheets,views);
 for(const [k,m] of Object.entries(a)){
  const chart=k.startsWith('right')?h[1]:k.startsWith('left')?h[3]:h[0];
  for(let i=0;i<m.distance.length;i++)if(!m.distance[i]&&!chart.distance[i])assert.fail(k+' overlaps hair at '+i%512+', '+(i>>9));
 }
 for(const [x,y] of [[235,212],[316,214],[236,194],[309,194],[212,245],[342,222],[278,305]])
  assert.ok(a.face.distance[y*512+x]>0);
 const out=[];
 for(const [x,y,z] of [[41,1543,85],[48,1581,93],[-70,1556,4],[7,1510,124]]){
  senetSkinLight(a,x,y,z,1,true,out,[]);
  assert.ok(out.every(Number.isFinite));
 }
});

test('Hair contact fades away from the surface and vanishes with the hair volume',()=>{
 const shadow=senetContact([{vertices:[[64,1600,40]]}]);
 const light=[0,1,4,9,15,28].map(d=>shadow(64,1600-d,40));
 assert.ok(light[0]>.3&&light[0]<.6);
 for(let i=1;i<light.length;i++)assert.ok(light[i]>light[i-1]);
 assert.equal(light.at(-1),1);
 assert.equal(senetContact([])(64,1600,40),1);
 assert.equal(shadow(62,590,-25),1);
});

const site=process.env.SENET_PORTRAIT;
const skip=!site&&'Set SENET_PORTRAIT to the frozen study';
const study=site&&JSON.parse(readFileSync(join(site,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);

test('All tapered roots start within the rounded head, curl bed or high tie',{skip},()=>{
 const [skin]=study.model;
 const depth=depthField(skin);
 const ear=[-1,1].map(side=>depthField({
  triangles:skin.triangles,vertices:skin.vertices.map(([x,y,z])=>[z,y,side*x])
 }));
 function inside(mesh,centre,radius){
  const ray=radialField(mesh,centre,radius);
  return p=>{
   const d=p.map((x,i)=>(x-centre[i])/radius[i]);
   try{return ray(d)>1}catch(e){
    if(!e.message.startsWith('Open section'))throw e;
    return false;
   }
  };
 }
 const mass=study.model.find(m=>m.section==='cap'),tie=study.model.find(m=>m.section==='tie');
 const head=inside(skin,[-1.37,1592,22],[72,103,96]),cap=inside(mass,[-1.37,1592,22],[72,103,96]);
 const tied=inside(tie,[3,1623,-76],[81,90,61]);
 const fibres=study.model.filter(m=>m.fibre);
 assert.ok(fibres.length>4500);
 for(const m of fibres){
  const axes=sectionAxes(m);
  const p=axes[0].p;
  const seated=m.name.includes('ear curl')?ear[Number(p[0]>0)](p[2],p[1])>Math.abs(p[0]):
   m.kind==='brow'||m.control==='ends'?depth(p[0],p[1])>p[2]:
   m.name.includes('tied curl')?tied(p):head(p)||cap(p)||tied(p);
  assert.ok(seated,m.name);
  assert.equal(m.layer,'hair');
  assert.ok(axes.every(s=>s.scale>1/400&&s.scale<1e6&&s.d.some(v=>v!==0)),m.name);
 }
});

test('Mouth interior stays behind the lips without penetrating either surface',{skip},()=>{
 const [body]=study.model,m=study.model.find(p=>p.kind==='throat');
 assert.deepEqual(m.triangles,senetMouth().triangles);
 const skin={vertices:body.vertices.concat(m.vertices),triangles:body.triangles.concat(m.triangles.map(t=>t.map(i=>i+body.vertices.length)))};
 const checked=crossings(skin,({lo,hi})=>hi[1]>1490&&lo[1]<1523&&lo[0]<30&&hi[0]>-30&&hi[2]>90);
 assert.ok(checked.count>1000);
 assert.deepEqual(checked.hits,[]);
});

test('Portrait layers, drag, comparison and gaze pins run on the actual frozen page',{skip},async()=>{
 assert.throws(()=>exportSenet('',site),/new review folder/);
 const {notes,el,context,paint,run}=await castViewer(site,'?view=face-1&marks');
 el('fine').checked=true;
 const full=paint();
 assert.equal(el('view').options.length,6);
 for(const key of ['brows','mass','ends','hair','skin']){
  el(key).checked=false;el(key).oninput();assert.ok(!paint().equals(full),key);
  el(key).checked=true;
 }
 const solid=el('solid');
 solid.onpointerdown({pointerId:0,clientX:5});solid.onpointermove({clientX:48});
 const drag=paint();solid.onlostpointercapture();
 assert.ok(!paint().equals(drag));
 el('reset').onclick();assert.ok(paint().equals(full));
 el('view').value='face-3';el('focus').value='gaze';el('view').onchange();
 const gaze=paint();
 el('pinmode').checked=true;solid.onclick({clientX:150,clientY:170});
 el('comment').value='Synthetic gaze';await el('pin').onsubmit({preventDefault(){}});
 assert.equal(notes[0].flags.length,9);assert.equal(notes[0].focus,'gaze');
 el('view').value='face-4';el('view').onchange();paint();
 assert.equal(el('focus').value,'full');
 el('saved').children[0].onclick();assert.ok(paint().equals(gaze));
 const state={};
 context.document.body.classList={toggle:(id,v)=>state[id]=v};
 context.document.body.style={setProperty:(id,v)=>state[id]=v};
 run('check.html');
 el('old').checked=true;el('old').oninput();assert.equal(state.old,true);
 el('mix').value='35';el('mix').oninput();assert.equal(state['--mix'],.35);
 assert.equal(state.overlay,true);
 const html=readFileSync(join(site,'check.html'),'utf8');
 assert.equal(html.split('data:image/png;base64,').length-1,48);
});
