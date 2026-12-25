// Kez, turnaround 01. The front standing figure is 700 px tall and
// the eyes are 646 px above the soles. Keep all six portraits in this frame.
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {locate} from './reference-tailor.mjs';

export const kezArt=fileURLToPath(new URL('../../docs/art-reference/hearth/kez-01/',import.meta.url));
export const eyeHeight=1743*646/700;
const framing=[
 // yaw, scale, centre, eye row. Oblique yaw from interpupillary
 // foreshortening, centre from projected midpoint of the irises.
 [0,1.50,281,193.6],[29,1.47,268,190],[90,1.48,207,186.4],
 [180,1.50,273,194],[-90,1.47,309,189],[-29,1.48,265,190.5]
];

// Each row gives local right- and left-profile picks. The detector
// predicts a foreshortened chin on face-3 and no face at all on face-5.
// Infer the upper vermilion behind the moustache rather than measuring
// the outer beard as the lip. The ear lobes are separate checks.
const sagittal={
 1:[418,244,99,246],4:[426,234,91,236],5:[419,218,98,221],
 6:[397,193,120,193],168:[392,187,127,189],9:[390,166,128,169],
 151:[383,141,132,144],10:[373,119,142,121],
 0:[402,279,113,280],13:[396,287,119,288],17:[398,298,116,301],
 152:[371,357,142,358],175:[389,351,125,352],199:[398,337,116,341]
};
const lateral={
 468:[3,354,186],473:[5,163,189],33:[3,335,188],263:[5,181,192],
 61:[3,365,290],291:[5,154,292]
};

export function measureKez({meta,views,detections}){
 if(meta.role!=='kez'||meta.revision!==1)throw Error('Expected Kez 01');
 for(const [i,[yaw,scale,center,row]] of framing.entries()){
  const v=views['face-'+(i+1)],a=yaw*Math.PI/180,level=eyeHeight+(row-256)/scale;
  Object.assign(v,{scale,center,level,sin:Math.sin(a),cos:Math.cos(a),
   camera:[yaw,center,level/1000,v.height/scale/1000],subject:detections[v.name].contours.at(-1)});
  if(i!==3){
   v.ear=[i>=4?-72:72,1583,-1];
   v.jaw=[0,1530,124];
   v.gaze=[31*v.sin,eyeHeight,98];
  }
 }
 const out={};
 for(const [id,p] of Object.entries({...sagittal,...lateral})){
  const marks={'face-1':detections['face-1'].face[id]};
  if(p.length===4)Object.assign(marks,{'face-3':p.slice(0,2),'face-5':p.slice(2)});
  else marks['face-'+p[0]]=p.slice(1);
  const mark=locate(views,'Kez '+id,marks);
  if(id==='468'||id==='473'){
   mark.visible=mark.xyz;
   mark.xyz=[mark.visible[0],mark.visible[1],mark.visible[2]-16];
  }
  out['face-'+id]=mark;
 }
 return out;
}
export function prepareKez(donor){return prepareCast(kezArt,donor,measureKez)}
