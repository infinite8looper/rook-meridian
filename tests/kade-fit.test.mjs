import {skinFit,shoulderFit,shoulderMask,fittingMask,mouthFit,earFit,earColour,napeFit} from '../scripts/play/kade-edges.mjs';
import {finishTemples,mastoid} from '../scripts/play/kade-temples.mjs';
import {kadeLandmarks} from '../scripts/play/kade-portrait.mjs';
import {kadeAtlas} from '../scripts/play/kade-atlas.mjs';
import {earSection} from '../scripts/play/kade-pinna.mjs';
import {flyaways} from '../scripts/play/kade-flyaways.mjs';
import {malar,refineHead,studBack} from '../scripts/play/kade-refine.mjs';
import {fittedPoint,settleHair,fitCrop} from '../scripts/play/kade-registration.mjs';
import {kadeContours} from '../scripts/play/kade-contours.mjs';
import {intervals} from '../scripts/play/cast-wardrobe.mjs';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildKade} from '../scripts/play/kade-pattern.mjs';
import {kadeFinish} from '../scripts/play/kade-material.mjs';
import {portraitDepth} from '../scripts/play/portrait-depth.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {earParts,kadeEar,earBed,clearPinna,liftTemple} from '../scripts/play/kade-ear.mjs';
import {handClearance} from '../scripts/play/kade-clearance.mjs';
import {lowerFace,jawHeight} from '../scripts/play/kade-jaw.mjs';
import {jawFit,lipGaps} from '../scripts/play/kade-jaw-audit.mjs';

test('the lower face keeps bilateral symmetry and a positive local volume through the jaw',()=>{
 const center=1.687;
 for(const p of [[12,1603,122],[34,1450,53],[0,1584,71],[29,1500,-68],[180,1500,40]])
  assert.deepEqual(lowerFace(p),p);
 for(let x=0;x<71;x+=5)for(let y=1470;y<1584;y+=4)for(let z=0;z<121;z+=4){
  const p=[center+x,y,z],a=lowerFace(p),b=lowerFace([center-x,y,z]);
  assert.ok(Math.hypot(a[0]+b[0]-2*center,a[1]-b[1],a[2]-b[2])<1e-8);
  const d=k=>lowerFace(p.map((v,j)=>v+(j===k?1:0))).map((v,j)=>v-a[j]);
  const [u,v,w]=d(0),[i,j,k]=d(1),[l,m,n]=d(2);
  assert.ok(u*(j*n-k*m)-v*(i*n-k*l)+w*(i*m-j*l)>.5);
 }
 assert.ok(jawHeight(50,28)>jawHeight(20,94)+19);
 const lip=[center,1544,99];
 assert.ok(lowerFace(lip,true)[2]>lowerFace(lip)[2]+7);
});

test('profile checks distinguish a hole through the lips from the outer contour',()=>{
 for(const right of [true,false]){
  const rows=[[1,1,1,0,0],[1,1,0,0,0],[1,1,1,1,0]];
  const frame=()=>Uint8Array.from(rows.flatMap(r=>(right?r:r.slice().reverse()).flatMap(v=>[0,0,0,v*255])));
  assert.deepEqual(lipGaps(frame(),5,3,right),{open:0,brokenRows:0,rows:3});
  rows[2][1]=0;rows[2][2]=0;
  assert.deepEqual(lipGaps(frame(),5,3,right),{open:2,brokenRows:1,rows:3});
  rows[0][0]=0;
  assert.throws(()=>lipGaps(frame(),5,3,right),/cheek/);
 }
});

test('the jaw check measures a downward light transition at native resolution',()=>{
 const p=new Uint8ClampedArray(512*512*4);
 p.fill(148,0,345*512*4);p.fill(83,345*512*4);
 const r=jawFit('face-1',p).rows.find(m=>m.x===266);
 assert.ok(Math.abs(r.y+r.deltaPx-345)<=1&&r.contrast>50);
 assert.equal(jawFit('face-4',p),undefined);
 assert.throws(()=>jawFit('face-3',p.slice(0,256)),/original/);
});

