import {createHash} from 'node:crypto';
import {fitTurnedCuff} from '../scripts/play/kade-cuff.mjs';
import {keyArmPigment} from '../scripts/play/motor-complexion.mjs';
import {settleSleeve,sleeveFlex,sleeveSections} from '../scripts/play/motor-flex.mjs';
import {effortClock,headLean,headTravel,slideTravel} from '../scripts/play/motor-reach.mjs';
import {guardMount,seatInk} from '../scripts/play/motor-drape.mjs';
import {fitArmPocket} from '../scripts/play/kade-bench-sleeve.mjs';
import {chestHarness,guardTrim} from '../scripts/play/kade-harness.mjs';
import {elbowCheck,guardCheck,liningCheck} from '../scripts/play/motor-guard-check.mjs';
import {fitArms} from '../scripts/play/motor-arms.mjs';
import {workingPanel} from '../scripts/play/motor-elbow.mjs';
import {seatedRoll,shapeCrown} from '../scripts/play/motor-yoke.mjs';
import {backgroundGaps,diagonalOpenings,collarPatches,visibleEyes,armholeCoverage} from '../scripts/play/motor-matte.mjs';
import {sourceSurface} from '../scripts/play/motor-surface.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';

import {triangleGapSquared} from '../scripts/play/motor-grip-check.mjs';
import {enamel,fitGrip} from '../scripts/play/motor-grip.mjs';
import {game} from '../scripts/game-vm.mjs';

const path='docs/reference/motor-pool/';
const read=name=>JSON.parse(readFileSync(path+name));
test('the unit stripe follows the mounted ceramic even when its sampling differs',()=>{
 for(const side of [0,1]){
  const x=side?.130:-.130;
  // Two layers. The outer face has the opposite winding.
  const points=[];
  for(const h of [1.45,1.44])for(const [u,v] of [[-.02,-.02],[.02,-.02],[0,.02]])
   points.push(0,x+u,h,-.025+v);
  points.push(0,x,1.452,-.025);
  const old=points.slice(0,24);
  seatInk(points,[8,4,0,12,16,20],[24],side);
  assert.deepEqual(points.slice(0,24),old);
  assert.ok(Math.abs(points[26]-1.45015)<1e-8);
  points[25]+=.08;
  assert.throws(()=>seatInk(points,[0,4,8],[24],side),/missed ceramic/);
 }
});

test('material coverage distinguishes pinholes, open silhouettes and strand gaps',()=>{
 const w=11,h=9,data=new Uint8Array(4*w*h);
 const paint=(x,y,id)=>data[4*(x+y*w)]=Math.round(255*id/32);
 for(let y=2;y<=6;y++)for(let x=2;x<=8;x++)paint(x,y,4);
 const gaps=()=>backgroundGaps(data,w,h,[1,1,9,7]);
 assert.deepEqual(gaps(),[]);
 paint(4,4,0);paint(4,5,0);paint(5,4,8);
 assert.deepEqual(gaps(),[{x:4,y:4,pixels:2,parts:['head','mouth']}]);
 paint(4,3,1);
 assert.deepEqual(gaps(),[]);
 paint(4,3,0);paint(4,2,0);
 assert.deepEqual(gaps(),[]);
 assert.throws(()=>backgroundGaps(data,w,h,[1,0,w,h]),/crop/);
});

test('an open diagonal silhouette stays in the four-connected report',()=>{
 const w=10,h=10,data=new Uint8Array(4*w*h),box=[1,1,8,8];
 const paint=(x,y,id)=>data[4*(y*w+x)]=Math.round(255*id/32);
 for(let y=1;y<9;y++)for(let x=1;x<9;x++)paint(x,y,4);
 for(const [x,y] of [[1,1],[2,2],[3,3],[6,6],[7,7]])paint(x,y,0);
 paint(3,4,11);
 const raw=backgroundGaps(data,w,h,box);
 assert.equal(raw.length,4);
 assert.deepEqual(diagonalOpenings(data,w,h,box,raw),raw.slice(0,2));
 assert.deepEqual(raw[1],{x:3,y:3,pixels:1,parts:['head','jacket']});
});

test('the collar check detects isolated skin even when no background shows',()=>{
 const w=9,h=8,data=new Uint8Array(4*w*h);
 const paint=(x,y,id)=>data[4*(y*w+x)]=Math.round(255*id/32);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)paint(x,y,y<3?4:12);
 const box=[0,0,w,h];
 const patches=()=>collarPatches(data,w,h,box);
 assert.deepEqual(patches(),[]);
 paint(3,5,4);paint(4,5,4);paint(3,6,11);
 assert.deepEqual(backgroundGaps(data,w,h,box),[]);
 assert.deepEqual(patches(),[{x:3,y:5,pixels:2,parts:['jacket','shirt']}]);
 paint(3,4,4);paint(3,3,4);
 assert.deepEqual(patches(),[]);
});

test('the supported lean eases in after the glance and settles by the push',()=>{
 const at=i=>headLean(i/60).offset;
 for(const t of [0,64,68,159,160]){
  assert.equal(Math.hypot(...at(t)),0);
  assert.ok(Math.hypot(...at(t+.01))<1e-10);
  assert.ok(Math.hypot(...at(t-.01))<1e-10);
 }
 for(let i=68;i<=159;i++)assert.ok(Math.hypot(...at(i))<.020);
 for(const i of [96,159]){
  assert.equal(Math.hypot(...headLean(i/60).angles),0);
  for(const d of [-.01,.01])assert.ok(Math.hypot(...headLean((i+d)/60).angles)<1e-10);
 }
 const [x,y,z]=at(116);
 assert.ok(x>.015&&y<0&&z<-.006);
});

test('Kade turns through reach without a jump in speed or acceleration',()=>{
 const pose=read('registered-portraits.json').kade,last=read('push-head.json');
 const t=2.2,h=1e-5;
 for(let i=0;i<6;i++){
  const f=x=>headTravel(pose.attention[i],pose.reach[i],last[i],x,t,2.65,i<3);
  assert.equal(f(1.59),pose.attention[i]);
  assert.equal(f(t),pose.reach[i]);
  assert.equal(f(2.65),last[i]);
  if(i<3)for(let j=96;j<=159;j++)assert.ok(f(j/60)>=f((j-1)/60));
  for(const x of [1.59,t,2.65]){
   const velocity=d=>(f(x+d)-f(x))/d;
   const acceleration=d=>(f(x+2*d)-2*f(x+d)+f(x))/(d*d);
   assert.ok(Math.abs(velocity(h)-velocity(-h))<.0001);
   assert.ok(Math.abs(acceleration(h)-acceleration(-h))<.003);
  }
 }
});

test('loaded movement holds the guides and advances continuously through the slide',()=>{
 for(const frame of [0,63.6,115.2,132,159])assert.equal(effortClock(frame/60),frame/60);
 for(let j=1;j<=1590;j++){
  const speed=600*(effortClock(j/600)-effortClock((j-1)/600));
  assert.ok(speed>.65&&speed<1.4);
 }
});

test('the supported reach travels through the painted key with one speed peak',()=>{
 const at=seconds=>slideTravel((seconds-1.29)/(2.65-1.29));
 assert.equal(at(1.28),0);
 assert.equal(at(2.66),1);
 assert.ok(Math.abs(at(115.2/60)-.5)<1e-9);
 const u=(2.2-1.29)/(2.65-1.29);
 assert.ok(Math.abs(at(2.2)-u**3*(10+u*(-15+6*u)))<1e-10);
 const diff=a=>a.slice(1).map((x,i)=>x-a[i]);
 const v=diff(Array.from({length:1001},(_,i)=>slideTravel(i/1000)));
 const top=v.indexOf(Math.max(...v));
 assert.ok(top>0&&top<v.length-1);
 for(const [i,a] of diff(v).entries())assert.ok(i<top?a>0:a<0);
 // Bound the third difference through both ends of the slide as well.
 const samples=Array.from({length:104},(_,i)=>at((60+i)/60));
 assert.ok(Math.max(...diff(diff(diff(samples))).map(Math.abs))<.000131);
});

