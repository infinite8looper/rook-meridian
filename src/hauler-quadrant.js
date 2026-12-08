'use strict';

// The four grips and their curved guides are on the 700 × 394 hauler plate.
// Keep the photographed hardware, including its separate reflections on each grip.
const haulerDriveSeats=[572,588.5,605.5,622.5];
const haulerDriveLabels=['THR','REV','BST','CUT'];
const haulerDriveTexture=new WeakMap();
function haulerDriveBox(portrait,width,height){
 if(!portrait)return [549,327,97,61];
 const w=268*700/width,h=Math.max(50,Math.min(68,height*.075))*394/height;
 return [350-w/2,232-h,w,h];
}
function haulerGripPath(g,x){
 g.beginPath();g.ellipse(x,338.4,7.55,7.5,0,0,Math.PI*2);
 g.rect(x-2.75,342.5,5.4,12);
}
function haulerDrivePlate(im){
 if(haulerDriveTexture.has(im))return haulerDriveTexture.get(im);
 const plate=document.createElement('canvas'),s=im.naturalWidth/700;
 plate.width=Math.ceil(97*s);plate.height=Math.ceil(61*s);
 const g=plate.getContext('2d'),grips=[];
 g.scale(plate.width/97,plate.height/61);g.translate(-549,-327);
 const draw=(sourceX,sourceY,sourceW,sourceH,x,y,w,h)=>g.drawImage(im,
  sourceX*im.naturalWidth/700,sourceY*im.naturalHeight/394,sourceW*im.naturalWidth/700,sourceH*im.naturalHeight/394,x,y,w,h);
 draw(549,327,97,61,549,327,97,61);
 for(const x of haulerDriveSeats){
  g.save();haulerGripPath(g,x);g.clip();
  // Fill the resting socket from the strip immediately beside its own shaft.
  draw(x+7.6,330,.9,25,x-8,330,16,25);g.restore();
  const grip=document.createElement('canvas');
  grip.width=Math.ceil(16*s);grip.height=Math.ceil(25*s);
  const pen=grip.getContext('2d');
  pen.scale(grip.width/16,grip.height/25);pen.translate(8-x,-330);
  haulerGripPath(pen,x);pen.clip();pen.drawImage(im,0,0,700,394);
  grips.push(grip);
 }
 const texture={plate,grips};haulerDriveTexture.set(im,texture);
 return texture;
}
function paintHaulerDrive(g,im,box){
 const [left,top,width,height]=box;
 const live=[flight.throttle,pilotHeld('KeyX'),flight.boost,flight.engineKill];
 g.save();g.scale(1/700,1/394);g.translate(left,top);g.scale(width/97,height/61);
 const texture=haulerDrivePlate(im);
 g.drawImage(texture.plate,0,0,97,61);g.translate(-549,-327);
 for(let i=0;i<4;i++){
  const x=haulerDriveSeats[i],t=1-Number(live[i]),dx=6*t,dy=21*t;
  g.drawImage(texture.grips[i],x-8+dx,330+dy,16,25);
  g.fillStyle='#1c1a17';g.fillRect(x-6,377.5,17,8.2);
  g.fillStyle=live[i]?'#f4d6a1':'#c3b6a0';deckText(g,haulerDriveLabels[i],x+2.5,384,6,g.fillStyle,'center',16);
 }
 g.restore();
}
function clearHaulerHolds(deck){
 const held=deck?.drive?.held;
 if(!held)return;
 for(const id of held)consoleHolds.delete(id);
 held.clear();
}
function updateHaulerDrive(deck,fit,box){
 if(fit.frame!=='hauler'){
  if(deck.drive&&!deck.drive.hidden){clearHaulerHolds(deck);deck.drive.hidden=true}
  return;
 }
 if(!deck.drive){
  const rail=document.createElement('div');rail.className='hauler-drive';rail.held=new Set();
  rail.setAttribute('role','group');rail.setAttribute('aria-label','Hauler propulsion quadrant');
  const specs=[['Reverse','KeyX','X'],['Afterburner','Tab','Tab'],['Engine cut','KeyZ','Z']];
  rail.levers=specs.map(([label,code,shortcut],index)=>{
   const key=document.createElement('button');key.type='button';key.className='hauler-lever';
   key.title=label+' ('+shortcut+')';key.setAttribute('aria-label',label);key.setAttribute('aria-keyshortcuts',shortcut);
   key.dataset.action=(code==='KeyZ'?'flightcmd:':'flighthold:')+code;
   key.style.left=(haulerDriveSeats[index+1]+3-549)/97*100+'%';
   if(code==='KeyZ')fitCockpitSwitch(key);
   rail.appendChild(key);return key;
  });
  deck.stage.appendChild(rail);deck.drive=rail;
 }
 const rail=deck.drive;
 if(rail.hidden)rail.hidden=false;
 const [left,top,width,height]=box;
 if(rail.boxWidth!==width||rail.boxHeight!==height){
  rail.boxWidth=width;rail.boxHeight=height;
  rail.style.left=left/7+'%';rail.style.top=top/394*100+'%';rail.style.width=width/7+'%';rail.style.height=height/394*100+'%';
  deck.throttle.style.left=(left+width*(haulerDriveSeats[0]+3-549)/97)/7+'%';
  deck.throttle.style.top=(top+height*.46)/394*100+'%';
  rail.style.setProperty('--lever-width',String(16.65/97*100)+'%');
  deck.stage.style.setProperty('--hauler-throttle-width',String(width*16.65/97/7)+'%');
  deck.stage.style.setProperty('--hauler-throttle-height',String(height*.88/394*100)+'%');
 }
 const disabled=mode!=='flight'||!!(flight.sequence||transit||warp||activeSphereFilm());
 const pressed=[pilotHeld('KeyX'),!!flight.boost,!!flight.engineKill];
 rail.levers.forEach((key,i)=>{
  if(key.disabled!==disabled)key.disabled=disabled;
  if(key.pressed!==pressed[i]){key.pressed=pressed[i];key.setAttribute('aria-pressed',String(key.pressed))}
 });
 if(disabled&&rail.held.size)clearHaulerHolds(deck);
}
