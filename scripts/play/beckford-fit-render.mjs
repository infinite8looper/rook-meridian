// One independent VM per lens. Use the same posture file in every shot.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {loadStanding} from './van-esch-standing-audit.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {kit,install,pilots} from './beckford-fit-cast.mjs';
import {laboratory} from './beckford-fit-room.mjs';
import {stage,stone,setPlan} from './beckford-fit-set.mjs';
import {dressBench} from './beckford-fit-detail.mjs';
import {scientist} from './beckford-fit-van.mjs';
import {registration,geometry,contact,actors,grip} from './beckford-fit-check.mjs';
import {assayLight} from './beckford-fit-light.mjs';

const [standing,cast,out,key='front',scale='2']=process.argv.slice(2);
const lenses={front:0,left:17,right:-17};
if(!out||!Object.hasOwn(lenses,key)||!['1','2'].includes(scale))throw Error('Pass VAN_08 PILOTS OUT [front|left|right [1|2]]');
const n=Number(scale),rad=lenses[key]*Math.PI/180;
const read=k=>JSON.parse(readFileSync('docs/reference/beckford-fit/'+k+'.json'));
const poses=read('posture'),guide=read('guide');
const {files,overrides}=kit(cast),{run,frame}=laboratory(overrides);
const models=install(run,files),plan=setPlan(run);
const dock=pilots(run,models,files,poses,stone);
const {eye,focal}=guide.camera,at=[0,eye[1],-.104],radius=eye[2]-at[2];
const view={eye:[Math.sin(rad)*radius,eye[1],at[2]+Math.cos(rad)*radius],at,fov:2*Math.atan(470.5/focal)};
const s=frame(view,1672*n,941*n,stage(run,plan),(room,r)=>{
 dock(room,r);dressBench({V:run('V'),make:plan.make,room,r});
});
const study=loadStanding(standing),van=scientist(run('V.basis'),study,poses.van,s,n);
assayLight(van.pixels,s,n);
const pixels=resolveCoverage(van.pixels,1672,941,n);
mkdirSync(out,{recursive:true});
execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1672x941','-i','pipe:0','-frames:v','1',join(out,key+'.png')],{input:pixels});
const {station,speaker,line,number}=s.room;
const report={station,speaker,line,number,key,n,view,van:study.page,triangles:van.meshes.reduce((a,m)=>a+m.triangles.length,0)};
if(key==='front'){
 const solids=geometry(run,plan);
 report.fit=registration(guide,s,study,van,n);
 report.contact=contact(solids,van);
 report.grip=grip(solids,van);
 report.actors=actors(s.room,van,solids);
 copyFileSync('assets/art/beckford-lab.webp',join(out,'painting.webp'));
 copyFileSync('scripts/play/beckford-fit-review.html.in',join(out,'index.html'));
}
writeFileSync(join(out,key+'.json'),JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(6):v,2)+'\n');
console.log(key,report.station,report.speaker,report.triangles,report.contact,report.actors);
