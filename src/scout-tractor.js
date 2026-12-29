'use strict';

// Measured seats on the scout's 700 × 394 plate. The port wheel operates the
// scanner. The two starboard rockers engage the salvage tractor.
const scoutScanPlate=[158.5,344,25,31];
const scoutTractorSeats=[513.9,532.8];
const scoutTractorPlate=[504.4,346,37.8,29];
function scoutTractorCompact(w,h,fit){
 if(w<h)return 'portrait';
 const span=Math.max(w,h*clamp(w/h,1.48,2.05))*fit.zoom;
 const reach=Math.max(.5+fit.seat-scoutScanPlate[0]/700,542.2/700-.5-fit.seat);
 const touch=globalThis.matchMedia?.('(pointer:coarse)').matches&&span*18.9/700<44;
 return span*reach+h*.018>w/2||touch?'landscape':false;
}
function scoutTractorBox(compact,width,height){
 if(!compact)return scoutTractorPlate;
 const w=104*700/width,h=49*394/height;
 // Keep the center reticle and the contact behind it clear between switches.
 const inner=Math.min(350+60*700/width,469-w);
 const bottom=compact==='landscape'?235:221;
 return [inner,bottom-h,w,h];
}
function scoutScanBox(compact,width,height){
 if(!compact)return scoutScanPlate;
 const [x,y,w,h]=scoutTractorBox(compact,width,height);
 return [700-x-w/2,y,w/2,h];
}
function paintScoutThrottle(g,[x,y]){
 g.save();g.translate(x,y);g.scale(1/700,1/394);
 // The pointer turns on the brass knob. Its casing and engraved scale stay put.
 for(let step=0;step<=8;step++){
  g.save();g.rotate(-2.22+step*.555);
  g.fillStyle=step===8?'#ffc281':'#d6d4bd';
  g.fillRect(-.45,-12.1,.9,step%4===0?2.8:1.5);g.restore();
 }
 g.rotate(-2.22+4.44*flight.throttle);
 g.fillStyle='#403326';g.fillRect(-1,-5.4,2,5.4);
 g.fillStyle='#fff4c1';g.fillRect(-.7,-8.4,1.4,3.3);
 g.restore();
}
function paintScoutScan(g,im,compact,width,height){
 const [x,y,w,h]=scoutScanBox(compact,width,height),[px,py,pw,ph]=scoutScanPlate;
 const sx=im.width/700,sy=im.height/394;
 g.save();g.scale(1/700,1/394);g.translate(x,y);g.scale(w/pw,h/ph);g.translate(-px,-py);
 if(compact){
  paintCourierTray(g,im,px,py,pw,ph);
  g.drawImage(im,159*sx,349*sy,24*sx,22*sy,161.5,349,19,22);
 }
 // The fluted drum rolls into the socket and returns under spring pressure.
 const age=simTime-(flight.scanSwitchTime??-Infinity);
 if(age>=0&&age<.38){
  const travel=smoothStep(Math.min(age/.055,1,(.38-age)/.13));
  const left=compact?163:161,span=compact?16:20;
  g.drawImage(im,161*sx,352*sy,20*sx,13*sy,left,352+travel*2,span,13-travel);
  g.fillStyle='rgba(15,13,12,'+travel*.75+')';g.fillRect(left,352,span,travel*2);
 }
 const contact=target(),lit=contact?.scanReport||contact?.scanned;
 g.fillStyle='#202120';g.fillRect(166,344.4,10,4.8);
 g.fillStyle=age>=0&&age<.38?'#ffdfa2':lit?'#8debc6':'#585d55';
 g.fillRect(167.1,345.5,7.8,2.3);
 g.fillStyle='#202120';g.fillRect(160,368.2,22,6.6);
 deckText(g,'SCAN',171,373.6,5.6,'#e4d8ba','center',20);
 g.restore();
}
function paintScoutTractor(g,im,compact,width,height){
 paintScoutScan(g,im,compact,width,height);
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
function hideScoutSwitches(deck){
 if(deck.tractorBank)deck.tractorBank.hidden=deck.scanKey.hidden=true;
}
function updateScoutTractor(deck,fit,compact,width,height){
 if(fit.frame!=='scout'){hideScoutSwitches(deck);return}
 if(!deck.tractorBank){
  const bank=document.createElement('div');bank.className='scout-tractor';
  bank.setAttribute('role','group');bank.setAttribute('aria-label','Salvage tractor switches');
  bank.keys=['Tractor target','Tractor all loot'].map((label,i)=>{
   const key=document.createElement('button'),shortcut=(i?'':'Shift+')+pilotKey('KeyB');
   key.type='button';key.dataset.action='flightcmd:'+(i?'KeyB':'tractorone');
   key.setAttribute('aria-keyshortcuts',shortcut);key.setAttribute('aria-label',label);key.title=label+' ('+shortcut+')';
   fitCockpitSwitch(key);bank.appendChild(key);return key;
  });
  const scan=document.createElement('button');scan.type='button';scan.className='scout-scan';
  scan.dataset.action='flightcmd:KeyO';scan.setAttribute('aria-keyshortcuts',pilotKey('KeyO'));
  scan.setAttribute('aria-label','Scan selected contact');scan.title='Scan selected contact ('+pilotKey('KeyO')+')';
  fitCockpitSwitch(scan);deck.stage.appendChild(scan);deck.scanKey=scan;
  deck.stage.appendChild(bank);deck.tractorBank=bank;
 }
 const bank=deck.tractorBank;bank.hidden=deck.scanKey.hidden=false;
 if(bank.compact!==compact||bank.boxWidth!==width||bank.boxHeight!==height){
  const [x,y,w,h]=scoutTractorBox(compact,width,height);
  Object.assign(bank.style,{left:x/7+'%',top:y/394*100+'%',width:w/7+'%',height:h/394*100+'%'});
  const [left,top,sw,sh]=scoutScanBox(compact,width,height);
  Object.assign(deck.scanKey.style,{left:left/7+'%',top:top/394*100+'%',width:sw/7+'%',height:sh/394*100+'%'});
  Object.assign(bank,{compact,boxWidth:width,boxHeight:height});
 }
 const locked=mode!=='flight'||!!(flight.sequence||warp||transit);
 if(deck.scanKey.disabled!==locked)deck.scanKey.disabled=locked;
 for(const key of bank.keys)if(key.disabled!==locked)key.disabled=locked;
}