test('a pocket fold extending past either hand is detected on the outermost triangle',()=>{
 const panel=(x,name)=>({layer:'trousers',name,vertices:[[x,720,0],[x,760,0],[x,720,40]],triangles:[[0,1,2]]});
 const hands={name:'Kade head and hands',vertices:[[190,730,5],[-195,730,5]]};
 const result=handClearance([hands,panel(193,'flap'),panel(178,'leg'),panel(-190,'other')]);
 assert.deepEqual(result.right,{samples:1,inside:1,minMM:-3,piece:'flap'});
 assert.deepEqual(result.left,{samples:1,inside:0,minMM:5,piece:'other'});
});

function checkTrousers({vertices,triangles}){
 // Each internal edge must be traversed once in each direction.
 const edges=new Map(),border=new Map();
 for(const tri of triangles){
  for(let i=0;i<3;i++){
   const a=tri[i],b=tri[(i+1)%3],key=Math.min(a,b)*vertices.length+Math.max(a,b);
   const uses=edges.get(key)||[];
   if(uses.length)assert.deepEqual(uses,[[b,a]]);
   uses.push([a,b]);
   edges.set(key,uses);
  }
 }
 assert.equal(vertices.length-edges.size+triangles.length,-1);
 for(const uses of edges.values())if(uses.length===1){
  const [[a,b]]=uses;
  assert.ok(!border.has(a));
  border.set(a,b);
 }
 const rims=[];
 while(border.size){
  const start=border.keys().next().value;
  let a=start,n=0;
  do{
   const b=border.get(a);
   assert.ok(border.delete(a));
   assert.equal(vertices[b][1],vertices[start][1]);
   a=b;n++;
  }while(a!==start);
  rims.push(n);
 }
 assert.deepEqual(rims.sort((a,b)=>a-b),[80,80,160]);
}

test('the ear check measures visible hardware and reports a hidden stud',()=>{
 const ids=new Uint16Array(512*512),depth=new Float32Array(ids.length);
 const parts=['Left silver stud','Right silver stud','Right stud centre','Left auricle'].map(name=>({name}));
 const i=259*512+167;
 ids[i]=1;ids[i+1]=2;ids[i+2]=3;
 depth.fill(1,i,i+3);
 const r=earFit('face-1',parts,ids,depth,512,512);
 assert.equal(r.Left.earPixels,1);
 assert.equal(r.Left.render,null);
 assert.deepEqual(r.Right.deltaPx,[0,-.5]);
 assert.equal(r.Right.studPixels,2);
 assert.equal(r.Right.edge.length,4);
 assert.ok(r.Right.edge.every(sample=>sample.deltaPx===null));
 // Skin and hardware outside the pinna must not move its measured edge.
 const row=223*512;
 ids.fill(3,row+372,row+384);
 depth.fill(1,row+372,row+391);
 assert.deepEqual(earFit('face-1',parts,ids,depth,512,512).Left.edge[0],{x:384,y:223,deltaPx:-.5});
});

test('the profile hair check ignores clothing and thin flyaways and reports uncovered rows',()=>{
 const ids=new Uint16Array(512*512),depth=new Float32Array(ids.length).fill(1);
 const parts=[{layer:'jacket'},{layer:'hair'}];
 const fit=k=>napeFit('face-'+k,parts,ids,depth,512,512);
 assert.equal(fit(1),undefined);
 assert.equal(fit(3).missing,7);
 ids.fill(1,274*512+100,274*512+220);
 assert.equal(fit(3).rows[0].render,null);
 for(let y=272;y<=276;y++){
  ids.fill(1,y*512+190,y*512+232);
  ids.fill(1,y*512+310,y*512+351);
 }
 assert.equal(fit(3).rows[0].deltaPx,0);
 assert.equal(fit(5).rows[0].deltaPx,0);
 assert.equal(fit(5).missing,6);
 assert.equal(fit(5).meanAbsolutePixels,null);
});

test('the two ear openings are modelled depressions with a raised tragus',()=>{
 for(const [x,y,z] of [[66,1589,5.3],[-66,1595,1.35]]){
  const [bowl]=earSection([x,y,z]),[tip]=earSection([x,y,z+4.2]);
  assert.ok(Math.abs(bowl)<65.5);
  assert.ok(Math.abs(tip)>67);
 }
 for(const p of [[47,1595,7],[67,1570,9],[-66,1574,5],[76,1620,15]])
  assert.ok(Math.hypot(...earSection(p).map((x,i)=>x-p[i]))<.02);
});

