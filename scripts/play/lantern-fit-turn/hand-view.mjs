import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {diagnostic} from './diagnostic.mjs';
import {join} from 'node:path';
import {game} from '../../game-vm.mjs';
import {drape} from '../motor-drape.mjs';
import {contact} from '../lantern-fit-contact.mjs';
import {brace,steel,grip,kadeJoints,threadedCap} from './kade.mjs';
import {crossings} from '../cast-crossings.mjs';
import {arrange} from '../lantern-fit-set.mjs';
const [dest,cast]=process.argv.slice(2);
mkdirSync(dest,{recursive:true});
const run=game();
run('const Math=globalThis.Math');
const motor=run('motorCast'),V=run('V'),mount=run('mountToWorld');
const wardrobe={kade:join(cast,'kade-19.bin')},bytes=readFileSync(wardrobe.kade),offset=8+bytes.readUInt32LE(4);
const fit=JSON.parse(readFileSync('docs/reference/lantern-fit/press.json'));
const {belt,chest,head,neck,left}=fit.kade;
const m=motor.install('kade',bytes);
m.posture=true;
const right=brace;
const arms=[left,right].map(({elbow,wrist,angles:[aim,pitch,roll]},i)=>({elbow,wrist:wrist.slice(),aim,pitch,roll,rest:!i}));
const a={role:'kade',pos:[belt[0],-.034,belt[2]],yaw:chest[0],pad:arms[1].wrist,marks:{belt,chest,head,neck,arms},look:[-.59,1.352,-.11],eye:fit.camera.eye,speech:{press:.25},jaw:0,grips:()=>[.226,.846,-.141],restHands:true,phase:.71};
const guards=JSON.parse(readFileSync('docs/reference/motor-pool/guards.json'));
drape(a,{kade:m},wardrobe,{kadeL:{start:left.clavicle.concat(0)},kadeR:{start:right.clavicle.concat(0)}},0,0,0,0,guards,0);
const hand=grip(m);
arms[1].contactPad=m.bones[1].w;
motor.draw(a,2,{mesh(){}});
const axes=V.basis(a.yaw),world=p=>mount(p,a.pos,axes,1);
const {data,audit}=kadeJoints(m,world,hand,19);
writeFileSync(join(dest,'kade-skeleton.json'),JSON.stringify(data,null,1));
const {mesh:{castIndex:idx,p,c},meta,xyz}=m;
const point=i=>world([p[3*i],p[3*i+1],p[3*i+2]]);
const harness=contact(),palm=contact();
const digits=Array.from({length:5},()=>[Infinity,1,1]),triangles=[];
let palmGapMm=Infinity,loadedSamples=0;
for(const j of m.handPoints){
 // Palmar surface at the base of the thumb in the neutral Kade fit.
 if(xyz[j]<.175||xyz[j]>.228||xyz[j+1]<.812||xyz[j+1]>.867||xyz[j+2]<.046)continue;
 const [x,y,z]=point(j/3);
 if(Math.hypot(x-steel.x,z-steel.z)>=steel.r-.003)continue;
 const gap=(y-steel.top)*1000;
 palmGapMm=Math.min(palmGapMm,gap);
 if(gap>0&&gap<2)loadedSamples++;
}
for(let j=0;j<idx.length;j+=3){
 const i=idx[j],kind=meta.labels[bytes[offset+10*i+9]];
 const strap=kind==='equipment',arm=xyz[3*i]>0&&['arm','hand','sleeve','liner'].includes(kind);
 if(!arm&&!strap)continue;
 const v=point(i);
 if(v[1]<.9||v[1]>1.33)continue;
 const ids=[i,idx[j+1],idx[j+2]];
 if(strap||kind==='hand'||kind==='arm')harness.insert('actor',ids,point,+arm);
 if(kind==='hand'){
  const d=hand.groups.get(i);
  if(d!==undefined&&v[1]<digits[d][0])digits[d]=[v[1],v[0],v[2]];
 }
 triangles.push({ids,kind,arm});
}
const {custom,hardware}=arrange(run);
run('Landmarks.lanternWorkshop()');
const cap=custom(threadedCap);
const skin={vertices:[],triangles:[]};
palm.staticPart(cap.p,p=>p,v=>v[1]>1.01);
for(const {ids,kind}of triangles)if(kind==='hand'){
 palm.insert('actor',ids,point,1);
 for(const i of ids)skin.vertices[i]??=point(i).map(v=>1000*v);
 skin.triangles.push(ids);
}
const report=crossings(skin,()=>true);
function inspect(file,dir,span){
 const focus=[.312,1.047,-.074];
 const eye=dir?V.add(focus,V.mul(V.unit(dir),.8)):fit.camera.eye;
 return diagnostic({V,eye,focus,aim:dir?focus:fit.camera.aim,span,file:join(dest,'kade-'+file+'.png'),draw(tri){
   for(const {ids,kind,arm}of triangles){
    const color=i=>Array.from(c.subarray(3*i,3*i+3));
    tri(ids.map(point),arm?(kind==='hand'||kind==='arm'?1:2):0,ids.map(color));
   }
   for(let i=0;i<cap.p.length;i+=9){
    const [u,v,w]=[i,i+3,i+6],light=.72+.31*V.dot(cap.n.slice(i,i+3),[.3,.75,.6]);
    tri([u,v,w].map(j=>cap.p.slice(j,j+3)),2,[u,v,w].map(j=>cap.c.slice(j,j+3).map(x=>x*light)));
   }
 }});
}
const depth=inspect('main',null,.34);
inspect('side',[-.93,.15,.22],.34);
inspect('reverse',[-.24,-.72,-1],.36);
const seat=contact();
seat.staticPart(cap.p,p=>p,p=>true);
const seatPart=run('Landmarks.lanternSeat()'),fittings=hardware();
for(const [id,mesh]of [seatPart,fittings].entries()){
 const vertex=j=>mount([mesh.p[j]*.84,mesh.p[j+1]*.62,mesh.p[j+2]*.7],[.155,.828,.238],V.basis(-.36),1);
 for(let j=0;j<mesh.p.length;j+=9){
  const [x,y,z]=vertex(j);
  if(x<.1||x>.39||z<-.07||z>.24)continue;
  seat.insert('chair'+id,[j,j+3,j+6],vertex,1);
 }
}
const checks={audit,depth,palmGapMm,loadedSamples,selfCrossings:report.hits.length,handTriangles:report.count,
  digits:digits.map(([y,x,z],index)=>({name:['thumb','index','middle','ring','pinky'][index],lowest:[x,y,z],heightAboveCapMm:(y-steel.top)*1000})),
  seat:seat.result(),post:palm.result(),strap:harness.result()};
writeFileSync(join(dest,'kade-audit.json'),JSON.stringify(checks,null,1));
console.log(JSON.stringify({...checks,audit:audit.maxError}));
if(!depth.overlap||depth.reversed||!loadedSamples||checks.selfCrossings||checks.seat.intersections||checks.post.intersections||checks.strap.intersections||
  !(checks.post.nearestMm>0&&checks.post.nearestMm<2))throw Error('Check Kade grip');