test('the opening fit uses the current actor skeletons, with one lens and no stretched arms',()=>{
 const {skeletons}=JSON.parse(execFileSync(process.execPath,['scripts/play/motor-blocking.mjs','--measure']));
 const {camera,...fit}=read('fit.json');
 assert.ok(camera.focal>0&&camera.eye[1]>1);
 const gap=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
 const sub=(a,b)=>a.map((x,i)=>x-b[i]);
 for(const [id,m] of Object.entries(skeletons)){
  const poses=id==='kade'?[fit[id],fit.slide.kade]:[fit[id],{...fit[id],right:read('grip.json')}];
  for(const {chest:[a,b,c],belt,left,right} of poses){
   const [sa,sb,sc]=[a,b,c].map(Math.sin),[ca,cb,cc]=[a,b,c].map(Math.cos);
   for(const [index,{s,e,w}] of m.bones.entries()){
    const [x,y,z]=sub(s,[0,.93,0]),u=x*cc-y*sc,v=x*sc+y*cc;
    const shoulder=[ca*u-sa*sb*v+sa*cb*z,cb*v+sb*z,-sa*u-ca*sb*v+ca*cb*z].map((n,i)=>n+belt[i]);
    const {elbow,wrist}=[left,right][index];
    assert.ok(Math.abs(gap(shoulder,elbow)-gap(s,e))<.001,id+' upper arm');
    assert.ok(Math.abs(gap(wrist,elbow)-gap(e,w))<.001,id+' forearm');
   }
  }
 }
});

test('contact requires solid enamel, excluding the opening and the raised fittings',()=>{
 const run=game(),V=run('V'),turn=V.basis(.22);
 const supports=enamel(run('Landmarks.loanerTag().p'),turn);
 // Points are in millimetres, relative to the same centre as the hand.
 const plate=(u,v)=>run('mountToWorld')([-20-v,8.8,u-4.4],[0,0,0],turn,1);
 assert.ok(supports(plate(0,0)));
 assert.ok(!supports(plate(1.6,35.7)),'triangular cutout');
 assert.ok(!supports(plate(75,-10)),'past rim');
});

// Require one forward and one reverse traversal per geometric edge
// after joining material islands by position. Exclude mouth inserts, separate ear shells and fabric.
function defectiveEdges(meta,bytes,packed,indices,labels,above,below=Infinity){
 const start=8+bytes.readUInt32LE(4),vertex=new Map(),edges=new Map();
 const id=i=>{
  const k=i*3,key=packed[k]+','+packed[k+1]+','+packed[k+2];
  if(!vertex.has(key))vertex.set(key,vertex.size);
  return vertex.get(key);
 };
 const include=meta.labels.map(name=>labels.test(name));
 for(let i=0;i<indices.length;i+=3){
  if(!include[bytes[start+10*indices[i]+9]])continue;
  for(let k=0;k<3;k++){
   const u=indices[i+k],v=indices[i+(k+1)%3];
   const y=(packed[u*3+1]+packed[v*3+1])*.0025;
   if(y<=above||y>below)continue;
   const a=id(u),b=id(v),key=Math.min(a,b)*meta.vertices+Math.max(a,b);
   const edge=edges.get(key)||{count:0,winding:0};
   edge.count++;
   edge.winding+=a<b?1:-1;
   edges.set(key,edge);
  }
 }
 return [...edges.values()].filter(e=>e.count!==2||e.winding!==0).length;
}

test('close-up facets survive the storage grid and the runtime decoder',
 {skip:!process.env.ROOK_FIT_COSTUME},t=>{
 const cast=game()('motorCast');
 for(const role of ['rook','kade']){
  const bytes=readFileSync(join(process.env.ROOK_FIT_COSTUME,role==='rook'?'rook-17.bin':'kade-19.bin'));
  const {meta,xyz,mesh:{castIndex}}=cast.install(role,bytes);
  if(!meta.fine)return t.skip('legacy wardrobe');
  assert.ok(meta.fine[meta.labels.indexOf('wisps')]);
  const start=8+bytes.readUInt32LE(4);
  const packed=new Int32Array(xyz.length);
  let detail=0;
  for(let i=0;i<meta.vertices;i++){
   const at=start+10*i,fine=meta.fine[bytes[at+9]];
   for(let k=0;k<3;k++){
    // Recover the exact integer grid (5 microns per unit), including
    // the eye-centred origin. No float epsilon in the area test.
    const n=bytes.readInt16LE(at+2*k);
    const u=fine?n+(k===1?320000:0):20*n;
    if(u%20)detail++;
    packed[3*i+k]=u;
    if(Math.abs(xyz[3*i+k]-u*5e-6)>1e-7)assert.fail(role+' decoded '+i);
   }
  }
  assert.ok(detail>meta.vertices,'sub-grid detail missing');
  // The previous upper skin had 46 single-sided edges on Rook and
  // 243 on Kade. This check includes both sides of the collar.
  assert.equal(defectiveEdges(meta,bytes,packed,castIndex,/^hand$/,0,850),0,role+' finger pairing and winding');
  const defects=defectiveEdges(meta,bytes,packed,castIndex,/^(head|neck|body|arm|liner|hand)$/,1350);
  assert.equal(defects,0,role+' upper skin pairing and winding');
  if(role==='kade'){
   const shirt=defectiveEdges(meta,bytes,packed,castIndex,/^shirt$/,0);
   assert.equal(shirt,0,'paired thermal facing, binding and rib edges');
   assert.ok(meta.labels.includes('pauldron-twill'),'missing shoulder rolls');
   assert.equal(defectiveEdges(meta,bytes,packed,castIndex,/^pauldron-twill$/,0),0,'closed shoulder rolls');
   assert.equal(defectiveEdges(meta,bytes,packed,castIndex,/^pauldron-rivet$/,0),0,'closed shoulder fittings');
   // The rolls share the ceramic transform, so test this interface once.
   const labels=meta.labels.map(s=>s==='pauldron-twill'?'sleeve':s==='pauldron'||s==='pauldron-rivet'?s:'');
   const file=join(process.env.ROOK_FIT_COSTUME,'kade-19.bin');
   assert.equal(guardCheck({meta:{labels},mesh:{p:xyz,castIndex},xyz},file)(),false,'roll through ceramic');
   const seated=xyz.slice(),plates=[[],[]];
   const part=i=>meta.labels[bytes[start+10*i+9]];
   for(let i=0;i<meta.vertices;i++){
    if(!labels[bytes[start+10*i+9]])continue;
    const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
    const pos=part(i)==='pauldron-twill'?seatedRoll(x,y,z):[x,y,z];
    plates[+(x>0)].push(j,...pos);
   }
   for(const [side,plate] of plates.entries()){
    shapeCrown(plate,side,part);
    for(let j=0;j<plate.length;j+=4)seated.set(plate.slice(j+1,j+4),plate[j]);
   }
   assert.equal(guardCheck({meta:{labels},mesh:{p:seated,castIndex},xyz},file)(),false,'seated roll through ceramic');
  }
  const p=packed;
  for(let i=0;i<castIndex.length;i+=3){
   const a=3*castIndex[i],b=3*castIndex[i+1],c=3*castIndex[i+2];
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
   const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
   if(y*w===z*v&&z*u===x*w&&x*v===y*u)assert.fail(role+' collapsed triangle '+i/3);
  }
 }
});

