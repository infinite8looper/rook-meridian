'use strict';

// The two red rockers are recessed together on the port side. The large
// starboard dial is the commanded thrust, separate from both emergency releases.
const courierRepairSockets=[48.5,62.2];
function courierRepairBox(compact,width,height){
 if(!compact)return [38,310,36,34];
 if(compact==='landscape')return courierSillBox(width,height,false);
 const w=122*700/width,h=48*394/height;
 return [350-148*700/width,234-h,w,h];
}
function paintCourierRepairs(g,im,compact,width,height){
 const [x,y,w,h]=courierRepairBox(compact,width,height);
 g.save();g.scale(1/700,1/394);
 if(!compact||compact==='landscape'){
  const a=-2.22+4.44*flight.throttle;
  g.save();g.translate(634,322);g.rotate(a);
  g.strokeStyle='#e7c88c';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-4);g.lineTo(0,-9);g.stroke();g.restore();
 }
 g.translate(x,y);g.scale(w/36,h/34);g.translate(-38,-310);
 const iw=im.width/700,ih=im.height/394;
 if(compact)paintCourierTray(g,im,38,310,36,34);
 for(let n=0;n<2;n++){
  const cx=courierRepairSockets[n],hull=n===1,stock=p[hull?'bots':'bats']||0;
  const until=flight.repairSwitchUntil?.[n],pressed=until>simTime;
  g.save();
  if(compact){
   g.translate(cx,0);g.scale((h*height/394/34)/(w*width/700/36),1);g.translate(-cx,0);
   g.save();g.beginPath();g.moveTo(cx-1.8,313.8);g.lineTo(cx+9.1,313.7);
   g.lineTo(cx+4.1,343.6);g.lineTo(cx-7,343.6);g.closePath();g.clip();
   g.drawImage(im,(cx-7)*iw,313*ih,17*iw,31*ih,cx-7,313,17,31);g.restore();
  }
  if(pressed){
   g.fillStyle='#28241f';g.fillRect(cx-4.5,320,9,13);
   g.drawImage(im,(cx-4.5)*iw,319*ih,9*iw,14*ih,cx-4.5,322,9,12);
  }
  // Engraved shield and wrench distinguish the releases at either size.
  g.strokeStyle='#d6c39d';g.lineWidth=.8;g.beginPath();
  if(hull){g.moveTo(cx-2.7,316.1);g.lineTo(cx+.6,312.8);g.moveTo(cx+.3,310.7);g.lineTo(cx+.5,313.2);g.lineTo(cx+3,313.5)}
  else{g.moveTo(cx-2.7,311);g.lineTo(cx+2.7,311);g.lineTo(cx+2.3,314);g.lineTo(cx,316.2);g.lineTo(cx-2.3,314);g.closePath()}
  g.stroke();g.fillStyle='#29251f';
  const bank=compact==='landscape',span=bank?26:12.6;
  g.fillRect(cx-span/2,337.2,span,6.5);
  const label=bank?(hull?'HULL ':'SHLD '):(hull?'H':'S');
  deckText(g,label+stock,cx,342.6,bank?6:5,pressed?'#adffbf':stock?'#ffdcaa':'#af9580','center',span-.6);g.restore();
 }
 g.restore();
}
function updateCourierRepairs(deck,fit,compact,width,height){
 if(fit.frame!=='courier'){
  if(deck.repairs)deck.repairs.hidden=true;
  return;
 }
 if(!deck.repairs){
  const rail=document.createElement('div');rail.className='courier-repairs';
  rail.setAttribute('role','group');rail.setAttribute('aria-label','Emergency repair supplies');
  rail.keys=courierRepairSockets.map((cx,n)=>{
   const key=document.createElement('button');key.type='button';key.dataset.action=n?'flightcmd:KeyG':'flightcmd:KeyF';
   key.style.left=(cx-38)/36*100+'%';key.setAttribute('aria-keyshortcuts',pilotKey(n?'KeyG':'KeyF'));fitCockpitSwitch(key);rail.appendChild(key);return key;
  });
  deck.stage.appendChild(rail);deck.repairs=rail;
 }
 const rail=deck.repairs;rail.hidden=false;
 if(rail.viewWidth!==width||rail.viewHeight!==height||rail.compact!==compact){
  Object.assign(rail,{viewWidth:width,viewHeight:height,compact});
  const [x,y,w,h]=courierRepairBox(compact,width,height);
  Object.assign(rail.style,{left:x/7+'%',top:y/394*100+'%',width:w/7+'%',height:h/394*100+'%'});
 }
 for(let n=0;n<2;n++){
  const key=rail.keys[n],hull=n===1,{count,needed,stock}=repairDischarge(hull),aboard=p[stock]||0;
  const locked=mode!=='flight'||!!(flight.sequence||transit||warp||activeSphereFilm())||!count;
  if(key.stock===aboard&&key.count===count&&key.needed===needed&&key.disabled===locked)continue;
  Object.assign(key,{stock:aboard,count,needed,disabled:locked});
  const label=(hull?'Hull nanobots':'Shield batteries')+' ('+pilotKey(hull?'KeyG':'KeyF')+')';
  key.title=label+' · '+aboard+' aboard · '+(count?'deploy '+count:needed?'empty':hull?'hull full':'shield full');
  key.setAttribute('aria-label',key.title);
 }
}
