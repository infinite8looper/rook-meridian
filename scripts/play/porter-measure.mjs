import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {project,locate} from './reference-tailor.mjs';

export const porterArt=fileURLToPath(new URL('../../docs/art-reference/hearth/porter-01/',import.meta.url));
// Body-1 crown at 9, pupils at 56.5, lowest tread at 714.
export const eyeLevel=1743*(714-56.5)/(714-9);
// Native cell marks in frontal, right and left views. The ear controls
// are independent of the detector's cheek and mandibular landmarks.
export const picks={
 1:[[258,258],[431,253],[81,246]],4:[[258,249],[434,247],[79,242]],
 5:[[258,226],[414,222],[98,216]],6:[[258,204],[402,205],[111,197]],
 168:[[258,193],[399,192],[113,185]],9:[[257,170],[408,169],[104,164]],
 151:[[257,138],[401,134],[109,130]],10:[[257,83],[377,80],[134,75]],
 0:[[258,293],[420,288],[89,281]],13:[[258,306],[419,302],[92,295]],
 17:[[258,322],[418,317],[91,310]],199:[[258,334],[410,333],[100,326]],
 175:[[258,355],[410,353],[100,348]],152:[[258,375],[391,372],[120,367]],
 468:[[205.5,195],[374,195]],473:[[310,194.5],null,[141,188]],
 33:[[181,197],[354,198]],263:[[334,197],null,[165,191]],
 133:[[231,201],[379,200]],362:[[285,201],null,[138,193]],
 61:[[216,307],[389,305]],291:[[301,307],null,[131,298]],
 rightEar:[[134,228],[222,227]],leftEar:[[379,226],null,[294,220]],
 rightLobe:[[148,272],[235,273]],leftLobe:[[366,272],null,[281,266]],
 rightHelix:[[127,184],[209,182]],leftHelix:[[384,184],null,[306,176]]
};

const reserved=new Set(['face-2','face-6']);
function aim(view,yaw,center,scale,row,roll=0){
 const a=yaw*Math.PI/180,r=roll*Math.PI/180;
 const level=eyeLevel+(row-256)/scale;
 return {...view,sin:Math.sin(a),cos:Math.cos(a),rollSin:Math.sin(r),rollCos:Math.cos(r),
  camera:[yaw,center,level/1000,.512/scale,roll],center,scale,level};
}
function oblique(v,targets,iris,nose,s){
 const span=iris[1][0]-iris[0][0];
 const tilt=Math.atan2(iris[1][1]-iris[0][1],span)*180/Math.PI;
 const scale=s>0?1.62:1.61;
 const row=(iris[0][1]+iris[1][1])/2-(.5*(iris[1][0]+iris[0][0])-256)*Math.sin(tilt*Math.PI/180);
 let best=Infinity,result;
 const anchors=[468,473,4],marks=[...iris,nose];
 for(let d=20;d<=52;d+=.125){
  const v0=aim(v,s*d,256,scale,row,tilt);
  const dx=anchors.map((i,j)=>marks[j][0]-project(v0,targets['face-'+i].xyz)[0]);
  const average=dx.reduce((a,b)=>a+b)/dx.length;
  const cost=dx.reduce((sum,x)=>sum+(x-average)**2,0);
  if(cost<best){best=cost;result=aim(v,s*d,256+average,scale,row,tilt)}
 }
 return result;
}
export function registerPorter({meta,views,detections}){
 if(meta.role!=='porter'||meta.revision!==1||meta.sex!=='female'||meta.height!==1660)throw Error('Expected medical porter 01');
 // In both profiles the far iris, far mouth corner and bridge depth
 // were conflated. Keep only the visible measured contact points.
 for(const i of [3,5])detections['face-'+i].face=Array(478).fill(null);
 for(const [i,frame] of [[1,[0,258,1.627,195,-.27]],[3,[90,215,1.625,195]],
    [5,[-90,297,1.631,188]],[4,[180,258,1.633,195]]]){
  const id='face-'+i;
  views[id]=aim(views[id],...frame);
 }
 const fitted={};
 for(const [k,marks] of Object.entries(picks)){
  const seen={};
  for(const [i,p] of marks.entries()){
   if(!p)continue;
   const id='face-'+[1,3,5][i];
   seen[id]=p;
   if(Number.isInteger(+k))detections[id].face[k]=p.slice();
  }
  fitted['face-'+k]=locate(views,'Porter '+k,seen);
 }
 views['face-2']=oblique(views['face-2'],fitted,[[293,192],[383,191]],[378,246],1);
 views['face-6']=oblique(views['face-6'],fitted,[[138,189],[226,186]],[149,237],-1);
 for(const [key,p] of Object.entries(fitted)){
  for(const id of reserved){
   const k=+key.slice(5);
   if(k!==10&&detections[id].face[k])p.marks[id]=detections[id].face[k];
  }
  const mark=fitted[key]=locate(views,p.name,p.marks,reserved);
  if(key==='face-468'||key==='face-473'){
   mark.surface=mark.xyz.slice();
   mark.xyz[2]-=16;
  }
 }
 for(const [id,v] of Object.entries(views))if(id.startsWith('face-')&&id!=='face-4'){
  const s=v.sin>=0?'right':'left';
  const p=k=>fitted['face-'+k].xyz;
  v.ear=p(s+'Ear');v.gaze=p(v.sin>=0?468:473);v.jaw=p(13);
 }
 return fitted;
}
export const measurePorter=donor=>prepareCast(porterArt,donor,registerPorter);
