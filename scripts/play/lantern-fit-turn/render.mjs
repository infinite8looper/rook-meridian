import {underfold} from './fold.mjs';
import {join} from 'node:path';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {bell} from '../lantern-fit-bell.mjs';
import {loadMairStanding} from '../mair-standing-audit.mjs';
import {expose} from '../lantern-fit-light.mjs';
import {ratchet,startLever,attend} from './mair.mjs';
import {around,schedule} from './pose.mjs';

export async function animate({run,fit,scene,n,mair,measure,project,V,mount,report,out,save}){
 const fitted=loadMairStanding(mair);
 const loaded=JSON.parse(readFileSync('docs/reference/lantern-fit/turn/loaded.json'));
 const pivot=run('lanternBench.tool'),p=run('Landmarks.lanternRatchet().p');
 const pose=schedule(fit.mair,loaded,pivot);
 const sample=process.argv.find(a=>a.startsWith('--frames='));
 const frames=sample?sample.slice(9).split(',').map(Number):Array.from({length:19},(_,i)=>i);
 if(frames[0]!==0||frames.some(i=>!Number.isInteger(i)||i<0||i>18))throw Error('Begin the turn with frame 0 and end by 18');
 const initial=new Map(),results=[],rig=ratchet(fitted,V,mount);
 for(let i=0;i<19;i++){
  const {fit:old,rotation,compression,point}=pose(i/18),angle=startLever+rotation;
  const position=rig.capture(i,old,rotation,rotation/loaded.stroke,point);
  if(!frames.includes(i))continue;
  const frame={...scene,pixels:scene.pixels.slice(),depth:scene.depth.slice()};
  scene.turnTool(frame,angle,point,rotation,compression);
  const drift={working:0,support:0,apron:0};
  function trace(meshes,arms,body,mul){
   // Resolve each finger below the wrist blend in tool coordinates,
   // and the bracing fingers and apron in fixed room coordinates.
   for(const mesh of meshes){
    const skin=mesh.kind==='hand',apron=['hideBand','gearHide','brassBell'].includes(mesh.kind);
    if(!skin&&!apron)continue;
    for(const v of mesh.vertices){
     if(skin&&v[1]>834)continue;
     const right=v[0]>0,q=mul(v,.001),tag=apron?'apron':right?'working':'support';
     const world=apron?body(q):arms[+right].pose(q);
     const at=tag==='working'?around(V.sub(world,point),-angle):world;
     if(!i)initial.set(v,at);
     const base=initial.get(v);
     if(!base)throw Error('Mesh identity changed');
     drift[tag]=Math.max(drift[tag],1000*V.len(V.sub(at,base)));
    }
   }
  }
  const contact=bell(mair,position,n,frame,project,measure,V,mount,{p,pivot:point,angle,fitted,trace,underfold,rig,attend,look:Math.min(1,i/8)});
  const record={i,phase:i/18,angle,rotation,compression,point,drift,contact,pose:position,mair:report.actors.mair};
  results.push(record);
  if(contact.intersections||contact.support.intersections||Math.max(...Object.values(drift))>.01)throw Error('Contact failed in '+i+' '+JSON.stringify({contact,drift}));
  expose(frame,n);
  const name='press-'+String(i).padStart(2,'0');
  save(name,frame.pixels);
  console.log(name,rotation.toFixed(4),'mm',contact.nearestMm.toFixed(3),contact.support.nearestMm.toFixed(3),drift);
 }
 const {data,audit}=rig.finish();
 report.mair=audit;
 writeFileSync(join(out,'mair-skeleton.json'),JSON.stringify(data,null,1));
 const {mair:_actor,...fixed}=report.actors;
 const opening={...report,actors:{...fixed,mair:results[0].mair},contacts:{...report.contacts,mair:results[0].contact}};
 copyFileSync(join(out,'press-00.png'),join(out,'study.png'));
 writeFileSync(join(out,'marks.json'),JSON.stringify(opening,null,1)+'\n');
 writeFileSync(join(out,'turn.json'),JSON.stringify({...report,actors:fixed,results},null,1)+'\n');
}