test('new pigment samples follow their parent surface through a turn',t=>{
 const folder=mkdtempSync(join(tmpdir(),'rook-normal-'));
 t.after(()=>rmSync(folder,{recursive:true,force:true}));
 const file=join(folder,'portrait.bin');
 writeFileSync(file,'local wardrobe');
 assert.equal(sourceSurface(file),null);
 // Two triangles at right angles with a shared edge. Half and quarter
 // samples should retain the interpolated direction when the head turns.
 const sha256=createHash('sha256').update(readFileSync(file)).digest('hex');
 writeFileSync(join(folder,'portrait.surface.json'),JSON.stringify({
  sha256,surface:[0,1,2,1,0,3],parents:[4,0,2,5,0,4]
 }));
 const shade=sourceSurface(file),n=new Float32Array(18);
 const p=[0,0,0,1,0,0,0,1,0,0,0,1,0,.5,0,0,.25,0];
 const turn=a=>a.map((_,i)=>a[3*Math.floor(i/3)+(i+1)%3]);
 n[4]=123;
 shade(p,n);
 assert.equal(n[4],123,'unrefined seam');
 assert.ok(Math.abs(n[13]-Math.SQRT1_2*.5)<1e-6);
 assert.ok(Math.abs(n[17]-(.75*Math.SQRT1_2+.25))<1e-6);
 const expected=turn(n);
 shade(turn(p),n);
 for(const i of [0,2,4,5])for(let k=3*i;k<3*i+3;k++)assert.equal(n[k],expected[k]);
 writeFileSync(file,'another cast');
 assert.throws(()=>sourceSurface(file),/different cast export/);
});

test('cloth keeps its axial position, cuff support and rigid endpoints under a bend',()=>{
 const frames=[];
 frames[8]=[1,0,0,2,0,1,0,3,0,0,1,4];
 frames[101]=[0,-1,0,2,1,0,0,3,0,0,1,4];
 const xyz=[.1,1.15,0,.1,1.08,-.06,.1,1.15,0];
 const update=sleeveFlex({first:[8,8,8],second:[101,101,101],
  weight:[.5,.5,0],bones:[null,{e:[0,0,0]}],xyz},[0,1,2]);
 const p=[2.05,3.05,4.04,2.05,3.05,4.04,2.1,3,4.04],original=p.slice();
 update(p,frames);
 const radius=Math.hypot(p[0]-2,p[1]-3);
 assert.ok(Math.abs(radius-.1*(.74+.26*Math.SQRT1_2))<1e-6);
 assert.deepEqual(p.slice(2),original.slice(2));
});

test('sleeve guide measures the two edge intersections inside faces',()=>{
 const points=new Map([[0,[0,2]],[1,[12,2]],[2,[6,8]]]);
 assert.deepEqual(sleeveSections(points,[0,1,2],[[1,5,8,5]]),[{start:2,end:1,width:6,target:7}]);
});

test('the guard sweep spots a moving triangle between clear poses',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rook-shell-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'small.bin'),bytes=Buffer.alloc(68);
 bytes[8+30+9]=1;
 writeFileSync(file,bytes);
 const p=[-.01,1.45,0,.01,1.45,0,0,1.47,0,0,1.46,-.005,.002,1.46,-.005,.001,1.46,-.003];
 const check=label=>guardCheck({meta:{labels:[label,'sleeve']},mesh:{p,castIndex:[0,1,2,3,4,5]},xyz:p.slice()},file);
 const shell=check('pauldron'),bolt=check('pauldron-rivet');
 for(const test of [shell,bolt])assert.equal(test(),false);
 p[17]=.003;
 for(const test of [shell,bolt])assert.equal(test(),true);
 for(const i of [11,14])p[i]=.005;
 for(const test of [shell,bolt])assert.equal(test(),false);
});

function checkSeams(name,triangles){
 const edges=new Set();
 for(const face of triangles)for(let k=0;k<3;k++){
  const a=face[k],b=face[(k+1)%3],key=a+','+b;
  assert.ok(a!==b&&!edges.has(key),name+' duplicate edge');
  edges.add(key);
 }
 for(const edge of edges)assert.ok(edges.has(edge.split(',').reverse().join(',')),name+' open seam');
}

function checkSolids(parts){
 for(const {name,vertices,triangles} of parts){
  checkSeams(name,triangles);
  let volume=0;
  for(const [a,b,c] of triangles){
   const [x,y,z]=vertices[a],[u,v,w]=vertices[b],[l,m,n]=vertices[c];
   volume+=x*(v*n-w*m)+y*(w*l-u*n)+z*(u*m-v*l);
  }
  assert.ok(Number.isFinite(volume)&&volume>0,name);
 }
}

test('the turned cuff encloses the forearm with a closed roll and three welts',()=>{
 const left={name:'Left turned cuff',vertices:[[0,1000,0]]};
 const sleeve={name:'Right sleeve',vertices:[[242,1012,0],[231,1145,-7]]};
 const model=[left,sleeve,{name:'Right cuff facing'},{name:'Right turned cuff'}];
 fitTurnedCuff(model);
 assert.equal(model.length,6);
 assert.deepEqual(left.vertices,[[0,1000,0]]);
 assert.deepEqual(sleeve.vertices[1],[231,1145,-7]);
 assert.ok(sleeve.vertices[0][1]>1030);
 checkSolids(model.slice(2));
 for(const {vertices} of model.slice(2))for(const [x,y,z] of vertices){
  const r=Math.hypot(x-215+.25*(y-1033),z+10+.27*(y-1033));
  assert.ok(y>1024&&y<1075&&r>=43&&r<64);
 }
});

test('the inside of the elbow folds away from the forearm and the cuff yields on the bench',()=>{
 const p=[.05,.026,0,.05,.026,.1, .12,-.004,0, -.051,-.004,0];
 const bench={x:1,z:0,edge:.11,top:0};
 settleSleeve(p,[[0,1],[3,1],[6,0],[9,0]],[0,.27,0],[0,0,0],[.25,0,0],bench);
 assert.ok(p[1]>.037&&p[1]<.043);
 assert.equal(p[4],.026);
 assert.ok(p[7]>0&&p[7]<.004);
 assert.equal(p[10],-.004);
 const before=p.slice();
 settleSleeve(p,[[0,1]],[-.27,0,0],[0,0,0],[.25,0,0]);
 assert.deepEqual(p,before);
});

test('Kade’s skin detail stays inside the exposed forearm chart',()=>{
 const rgb=Buffer.alloc(2048*2048*3,128);
 keyArmPigment(rgb);
 const at=(x,y)=>3*(x+y*2048);
 const patch=rgb.subarray(at(1539,1273),at(2045,1273));
 assert.ok(new Set(patch).size>25);
 for(let y=0;y<2048;y++){
  const row=rgb.subarray(at(0,y),at(0,y+1));
  if(y>=1273&&y<1527)row.fill(128,3*1539,3*2045);
 }
 assert.ok(rgb.equals(Buffer.alloc(rgb.length,128)));
});

test('the seated pocket turns back against the working sleeve without an exposed reverse face',()=>{
 const vertices=Array.from({length:64*116},(_,i)=>{
  const a=i%64*Math.PI/32;
  return [180+45*Math.cos(a),1450-5*Math.floor(i/64),-23+45*Math.sin(a)];
 });
 const sleeve={name:'Right sleeve',vertices,segments:64};
 const left={name:'Left utility pocket'};
 const model=[sleeve,left,{name:'Right utility pocket'},{name:'Right utility pocket welt'}];
 assert.throws(()=>fitArmPocket([]),/sleeve grid/);
 fitArmPocket(model);
 assert.equal(model[0],sleeve);
 assert.equal(model[1],left);
 const fittings=model.slice(2);
 assert.equal(fittings.length,19);
 checkSolids(fittings);
 const radius=([x,,z])=>Math.hypot(x-180,z+23);
 for(const {vertices} of fittings)for(const v of vertices){
  assert.ok(radius(v)>44&&radius(v)<53,'trim outside the sleeve allowance');
 }
 // Seat the reverse side of the bag under the outer cloth.
 const bag=fittings[0].vertices;
 assert.ok(bag.slice(bag.length/2).every(p=>radius(p)<45));
});

