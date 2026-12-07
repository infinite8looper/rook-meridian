'use strict';

// The Frankfurt flight displays the location just before the final docking run.
function advanceGateLocation(gate,route,dt){
 if(route.captionAge>0||
    route.at>=route.points.length-2&&dist(flight.pos,builtGatePoint(gate,route.points.at(-1)))<=420){
  route.captionAge=Math.min(8,(route.captionAge||0)+dt);
 }
}

// space_letterbox.cpp interpolates the aspect, then rounds each black border.
function gateCinemaBar(width,height,amount){
 if(!width||!height)return 0;
 // Preserve the original 4:3 bar depth on narrower phone screens.
 const aspect=Math.max(4/3,width/height),to=aspect+(1.85-aspect)*clamp(amount,0,1);
 return Math.max(0,Math.round(height*(1-aspect/to)/2));
}
function builtGateCinemaState(){
 if(flight.view!=='chase')return null;
 const t=transit;
 let gate,age,border,caption=true;
 if(t){
  if(!t.passagePhase||!t.e?.builtGate||t.hole)return null;
  gate=t.e;
  if(t.passagePhase==='in'){
   caption=false;border=clamp((t.duration-t.age)*3,0,1);
  }else{
   age=(t.captionLead||0)+t.age+(t.passagePhase==='out'?gateJumpLaunch:0);
   border=clamp((age-.3)*3,0,1);
   caption=t.passagePhase==='launch'||t.age<.5;
  }
 }else{
  gate=getE(flight.auto);const route=flight.builtApproach;
  if(!route?.captionAge||!gate?.builtGate||gate.builtGate.id!==route.gate||
     !['dock','use'].includes(flight.autoMode))return null;
  age=route.captionAge;border=clamp((age-.3)*3,0,1);
 }
 const location=caption?DisplayNames.text(gate.destination+' jump gate, '+p.system+' system.').toUpperCase():'';
 return {hideHud:!!t||age>=.3,border,text:caption?location.slice(0,Math.floor(age*17)):''};
}
function drawBuiltGateCinema(){
 const state=builtGateCinemaState();
 if(!state){
  if(ui.dataset.gateCinema)delete ui.dataset.gateCinema;
  return false;
 }
 ui.dataset.gateCinema=transit?'passage':'approach';
 const layer=$('#gate-cinema'),label=$('#gate-location');
 const height=layer.clientHeight,width=layer.clientWidth,bar=gateCinemaBar(width,height,state.border);
 layer.style.setProperty('--gate-bar',bar+'px');
 layer.style.setProperty('--gate-caption-top',(bar+(height-2*bar)*.07)+'px');
 if(label.textContent!==state.text)label.textContent=state.text;
 return state.hideHud;
}
