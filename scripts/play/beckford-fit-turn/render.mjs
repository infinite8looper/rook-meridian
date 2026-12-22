import {sample,last} from './motion.mjs';
import {vanTrace,pilotTrace,summarize} from './bones.mjs';
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {loadStanding} from '../van-esch-standing-audit.mjs';
import {resolveCoverage} from '../hair-coverage.mjs';
import {kit,install,pilots} from '../beckford-fit-cast.mjs';
import {laboratory} from '../beckford-fit-room.mjs';
import {setPlan,lamp} from '../beckford-fit-set.mjs';
import {cameraPoint} from '../beckford-fit-van.mjs';
import {registration,geometry,contact,actors,grip} from '../beckford-fit-check.mjs';
import {assayLight} from '../beckford-fit-light.mjs';
import {turnArtist} from './actor.mjs';
import {rotation,dressing,beam,movedStone,spot} from './props.mjs';

const [standing,cast,out,key='front',scale='2']=process.argv.slice(2);
const middle=key.match(/^frame-(\d+)$/);
const index=middle?Number(middle[1]):last;
const lenses={front:[0,0],left:[17,0],right:[-17,0],over:[-9,.31]};
if(middle)lenses[key]=lenses.front;
if(!out||!Object.hasOwn(lenses,key)||!['1','2'].includes(scale))throw Error('Pass VAN_08 PILOTS OUT [front|left|right|over [1|2]]');
const n=Number(scale),rad=lenses[key][0]*Math.PI/180;
const read=k=>JSON.parse(readFileSync('docs/reference/beckford-fit/'+k+'.json'));
const start=read('posture'),end=read('turn/posture'),guide={...read('guide'),...read('turn/guide')};
const {files,overrides}=kit(cast),{run,frame}=laboratory(overrides);
const V=run('V'),poses=sample(V,start,end,index);
const models=install(run,files),plan=setPlan(run);
const dock=pilots(run,models,files,poses,poses.turn.stone);
const {eye,focal}=guide.camera,at=[0,eye[1],-.104],radius=eye[2]-at[2];
const view={eye:[Math.sin(rad)*radius,eye[1]+lenses[key][1],at[2]+Math.cos(rad)*radius],at,fov:2*Math.atan(470.5/focal)};
const s=frame(view,1672*n,941*n,rotation(run,plan,poses.turn),(room,r)=>{
 dock(room,r);dressing(run,plan,room,r,poses.turn);
});
s.beam=beam(poses.turn);
const study=loadStanding(standing),van=turnArtist(run('V'),study,poses,s,n);
assayLight(van.pixels,s,n);
const pixels=resolveCoverage(van.pixels,1672,941,n);
mkdirSync(out,{recursive:true});
execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1672x941','-i','pipe:0','-frames:v','1',join(out,key+'.png')],{input:pixels});
const {station,speaker,line,number}=s.room;
const report={station,speaker,line,number,key,n,view,van:study.page,triangles:van.meshes.reduce((a,m)=>a+m.triangles.length,0),
 oralSamples:van.counts,coverage:van.coverage,beam:s.beam,eyes:van.eyes};
if(key==='front'||middle){
 const solids=movedStone(geometry(run,plan),poses.turn);
 if(!middle)report.fit=registration(guide,s,study,van,n);
 const project=cameraPoint(s.room.camera,s.f/n,1672,941);
 if(!middle)for(const [k,p] of Object.entries({stone:poses.turn.stone,glass:poses.turn.glass,lamp})){
  const xy=project(p),target=guide.props[k];
  report.fit.props[k]={target,xy:xy.slice(0,2),error:Math.hypot(xy[0]-target[0],xy[1]-target[1])};
 }
 report.spot=spot(run('V'),s.beam,solids.stone);
 report.contact=contact(solids,van);
 report.grip=grip(solids,van);
 report.actors=actors(s.room,van,solids);
 if(!middle){
  report.lengths=[summarize(vanTrace(V,study,start,end))];
  for(const a of s.room.cast.filter(a=>a.points)){
   report.lengths.push(summarize(pilotTrace(V,run('motorCast.draw'),a,models[a.role],start,end)));
  }
 }
 copyFileSync('docs/reference/beckford-fit/turn/inspection.webp',join(out,'painting.webp'));
 copyFileSync('scripts/play/beckford-fit-turn/review.html.in',join(out,'index.html'));
}
writeFileSync(join(out,key+'.json'),JSON.stringify(report,(_,v)=>typeof v==="number"&&Math.abs(v)>1e-5?+v.toFixed(8):v,2)+'\n');
console.log(key,report.station,report.oralSamples,report.contact,report.actors);