test('the reaching guard has sealed, outward-facing fittings on the registered panel',()=>{
 const vertices=Array.from({length:69*37},(_,i)=>{
  const a=i%69/68*3;
  return [110*Math.cos(a),110*Math.sin(a),Math.floor(i/69)*4];
 });
 const parts=guardTrim({vertices});
 assert.ok(parts.some(p=>p.name.endsWith('pennant')));
 assert.throws(()=>guardTrim({vertices:vertices.slice(1)}),/panel grid/);
 checkSolids(parts);
});

test('seated straps have closed seams and each slider lies in its own plane',()=>{
 for(const side of ['Right','Left']){
  const harness=chestHarness(side);
  let sliders=0;
  for(const {name,vertices,triangles} of harness){
   checkSeams(name,triangles);
   if(!name.endsWith(' adjuster'))continue;
   sliders++;
   // Opposite points of each circular cross section give the centre
   // of the brass rod. Test the full loop against three such centres.
   const centres=vertices.filter((_,i)=>i%10===0).map((p,i)=>p.map((x,k)=>(x+vertices[i*10+5][k])/2));
   const sub=p=>p.map((v,k)=>v-centres[0][k]);
   const [a,b,c]=sub(centres[6]),[x,y,z]=sub(centres[12]);
   const normal=[b*z-c*y,c*x-a*z,a*y-b*x];
   assert.ok(Math.hypot(...normal)>400);
   for(const p of centres)assert.ok(Math.abs(sub(p).reduce((s,v,k)=>s+v*normal[k],0))<1e-7);
  }
  assert.equal(sliders,5);
 }
});

test('each shoulder guard stays rigid in its mount',()=>{
 for(const key of ['kadeL','kadeR']){
  const guard=read('guards.json')[key];
  assert.ok(Math.hypot(...guard.travel)<25&&Math.hypot(...guard.turn)<.2);
  for(const amount of [0,.25,.5,.75,1])for(const [i,row] of guardMount(guard,amount).entries()){
   const mat=guardMount(guard,amount);
   const anchor=(r,scale)=>r.slice(0,3).reduce((s,v,j)=>s+v*guard.pivot[j],r[3]*scale);
   assert.ok(Math.abs(anchor(row,1000)-anchor(guard.mount[i],1)-amount*guard.travel[i])<1e-6);
   assert.ok(row.length===4&&row.every(Number.isFinite));
   const [,b,c]=[i,(i+1)%3,(i+2)%3].map(j=>mat[j]);
   for(let k=0;k<3;k++){
    const j=(k+1)%3,h=(k+2)%3;
    assert.ok(Math.abs(row[k]-b[j]*c[h]+b[h]*c[j])<1e-6);
   }
   assert.ok(Math.abs(Math.hypot(...row.slice(0,3))-1)<1e-6);
  }
 }
});

test('the grip gauge distinguishes the clasp face, edge and nearest corner',()=>{
 const f=[[0,0,0],[3,0,0],[0,0,4]];
 assert.equal(triangleGapSquared([1,2,1],f),4);
 assert.equal(triangleGapSquared([1,2,-3],f),13);
 assert.equal(triangleGapSquared([3,0,4],f),5.76);
 assert.equal(triangleGapSquared([-2,3,-4],f),29);
});

test('the opposed thumb can seek backwards without changing the two pressure pads',
 {skip:!process.env.ROOK_FIT_COSTUME},()=>{
 const run=game(),cast=run('motorCast');
 const file=readFileSync(join(process.env.ROOK_FIT_COSTUME,'kade-19.bin'));
 const m=cast.install('kade',file),g=fitGrip(m,run('V'),read('press.json').tilt,true);
 const point=j=>Array.from(m.press.end.subarray(j,j+3));
 const pads=[g.index,g.middle].map(point);
 g.followClasp(0);
 const first=g.fingers[0].map(point);
 g.followClasp(1);
 const last=g.fingers[0].map(point);
 const travel=Math.max(...first.map((p,i)=>Math.hypot(...p.map((x,j)=>last[i][j]-x))));
 assert.ok(travel>.004&&travel<.014);
 assert.deepEqual([g.index,g.middle].map(point),pads);
 g.followClasp(.65);
 g.followClasp(0);
 assert.deepEqual(g.fingers[0].map(point),first);
});

test('the thumb retains its thickness and middle flexion stays isolated',
 {skip:!process.env.ROOK_FIT_COSTUME},()=>{
 const run=game(),cast=run('motorCast');
 const model=cast.install('kade',readFileSync(join(process.env.ROOK_FIT_COSTUME,'kade-19.bin')));
 const {xyz,handPoints,press}=model;
 // Transverse slices across the thumb root. The old blanket smoothing
 // narrowed these sections to a thread in the overhead shot.
 for(const h of [796,802,808,814]){
  const section=handPoints.filter(j=>xyz[j]>.15&&Math.abs(xyz[j+1]*1000-h)<3&&xyz[j+2]>.09)
   .map(j=>xyz[j]*1000);
  assert.ok(section.length>=15&&Math.max(...section)-Math.min(...section)>14,'thumb at '+h);
 }
 const initial=press.end.slice(),angles=read('profiles.json').press;
 const fit=fitGrip(model,run('V'),angles);
 assert.equal(fit,fitGrip(model,run('V'),angles));
 const [thumb,index,middle,ring,pinky]=fit.fingers;
 assert.ok(index.includes(fit.index)&&middle.includes(fit.middle));
 for(const j of [...thumb,...index,...ring,...pinky]){
  assert.deepEqual(press.end.slice(j,j+3),initial.slice(j,j+3));
 }
 assert.ok(press.end[fit.middle]<initial[fit.middle]-.002);
});

