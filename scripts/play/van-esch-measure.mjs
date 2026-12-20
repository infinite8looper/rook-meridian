import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';

export const vanArt=fileURLToPath(new URL('../../docs/art-reference/hearth/van-esch-01/',import.meta.url));
export const vanEye=1743*(706-60.6)/(706-9);

// Coordinates in Van Esch's 512 px front and profile cells. The beard
// defines the outer contour. Keep the inferred skin underneath separate.
export const anchors={
 1:[[278,274],[430,247],[92,245]],4:[[278,264],[428,240],[95,237]],
 5:[[277,247],[416,221],[106,219]],6:[[276,223],[402,203],[118,201]],
 168:[[276,207],[399,195],[117,193]],9:[[275,189],[404,178],[116,174]],
 151:[[274,162],[399,156],[124,154]],10:[[273,101],[371,94],[138,90]],
 0:[[278,299],[413,284],[112,281]],13:[[278,306],[411,290],[112,288]],
 17:[[278,317],[408,300],[113,296]],199:[[278,333],[405,317],[117,315]],
 175:[[278,348],[401,333],[120,331]],152:[[277,359],[377,341],[141,340]],
 61:[[241,308],[383,291]],291:[[314,305],null,[141,287]],
 468:[[227,211],[373,195]],473:[[323,208],null,[149,191]],
 33:[[205,214],[351,199]],133:[[251,214],[374,199]],
 263:[[345,209],null,[174,195]],362:[[300,213],null,[147,194]],
 rightLobe:[[169,277],[246,272]],leftLobe:[[381,275],null,[272,267]],
 rightEar:[[162,231],[233,227]],leftEar:[[391,228],null,[286,221]]
};
const reserve=new Set(['face-2','face-6']);
function camera(v,deg,x,k,line,tilt){
 const yaw=deg*Math.PI/180,b=tilt*Math.PI/180;
 const level=vanEye+(line-256)/k;
 return {...v,sin:Math.sin(yaw),cos:Math.cos(yaw),center:x,level,scale:k,
  rollSin:Math.sin(b),rollCos:Math.cos(b),camera:[deg,x,level/1000,512/k/1000,tilt]};
}
function oblique(v,marks,points,scale,line,tilt,sign){
 // Recover yaw and horizontal shift from the two pupils and the
 // glabella. Never use these angles to move a fitted landmark.
 let best=Infinity,frame;
 const keys=[468,473,9];
 for(let step=110;step<=200;step++){
  const view=camera(v,sign*step/4,256,scale,line,tilt);
  const pos=i=>points['face-'+i].xyz;
  const dx=keys.reduce((n,i)=>n+marks[i][0]-project(view,pos(i))[0],0)/keys.length;
  const moved=camera(v,sign*step/4,256+dx,scale,line,tilt);
  const error=keys.reduce((n,i)=>n+(marks[i][0]-project(moved,pos(i))[0])**2,0);
  if(error<best){frame=moved;best=error}
 }
 return frame;
}

export function calibrateVan({meta,views,detections}){
 if(meta.role!=='van-esch'||meta.sex!=='male'||meta.height!==1743||meta.revision!==1)throw Error('Expected Van Esch 01');
 // Restore the unsegmented head above the first rear coat. Reuse
 // the continuous detected edge through the boots and lower body.
 const rear=detections['rear-1'],v=views['rear-1'];
 const coat=rear.contours.find(loop=>loop.length>800);
 const bridge=coat.filter(([,y])=>y>=260);
 if(bridge[0][0]>=180||bridge.at(-1)[0]<330)throw Error('Rear coat edge changed');
 const arc=[[174,257],[188,253],[196,229],[202,221],[205,202],[212,197],
  [196,186],[188,171],[187,166],[174,148],[178,135],[175,119],[185,104],
  [183,88],[199,75],[220,51],[226,40],[248,33],[269,27],[281,34],[288,28],
  [311,37],[324,48],[339,55],[339,69],[334,77],[345,99],[355,126],[351,132],
  [350,147],[360,164],[357,170],[351,172],[355,191],[350,211],[344,218],
  [326,222],[316,222],[324,231],[334,244]];
 rear.contours=[[...bridge,...arc.reverse()]];
 const bottom=Math.max(...bridge.map(p=>p[1]));
 v.scale=(bottom-27)/1743;
 v.level=(bottom-v.height/2)/v.scale;
 v.camera=[v.camera[0],v.center,v.level/1000,v.height/v.scale/1000];
 for(const [i,frame] of [[1,[0,275,1.503,210,-1.52]],[3,[90,225,1.46,196,0]],
  [5,[-90,297,1.47,192,0]],[4,[180,272,1.46,201,0]]]){
  const key='face-'+i;
  views[key]=camera(views[key],...frame);
 }
 // Both profiles see one eye. The right profile returned no points
 // and the left profile incorrectly reported the occluded iris.
 for(const id of ['face-3','face-5'])detections[id].face=Array(478).fill(null);
 const landmarks={};
 for(const [i,row] of Object.entries(anchors)){
  const marks={};
  for(const [j,id] of ['face-1','face-3','face-5'].entries())if(row[j]){
   marks[id]=row[j];
   if(Number.isInteger(+i))detections[id].face[i]=row[j].slice();
  }
  landmarks['face-'+i]=locate(views,'Van Esch '+i,marks);
 }
 for(const [id,params] of [['face-2',[1.466,205,-2.1,1]],['face-6',[1.441,200,-2.55,-1]]]){
  views[id]=oblique(views[id],detections[id].face,landmarks,...params);
 }
 for(const [key,p] of Object.entries(landmarks)){
  const i=+key.slice(5);
  for(const id of reserve)if(i!==10&&detections[id].face[i])p.marks[id]=detections[id].face[i];
  landmarks[key]=locate(views,p.name,p.marks,reserve);
 }
 for(const i of [468,473]){
  const p=landmarks['face-'+i];
  p.surface=p.xyz;
  p.xyz=[p.xyz[0],p.xyz[1],p.xyz[2]-15.6];
 }
 return landmarks;
}
export const prepareVan=donor=>prepareCast(vanArt,donor,calibrateVan);
