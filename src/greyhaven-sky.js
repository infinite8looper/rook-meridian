'use strict';

// Keep the industrial lanes at their surveyed height. The primary is
// above the haze and the large inhabited body hangs below the landing ring.
const ashwick={
 name:'Ashwick',pos:[-15400,21400,-15200],radius:7600,atmosphere:13700,lethalRadius:11400,
 edge:.09,damage:150,photosphere:true,color:'#ff9458',texture:'redStar',
 note:'The pump crews used to clock in by the first red glint on the roof. Then the smog came and a shift could last three days.'
};
const skep={
 name:'Skep',pos:[-53500,3600,16700],radius:5800,atmosphere:6670,lethalRadius:6150,
 edge:.06,damage:105,texture:'blueMoon',spinRate:.00038,
 note:'A line of white pits along the equator. The ice cutters call them tooth marks. I counted eleven from the Highfell line.'
};
const bobbin={
 name:'Bobbin',pos:[52600,2500,-51000],radius:4600,atmosphere:5390,lethalRadius:4920,
 edge:.06,damage:115,texture:'crater',spinRate:-.00043,
 note:'The surveyors left their old cable cars up here. Every few years the exchange gets a perfectly good ticket back in the fare box.'
};
const greyhavenSky=[ashwick,skep,bobbin];
function chartedGreyhavenSky(){return p.system==='Leeds'&&!!p.greyhavenSurvey&&!!p.ashwickSky}
function ashwickMesh(){return stellarPhotosphere(ashwick,'Leeds',[1,.54,.29])}
function openGreyhavenSky(restore,arrival){
 if(p.system!=='Leeds'||!p.greyhavenSurvey||p.ashwickSky)return;
 // An old pilot may already be flying where a new moon would be.
 if(!p.port&&(p.mission||restore&&p.loc&&!arrival))return;
 p.ashwickSky=1;
}
function placeGreyhavenSky(){
 if(!chartedGreyhavenSky())return;
 for(const body of greyhavenSky){
  const star=body===ashwick;
  add('planet',body.name,body.pos.slice(),{greySkyBody:true,ashwick:star,uninhabited:true,
   r:body.radius,scale:body.radius,avoidRadius:body.atmosphere,texture:body.texture,
   spin:star?0:body===skep?1.9:4.4,spinRate:body.spinRate||0,
   surveyRange:star?body.atmosphere+1350:body.radius+1450,surveySurface:!star});
 }
 placeGreyhavenHeat();
}
function placeGreyhavenHeat(){
 const home=laneRoutePort('Leeds');
 if(!chartedGreyhavenSky()||!home?.orbitalChart)return;
 const ground={name:home.name,pos:home.pos,atmosphere:home.r+1080,lethalRadius:home.r+470,edge:.01,damage:120};
 home.avoidRadius=ground.atmosphere;
 ashwickLight.bodies=[skep,bobbin,{pos:home.pos,radius:home.r}];
 for(const body of [skep,bobbin,ground]){
  if(!hazardZones.some(z=>z.star&&z.name===body.name))
   hazardZones.push({name:body.name,kind:'planetary atmosphere',pos:body.pos,r:body.atmosphere,star:body});
 }
}
const ashwickLight={
 bodies:[skep,bobbin],
 sample(pos,linear){
  return sampleDiscLight(pos,linear,ashwick,this.bodies,
   linear?[.11,.066,.046]:[.33,.26,.22],linear?[1,.39,.145]:[1,.625,.38]);
 }
};
