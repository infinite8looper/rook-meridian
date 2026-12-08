'use strict';

// Br06_Perth_Roid_Miner, its 60 m ice face, and the two fixed tanks at Br06_04.
const highfellCutter={
 name:'Crimson Crossing Meltworks',pos:[20026,-148,9739],yaw:-70,face:[20164,-188,9686],
 faction:'Planetform, Inc.',product:'Water',market:'co_ti_water_miner',camera:[-1,.42,1.02]
};
const highfellShift={
 speaker:'Meltworks shift lead',
 water:'The ice coming off the face is purple in the work lamps. Draw it through the filter and it runs clear. Look through the cutter camera while we fill you.',
 tender:'Tell the pump operator which coupling you have. The upper feed goes to the large hulls.',
 lead:'Those two tanks below Crimson Crossing take the clean melt. My sister runs the gauge on the western one. She can spot a leaking seal before our own alarm goes.',
 warning:'Hold your fire. My crew is out checking the intake.',
 hostile:'Break off. I have closed the water feed and both moorings.'
};
function placeHighfellWorks(restore,arrival){
 if(p.system!=='Edinburgh'||!independentExtractionPilot())return;
 // An older position or contract still refers to the previous station chart.
 if(!p.highfellWaterSurvey&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.highfellWaterSurvey=1;
 placeSurveyPorts([['Perth Station',14905,11568,0]]);
 add('planet','Violet Rime',[11004,0,12860],{r:1500,scale:1500,texture:'ice',uninhabited:true,spin:hash('Violet Rime')*1e-6});
 const tanks=[[14707,-155,11944],[15106,-155,11943]];
 for(const [i,pos] of tanks.entries()){
  const part='tank bank';
  add('installation','Crimson Crossing · '+(i?'east':'west')+' water tanks',pos.slice(),{
   veilPart:part,walkerBuilding:true,r:contactTree(veilSolidMesh(part)).radius,scale:1,yaw:Math.PI/2,faction:highfellCutter.faction});
 }
 addFreightExcavator(highfellCutter,{highfellRig:true,walkerRig:171,faction:highfellCutter.faction,walkerMineral:highfellCutter.product},
  {walkerFace:'highfell-ice',walkerGeology:'ice',ice:true,model:5,geologySeed:'Highfell Perth ice seam'},'ice face');
}