test('ear colour samples include all pixels with the crop offset and penalise gaps',()=>{
 const view={name:'face-3',cell:[512,0,512,512]};
 const ref={w:1024,pixels:new Uint8Array(1024*512*4)};
 const px=new Uint8Array(512*512*4).fill(255);
 for(let y=0;y<512;y++)ref.pixels.fill(255,(y*1024+512)*4,(y+1)*1024*4);
 assert.equal(earColour(view,px,ref)[0].meanAbsoluteRGB,0);
 px[(217*512+254)*4+3]=0;
 const [{missing,samples,meanAbsoluteRGB}]=earColour(view,px,ref);
 assert.equal(missing,1);
 assert.equal(meanAbsoluteRGB,+(255/samples).toFixed(3));
 assert.equal(earColour({name:'face-4'},px,ref),undefined);
});

test('Kade’s fine locks are separate tapered surfaces with stable colour through layer changes',()=>{
 const locks=flyaways();
 assert.ok(locks.length>150);
 assert.equal(new Set(locks.map(m=>m.name)).size,locks.length);
 for(const m of locks){
  assert.equal(m.layer,'hair');
  assert.ok(m.variation>=0&&m.variation<=1);
  const width=i=>Math.hypot(...m.vertices[i].map((v,j)=>v-m.vertices[i+1][j]));
  assert.ok(width(m.vertices.length-2)<width(0)*.02);
  assert.ok(m.vertices.flat().every(Number.isFinite));
  assert.equal(m.triangles.length,m.vertices.length-2);
 }
});

test('Kade has a rigid setting, a through post and separate clutch at each lobe',()=>{
 for(const [name,s] of [['Left',-1],['Right',1]]){
  const parts=earParts(name,s);
  const offset=([,stud,inset])=>inset.vertices[0].map((q,i)=>q-stud.vertices[0][i]);
  const before=offset(parts);
  const [ear,stud,,post,back,clutch,...hair]=refineHead(parts);
  assert.ok(offset(parts).every((q,i)=>Math.abs(q-before[i])<1e-8));
  assert.ok([post,back,clutch].every(m=>m.kind==='hardware'&&m.layer==='band'));
  assert.ok(hair.every(m=>m.layer==='hair'&&m.vertices.flat().every(Number.isFinite)));
  const centre=row=>row[0].map((_,i)=>row.reduce((sum,p)=>sum+p[i],0)/row.length);
  const pin=centre(post.vertices.slice(-7)),tip=centre([stud.vertices[0],stud.vertices.at(-1)]);
  assert.ok(pin[2]<tip[2]-4);
  for(const m of [back,clutch]){
   const a=m.vertices[0],b=m.vertices.at(-1);
   assert.ok(Math.hypot(a[0]-pin[0],a[1]-pin[1])<1e-8);
   assert.ok(b[2]<pin[2]+.1&&a[2]>pin[2]);
  }
  assert.throws(()=>studBack({...ear,triangles:[]},stud),/misses lobe/);
 }
});

test('the crop field fades out below the ear and the cheek fit is symmetric',()=>{
 const field={radius:48,controls:[[0,1650,67,2,-3,5]]};
 assert.deepEqual(fitCrop([0,1650,67],field),[2,1647,72]);
 for(const p of [[0,1564,67],[48,1650,67],[92,1660,64]])assert.deepEqual(fitCrop(p,field),p);
 for(const p of [[1.687,1567,102],[53,1612,87],[92,1547,38]])assert.deepEqual(malar(p),p);
 for(let a=15;a<=70;a+=3)for(let y=1510;y<=1608;y+=3){
  const l=malar([1.687-a,y,91]),r=malar([1.687+a,y,91]);
  assert.ok(Math.hypot(l[0]+r[0]-3.374,l[1]-r[1],l[2]-r[2])<1e-8);
  assert.ok(malar([2.687+a,y,91])[0]-r[0]>.65);
 }
});

