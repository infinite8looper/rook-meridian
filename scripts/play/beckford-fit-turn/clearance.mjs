import {writeFileSync,readFileSync} from 'node:fs';
import {game} from '../../game-vm.mjs';
import {loadStanding} from '../van-esch-standing-audit.mjs';
import {stage,setPlan} from '../beckford-fit-set.mjs';
import {rig} from '../beckford-fit-van.mjs';
import {inspect,geometry,grip} from '../beckford-fit-check.mjs';
import {sample,last} from './motion.mjs';
import {spot,beam,transform,opticReading} from './props.mjs';
import {plates} from './nails.mjs';
const [path,out]=process.argv.slice(2);
const read=k=>JSON.parse(readFileSync('docs/reference/beckford-fit/'+k+'.json'));
const start=read('posture'),end=read('turn/posture'),{camera}=read('turn/guide');
const run=game(),V=run('V'),plan=setPlan(run);
run('Landmarks.beckfordLab()');
stage(run,plan)({faces:[],cam:{workLamps:[]}});
const props=geometry(run,plan);
const study=loadStanding(path);
const meshes=plates(V,study,study.display(()=>true,()=>[1,1],1672,941));
const m=meshes.find(m=>m.kind==='hand'),nails=meshes.filter(m=>m.kind==='nail');
const used=[...new Set(m.triangles.flat())];
const frames=[];
const mm=p=>p.map(x=>x*1000);
for(let frame=0;frame<=last;frame++){
 const fit=sample(V,start,end,frame);
 const {pose}=rig(V.basis,study,fit.van);
 const {tilt,yaw}=transform(fit.turn);
 const apply=(name,fn)=>props[name].map(t=>t.map(p=>mm(fn(V.mul(p,.001)))));
 const solids={glass:apply('glass',tilt),stone:apply('stone',yaw)};
 const beamHit=spot(V,beam(fit.turn),solids.stone);
 const points=new WeakMap(),posed=[];
 for(const i of used){
  const q=pose(m,m.vertices[i],i);
  points.set(m.vertices[i],q);posed[i]=mm(q);
 }
 const check=inspect([...solids.glass,...solids.stone]);
 let hits=0;
 for(const [a,b,c] of m.triangles){
  const p=posed[a];
  if(p[1]<890||p[0]>65||p[0]<-195)continue;
  hits+=check.add('hand',[p,posed[b],posed[c]]);
 }
 let plateHits=0;
 for(const nail of nails){
  const vertices=nail.vertices.map((p,i)=>mm(pose(nail,p,i)));
  for(const tri of nail.triangles)plateHits+=check.add(nail.name,tri.map(i=>vertices[i]));
 }
 const gaps=grip(solids,{meshes:[m],points});
 const optics=opticReading(V,beam(fit.turn),solids,camera);
 const line={frame,hits,plateHits,...gaps,firstMM:beamHit.firstMM,optics};
 if(hits||plateHits)line.examples=check.result();
 console.log(frame,hits,line.glass.closestMM?.toFixed(3),line.glass.withinTwoMM,plateHits);
 frames.push(line);
}
writeFileSync(out,JSON.stringify(frames,null,1)+'\n');
if(frames.some(t=>t.hits||t.plateHits||!t.glass.withinTwoMM||!t.stone.withinTwoMM||
 t.optics.gapPX<=0||t.optics.beamAngleDeg>.01||t.optics.offsetMM>.01))process.exitCode=1;