for(const variant of ['standard','tailored']){
 const tailored=variant==='tailored',costume=process.env.ROOK_FIT_COSTUME;
 test(variant+' handover measures posed vertices and keeps artwork out of the 3D render',
 {skip:tailored?!costume:process.env.ROOK_FIT_ART!=='1'},t=>{
 const out=mkdtempSync(join(tmpdir(),'rook-frame-'));
 t.after(()=>rmSync(out,{recursive:true,force:true}));
 execFileSync(process.execPath,['scripts/play/motor-blocking.mjs',out,...(tailored?[costume]:[]),'--sweep']);
 const {measured,contacts}=JSON.parse(readFileSync(join(out,'marks.json')));
 assert.deepEqual(Object.keys(measured).sort(),Object.keys(read('targets.json')).sort());
 for(const id of ['light0','light1','cup','torch','bearing','case','plate'])assert.ok(measured[id].error<15,id);
 for(const id of ['rook','kade'])for(const feature of ['eyeR','eyeL','nose','lip'])assert.ok(measured[id+feature].error<28,id+feature);
 assert.equal(Object.keys(contacts).length,4);
 for(const [id,low] of Object.entries(contacts))for(const mm of low)assert.ok(Number.isFinite(mm)&&mm>=0,id);
 const second=JSON.parse(readFileSync(join(out,'attention','marks.json')));
 assert.equal(second.time,1.06);
 assert.deepEqual(second.contacts,contacts);
 for(const id of ['plate','cup','hook','rookRwrist','kadeRwrist'])assert.deepEqual(second.measured[id],measured[id]);
 for(const id of ['rook','kade']){
  const lip=id+'lip';
  assert.ok(second.measured[lip].actual[1]>measured[lip].actual[1]+20);
  assert.ok(second.measured[lip].error<20);
 }
 const third=JSON.parse(readFileSync(join(out,'slide','marks.json')));
 assert.equal(third.time,2.65);
 const first=JSON.parse(readFileSync(join(out,'marks.json')));
 for(const frame of [first,second,third]){
  assert.deepEqual(frame.surfaces.rookHand.target,read('profiles.json').hand);
  assert.deepEqual(frame.surfaces.rookHand.actual,first.surfaces.rookHand.actual);
  for(const role of ['rook','kade']){
   assert.ok(Math.abs(frame.surfaces[role+'Crown'].delta[1])<26,role+' crown');
   assert.ok(Math.hypot(...frame.surfaces[role+'Chin'].delta)<20,role+' chin');
  }
 }
 assert.equal(third.measured.plate.error,0);
 const reach=JSON.parse(readFileSync(join(out,'reach','marks.json')));
 assert.equal(reach.time,132/60);
 assert.deepEqual(third.keys.map(k=>k[2]),[0,second.time,reach.time,third.time]);
 assert.ok(reach.measured.plate.error<=3);
 for(const id of ['light0','light1','cup','bench','hook','ladder','rookRwrist','kadeLwrist'])
  assert.deepEqual(third.measured[id].actual,measured[id].actual,id);
 for(const role of ['rook','kade'])for(const feature of ['eyeR','eyeL','nose','lip'])
  assert.ok(third.measured[role+feature].error<20,role+feature);
 const sweep=JSON.parse(readFileSync(join(out,'sweep.json')));
 assert.equal(sweep.length,160);
 let previous=measured.plate.actual[0];
 if(tailored){
  const cuts=[first,reach,third].flatMap(f=>f.surfaces.kadeSleeve);
  assert.equal(cuts.length,6);
  // The standing pocket and narrow inner sleeve missed the six widths
  // by 20.4 px on average. Check both boundaries as well as the width.
  assert.ok(cuts.reduce((s,c)=>s+Math.abs(c.width-c.target),0)/cuts.length<11);
  assert.ok(cuts.every(c=>Math.abs(c.start)<14&&Math.abs(c.end)<15));
  // A dent under the plate followed by an inflated pocket read
  // as another joint. The old reach changed width by 33 px over
  // a tenth of the humerus, peaking at 149 px near the pocket.
  for(const f of [first,reach,third]){
   const section=f.surfaces.kadeUpperArm;
   assert.equal(section.length,6);
   assert.ok(section.every(w=>w>96&&w<145),'Kade upper sleeve at '+f.time);
   assert.ok(section.slice(1).every((w,i)=>Math.abs(w-section[i])<21),
    'sudden change below the plate at '+f.time);
  }
  // The notch over the pocket lost 14 px of width at Reach and
  // recovered it in the next section. Keep some gather in the fabric.
  const [, , ,above,pocket,below]=reach.surfaces.kadeUpperArm;
  assert.ok((above+below)/2-pocket<14,'deep pocket crease at Reach');
  const outlines=[],details=[];
  for(const frame of [first,second,reach,third])for(const side of ['L','R']){
   assert.equal(frame.hands['kade'+side].guardCrossings,0,'ceramic at '+frame.time);
   if(frame===second)continue; // Glance shares its opening guide.
   const {delta}=frame.surfaces['kadeGuard'+side];
   assert.equal(delta.length,16);
   outlines.push(...delta.map(Math.abs));
   const errors=frame.surfaces['kadeGuardDetails'+side].delta;
   assert.equal(errors.length,10);
   for(let i=0;i<10;i+=2)details.push(Math.hypot(errors[i],errors[i+1]));
  }
  // The former contour-only fit measured 37 px across the rim and stripe.
  assert.ok(details.reduce((s,d)=>s+d,0)/details.length<21);
  // Approximately 40 px before fitting. Use posed vertices from the renderer.
  assert.ok(outlines.reduce((s,d)=>s+d,0)/outlines.length<14);
  // Compare measured upper and lower lid midpoints with the
  // painting. The hidden globe centres are tracked separately.
  for(const frame of [first,second,reach,third])for(const role of ['rook','kade']){
   const {count,peak,hair,normalError}=frame.skull[role];
   assert.ok(count>2000&&peak<.001,role+' rigid skull at '+frame.time);
   assert.ok(hair>1000&&normalError<1e-6,role+' hair normals at '+frame.time);
   const [left,top,right]=frame.surfaces[role+'Crown'].delta;
   assert.ok(Math.abs(right-left)<=13,role+' hair width at '+frame.time);
   assert.ok(Math.abs(top)<=6,role+' crown at '+frame.time);
   if(role==='kade'){
    assert.ok(frame.skull.kade.fibres>100000);
    assert.ok(Math.max(Math.abs(left),Math.abs(right))<=9);
    const tips=frame.surfaces.kadeTips;
    assert.ok(tips.actual[0]<=frame.surfaces.kadeCrown.actual[0]);
    assert.ok(tips.actual[1]<frame.surfaces.kadeCrown.actual[1]);
    assert.ok(tips.actual[2]>=frame.surfaces.kadeCrown.actual[2]);
    assert.ok(Math.max(...tips.delta.slice(0,3).map(Math.abs))<=17);
   }
  }
  const earPins=[],studPins=[];
  for(const frame of [first,second,reach,third]){
   const {kadeEar,kadeStud,earFit}=frame.surfaces;
   earPins.push(Math.hypot(...kadeEar.delta));
   studPins.push(Math.hypot(...kadeStud.delta));
   assert.deepEqual(earFit.stud,first.surfaces.earFit.stud);
   assert.deepEqual(earFit.ear,first.surfaces.earFit.ear);
  }
  // Check each key, including the far turn, against the fixed
  // painting. The ear proxy alone does not test the actual piercing.
  assert.ok(Math.max(...earPins,...studPins)<10);
  assert.ok(earPins.reduce((s,d)=>s+d)/4<7);
  assert.ok(studPins.reduce((s,d)=>s+d)/4<6);
  const faceErrors=[];
  for(const frame of [first,second,third])for(const role of ['rook','kade']){
   for(const side of ['L','R']){
    const mark=frame.surfaces[role+'Lids'+side];
    assert.deepEqual(mark.target,frame.measured[role+'eye'+side].target);
    faceErrors.push(Math.hypot(...mark.delta));
   }
   for(const pin of ['lip','nose'])faceErrors.push(frame.measured[role+pin].error);
  }
  assert.equal(faceErrors.length,24);
  assert.ok(faceErrors.reduce((s,n)=>s+n)/faceErrors.length<8);
  assert.ok(Math.max(...faceErrors)<17);
  // A small absolute error can still reverse a short movement. Compare
  // the signed change of each landmark with its travel in the guides.
  function residuals(frame){
   return ['rook','kade'].flatMap(role=>{
    const marks=[frame.surfaces[role+'LidsL'],frame.surfaces[role+'LidsR'],
     frame.measured[role+'lip'],frame.measured[role+'nose']];
    return marks.map(({actual,target})=>actual.map((v,k)=>v-target[k]));
   });
  }
  for(const [a,b] of [[first,second],[second,third]]){
   const before=residuals(a);
   const travel=residuals(b).map(([x,y],i)=>Math.hypot(x-before[i][0],y-before[i][1]));
   assert.ok(Math.max(...travel)<11);
   assert.ok(travel.reduce((s,n)=>s+n)/travel.length<5.5);
  }
  const check=residuals(reach).map(v=>Math.hypot(...v));
  assert.ok(Math.max(...check)<16);
  assert.ok(check.reduce((sum,d)=>sum+d)/check.length<8);
  assert.ok(reach.measured.kadeRelbow.error<18);
  assert.ok(reach.measured.kadeRwrist.error<28);
  // Use the original paintings, not the shoulder inspection camera,
  // which follows the guard. The earlier seam fit missed by 34 and 42 px.
  assert.ok(reach.measured.kadeRshoulder.error<=28);
  assert.ok(third.measured.kadeRshoulder.error<=40);
  assert.ok(third.measured.kadeRelbow.error<=34);
  for(const [frame,limit] of [[reach,15],[third,26]]){
   const {delta}=frame.surfaces.kadeGuardDetailsR;
   const error=[0,2,4,6,8].map(i=>Math.hypot(delta[i],delta[i+1]));
   assert.ok(error.reduce((a,b)=>a+b)/error.length<limit,'working plate at '+frame.time);
  }
  // Measure the same articulated samples with the two inspection
  // cameras. Changing view must never reset the mouth or jaw.
  execFileSync(process.execPath,['scripts/play/motor-blocking.mjs',out,costume,'--inspect-speech']);
  const inspect=join(out,'speech');
  const samples=JSON.parse(readFileSync(join(inspect,'samples.json')));
  const html=readFileSync(join(inspect,'index.html'),'utf8');
  assert.equal(samples.length,12);
  const shots=new Set();
  for(const {sample,name,gap} of samples){
   const file=sample+'-'+name+'.png';
   assert.ok(Math.abs(gap-sweep[sample].speech.gap)<.001,file+' changed the lip gap');
   assert.ok(html.includes('src="'+file+'"'));
   shots.add(createHash('sha256').update(readFileSync(join(inspect,file))).digest('hex'));
  }
  assert.equal(shots.size,samples.length);
  assert.ok(sweep[155].speech.gap>7&&sweep[155].speech.gap<9,'rounded vowel clearance');
  const folds=JSON.parse(readFileSync(join(out,'folds.json')));
  assert.equal(folds.length,sweep.length);
  for(const [i,row] of folds.entries()){
   assert.equal(row.age,sweep[i].age);
   const neck=row.kade.neck;
   assert.ok(neck.triangles>3000);
   assert.ok(neck.min>.2&&neck.max<3,'neck fold or stretch at '+i);
   assert.ok(neck.alignment>0,'inward neck shading at '+i);
   for(const role of ['rook','kade']){
    assert.ok(row[role].triangles>20000);
    assert.equal(row[role].lining,0,role+' inner cheek through outer skin at '+i);
    assert.equal(row[role].tongue,0,role+' tongue through outer skin at '+i);
    assert.deepEqual(row[role].dental,[0,0],role+' dental arch through outer skin at '+i);
    assert.equal(row[role].unique,0,role+' turned facial triangles at '+i);
    assert.ok(row[role].min>0,role+' flattened facial triangle at '+i);
    assert.equal(row[role].reversedNormals,0,role+' backward shading at '+i);
    assert.ok(row[role].alignment>0,role+' interior normal at '+i);
   }
  }
  // Follow the skull in room coordinates through the last 450 ms.
  // The former dip in speed on the painted pose made it look like
  // she stopped to hit her mark before resuming the turn.
  const heads=sweep.map(q=>q.reachMarkers.head);
  const dip=(15*heads[132][1]+12*heads[159][1])/27-heads[144][1];
  assert.ok(Math.abs(dip)<.0015);
  const delta=rows=>rows.slice(1).map((p,i)=>p.map((v,j)=>v-rows[i][j]));
  const steps=delta(heads);
  for(let i=126;i<=135;i++)
   assert.ok(Math.hypot(...steps[i])>.00045,'hesitation at '+i);
  for(const d of delta(delta(steps)).slice(100))
   assert.ok(Math.hypot(...d)<.00004,'abrupt skull acceleration');
  // Bound angular velocity and change in velocity through frame 132.
  // An isolated stop in Kade's turn here is visible at normal speed.
  for(let i=125;i<=139;i++){
   const a=sweep[i-1].motion,b=sweep[i].motion,c=sweep[i+1].motion;
   assert.equal(b.length,10);
   assert.ok(c[3]>b[3],'Kade keeps turning at '+i);
   for(let j=0;j<b.length;j++){
    assert.ok(Math.abs(c[j]-b[j])<.03,'angular step at '+i);
    assert.ok(Math.abs(c[j]-2*b[j]+a[j])<.004,'jerk at '+i);
   }
  }
  let previousMiddle;
  for(const {age,grasp:{index,middle,angle}} of sweep){
   assert.ok(angle>0&&angle<.16);
   for(const {point:[,gap],supported} of [index,middle]){
    assert.ok(supported&&gap>=0&&gap<.2,'unsupported pad at '+age);
   }
   const distance=q=>Math.hypot(...q.map((x,i)=>x-middle.point[i]));
   assert.ok(distance(index.point)>18&&distance(index.point)<24);
   if(previousMiddle)assert.ok(distance(previousMiddle)<.2,'middle finger jumped at '+age);
   previousMiddle=middle.point;
  }
  // On P and B the lip margins meet. Leave room for the tongue
  // and jaw, and avoid driving the soft tissues through each other.
  const closures=sweep.filter(({speech})=>speech.press>=.69);
  assert.equal(closures.length,18);
  for(const {age,speech:{gap}} of closures)assert.ok(Math.abs(gap)<.2,'lip seal at '+age);
  for(const {age,speech:{gap,jaw}} of sweep){
   assert.ok(gap>-.2&&gap<15,'lip clearance at '+age);
   if(jaw>.5)assert.ok(gap>5,'jaw opening at '+age);
  }
  assert.ok(sweep[64].speech.gap>3,'vowel between closures in paper');
  // Compare identical joint centres on the four guides. The prior
  // fixed-shoulder study averaged 40.3 px, with a worst miss of 62.
  for(const frame of [first,second,reach,third]){
   assert.equal(Object.keys(frame.hands).length,4);
   for(const id of ['rookL','kadeL'])assert.equal(frame.hands[id].torsoCrossings,0,id+' coat at '+frame.time);
   assert.equal(frame.hands.rookR.armCrossings,0,'sleeve, band or opposite arm at '+frame.time);
   assert.ok(frame.hands.rookR.bandVertices>1400,'missing printed wristband');
   assert.deepEqual(frame.surfaces.rookHeel.target,read('profiles.json').heel);
   assert.ok(frame.surfaces.rookHeel.delta.every(d=>Math.abs(d)<12),'concealed wrist');
   const [right,top,bottom]=frame.surfaces.rookHand.delta;
   assert.ok(Math.abs(right)<30&&Math.abs(top)<15&&Math.abs(bottom)<12,'knuckle outline');
   for(const id of ['rookL','rookR'])assert.ok(frame.contacts[id][1]<2,id+' support');
   for(const [hand,data] of Object.entries(frame.hands)){
    assert.ok(data.count>5000,hand+' surface');
    assert.equal(data.hits,0,hand+' finger crossings at '+frame.time);
   }
  }
  const half=(sweep[0].plate[0]+sweep.at(-1).plate[0])/2;
  const midpoint=sweep.findIndex(frame=>frame.plate[0]<=half);
  assert.ok(midpoint>=114&&midpoint<=116,'measured lead into the slide');
  const halfway=name=>{
   const path=sweep.slice(60).map(frame=>frame.reachMarkers[name]);
   const axis=path.at(-1).map((x,k)=>x-path[0][k]);
   const length2=axis.reduce((sum,x)=>sum+x*x,0);
   assert.ok(length2>.01);
   return path.findIndex(q=>q.reduce((s,x,k)=>s+(x-path[0][k])*axis[k],0)>=length2/2);
  };
  // Project the actual skull travel onto its own axis, in room
  // coordinates. Avoid letting a long sideways swing fake the timing.
  const headAxis=heads[159].map((v,i)=>v-heads[60][i]);
  const travel=Math.hypot(...headAxis);
  const progress=heads.slice(60).map(q=>q.reduce((sum,x,j)=>sum+(x-heads[60][j])*headAxis[j],0)/(travel*travel));
  assert.ok(travel>.025&&travel<.035);
  for(let i=1;i<progress.length;i++)assert.ok(progress[i]>=progress[i-1]-.0001,'head reverses at '+(i+60));
  const headDelay=progress.findIndex(x=>x>=.5)-halfway('RHand');
  assert.ok(Math.abs(headDelay)<=5,'head timing relative to the wrist');
  const lag=halfway('RFArm')-halfway('RHand');
  assert.ok(lag>=2&&lag<=5,'elbow follows the wrist on the supported slide');
  const mounts=JSON.parse(readFileSync(join(out,'mounts.json')));
  assert.equal(mounts.length,sweep.length);
  const velocity=(part,i)=>30*Math.hypot(...sweep[i+1].reachMarkers[part].map(
   (x,k)=>x-sweep[i-1].reachMarkers[part][k]));
  const speeds=sweep.slice(1,-1).map((_,j)=>velocity('RFArm',j+1));
  const peak=Math.max(...speeds);
  assert.ok(Math.max(...speeds.slice(141))<peak*.76,'second elbow surge');
  assert.ok(velocity('RHand',110)>.25&&velocity('RHand',110)<.28);
  for(const [i,{age,arm,guards,harness,attached,rise,drift,rook,cuffHit,liningHit,thumbGap,handCrossings}] of mounts.entries()){
   assert.equal(handCrossings,0,'working hand intersects itself at '+i);
   assert.ok(thumbGap>1.5&&thumbGap<3,'thumb clearance above the clasp at '+i);
   const patch=mounts[i].armhole;
   assert.equal(patch.faces,870,'missing covered shoulder faces');
   assert.equal(patch.crossings,0,'covered shoulder folds through itself at '+i);
   assert.ok(patch.spans>0,'missing constraints across the rear fold');
   assert.equal(patch.edges,245,'missing upper arm measurements');
   assert.ok(patch.p95<.19&&patch.maximum<.24,'upper arm distorted at '+i);
   const fold=mounts[i].elbow;
   assert.equal(fold.panel,7424,'missing continuous right sleeve panel');
   assert.equal(fold.crossings,0,'sleeve folded through itself at '+i);
   assert.ok(fold.minimum>.02,'inverted or crushed elbow fold at '+i);
   assert.equal(liningHit,false,'cloth through the elbow lining at '+i);
   assert.equal(cuffHit,false,'cloth crossing the working forearm or hand at '+i);
   assert.ok(rise[0]>0&&rise[0]<21&&rise[1]>0&&rise[1]<29,'shoulder crown height at '+i);
   assert.equal(age,sweep[i].age);
   assert.ok(harness<.001,'strap or hardware off chest at '+i);
   assert.ok(Math.max(...guards)<.001,'guard deformation at '+i);
   assert.deepEqual(attached,[true,true],'open shoulder support at '+i);
   assert.ok(drift<9,'working plate drift from Kade’s shoulder at '+i);
   assert.ok(rook.wrist<.001,'Rook wrist seam opened at '+i);
   assert.ok(rook.band<.001,'Rook band left the wrist frame at '+i);
   assert.ok(Math.max(...rook.arms)<6,'Rook arm section changed over 6 mm at '+i);
   assert.ok(arm<2,'forearm cross section changed over 2 mm at '+i);
  }
  for(const frame of sweep)assert.equal(frame.sleeveHit,false,'sleeve through jacket at '+frame.age);
  for(const frame of sweep)assert.equal(frame.guardHit,false,'guard crossing at '+frame.age);
  // Track the actual chest rotation. Locking its clock to the
  // fingertips used to put its midpoint before the hand's.
  const halfRoll=(sweep[0].thorax[2]+sweep.at(-1).thorax[2])/2;
  const torso=sweep.findIndex(frame=>frame.thorax[2]>=halfRoll);
  assert.ok(torso-midpoint>=4&&torso-midpoint<=8,'chest follows the key');
  for(let i=1;i<sweep.length;i++){
   const step=sweep[i].thorax[2]-sweep[i-1].thorax[2];
   assert.ok(step>=0&&step<.0012,'thorax step at '+i);
  }
  const errors=[first,second,reach,third].flatMap(frame=>Object.entries(frame.measured)
   .filter(([name])=>/(shoulder|elbow|wrist)$/.test(name)).map(([,v])=>v.error));
  assert.equal(errors.length,48);
  assert.ok(errors.reduce((a,b)=>a+b)/errors.length<28);
  assert.ok(Math.max(...errors)<48);
 }
 for(const {age,plate:[u],pad,grasp,hits,contacts,edge,rook,kade,wristGap,skinGap,armDrift} of sweep){
  if(tailored)assert.ok(armDrift<.01,'changed upper arm or forearm length at '+age);
  if(tailored)assert.ok(skinGap<.01,'split collar, forearm or shoulder at '+age);
  if(tailored)assert.ok(wristGap<.01,'split wrist at '+age);
  assert.ok(u<=previous&&previous-u<=7,'key speed at '+age);
  if(age<=second.time)assert.equal(u,measured.plate.actual[0]);
  previous=u;
  assert.equal(hits,0,"hand crosses ignition tag at "+age);
  // Two pads can tie for lowest in the packed mesh. Test the actual
  // anchored vertex and independently reject a lower, untracked pad.
  const [x,y,z]=tailored?grasp.index.point:pad;
  assert.ok(Math.abs(pad[1]-y)<.001,'lowest pad at '+age);
  const [px,pz]=tailored?[-16.62,27.804]:[-19.6,7.6];
  assert.ok(Math.abs(x-px)<1&&Math.abs(z-pz)<1&&y>=0&&y<1,'index contact at '+age);
  assert.ok(Number.isFinite(rook)&&Number.isFinite(kade)&&rook+20<edge&&rook+50<kade,'separation at '+age);
  for(const mm of Object.values(contacts).flat())assert.ok(mm>0,'bench clearance at '+age);
 }
 assert.equal(previous,third.measured.plate.actual[0]);
 const actual=readFileSync(join(out,'render.png')),reference=readFileSync(join(out,'reference.png'));
 assert.equal(actual.equals(reference),false);
 for(const image of [actual,reference])assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1672,941]);
});
}