test('the ear root is supported by skin even with the separate cut removed',()=>{
 const cheek=[58,1565,14],nose=[1.687,1569,105];
 assert.ok(mastoid(cheek)[0]>cheek[0]+3);
 assert.deepEqual(mastoid(nose),nose);
 const body={name:'Kade head and hands',layer:'base',vertices:[cheek,nose]};
 const parts=earParts('Right',1);
 const metal=JSON.stringify(parts.slice(1));
 const model=finishTemples([body,...parts]);
 assert.deepEqual(model.filter(m=>m.layer!=='hair'),[body,...parts]);
 assert.deepEqual(body.vertices,[mastoid(cheek),nose]);
 assert.equal(JSON.stringify(parts.slice(1)),metal);
 const locks=model.filter(m=>m.layer==='hair');
 assert.ok(locks.some(m=>m.finish==='nape'));
 for(const {vertices,triangles,kind} of locks){
  assert.equal(kind,'hair');
  for(const p of vertices)if(!p.every(Number.isFinite))assert.fail('Invalid hair point');
  for(const t of triangles)if(t.some(i=>i<0||i>=vertices.length))assert.fail('Invalid hair triangle');
  const width=i=>Math.hypot(...vertices.at(i).map((x,k)=>x-vertices.at(i+2)[k]));
  assert.ok(width(-3)<.1*width(0));
 }
});

test('the left crop clears the helix without moving the opposite fringe or nape',()=>{
 const [x,y,z]=liftTemple([-74,1610,45]);
 assert.ok(x>-74&&y>1620&&z<45);
 for(const p of [[74,1610,45],[-74,1610,-10],[-74,1650,45],[-49,1610,45]])
  assert.deepEqual(liftTemple(p),p);
});

test('Kade fits mirrored cartilage to each ear and seats the studs on the lobes',()=>{
 for(let i=0;i<=40;i++)for(let j=0;j<=30;j++){
  const [x,y,z]=kadeEar(1,i/40,j/30),[a,b,c]=kadeEar(-1,i/40,j/30);
  assert.ok(Math.abs(x+a-2*1.687)<1e-8&&y===b&&z===c);
 }
 for(const side of [1,-1]){
  const [shell,stud,inset]=earParts('Test',side);
  // Check the closest point on the actual lobe to the stud face.
  const pole=inset.vertices[0];
  const fromPole=q=>Math.hypot(...q.map((v,i)=>v-pole[i]));
  const p=shell.vertices.reduce((a,b)=>fromPole(a)<fromPole(b)?a:b);
  assert.ok(p[1]>1562&&p[1]<1580);
  assert.deepEqual([shell.layer,stud.layer,inset.layer],['base','band','band']);
  const distance=q=>Math.hypot(...q.map((v,i)=>v-p[i]));
  assert.ok(Math.min(...stud.vertices.map(distance))<1);
  assert.ok(Math.max(...inset.vertices.map(distance))<2.5);
  const top=Math.max(...shell.vertices.map(v=>v[1]));
  assert.ok(side>0?top<1626:top>1629);
  const tip=[side*77,1592,-3];
  assert.ok(Math.abs(earBed(tip)[0])<Math.abs(kadeEar(side,0,0)[0]));
  assert.ok(Math.abs(clearPinna(tip)[0])<Math.abs(kadeEar(side,.4,.54)[0]));
 }
 for(const p of [[0,1607,118],[0,1455,21],[72,1690,50]]){
  assert.deepEqual(earBed(p),p);
  assert.deepEqual(clearPinna(p),p);
 }
});

test('portrait depth recovers signed offsets and flags an inconsistent viewing angle',()=>{
 const views={},frames={},results={},landmarks={chin:[0]};
 const source=[2,1514,101],render=[1,1512,106];
 for(const yaw of [-.51,.01,.58]){
  const v=views[yaw]={width:512,height:512,sin:Math.sin(yaw),cos:Math.cos(yaw),
   rollSin:Math.sin(yaw/23),rollCos:Math.cos(yaw/23),scale:1.43+yaw*.05,level:1576,center:261};
  const p=project(v,source),q=project(v,render);
  frames[yaw]={source:[p]};
  results[yaw]={renderMinusSourceXY:{chin:[q.map((x,j)=>x-p[j])]}};
 }
 const measure=()=>portraitDepth(views,frames,{results,landmarks}).pairs[0];
 assert.deepEqual(measure().sourceMinusRenderMM,[1,2,-5]);
 assert.equal(measure().renderRmsPx,0);
 results[.58].renderMinusSourceXY.chin[0][1]+=8;
 assert.ok(measure().renderRmsPx>3);
 assert.equal(measure().referenceRmsPx,0);
});

