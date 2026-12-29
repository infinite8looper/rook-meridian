import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {measureTobin,tobinArt} from '../scripts/play/tobin-measure.mjs';
import {tobinCharts,tobinRoots,tobinTangent} from '../scripts/play/tobin-pigment.mjs';
import {tobinAudit} from '../scripts/play/tobin-measure-audit.mjs';
import {tobinPortraitAudit} from '../scripts/play/tobin-portrait-audit.mjs';
import {depthField,radialField} from '../scripts/play/cast-strands.mjs';
import {exportTobin} from '../scripts/play/review-tobin.mjs';
import {castViewer} from './cast-viewer-vm.mjs';

const {ROOK_DONOR:donor,TOBIN_PORTRAIT:site,TOBIN_BASELINE:prior}=process.env;
const proof=name=>JSON.parse(readFileSync(new URL('../docs/art-reference/hearth/tobin-'+name+'.json',import.meta.url)));
const source=()=>JSON.parse(readFileSync(join(tobinArt,'detections.json'))).views;

test('Tobin measures visible features, reserving the oblique marks for error checks',()=>{
 const meta=JSON.parse(readFileSync(join(tobinArt,'reference.json')));
 const detections=source(),views=Object.fromEntries(Object.entries(detections)
  .map(([id,{cell:[,,width,height]}])=>[id,{name:id,width,height}]));
 const data={meta,views,detections},first=measureTobin(data);
 assert.deepEqual(detections,source());
 assert.deepEqual(first['face-468'].used,['face-1','face-3']);
 assert.deepEqual(first['face-473'].used,['face-1','face-5']);
 assert.equal(views['face-4'].gaze,undefined);
 for(const i of [2,6])for(const p of detections['face-'+i].face)p[1]+=30;
 const moved=measureTobin(data);
 for(const [key,p] of Object.entries(first)){
  assert.deepEqual(moved[key].xyz,p.xyz);
  assert.notDeepEqual(moved[key].checks,p.checks);
 }
});

test('No Tobin hair sample can colour skin, and the pinnae and lips have their own source pixels',()=>{
 const sheets={face:{w:1536,pixels:Buffer.alloc(1536*1024*4,Buffer.from([130,90,45,255]))}};
 const views=source(),a=tobinCharts(sheets,views),roots=tobinRoots(sheets,views);
 const exclusive=(m,n,key)=>{
  for(let i=0;i<m.distance.length;i++)if(!m.distance[i]&&!n.distance[i])assert.fail(key+' at '+i%512+','+(i>>9));
 };
 for(const [k,m] of Object.entries(a)){
  exclusive(m,roots[k.startsWith('right')?1:k.startsWith('left')?2:k==='nape'?3:0],k);
 }
 for(const side of ['left','right'])exclusive(a[side],a[side+'Ear'],side+' ear');
 exclusive(a.front,a.mouth,'mouth');
 for(const [x,y] of [[210,194],[301,194],[196,171],[306,174],[259,298]])assert.ok(a.front.distance[y*512+x]>0);
});

test('Profile, ear and landmark checks use rounded skin and actual globe poles',{skip:!donor||!prior},()=>{
 const report=tobinAudit(donor,prior);
 assert.deepEqual(report,proof('structure-01'));
 const {measured:m,gallery:g}=report;
 assert.equal(m.strictCrossings,0);
 assert.ok(m.ears.meanPx<g.ears.meanPx);
 for(const n of [1,2,6])assert.ok(m.views['face-'+n].landmarks.meanPx<g.views['face-'+n].landmarks.meanPx);
 for(const n of [3,5]){
  const row=m.views['face-'+n];
  assert.equal(row.profile.rows,191);
  assert.ok(row.profile.meanPx<2.1);
  assert.equal(row.eyePixels[n===3?1:0],0);
  assert.ok(row.eyePixels[n===3?0:1]>50);
 }
});

test('All six frozen Tobin portraits reproduce the outline and colour report',{skip:!site||!prior},()=>{
 const report=tobinPortraitAudit(site,prior,false);
 assert.deepEqual(report,proof('portrait-03'));
 for(const {gallery,portrait} of Object.values(report.results))assert.ok(portrait.iou>gallery.iou);
});

const skip=!site;
test('Rounded Tobin fibres seat in the scalp or the front skin with no collapsed segments',{skip},()=>{
 const {model}=JSON.parse(readFileSync(join(site,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 const [skin]=model,centre=[-1.34,1611,13],radii=[73,103,93];
 const head=radialField(skin,centre,radii),depth=depthField(skin);
 const fibres=model.filter(m=>m.fibre);
 assert.equal(fibres.length,proof('portrait-03').fibres);
 assert.ok(fibres.some(m=>m.kind==='lash'));
 for(const m of fibres){
  const axes=tobinTangent(m),p=axes[0].p;
  const inside=m.kind==='curl'?head(p.map((v,i)=>(v-centre[i])/radii[i]))>1:depth(p[0],p[1])>p[2];
  assert.ok(inside,m.name);
  assert.ok(axes.every(q=>q.scale>1/400&&q.d.some(v=>v!==0)),m.name);
 }
});

test('Tobin layers, drag, comparison and gaze pins run on the actual frozen page',{skip},async()=>{
 assert.throws(()=>exportTobin('',site),/new review folder/);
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
 assert.equal(notes[0].flags.length,10);assert.equal(notes[0].focus,'gaze');
 assert.equal(notes[0].flags.at(-1),'1');el('fine').checked=false;
 el('view').value='face-4';el('view').onchange();paint();
 assert.equal(el('focus').value,'full');
 el('saved').children[0].onclick();assert.ok(el('fine').checked);assert.ok(paint().equals(gaze));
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