test('iris coverage counts only the exposed globe inside the portrait',()=>{
 // A covered sample, a left iris outside the crop, then a row with
 // the edge of the iris, sclera and opposite eye.
 const pixels=Uint8Array.of(32,0,0,255,56,255,0,255,0,0,0,255,
  56,0,127,255,56,0,128,255,56,255,0,255);
 assert.deepEqual(visibleEyes(pixels,3,[0,1,3,1]),[{globe:2,iris:1},{globe:1,iris:1}]);
});

test('the fitted wrist tapers to the hand and Rook shares skin shading across both wrist seams',
 {skip:!process.env.ROOK_FIT_COSTUME},()=>{
 const cast=game()('motorCast');
 for(const role of ['kade','rook']){
  const file=readFileSync(join(process.env.ROOK_FIT_COSTUME,role==='rook'?'rook-17.bin':'kade-19.bin'));
  const start=8+file.readUInt32LE(4),m=cast.install(role,file);
  const part=i=>m.meta.labels[file[start+10*i+9]],original=m.seam.length;
  fitArms(m,part);
  if(role==='kade'){
   let painted=0;
   for(let i=0;i<m.meta.vertices;i++)if(part(i)==='arm'&&m.mesh.e[i]<0){
    const u=m.mesh.uv[2*i]*2048,v=m.mesh.uv[2*i+1]*2048;
    assert.ok(u>=1542&&u<=2042&&v>=1278&&v<=1522);
    painted++;
   }
   assert.ok(painted>1000,'forearm carries skin pigment');
   // Measure right-arm sections in the flat pattern, in millimetres.
   const width=(lo,hi)=>{
    const xs=[];
    for(let i=0;i<m.meta.vertices;i++){
     const x=m.xyz[3*i],y=m.xyz[3*i+1];
     if(x>.16&&y>=lo&&y<=hi&&['arm','hand'].includes(part(i)))xs.push(x);
    }
    return 1000*(Math.max(...xs)-Math.min(...xs));
   };
   const wrist=width(.913,.927),forearm=width(1.003,1.017);
   assert.ok(wrist>46&&wrist<50&&forearm>64&&forearm<69);
  }else{
   const counts=[0,0];
   for(let k=original;k<m.seam.length;k+=2){
    const a=m.seam[k],b=m.seam[k+1];
    assert.deepEqual([part(a/3),part(b/3)].sort(),['arm','hand']);
    counts[+(m.xyz[a]>0)]++;
    for(let j=0;j<3;j++){
     assert.equal(m.xyz[a+j],m.xyz[b+j]);
     assert.equal(m.albedo[a+j],m.albedo[b+j]);
    }
   }
   assert.deepEqual(counts,[27,26]);
  }
 }
});