test('the personal pattern is restricted to Kade',()=>{
 assert.throws(()=>buildKade({role:'rook'}),/Kade/);
});

test('hairline adjustments stay local and the fitted cap and strands have separate offsets',()=>{
 const guides=[[-16,5,3],[0,5,3],[16,5,3]];
 for(const p of [[0,1585,80],[12,1644,38],[0,1715,102],[75,1632,63]])
  assert.deepEqual(settleHair(p,true,guides),p);
 const p=[0,1645,100];
 assert.deepEqual(settleHair(p,false,guides),[0,1650,100]);
 assert.deepEqual(settleHair(p,true,guides),[0,1653,100]);
 assert.deepEqual(p,[0,1645,100]);
});

test('Kade keeps clothing, equipment, hair and anatomy independently removable',()=>{
 // Empty fitting form isolates the sewing pattern from the external body donor.
 const parts=buildKade({role:'kade',views:{'body-1':{camera:[]}},joints:{},
  body:{kind:'body',vertices:[],triangles:[],areas:[],digits:{},eyes:[[31,1607,94],[-28,1607,94]]}});
 // Every vertex along the shoulder seam has a coincident mate.
 // A reversed row would attach the outer binding to the collar.
 for(const side of ['Right','Left']){
  const get=name=>parts.find(p=>p.name===side+' '+name).vertices;
  const shoulder=get('over shoulder webbing');
  assert.deepEqual(shoulder.slice(0,13),get('chest webbing').slice(0,13));
  assert.deepEqual(shoulder.slice(-13),get('back webbing').slice(0,13));
  for(let i=0;i<shoulder.length;i+=13)
   assert.ok(Math.abs(shoulder[i][0])>Math.abs(shoulder[i+12][0]));
 }
 const layer=(key,matcher)=>parts.filter(m=>m.layer===key&&matcher.test(m.name));
 assert.equal(layer('band',/ceramic pauldron/).length,2);
 assert.equal(layer('band',/bridge$/).length,2);
 assert.equal(layer('band',/silver stud/).length,2);
 assert.equal(layer('base',/auricle/).length,2);
 assert.equal(layer('jacket',/zip tooth/).length,176);
 assert.equal(layer('jacket',/utility pocket flap/).length,2);
 assert.equal(layer('trousers',/cargo pocket flap/).length,2);
 assert.equal(layer('trousers',/seat pocket/).length,2);
 assert.equal(layer('trousers',/Service trousers/).length,1);
 checkTrousers(layer('trousers',/Service trousers/)[0]);
 assert.equal(layer('boots',/ lacing/).length,32);
 assert.ok(layer('hair',/^Wisp/).length>50);
 const sweep=layer('hair',/^Part sweep/);
 assert.ok(sweep.length>100);
 for(const {vertices} of sweep){
  const span=ring=>Math.hypot(...ring[3].map((x,i)=>x-ring[0][i]));
  const tip=span(vertices.slice(-7)),root=span(vertices.slice(0,7));
  assert.ok(tip>0&&tip<.2*root);
 }
 for(const m of parts){
  if(m.layer==='base')assert.ok(['body','eye'].includes(m.kind));
  else assert.notEqual(m.kind,'body');
  for(const p of m.vertices)if(!p.every(Number.isFinite))assert.fail(m.name);
  for(const t of m.triangles)if(t.some(i=>i<0||i>=m.vertices.length))assert.fail(m.name);
 }
});

