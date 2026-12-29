'use strict';

// Pivot centres surveyed on the 700 × 394 courier plate, port to starboard.
const courierManeuverSwitches=[
 {x:632,id:'goto',label:'Go To',key:'F2'},
 {x:646.2,id:'dock',label:'Dock',key:'F3'},
 {x:660.4,id:'wing',label:'Formation',key:'F4'}
];
const courierManeuverPlate=[624,353,45,28];
function courierAuxiliaryBank(w,h,fit){
 if(w<h)return 'portrait';
 const span=Math.max(w,h*clamp(w/h,1.48,2.05))*fit.zoom;
 // Keep the choice steady as the pilot banks or leans toward a display.
 const edge=Math.max(.5+fit.seat-38/700,669/700-.5-fit.seat);
 const cropped=span*edge+h*.018>w*.5;
 const touch=globalThis.matchMedia?.('(pointer:coarse)').matches&&span*14.2/700<44;
 return cropped||touch?'landscape':false;
}
// Seat a single pair of thumb banks on the shoulders of the instrument
// hood. The top of the MFD glass is at y=270. Square windows crop the
// outer third of this wide plate so bring both banks closer to the glass.
function courierSillBox(width,height,starboard){
 const sx=700/width,h=48*394/height,w=(starboard?146:132)*sx;
 const reach=width*(width/height<=1.49 ? .29 : .40);
 const gap=clamp((reach-150)*sx,28,130);
 return [350+(starboard?gap:-gap-w),266-h,w,h];
}
function courierManeuverBox(compact,width,height){
 if(!compact)return courierManeuverPlate;
 if(compact==='landscape')return courierSillBox(width,height,true);
 const w=141*700/width,h=48*394/height;
 return [350+18*700/width,234-h,w,h];
}
// When a narrow seat moves the hardware inboard, the original holes are
// blanked with ventilation grilles. Keep the throttle and gauge beside them.
function paintCourierVents(g){
 g.save();g.scale(1/700,1/394);
 for(const [x,y,w,h] of [[40,313,30,31],courierManeuverPlate]){
  const shade=g.createLinearGradient(0,y,0,y+h);
  shade.addColorStop(0,'#88897c');shade.addColorStop(.18,'#394140');shade.addColorStop(1,'#171f22');
  g.fillStyle=shade;g.fillRect(x,y,w,h);
  g.lineWidth=1;g.strokeStyle='#181e1e';g.strokeRect(x,y,w,h);
  for(let row=y+5;row<y+h-4;row+=3){
   g.fillStyle='#080e10';g.fillRect(x+5,row,w-10,2);
   g.fillStyle='#758178';g.fillRect(x+5,row+2,w-10,.55);
  }
  for(const cx of [x+2.5,x+w-2.5])for(const cy of [y+3,y+h-3]){
   g.fillStyle='#0a0f0f';g.fillRect(cx-1.2,cy-1,2.4,2.5);
   g.fillStyle='#afac92';g.fillRect(cx-.8,cy-.8,1.6,1.4);
  }
 }
 g.restore();
}
// A short, bolted tray set into the windshield sill. Reuse the embossed blank
// metal below the centre glass, preserving the two ends around the fasteners.
function paintCourierTray(g,im,x,y,w,h){
 const sx=im.width/700,sy=im.height/394,edge=Math.min(3,w*.1);
 for(const [sourceX,sourceWidth,destX,destWidth] of [[235,8,x,edge],[243,212,x+edge,w-2*edge],[455,8,x+w-edge,edge]]){
  g.drawImage(im,sourceX*sx,365*sy,sourceWidth*sx,17*sy,destX,y,destWidth,h);
 }
}
function courierManeuverReadings(){
 const hold=heldDockOrder(),active=currentManeuver(hold),contact=target();
 return courierManeuverSwitches.map(control=>{
  const state=pilotControlState(control.id,contact,active,hold);
  state.label=state.breaking?'Break formation':control.id==='goto'?approachLabel(contact):control.label;
  return state;
 });
}
// Separate the photographed brass shaft from its stamped socket once per livery.
// The exposed upper plate interpolates neighboring metal at the same height.
// The hidden half of the circular bushing comes from its opposite quadrant.
let courierLeverArt;
function courierLeverSprites(im){
 if(courierLeverArt?.image===im)return courierLeverArt.parts;
 const sx=im.width/700,sy=im.height/394;
 const parts=courierManeuverSwitches.map(({x:cx})=>{
  const x=Math.floor((cx-10)*sx),y=Math.floor(355*sy),w=Math.ceil(21*sx),h=Math.ceil(21*sy);
  const base=document.createElement('canvas');base.width=w;base.height=h;
  const ctx=base.getContext('2d');ctx.drawImage(im,x,y,w,h,0,0,w,h);
  const source=ctx.getImageData(0,0,w,h),back=ctx.createImageData(w,h),shaft=ctx.createImageData(w,h);
  function index(u,v){return 4*(clamp(Math.floor(v*sy)-y,0,h-1)*w+clamp(Math.floor(u*sx)-x,0,w-1))}
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
   const u=(x+col+.5)/sx-cx,v=(y+row+.5)/sy-366.65;
   const t=clamp((3.03*u-6.25*v)/(3.03**2+6.25**2),0,1);
   const radius=Math.hypot(u-3.03*t,v+6.25*t);
   const handleAlpha=clamp((2.40-radius)*2.5+.5,0,1);
   // The original shaft casts a fine dark edge on the plate beside its tip.
   // Lift that edge too, without attaching a painted shadow to the moving iron.
   const replaceAlpha=clamp((3.67-radius)*1.6+.5,0,1);
   if(!replaceAlpha)continue;
   const ax=index(cx-5.9,366.65+v),bx=index(cx+7.6,366.65+v),mirror=index(cx-u,366.65-v);
   const f=clamp((u+5.9)/13.5,0,1),ring=clamp((1-Math.hypot(u/4.8,(v-.65)/3.8))*4,0,1);
   const at=(row*w+col)*4;
   for(let ch=0;ch<3;ch++){
    const plate=source.data[ax+ch]*(1-f)+source.data[bx+ch]*f;
    back.data[at+ch]=plate*(1-ring)+source.data[mirror+ch]*ring;
    shaft.data[at+ch]=source.data[at+ch];
   }
   back.data[at+3]=255*replaceAlpha;shaft.data[at+3]=255*handleAlpha;
  }
  ctx.putImageData(back,0,0);
  const handle=document.createElement('canvas');handle.width=w;handle.height=h;
  handle.getContext('2d').putImageData(shaft,0,0);
  return {base,handle,x:x/sx,y:y/sy,w:w/sx,h:h/sy};
 });
 courierLeverArt={image:im,parts};return parts;
}
function paintCourierManeuvers(g,im,compact,width,height,readings){
 const [px,py,pw,ph]=courierManeuverPlate,[x,y,w,h]=courierManeuverBox(compact,width,height);
 const sx=im.width/700,sy=im.height/394,parts=courierLeverSprites(im);
 g.save();g.scale(1/700,1/394);g.translate(x,y);g.scale(w/pw,h/ph);g.translate(-px,-py);
 if(compact)paintCourierTray(g,im,px,py,pw,ph);
 const now=simTime;
 const levers=ui.deck?.courierLevers;
 for(const [i,control] of courierManeuverSwitches.entries()){
  const {selected,available}=readings[i],cx=control.x;
  let travel=selected?1:0;
  if(levers){
   const key=levers.keys[i],last=key.lastPaint;
   if(last!=null&&now>=last)travel=key.travel+clamp(travel-key.travel,-(now-last)*7,(now-last)*7);
   key.travel=travel;key.lastPaint=now;
  }
  const part=parts[i];
  g.save();
  if(compact){
   // Keep each brass fitting round while spacing the five finger targets apart.
   g.translate(cx,0);g.scale((h*height/394/ph)/(w*width/700/pw),1);g.translate(-cx,0);
   g.save();g.beginPath();g.ellipse(cx,367.3,5.7,4.6,-.3,0,Math.PI*2);g.clip();
   g.drawImage(im,(cx-6)*sx,362*sy,12*sx,11*sy,cx-6,362,12,11);
   g.drawImage(part.base,part.x,part.y,part.w,part.h);g.restore();
  }
  if(compact||travel>0){
   const ease=smoothStep(travel),dx=3.03-3.2*ease,dy=-6.25+11.4*ease;
   if(!compact)g.drawImage(part.base,part.x,part.y,part.w,part.h);
   g.save();g.translate(cx,366.65);g.rotate(Math.atan2(dy,dx));
   g.scale(Math.hypot(dx,dy)/Math.hypot(3.03,6.25),1);g.rotate(-Math.atan2(-6.25,3.03));
   g.drawImage(part.handle,part.x-cx,part.y-366.65,part.w,part.h);g.restore();
   if(Math.abs(dy)<2){g.fillStyle='#b8a58c';g.beginPath();g.ellipse(cx+dx,366.65+dy,1.48,1.22,-.34,0,2*Math.PI);g.fill()}
  }
  // The engraving belongs to the fixed plate. A lamp above each pivot
  // follows the live order, including keyboard, formation and lane release.
  g.strokeStyle=available||selected?'#d4c5a7':'#8b8071';g.lineWidth=.75;g.lineJoin='round';g.beginPath();
  const cy=375.6;
  if(i===0){g.moveTo(cx-3,cy);g.lineTo(cx+2.6,cy);g.moveTo(cx,cy-2);g.lineTo(cx+2.6,cy);g.lineTo(cx,cy+2)}
  else if(i===1){g.moveTo(cx-3.1,cy-2);g.lineTo(cx-3.1,cy+1.7);g.lineTo(cx+3.1,cy+1.7);g.lineTo(cx+3.1,cy-2);g.moveTo(cx,cy-3.2);g.lineTo(cx,cy+.2)}
  else for(const [dx,dy] of [[0,-1.8],[-2.3,.7],[2.3,.7]]){g.moveTo(cx+dx-1,cy+dy+.6);g.lineTo(cx+dx,cy+dy-.6);g.lineTo(cx+dx+1,cy+dy+.6)}
  if(compact==='landscape'){
   g.fillStyle='#12191a';g.fillRect(cx-9.6,372.7,19.2,6.25);
   deckText(g,control.id==='wing'?(readings[i].breaking?'BREAK':'WING'):readings[i].label.toUpperCase(),cx,377.6,5.1,selected?'#beffdb':available?'#ffe9bb':'#b2ae9e','center',17);
  }else g.stroke();
  g.fillStyle='#292b29';g.beginPath();g.ellipse(cx,355.95,1.88,1.06,0,0,Math.PI*2);g.fill();
  g.fillStyle=selected?'#94dfb7':'#454c40';g.beginPath();g.ellipse(cx,355.82,1.4,.70,0,0,Math.PI*2);g.fill();
  g.fillStyle=selected?'#def9dd':'#777a66';g.fillRect(cx-.7,355.45,.8,.33);g.restore();
 }
 g.restore();
}
function updateCourierManeuvers(deck,readings,compact,width,height){
 if(!readings){if(deck.courierLevers)deck.courierLevers.hidden=true;return}
 if(!deck.courierLevers){
  const rail=document.createElement('div');rail.className='courier-maneuvers';
  rail.setAttribute('role','group');rail.setAttribute('aria-label','Autopilot maneuver switches');
  const [x,,w]=courierManeuverPlate;
  rail.keys=courierManeuverSwitches.map(control=>{
   const key=document.createElement('button');key.type='button';key.dataset.action='hud'+control.id;
   key.style.left=(control.x-x)/w*100+'%';key.setAttribute('aria-label',control.label);
   key.setAttribute('aria-keyshortcuts',pilotKey(control.key));key.title=control.label+' ('+pilotKey(control.key)+')';
   fitCockpitSwitch(key);rail.appendChild(key);return key;
  });
  deck.stage.appendChild(rail);deck.courierLevers=rail;
 }
 const rail=deck.courierLevers;rail.hidden=false;
 if(rail.width!==width||rail.height!==height||rail.compact!==compact){
  Object.assign(rail,{width,height,compact});const [x,y,w,h]=courierManeuverBox(compact,width,height);
  Object.assign(rail.style,{left:x/7+'%',top:y/394*100+'%',width:w/7+'%',height:h/394*100+'%'});
 }
 readings.forEach(({available,selected,label},i)=>{
  const key=rail.keys[i];key.disabled=!available;
  if(key.commandLabel!==label){
   key.commandLabel=label;
   const control=courierManeuverSwitches[i];
   key.setAttribute('aria-label',label);key.title=label+' ('+pilotKey(control.key)+')';
  }
  if(key.selected!==selected){key.selected=selected;key.setAttribute('aria-pressed',String(selected))}
 });
}