test('the rear seam diagnostic catches a single exposed pixel and ignores the plate backing',()=>{
 const pixels=new Uint8Array(1672*941*4);
 const set=(x,y,id)=>{pixels[4*(1672*y+x)]=Math.round(255*id/32)};
 set(205,212,14);
 set(889,863,17);
 set(204,212,14);
 set(890,863,14);
 set(420,450,11);
 set(461,441,15);
 set(522,320,16);
 assert.deepEqual(armholeCoverage(pixels,1672),{liner:1,jacket:1,sleeve:1,pauldron:1});
 assert.throws(()=>armholeCoverage(pixels,3344),/native inspection/);
});

test('Kade’s working sleeve covers the lining from behind as her elbow opens',
 {skip:!process.env.ROOK_FIT_COSTUME},t=>{
 const out=mkdtempSync(join(tmpdir(),'rook-armhole-'));
 t.after(()=>rmSync(out,{recursive:true,force:true}));
 execFileSync(process.execPath,['scripts/play/motor-blocking.mjs',out,process.env.ROOK_FIT_COSTUME,'--audit-armhole']);
 const rows=JSON.parse(readFileSync(join(out,'armhole.json')));
 assert.deepEqual(rows.map(r=>r.frame),[0,110,113,114,115,125,132,141,147,159]);
 for(const r of rows){
  for(const surface of ['jacket','sleeve','pauldron'])
   assert.ok(r[surface]>80000,'missing '+surface+' at '+r.frame);
  assert.equal(r.liner,0,'exposed lining at '+r.frame);
 }
});