test('only the intended reference swatches reach each surface',()=>{
 const face={w:1536,pixels:new Uint8ClampedArray(1536*1024*4)};
 const body={w:2172,pixels:new Uint8ClampedArray(2172*724*4)};
 const views=Object.fromEntries(['face-1','face-3','face-4','face-5','body-1','body-3'].map(k=>
  [k,{cell:[0,0]}]));
 function render(kind,layer,finish,p,skin=true){
  const pixels=new Uint8ClampedArray([105,100,95,255]);
  kadeFinish([{name:'Test patch',layer,kind,finish}],pixels,[0],p,[1/8000],1,1,{body,face},views,skin);
  return [...pixels];
 }
 const head=()=>render('body','base',null,[0,1570,110]);
 const wrist=()=>render('body','base',null,[220,845,54]);
 const plate=()=>render('cloth','band','ceramic',[191,1380,22]);
 const jacket=()=>render('cloth','jacket','twill',[52,1152,82]);
 function paint(sheet,x0,y0,x1,y1){
  for(let y=y0;y<=y1;y++)sheet.pixels.fill(204,(y*sheet.w+x0)*4,(y*sheet.w+x1+1)*4);
 }
 const initial=[head(),wrist(),plate(),jacket()];
 paint(face,157,452,249,483);
 assert.notDeepEqual(plate(),initial[2]);
 assert.deepEqual([head(),wrist(),jacket()],[initial[0],initial[1],initial[3]]);
 const armor=plate();
 paint(body,146,358,160,378);
 paint(face,176,173,352,323);
 assert.notDeepEqual(head(),initial[0]);
 assert.notDeepEqual(wrist(),initial[1]);
 assert.deepEqual([plate(),jacket()],[armor,initial[3]]);
 assert.deepEqual(render('body','base',null,[0,1570,110],false),[105,100,95,255]);
});

const {views}=JSON.parse(readFileSync('docs/art-reference/hearth/kade-01/detections.json'));
test('each Kade texel including all edge padding uses only its own source material',()=>{
 const sheets=()=>({
  face:{w:1536,pixels:new Uint8ClampedArray(1536*1024*4)},
  body:{w:2172,pixels:new Uint8ClampedArray(2172*724*4)}
 });
 const sources=sheets(),masks=kadeAtlas(sheets(),views).regions;
 for(const [key,x,y] of [['face-3',252,262],['face-5',292,249]]){
  const {w,valid}=masks.skin[key];
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)assert.equal(valid[(y+j)*w+x+i],0);
 }
 const markers={skin:41,hair:83,ceramic:127,leather:191,fabric:251};
 // Colour every allowed texel. A shared pixel, blank border or tap
 // on another material fails the test even when it isn't visible.
 for(const [material,regions] of Object.entries(masks)){
  for(const [key,{w,valid}] of Object.entries(regions)){
   const [x,y]=views[key].cell,source=sources[key.split('-')[0]];
   for(let i=0;i<valid.length;i++)if(valid[i]){
    const q=((y+Math.floor(i/w))*source.w+x+i%w)*4;
    if(source.pixels[q])assert.fail('Mixed masks at '+key+' '+i);
    source.pixels[q]=markers[material];
   }
  }
 }
 const atlas=kadeAtlas(sources,views);
 for(const [material,regions] of Object.entries(atlas.regions))
  for(const [key,{pixels}] of Object.entries(regions))
   for(let i=0;i<pixels.length;i+=4)
    if(pixels[i]!==markers[material])assert.fail('Mixed pigment on '+key+' '+i/4);
});

test('reference repairs include the missing head and plates without changing bare outline data',()=>{
 for(const [key,x,y] of [['rear-1',305,102],['face-1',36,482],['face-1',474,461]]){
  const {cell:[,,w,h],contours}=views[key],source=JSON.stringify(contours);
  const repaired=kadeContours(key,contours,w,h,intervals);
  assert.ok(intervals(repaired,y+.5).some(([l,r])=>l<=x&&r>x));
  assert.equal(JSON.stringify(contours),source);
 }
 for(const [key,v] of Object.entries(views))if(key.startsWith('body-')||key==='rear-2')
  assert.equal(kadeContours(key,v.contours,v.cell[2],v.cell[3],intervals),v.contours);
});

test('the fitted volume preserves left-right symmetry on anatomy and keeps the soles grounded',()=>{
 for(let y=0;y<1750;y+=21)for(let x=0;x<260;x+=19){
  for(const z of [-100,-32,45,94]){
   const a=fittedPoint([x,y,z]),b=fittedPoint([-x,y,z]);
   assert.deepEqual(a,[-b[0]||0,b[1],b[2]]);
   if(!y)assert.equal(a[1],0);
  }
 }
});

