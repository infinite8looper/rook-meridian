// Standing 05 uses the painted workwear as an outer bound. A thinner
// mannequin may fit beneath the jacket without matching its silhouette.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {doctorArt,prepareDoctor} from './doctor-measure.mjs';
import {doctorStance,doctorStandingMarks} from './doctor-stance.mjs';
import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {digest} from './reference-set.mjs';

const round=n=>+n.toFixed(3);
function errors(rows){
 if(!rows.length)throw Error('Missing doctor observations');
 const worst=rows.reduce((s,r)=>s.error>r.error?s:r);
 return {count:rows.length,mean:round(rows.reduce((s,r)=>s+r.error,0)/rows.length),
  max:round(worst.error),worst:worst.name,delta:[round(worst.dx),round(worst.dy)]};
}

function render(body,v,x=0,y=0,w=v.width,h=v.height,scale=1){
 const show=p=>{
  const [u,t]=project(v,p);
  return [(u-x)*scale,(t-y)*scale,p[0]*v.sin+p[2]*v.cos];
 };
 return shadeConstruction([body],show,{skin:'#78c4ef'},w,h,v.sin,v.cos);
}

// Separate the hand from leg and pocket occlusion for this diagnostic only.
// The crop remains fixed in reference pixels across all four combinations.
export function doctorHand(body,view,side,hand){
 const x=hand[9][0],y=hand[9][1];
 const size=Math.round(view.height*.12),zoom=view.name.startsWith('rear')?2:3;
 const l=Math.round(x-size/2),t=Math.round(y-size/2),width=size*zoom;
 const triangles=body.triangles.filter(face=>face.every(i=>body.areas[i]===side[0]+'arm'&&body.vertices[i][1]<975));
 const rgba=render({...body,triangles},view,l,t,width,width,zoom);
 return {x:l,y:t,size,width,rgba};
}

function interference(body){
 const {hits,count}=crossings(body,()=>true);
 const groups={toes:0,hands:0,underarms:0,other:0};
 for(const [,y] of hits)groups[y<100?'toes':y>670&&y<900?'hands':y>1200&&y<1400?'underarms':'other']++;
 return {vertices:body.vertices.length,triangles:count,strict:hits.length,groups};
}

function silhouette(body,v,contours){
 const pixels=render(body,v),bands={},sections={};
 const edges={};
 for(const height of [1390,1270])edges[Math.round(v.height/2+(v.level-height)*v.scale)]=height;
 for(let y=0;y<v.height;y++){
  const level=v.level+(v.height/2-y-.5)/v.scale;
  const key=level>=1415?null:level>=1270?'shoulders':level>=1090?'chest':level>=900?'waist':
   level>=690?'handsAndHips':level>=170?'legs':'feet';
  const runs=intervals(contours,y+.5);
  let first=v.width,last=-1;
  const bucket=key?(bands[key]??={pixels:0,outside:0}):null;
  for(let x=0;x<v.width;x++){
   const i=4*(y*v.width+x);
   if(!pixels[i+3])continue;
   first=Math.min(first,x);
   last=x;
   const outside=bucket&&!runs.some(([a,b])=>a<=x+.5&&b>x+.5);
   if(bucket){
    bucket.pixels++;
    if(outside)bucket.outside++;
   }
   // Emit only the flat mask. No shaded torso or surface data in the page.
   pixels[i]=outside?255:59;
   pixels[i+1]=outside?94:171;
   pixels[i+2]=outside?79:240;
  }
  if(edges[y]&&runs.length&&last>=0){
   sections[edges[y]]=[round(runs[0][0]-first),round(last+1-runs.at(-1)[1])];
  }
 }
 return {pixels,bands,sections};
}

function measure(data,fitted,current,registered,capture){
 const {joints,body}=current?fitted:{joints:data.joints,body:fitted.original};
 const views=registered?fitted.views:data.views;
 const result={body:{},rear:{},views:{}};
 for(const [id,v] of Object.entries(views)){
  const sheet=id.split('-')[0];
  if(sheet==='face')continue;
  const obs=data.detections[id],marks=doctorStandingMarks(v,obs,joints,body);
  const record=result.views[id]={};
  for(const [key,rows] of Object.entries(marks)){
   record[key]=errors(rows).mean;
   (result[sheet][key]??=[]).push(...rows.map(r=>({...r,name:id+' '+r.name})));
  }
  const {pixels,bands,sections}=silhouette(body,v,obs.contours);
  record.sections=sections;
  record.outside=Object.values(bands).map(b=>b.outside);
  for(const [key,b] of Object.entries(bands)){
   const band=((result[sheet].coverage??={})[key]??={pixels:0,outside:0});
   band.pixels+=b.pixels;
   band.outside+=b.outside;
  }
  capture?.({id,v,obs,marks,body,current,registered,pixels,record});
 }
 for(const sheet of [result.body,result.rear])for(const key of ['points','fingers','tips'])sheet[key]=errors(sheet[key]);
 return result;
}

export function doctorStanceAudit(donor,capture){
 const data=prepareDoctor(donor);
 const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
 const fit=doctorStance(data,weights);
 const cameras=Object.fromEntries(Object.entries(fit.views).map(([id,v])=>[id,{
  prior:data.views[id].camera,current:v.camera
 }]));
 const audit={study:'doctor-stance-05',sheets:data.meta.hashes,
  detections:digest(readFileSync(join(doctorArt,'detections.json'))),
  stature:data.meta.height,units:1743,cameras,
  skin:{initial:interference(fit.original),fitted:interference(fit.body),relaxation:fit.relaxation},
  bands:['shoulders','chest','waist','handsAndHips','legs','feet'],
  initial:measure(data,fit,false,false,capture),
  camerasOnly:measure(data,fit,false,true,capture),
  shapeOnly:measure(data,fit,true,false,capture),
  fitted:measure(data,fit,true,true,capture)};
 if(audit.skin.fitted.strict)throw Error('Check standing mesh intersections');
 return {fit,data,audit};
}