test('the tailored portraits have no exposed pinholes during the handover',
 {skip:!process.env.ROOK_FIT_COSTUME},t=>{
 const out=mkdtempSync(join(tmpdir(),'rook-coverage-'));
 t.after(()=>rmSync(out,{recursive:true,force:true}));
 execFileSync(process.execPath,['scripts/play/motor-blocking.mjs',out,process.env.ROOK_FIT_COSTUME,'--audit-gaps']);
 const rows=JSON.parse(readFileSync(join(out,'gaps.json')));
 assert.equal(rows.length,160);
 for(const [i,row] of rows.entries()){
  assert.equal(row.frame,i);
  // The earlier sleeve left a 35–37 px dark band under the ceramic.
  // Count each surface before lighting and check every in-between.
  const {columns,padding,exposed,forearm,elbow}=row.arms;
  assert.ok(columns>=65&&padding>0&&padding<12,'left pad seating at '+i);
  assert.equal(exposed,0,'background between guard and sleeve at '+i);
  // At frame 121 the reaching strap previously vanished into the
  // shoulder pad. Also catch the far strap sinking into the support.
  const [reaching,braced]=row.arms.straps;
  assert.ok(reaching>=45&&braced>=42,'hidden chest strap at '+i);
  assert.ok(forearm.every(w=>w>=90&&w<116),'Rook forearm at '+i);
  assert.ok(elbow.every(w=>w>=154&&w<180),'Rook elbow at '+i);
  // She looks down without blinking in this take. An earlier lid
  // fit left as few as seven pixels of iris visible at mid-lean.
  assert.equal(row.eyes.length,2);
  for(const {iris,globe} of row.eyes){
   assert.ok(iris>=20&&globe>=45,'lost downward gaze at '+i);
   if(i>=24)assert.ok(globe<145,'overexposed sclera at '+i);
  }
  // Measure Rook separately. His blink falls between the turn
  // and the downward glance. Count the rotating mesh, before any
  // camera-dependent refraction or lighting is applied.
  assert.equal(row.rookEyes.length,2);
  for(const [side,{globe,iris}] of row.rookEyes.entries()){
   if(i===0)assert.ok(iris>=24,'Rook lost his partner');
   if(i===28)assert.ok(globe<=1&&iris===0,'Rook blink');
   if(i>=40)assert.ok(iris>0&&globe<65,'Rook glance at '+i);
   if([64,132,159].includes(i))
    assert.ok(iris>=(side?10:18),'Rook lost the key at '+i);
  }
  assert.deepEqual(row.rook,[],'Rook opening at '+i);
  assert.deepEqual(row.kade,row.diagonal,'enclosed opening at '+i);
  // The rolling rim now closes the old exterior corners at 93–95.
  // At 96 its one diagonal connection to the exterior moved up
  // five pixels. Reject any enclosed gap or additional corner.
  for(const gap of row.diagonal){
   const expected=i===96?[96,1135,387,1,'jacket','pauldron-scored']:
    i===127?[127,1173,339,1,'head','equipment']:
    [128,1414,396,1,'equipment','pauldron-scored'];
   assert.deepEqual([i,gap.x,gap.y,gap.pixels,...gap.parts],expected);
  }
  assert.deepEqual(row.collar,[],'detached skin inside the collar at '+i);
  assert.deepEqual(row.fringe,[],'detached skin below the hair at '+i);
 }
});

test('the elbow check isolates the connected panel and distinguishes crossings from inverted faces',()=>{
 const p=new Float32Array([0,0,0, 2,0,0, 0,2,0, .5,.5,-1, .5,.5,1, .8,.5,1]);
 const panel=[0,1,2, 2,1,3, 3,4,5];
 // The smaller detached triangle is the patch pocket. Neither the
 // non-sleeve face nor the pocket should be part of the panel.
 const indices=[6,7,8,...panel,1,3,9];
 const triangles=workingPanel(indices,[0,1,2,3,4,5,6,7,8]);
 assert.deepEqual(triangles,panel);
 const patch=[[0,3,6,0,0,1,4,0,0,1]];
 const inspect=elbowCheck({mesh:{p},elbowPanel:{triangles,patch}});
 assert.deepEqual(inspect(),{panel:6,crossings:1,minimum:1});
 p[11]=.25;
 assert.deepEqual(inspect(),{panel:6,crossings:0,minimum:1});
 p[7]=-2;
 assert.deepEqual(inspect(),{panel:6,crossings:0,minimum:-1});
 assert.throws(()=>workingPanel(indices,[]),/Missing right sleeve/);
});

test('the reaching cuff cannot cut through the lining when the arm bends',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rook-lining-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const bytes=Buffer.alloc(8+6*10);
 for(const i of [3,4,5])bytes[8+10*i+9]=1;
 const file=join(dir,'lining.bin');
 writeFileSync(file,bytes);
 const xyz=new Float32Array([
  .18,1.15,0, .22,1.15,0, .18,1.2,0,
  .19,1.16,.01, .19,1.16,.02, .22,1.16,.01
 ]);
 const p=xyz.slice();
 const model={xyz,meta:{labels:['liner','sleeve']},mesh:{p,castIndex:[0,1,2,3,4,5]}};
 const check=liningCheck(model,file);
 assert.equal(check(),false);
 p[11]=-.01;
 assert.equal(check(),true);
 p[11]=.005;
 assert.equal(check(),false);
});