test('Kade neutral corrections move each iris with the orbit and preserve pigment registration',()=>{
 const center=1.687;
 const [x,y]=kadeLandmarks([center+30,1607,109]);
 assert.ok(x>center+32&&y>1608);
 // The neutral seam lies 30 mm below the portrait centre. In the
 // 512 px crop the painted line runs through rows 300–302.
 const [,lipY,lipZ]=kadeLandmarks([center,1545,118]);
 const lipRow=256+(1575.54-lipY)*1.455/(1-lipZ/8000);
 assert.ok(lipRow>=300&&lipRow<303);
 for(let x=0;x<=78;x+=3)for(let y=1496;y<=1670;y+=4)for(let z=43;z<=135;z+=5){
  const p=[center+x,y,z],q=kadeLandmarks(p),back=kadeLandmarks(q,true);
  const [u,v,w]=kadeLandmarks([center-x,y,z]);
  assert.ok(Math.hypot(u+q[0]-2*center,v-q[1],w-q[2])<1e-7);
  assert.ok(Math.hypot(...back.map((n,i)=>n-p[i]))<.025);
 }
 for(const p of [[0,1454,51],[210,875,22],[0,1632,-80]])
  assert.deepEqual(kadeLandmarks(p),p);
});

test('Kade checks visible anatomy against fixed reference marks through the hair and collar',()=>{
 const meshes=[{kind:'body'},{kind:'hair'},{kind:'cloth'},{kind:'eye'}];
 const w=512,h=512,ids=new Uint8Array(w*h),depth=new Float32Array(w*h).fill(1);
 for(let y=0;y<h;y++)ids.fill(y<125?1:y>=420?2:y===207?3:0,y*w,(y+1)*w);
 for(const name of ['face-1','face-2','face-6']){
  const a=skinFit(name,meshes,ids,depth,w,h);
  assert.equal(a.shared+a.extra,w*295);
  assert.ok(a.shared>0&&a.missed>0&&a.extra>0);
  assert.ok(a.hairline.samples.every(([,ref,v])=>ref>0&&v===125));
  assert.ok(a.neckline.samples.every(([,ref,v])=>ref>0&&v===419));
 }
 assert.equal(skinFit('face-3',meshes,ids,depth,w,h),undefined);
 assert.throws(()=>skinFit('face-1',meshes,ids,depth,w/2,h),/original portrait/);
 depth.fill(0);
 assert.throws(()=>skinFit('face-1',meshes,ids,depth,w,h),/Missing skin/);
});

test('Kade shoulder score measures only the visible surface of the assembled harness',()=>{
 const w=512,h=512,n=w*h;
 const meshes=[{name:'Outer jacket',layer:'jacket'},{name:'Right chest webbing',layer:'band'},
  {name:'Left ceramic pauldron',layer:'band'},{name:'Left belt clasp',layer:'band'}];
 const ids=shoulderMask('face-1',w,h),depth=new Float32Array(n).fill(1);
 const report=()=>shoulderFit('face-1',meshes,ids,depth,w,h);
 assert.equal(report().harness.iou,1);
 assert.equal(report().plate.iou,1);
 const buckle=ids.indexOf(1),cap=ids.indexOf(2);
 ids[buckle]=2;
 ids[cap]=3;
 depth[ids.indexOf(1)]=0;
 const f=report();
 assert.equal(f.harness.missed,2);
 assert.equal(f.plate.extra,1);
 assert.equal(f.plate.missed,1);
 assert.equal(shoulderFit('body-1',meshes,ids,depth,w,h),undefined);
 assert.equal(shoulderMask('face-1',w,h)[buckle],1);
 for(const view of ['face-1','face-2','face-4','face-6']){
  const marks=fittingMask(view,w,h);
  assert.ok(marks.includes(1)&&marks.includes(2));
  assert.equal(marks.includes(3),view!=='face-4');
 }
});

test('the lip check catches an opaque but distant surface through a gap',()=>{
 const marks=[];
 for(const [i,x,y] of [[61,2,5],[37,3,3],[0,5,2],[267,7,3],[291,8,5],[17,5,8]])marks[i]=[x,y];
 const pixels=100,ids=new Uint8Array(pixels),depth=new Float32Array(pixels).fill(1);
 const xyz=new Float32Array(3*pixels).fill(111);
 const measure=()=>mouthFit(marks,[{kind:'body'},{kind:'body',finish:'oral'}],ids,depth,xyz,10,10);
 assert.equal(measure().open,0);
 xyz[3*55+2]=31;
 assert.equal(measure().open,1);
 xyz[3*55+2]=97;
 ids[55]=1;
 assert.equal(measure().open,0);
 assert.equal(measure().inside,1);
});
