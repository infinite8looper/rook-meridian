// Patient 01 only. All observations are cell-local native pixels.
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate,project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';
export const patientArt=fileURLToPath(new URL('../../docs/art-reference/hearth/patient-01/',import.meta.url));
const observations=join(patientArt,'detections.json');

// The automatic right standing contour stops at the collar and leaves
// a second fragment on the crown. Join the traced head at the rim.
const head=[[99,129],[88,126],[76,116],[72,98],[75,85],[69,72],[72,56],[86,41],[91,31],
 [102,30],[117,20],[138,21],[143,25],[154,24],[163,33],[164,44],[171,58],[173,74],[185,88],
 [194,93],[194,96],[184,99],[189,109],[185,116],[187,129],[182,137],[165,138],[152,144],[146,160],[144,159]];
function correct(detections){
 const v=detections['body-3'],[shell]=v.contours;
 const j=shell.findIndex(([x,y])=>x===144&&y===159);
 if(j<0||shell.length!==361)throw Error('Check body 3 segmentation');
 v.contours=[[...head.slice(0,-1).reverse(),...shell.slice(1,j+1)]];
 const far=detections['rear-2'].hands;
 if(far.right?.length===0)delete far.right;
}

// Both strict profiles lack a face detection. The side of the bridge
// is visible. The chin and lips are estimates beneath the whiskers.
// Keep the far eye and lip corner unobserved. The ear picks are checks.
export const picks={
 1:{468:[230,184],473:[327,182],4:[281,227],13:[284,288],152:[284,349]},
 2:{468:[293,179],473:[371,178],4:[368,223],13:[350,280],152:[348,340]},
 3:{1:[438,225],4:[440,219],5:[433,207],6:[418,184],168:[404,171],9:[402,153],
  151:[392,130],10:[383,109],0:[416,275],13:[414,280],17:[417,289],152:[394,343],
  175:[405,337],199:[409,326],61:[394,282],468:[370,175]},
 5:{1:[81,222],4:[79,216],5:[89,201],6:[105,179],168:[117,166],9:[118,151],
  151:[129,128],10:[140,108],0:[104,273],13:[105,278],17:[101,286],152:[126,342],
  175:[114,336],199:[107,323],291:[127,279],473:[140,169]},
 6:{468:[163,179],473:[244,175],4:[168,220],13:[192,279],152:[197,340]}
};
const excluded=new Set(['face-2','face-6']);
const eyes=1621;
const round=n=>+n.toFixed(3);
function camera(v,yaw,scale,center,eyeRow,roll=0){
 const a=yaw*Math.PI/180,level=eyes+(eyeRow-256)/scale;
 return {...v,scale,level,center,sin:Math.sin(a),cos:Math.cos(a),
  rollSin:Math.sin(roll),rollCos:Math.cos(roll),camera:[yaw,center,level/1000,.512/scale,roll*180/Math.PI]};
}

// The front has a 97 px iris span. Set its scale from an estimated
// 59 mm span. Profiles share the front scale within one percent.
// The centre of each profile places the visible iris at about 97 mm
// depth. The eyes are levels of the anterior iris, not orbital centres.
export function registerPatient({views,detections}){
 correct(detections);
 const v=i=>views['face-'+i];
 const put=(i,...args)=>{views['face-'+i]=camera(v(i),...args)};
 put(1,0,1.63,280,184,-.018);
 put(3,90,1.64,216,175);
 put(5,-90,1.64,304,169);
 put(4,180,1.61,271,181);
 const frontal=detections['face-1'].face;
 const markers={},joints={};
 for(const n of [1,4,5,6,168,9,151,10,0,13,17,152,175,199,61,291,468,473]){
  const marks={'face-1':picks[1][n]??frontal[n]};
  for(const i of [3,5])if(picks[i][n])marks['face-'+i]=picks[i][n];
  markers[n]=marks;
  joints['face-'+n]=locate(views,'Patient '+n,marks);
 }
 // Estimate oblique yaw from the apparent separation of the irises
 // alone. Nose, lip, jaw and near ear are reserved for inspection.
 for(const [i,scale,s] of [[2,1.60,1],[6,1.64,-1]]){
  const a=picks[i][468],b=picks[i][473];
  const roll=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const angle=s*Math.acos(Math.min(1,Math.hypot(b[1]-a[1],b[0]-a[0])/(59*scale)))*180/Math.PI;
  put(i,round(angle),scale,256,(a[1]+b[1])/2,roll);
  const [x,y]=[468,473].map(n=>project(v(i),joints['face-'+n].xyz)).reduce(([x,y],[u,w])=>[x+u/2,y+w/2],[0,0]);
  put(i,round(angle),scale,round(256+(a[0]+b[0])/2-x),round(a[1]+b[1]-y),roll);
 }
 for(const [n,m] of Object.entries(markers)){
  for(const i of [2,6])if(picks[i][n])m['face-'+i]=picks[i][n];
  joints['face-'+n]=locate(views,'Patient '+n,m,excluded);
 }
 for(const i of [1,2,3,5,6]){
  const sign=i===5||i===6?-1:1;
  v(i).ear=[sign*69,1587,19];
  v(i).jaw=[0,1553,113];v(i).gaze=[sign*Math.abs(v(i).sin)*29,1620,96];
  v(i).fitNote=i===3||i===5?'The profile uses near-side picks. Beard and lip depth are inferred.':
   i===1?'The eyes and lower face are registered to the front portrait.':
   'Only the eyes informed this oblique camera. Check the jaw, temple and ear.';
 }
 return joints;
}
export function preparePatient(donor){
 return prepareCast(patientArt,donor,registerPatient);
}
export function galleryPatient(folder){
 const proof=JSON.parse(readFileSync(join(patientArt,'../neutral-cast-02.json'))).patient;
 const html=readFileSync(join(folder,'index.html'),'utf8');
 if(digest(html)!==proof.page)throw Error('Expected patient gallery 02');
 for(const [name,h] of Object.entries(proof.sources)){
  if(digest(readFileSync(join(patientArt,name+'.png')))!==h)throw Error('Changed patient '+name);
 }
 return {...JSON.parse(html.match(/joints\}=(.+);\n/)[1]),page:proof.page};
}

export function calibration(data,old){
 const rows={};
 for(const [id,v] of Object.entries(data.views)){
  const d=data.detections[id];
  const row=rows[id]={camera:v.camera,body:d.body?.length??0,hands:Object.keys(d.hands??{}),face:d.face?.length??0};
  if(!id.startsWith('face-'))continue;
  row.before=old.views[id].camera;
  const n=Number(id.at(-1));
  if(n===4)continue;
  row.picks={};
  for(const [k,p] of Object.entries(picks[n])){
   const point=data.joints['face-'+k].xyz;
   const error=(cam,q)=>{
    const [x,y]=project(cam,q);return round(Math.hypot(x-p[0],y-p[1]));
   };
   row.picks[k]={observed:p,baseline:error(old.views[id],old.joints['face-'+k].xyz),
    fitted:error(v,point)};
  }
 }
 return {actor:'Patient',sources:data.meta.hashes,detections:digest(readFileSync(observations)),
  gallery:old.page,standingHead:head,rows};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,gallery,file]=process.argv.slice(2);
 if(!file)throw Error('Expected DONOR BASELINE NEW_AUDIT');
 writeFileSync(file,JSON.stringify(calibration(preparePatient(donor),galleryPatient(gallery)),null,2)+'\n',{flag:'wx'});
}
