import {walkers} from './apron-walk.mjs';
import {apronStage} from './apron-stage.mjs';
import {apronBedding} from './apron-bedding.mjs';
import {trolleyGloves} from './apron-gloves.mjs';
import {patientHead} from './apron-patient.mjs';
import {fitLens,guide,lens} from './apron-fit.mjs';
import {checkApronFrame} from './apron-skeleton.mjs';

export function footboard(site,{draw=true,width,height,crew}={}){
 const team=crew&&walkers(crew,draw),head=patientHead(site),hands=trolleyGloves(team?.wrist);
 const pose=a=>{team?.pose(a);hands.pose(a)};
 let bed;
 const adjust=m=>{
  team?.adjust(m);hands.adjust(m);
  if(m.key==='Hearth rescue blankets'){
   bed??=apronBedding(m.build());
   m.build=()=>bed;m.rest=[24];
  }
  if(m.role==='patient'){
   m.build=()=>head;m.centre=[0,0,0];m.rest=[24];
   m.pos=[0,.941-head.low,m.pos[2]-.112];
  }
 };
 const base=apronStage({draw:false,adjust,pose});
 const first=base.render(guide.at),params=fitLens(base.run,first);
 // One camera offset for the whole moving shot. Retain the deck's
 // projection, lens and real cast clocks between independent samples.
 const camera=cam=>Object.assign(cam,lens(base.run,{z:cam.eye[2]+2},params));
 const fitted=apronStage({draw,width,height,adjust,camera,pose});
 return {params,head,bed,crew:team?.fits,render:t=>{
  if(!(t>=21&&t<43))throw Error('Choose a time during the gurney tracking shot');
  return checkApronFrame(fitted.run,team,fitted.render(t));
 }};
}
