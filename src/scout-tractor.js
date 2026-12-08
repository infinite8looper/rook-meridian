'use strict';

// The centres of the two cream rockers on the scout's 700 × 394 plate.
const scoutTractorSeats=[513.9,532.8];
const scoutTractorPlate=[504.4,346,37.8,29];
function scoutTractorCompact(w,h,fit){
 if(w<h)return true;
 const span=Math.max(w,h*clamp(w/h,1.48,2.05))*fit.zoom;
 return span*(542.2/700-.5-fit.seat)+h*.018>w/2||
  !!globalThis.matchMedia?.('(pointer:coarse)').matches&&span*18.9/700<44;
}
function scoutTractorBox(compact,width,height){
 if(!compact)return scoutTractorPlate;
 const w=104*700/width,h=49*394/height;
 return [350-w/2,221-h,w,h];
}
function paintScoutTractor(g,im,compact,width,height){
 const [x,y,w,h]=scoutTractorBox(compact,width,height),[px,py,pw,ph]=scoutTractorPlate;
 const sx=im.width/700,sy=im.height/394;
 g.save();g.scale(1/700,1/394);g.translate(x,y);g.scale(w/pw,h/ph);g.translate(-px,-py);
 const tow=flight.tractorTargets;
 for(let i=0;i<2;i++){
  const cx=scoutTractorSeats[i],time=simTime-(flight.tractorSwitchTime?.[i]??-Infinity);
  g.save();
  if(compact){
   // Widen the flat metal between the sockets for fingers. Preserve each
   // rocker's photographed proportions even on a narrow, upright screen.
   const half=pw/4,aspect=Math.min(1,(h*height/394/ph)/(w*width/700/pw)),gap=half*(1-aspect);
   if(gap>0)for(const sign of [-1,1]){
    const side=cx+sign*half;
    g.drawImage(im,(side-(sign>0?1:0))*sx,py*sy,sx,ph*sy,side-(sign>0?gap:0),py,gap+.03,ph);
   }
   g.translate(cx,0);g.scale(aspect,1);g.translate(-cx,0);
   g.drawImage(im,(cx-half)*sx,py*sy,2*half*sx,ph*sy,cx-half,py,2*half,ph);
  }
  // A spring-loaded switch rocks about its waist. The near face shortens
  // as it tips into the dark socket; the far face comes up to meet it.
  if(time>=0&&time<.38){
   const travel=smoothStep(Math.min(time/.055,1,(.38-time)/.13)),split=359.6+2.8*travel;
   const left=cx-5.9,right=cx+6.0,top=351.7,bottom=368.1;
   const tip=bottom-3.1*travel;
   g.drawImage(im,left*sx,368.4*sy,(right-left)*sx,.85*sy,left,tip,right-left,bottom-tip);
   g.drawImage(im,left*sx,top*sy,(right-left)*sx,(359.6-top)*sy,left,top,right-left,split-top);
   g.drawImage(im,left*sx,359.6*sy,(right-left)*sx,(bottom-359.6)*sy,left,split,right-left,tip-split);
  }
  // An engraved diamond denotes one case; the sweep has three small cases.
  g.strokeStyle='#d7c9ad';g.lineWidth=.65;g.beginPath();
  for(const dx of i?[-3,0,3]:[0]){
   const cy=371.7+(dx?0:i?-1.3:0);
   g.moveTo(cx+dx,cy-1.25);g.lineTo(cx+dx+1.3,cy);g.lineTo(cx+dx,cy+1.25);g.lineTo(cx+dx-1.3,cy);g.closePath();
  }
  g.stroke();
  const lit=i?tow?.size:tow?.has(target());
  g.fillStyle='#383731';g.fillRect(cx-2.4,347.8,4.8,1.75);
  g.fillStyle=lit?'#b0f0cf':'#666859';g.fillRect(cx-1.9,348.1,3.8,1.05);
  g.restore();
 }
 g.restore();
}
function updateScoutTractor(deck,fit,compact,width,height){
 if(fit.frame!=='scout'){if(deck.tractorBank)deck.tractorBank.hidden=true;return}
 if(!deck.tractorBank){
  const bank=document.createElement('div');bank.className='scout-tractor';
  bank.setAttribute('role','group');bank.setAttribute('aria-label','Salvage tractor switches');
  bank.keys=['Tractor target','Tractor all loot'].map((label,i)=>{
   const key=document.createElement('button'),shortcut=i?'B':'Shift+B';
   key.type='button';key.dataset.action='flightcmd:'+(i?'KeyB':'tractorone');
   key.setAttribute('aria-keyshortcuts',shortcut);key.setAttribute('aria-label',label);key.title=label+' ('+shortcut+')';
   fitCockpitSwitch(key);bank.appendChild(key);return key;
  });
  deck.stage.appendChild(bank);deck.tractorBank=bank;
 }
 const bank=deck.tractorBank;bank.hidden=false;
 if(bank.compact!==compact||bank.boxWidth!==width||bank.boxHeight!==height){
  const [x,y,w,h]=scoutTractorBox(compact,width,height);
  Object.assign(bank.style,{left:x/7+'%',top:y/394*100+'%',width:w/7+'%',height:h/394*100+'%'});
  Object.assign(bank,{compact,boxWidth:width,boxHeight:height});
 }
 const locked=mode!=='flight'||!!(flight.sequence||warp||transit);
 for(const key of bank.keys)if(key.disabled!==locked)key.disabled=locked;
}
