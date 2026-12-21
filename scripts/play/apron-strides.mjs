// Two oblique sides, plan and a profile. Preserve the real bed, wheel,
// grips and walking surfaces. Hide unrelated actors for clearance checks.
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {walkers} from './apron-walk.mjs';
import {apronBedding} from './apron-bedding.mjs';
import {trolleyGloves} from './apron-gloves.mjs';
import {apronStage} from './apron-stage.mjs';
const [dir,out]=process.argv.slice(2);
if(!out)throw Error('Pass an 08 cache and output directory');
mkdirSync(out,{recursive:true});
const team=walkers(dir),gloves=trolleyGloves(team.wrist);
const width=1520,height=718;
let shot,cart,bed,lookAt;
const report=[];
const stage=apronStage({width,height,pose:a=>{team.pose(a);gloves.pose(a)},
 camera(cam){
  cart=cam.eye[2]+2;
  const [x,y,z]=shot.eye;
  Object.assign(cam,lookAt([x,y,z+cart],[0,.86,cart],shot.fov));
 },
 adjust(m){
  if(m.key==='Hearth rescue blankets'){
   bed??=apronBedding(m.build());
   m.build=()=>bed;m.rest=[24];return;
  }
  if(m.key==='Hearth ambulance trolley'||m.key==='custody-wheel')return;
  if(m.role!=='porter'&&m.role!=='orderly'&&m.key!=='Hearth eastern apron'){m.skip=true;return}
  team.adjust(m);gloves.adjust(m);
  if(!m.role||m.skip)return;
  const fn=m.build;
  m.build=()=>{
   const mesh=fn(),end=m.role==='porter'?-1:1;
   let minimum=Infinity;
   for(let i=mesh.palmStart||0;i<mesh.p.length;i+=3){
    const z=m.pos[2]+m.scale*(mesh.p[i]*m.basis[0][2]+mesh.p[i+1]*m.basis[1][2]+mesh.p[i+2]*m.basis[2][2]);
    minimum=Math.min(minimum,end*(z-cart));
   }
   // A longitudinal separating plane is sufficient to rule out
   // intersections with the blanket over the entire cross-section.
   shot.clearanceMm[m.key]=1000*(minimum-(end<0?.693:.956));
   return mesh;
  };
 }
});
lookAt=stage.run('lookAt');
for(shot of [
 {id:'profile',at:26,eye:[5.25,1.02,0],fov:.43},
 {id:'reverse',at:26.23,eye:[-4.07,1.64,.85],fov:.535},
 {id:'plan',at:26.49,eye:[2.1,5.12,-.08],fov:.48},
 {id:'trailing',at:26.72,eye:[4.38,.55,-1.22],fov:.535}
]){
 shot.clearanceMm={};
 const scene=stage.render(shot.at);
 const path=join(out,shot.id+'.png');
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
  '-i','pipe:0','-frames:v','1',path],{input:scene.pixels});
 if(!Object.values(shot.clearanceMm).every(x=>x>0)||Object.keys(shot.clearanceMm).length!==6)
  throw Error('Check the blanket and wrist boundaries '+JSON.stringify(shot));
 console.log(shot.id,shot.at,shot.clearanceMm);
 report.push(shot);
}
writeFileSync(join(out,'strides.json'),JSON.stringify(report,null,2));
