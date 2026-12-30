'use strict';

// Kez was to match this torn edge to the half held by the buyer.
// Map the two imprints to the same sheet so the nick, crease and wear turn too.
const kezTicket={type:'artifact',id:'kez-ticket',name:'Kez’s half-ticket'};
function carriesKezTicket(){return p.havenStone?.evidence==='ticket'}
function recordKezTicket(){
 if(carriesKezTicket())recordObservation(kezTicket.type,kezTicket.id,kezTicket.name,'Hearth · Landing apron',{},'New York');
}
function buildKezTicket(parts){
 return havenPaperMesh(parts,'paper/kez-ticket',true);
}
function havenPaperMesh({mesh,quad,grow},atlas,torn){
 const m=mesh(),roll=grow(617);
 m.surfaceAtlas=atlas;
 const rows=96,tear=Array.from({length:rows+1},(_,i)=>
  2.02+.058*Math.sin(.24*i)+.082*(roll()-.5)-.26*Math.max(0,1-Math.abs(i-34)/6));
 const xs=[-2.2,-2.09,-1.85,-1.4,-.8,-.3,-.095,-.035,0,.032,.085,.28,.79,1.25,1.6,1.82];
 function corner(i,j,side){
  const x=xs[j]??(torn?tear[i]:2.19-.028*(i%4===0)),y=1.29-2.58*i/rows;
  const fold=.093*Math.abs(x)+.016*Math.exp(-Math.abs(x)*36);
  const curl=.072*Math.pow(Math.max(0,-x-y-2.44),2)+.024*Math.sin(4*y)*Math.pow(Math.abs(x)/2.2,4);
  return [-x,y,(torn?fold+curl:.38*fold+.03*Math.sin(2*x-y))+.015*x*y+side*.009];
 }
 for(const side of [1,-1]){
  const from=m.p.length;
  for(let i=0;i<rows;i++)for(let j=0;j<xs.length;j++){
   const a=corner(i,j,side),b=corner(i+1,j,side),c=corner(i+1,j+1,side),d=corner(i,j+1,side);
   quad(m,a,d,c,b,'#e0cc98',0,[0,0,-side*5]);
  }
  mapSurfaceTriangles(m,from,m.p.length,(x,y)=>[.5-side*x/4.44,(side===1?.25:.75)-y/5.25]);
 }
 const edge=(i,j,k,l)=>quad(m,corner(i,j,1),corner(k,l,1),corner(k,l,-1),corner(i,j,-1),'#aa8558',0,[0,0,0]);
 for(const j of [0,xs.length])for(let i=0;i<rows;i++)edge(i,j,i+1,j);
 for(const i of [0,rows])for(let j=0;j<xs.length;j++)edge(i,j,i,j+1);
 return m;
}

// Draw only when a pilot opens the ticket. The front and reverse occupy
// separate halves of one power-of-two atlas with a border for filtering.
function kezTicketPaper(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
 const g=canvas.getContext('2d'),rand=seeded('Haven · ticket 617');
 const ink='#203b39',rust='#963e27';
 function type(text,x,y,font,color=ink){
  g.font=font;g.fillStyle=color;g.fillText(text,x,y);
 }
 function rule(x,y,w,h,color=ink){g.fillStyle=color;g.fillRect(x,y,w,h)}
 for(let side=0;side<2;side++){
  g.save();g.translate(0,1024*side);g.scale(1,1024/600);
  const paper=g.createRadialGradient(464,260,11,435,299,630);
  for(const [at,col] of [[0,'#f6e8c8'],[.72,'#e2cda5'],[.92,'#c59e6a'],[1,'#986b46']])paper.addColorStop(at,col);
  rule(0,0,1024,600,paper);
  if(!side){
   g.lineWidth=4;g.strokeStyle=ink;g.strokeRect(43,45,824,510);
   g.lineWidth=1.6;g.strokeRect(51,53,808,494);
   type('HAVEN',85,131,'bold 73px Georgia,serif');
   type('M E N D I N G   R O O M',89,168,'bold 21px sans-serif');
   type('No. 0617',555,139,'bold 54px monospace',rust);
   rule(51,191,808,4);rule(51,199,808,1);
   type('GARMENT',88,249,'bold 23px monospace');
   type('WORK ORDER',88,359,'bold 23px monospace');
   for(const y of [296,406])rule(88,y,731,2,'#89765b');
   g.save();g.translate(315,283);g.rotate(-.027);
   type('Lift coat',0,0,'italic 58px Georgia,serif','#1f4468');
   type('Left lining',0,112,'italic 58px Georgia,serif','#1f4468');g.restore();
   // Needle and thread printer's ornament.
   g.strokeStyle=rust;g.lineWidth=5;g.beginPath();g.moveTo(720,263);
   g.bezierCurveTo(864,148,832,313,756,251);g.stroke();
   g.beginPath();g.moveTo(700,229);g.lineTo(807,280);g.stroke();
   rule(51,445,808,102,ink);
   type('PRESENT BOTH HALVES',103,510,'bold 45px Georgia,serif','#ede1bd');
  }else{
   type('TRANSFER   /   0617',174,112,'bold 37px monospace');
   rule(170,131,778,3);rule(170,482,778,2);
   g.save();g.translate(553,309);g.rotate(-.081);
   g.strokeStyle=rust;g.lineWidth=9;g.strokeRect(-348,-134,696,268);
   g.lineWidth=3;g.strokeRect(-335,-121,670,242);
   type('HAVEN   •   LIFT 04',-284,-54,'bold 52px monospace',rust);
   rule(-293,-33,586,5,rust);
   type('31 APR',-245,83,'bold 121px monospace',rust);
   g.restore();
   type('RECEIVED AT APRON',191,538,'bold 37px monospace');
   // Two passes of the tally pencil.
   g.strokeStyle='#324451';g.lineWidth=6;g.beginPath();g.moveTo(750,526);
   g.bezierCurveTo(822,434,712,585,872,508);g.lineTo(831,553);g.lineTo(924,511);g.stroke();
  }
  // Broken ink, exposed fibres, and the worn line where Kez folded it.
  for(let i=0;i<12500;i++){
   const x=rand()*1024,y=rand()*600;
   g.globalAlpha=.04+.21*rand();
   rule(x,y,1+rand()*4,.4+rand()*1.4,i%5?'#f4ddba':'#684f34');
  }
  for(let i=0;i<1900;i++){
   g.globalAlpha=.13+.5*rand();
   rule(510+(rand()-.5)*rand()*21,rand()*600,1,1+6*rand(),'#f5e3bf');
  }
  g.restore();
 }
 return canvas;
}

function kezTicketNote(){
 if(p.quillProof==='receipt')return 'Rowan held the lift receipt up to the lamp. His thumbnail went straight to 31 April. April has thirty days. He folded the ticket along Kez’s crease before he gave it back.';
 if(p.lastCar?.matched)return 'Lift 04, 31 April. April has thirty days. The same mistake is on the waybill Tobin found. Kez got two more people down after the motor failed.';
 if(p.havenStone?.readStamp)return 'The tailor wrote “left lining”. On the back, Haven’s lift clerk stamped 31 April. April has thirty days. I’d like to put this beside the original waybill.';
 return 'Kez gave me the tailor’s half. The buyer was to match the tear. There’s ink showing through from the other side.';
}
function ticketViewer(mine=false){
 return modelViewerControls('Haven  ·  0617')+
  '<section class="hearth-dialogue"><span class="eyebrow">Rook’s notebook · Kez’s half-ticket</span>'+
  '<p id="ticket-note" aria-live="polite">'+esc(kezTicketNote())+'</p><div class="actions">'+
  button('Turn the ticket over','ticket:turn','act primary')+
  (mine&&p.lastCar?.matched?button('Compare the brake log','bell:compare','act'):'')+
  button('Put the ticket away','ticket:close','act')+'</div></section>';
}
function mountKezTicket(){
 recordKezTicket();AudioDeck.stopVoice();
 frameFieldObject(kezTicket,p.mission.ticketSide==='back'?Math.PI+.08:.08,1);
}
function readTicketStamp(){
 if(!carriesKezTicket()||counter.view?.key!==kezTicket.id||counter.view.turn)return;
 const facing=Math.cos(counter.heading)*Math.cos(counter.tilt);
 if(Math.abs(facing)<.82)return;
 const side=facing<0?'back':'front',m=p.mission;
 let changed=false;
 if(page==='station'&&m?.ticketSide&&m.ticketSide!==side){m.ticketSide=side;changed=true}
 if(side==='back'&&!p.havenStone.readStamp){
  p.havenStone.readStamp=true;
  const note=$('#ticket-note');
  if(note)note.textContent=kezTicketNote();
  if(page==='notebook'&&lastCarEvidence())updateLastCar();
  changed=true;
 }
 if(changed)save();
}
function ticketAction(action){
 if(!carriesKezTicket())return;
 const m=p.mission,inBook=page==='notebook'&&notebookChoice===JSON.stringify(['artifact',kezTicket.id]);
 const wick=page==='station'&&lastPortTab==='expedition'&&m?.wickVisit&&wickLines[m.quillLine]==='map';
 const mine=page==='station'&&lastPortTab==='bell'&&bellRoom()==='mine'&&bellLines('mine')[m.bellLine]==='stop';
 if(mine&&m.brakeSide)return;
 if(action==='turn'){
  if(!(inBook||((mine||wick)&&m.ticketSide))||counter.view?.key!==kezTicket.id)return;
  const back=counter.view.turn?!counter.view.turn.back:Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
  turnFieldObject(back,'Haven  ·  0617','ticket:turn','Turn the ticket over');
  counter.view.turn.back=back;
  if(!inBook){m.ticketSide=back?'back':'front';save()}
  return;
 }
 if(!mine&&!wick)return;
 if(action==='open'&&!m.ticketSide)m.ticketSide='front';
 else if(action==='close'&&m.ticketSide)delete m.ticketSide;
 else return;
 if(wick)showWickScene(true);else showBellRoom(true);
}

// The search starts with Tobin's first letter. Keep it with the evidence
// Rook actually took off the apron, even when the story moves on.
function lastCarEvidence(){
 if(!p?.quayBreakfast?.read||p.senetPanels!=='delivered'||p.slot!=='classic')return '';
 if(carriesKezTicket())return kezTicket.id;
 return p.havenStone?.evidence==='ladder'?'kez-stone':'';
}
const havenCarSlips=[
 {lift:'04',serial:'0617',date:'30 APR',summary:'Fitters',load:'Two apron fitters. Electric drive. One torn cuff caught in the car door.',
  ticket:'The clerk stamped a day that doesn’t exist.',ladder:'That sleeve caught on a door. Kez said it caught on my ladder.'},
 {lift:'04',serial:'0617',date:'31 APR',summary:'Two down',load:'Hand brake. Father and girl. Sleeve caught on bent rung boarding rescue shuttle.',matched:true},
 {lift:'09',serial:'0617',date:'31 APR',summary:'Infirmary',load:'Hand brake. Girl travelling alone. Met by her father at the infirmary.',
  ticket:'The date matches, but check the lift number.',ladder:'She travelled with her father. He was on the shuttle too.'}
];
function lastCarPost(){
 const id=lastCarEvidence(),file=p.lastCar;
 if(!id||p.mission||(file?.sent?(!file.reply||file.read):file?.later))return '';
 const title=file?.reply?'Private post · Tobin Hobbs':'Optional · Haven Seven';
 const line=file?.reply||(file?.matched?
  'You found the waybill for Lift 04. Kez’s sister and the lift crews both want his brake log. Who gets the original? — Tobin':
  'One of Mara’s students used to sort freight claims. She found three waybills in the salvage register under the same number. Help me pick out the last car Kez brought down. — Tobin');
 return '<article class="leftcard section"><span class="eyebrow">'+title+'</span><h3>The last car</h3><p>'+esc(line)+'</p>'+
   (file?.reply?lastCarReplyControls()+button('Keep with the waybill','lastcar:file','smallBtn'):
    button(file?.matched?'Return to the brake log':id===kezTicket.id?'Compare Kez’s ticket':'Compare the shuttle account','lastcar:open','smallBtn')+
    button('Leave in notebook','lastcar:later','smallBtn'))+'</article>';
}
function lastCarReplyControls(){
 const file=p.lastCar;
 if(!file?.reply||file.answered)return '';
 return '<p>The Hearth Evening Register has a notice under News.</p>'+
  button(file.sent==='family'?'Give the lift crews my account':'Write to Kez’s sister about the bench','lastcar:answer','smallBtn');
}
function lastCarStatement(){
 if(p.lastCar.sent==='crew')return 'I wrote to his sister. “He stood the whole way in. We’d saved a place for a man with a bad leg. Kez kept it free even after the others had gone to sleep.”';
 const detail=carriesKezTicket()?'I enclosed a rubbing of the lift stamp. I kept the tailor’s side out of it.':
  'I drew the bent rung and marked the spot where the girl saw her father catch his sleeve.';
 return 'I signed a statement for the crews. I saw the burn on his hand at Hearth. I only have his word for what happened in the lift. '+detail;
}
function lastCarRecord(){
 const file=p.lastCar;
 if(!file?.sent)return '';
 return (file.sent==='family'?'I sent Kez’s sister the sheet with his thumbprint. The lift crews got a scan.':
  'I gave the lift crews the original brake log. I wrote to Kez’s sister and enclosed a scan.')+
  (file.reply?' Tobin wrote back. “'+file.reply+'”':' Tobin will write when I put in somewhere else.')+
  (file.answered?' '+lastCarStatement():'');
}
const lastCarLog={type:'artifact',id:'haven-brake-log',name:'Haven brake log'};
function recordLastCar(){
 if(p.lastCar?.matched)recordObservation('artifact',lastCarLog.id,lastCarLog.name,'Tobin’s copy · Lift 04',{},'New York');
}
function lastCarContents(){
 const ticket=carriesKezTicket(),file=p.lastCar;
 const head='<span class="eyebrow">Tobin Hobbs · Salvage register</span><h3>The last car</h3>';
 if(file?.matched){
  if(notebookChoice!==JSON.stringify(['artifact',lastCarLog.id]))return head+
   '<p>I matched the last waybill. Tobin sent a copy of the brake log with it.</p>'+button('Read the brake log','lastcar:copy','smallBtn');
  const text='Under the flyleaf, in pencil. “Motor gone. Brought the last two down on the brake. Can somebody take the wheel? I can’t open my hand.” There’s a black thumbprint where Kez tried to sign.';
  return head+'<blockquote>'+esc(text)+'</blockquote>'+(file.sent?'<p>'+esc(lastCarRecord())+'</p>'+lastCarReplyControls():
   '<p>His sister asked for the last thing he wrote. The lift crews need the original to contest the finding that he left his post. I can give the other a scan. Who gets the paper? — Tobin</p>'+
   '<div class="actions">'+button('Send it to his sister','lastcar:family','smallBtn')+button('File it with the lift crews','lastcar:crew','smallBtn')+'</div>');
 }
 const prompt=ticket?'Find the waybill that matches the number, lift and date on both sides of Kez’s ticket.':
  'Kez found me because a little girl remembered the bent rung. Her father caught his sleeve there. Which car did they come down in?';
 const ready=!ticket||p.havenStone.readStamp;
 const wrong=file?.rejected||[];
 const slip=havenCarSlips[wrong.at(-1)];
 const feedback=(ticket?slip?.ticket:slip?.ladder)||'';
 return head+'<p>'+prompt+'</p>'+(ready?'':'<p>Turn the ticket over above to read the transfer stamp.</p>')+
  '<div class="waybill-copies">'+havenCarSlips.map((s,i)=>
   '<button type="button" data-action="lastcar:'+i+'"'+(!ready||wrong.includes(i)?' disabled':'')+'>'+
   '<b>'+s.serial+' · LIFT '+s.lift+' · '+s.date+'</b><span>'+s.load+'</span>'+
   (wrong.includes(i)?'<em>Ruled out</em>':'')+'</button>').join('')+'</div>'+
  '<p role="status">'+feedback+'</p>';
}
function updateLastCar(){
 const el=$('#last-car');
 if(el)el.innerHTML=lastCarContents();
}
function lastCarAction(key){
 const id=lastCarEvidence();if(!id)return;
 const book=JSON.stringify(['artifact',id]),copy=JSON.stringify(['artifact',lastCarLog.id]);
 const atDesk=mode==='station'&&lastPortTab==='concourse'&&!p.mission;
 const openCopy=()=>{
  recordLastCar();
  notebookChoice=copy;notebookGroup='artifact';
  if(page==='notebook')notebookPage();else openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
 };
 if(key==='answer'){
  const file=p.lastCar;
  if(!file?.reply||file.answered)return;
  if(atDesk?file.read:page!=='notebook'||notebookChoice!==copy)return;
  file.read=true;file.answered=true;
  log('The last car · '+lastCarStatement());save();
  if(atDesk)openCopy();else updateLastCar();
  $('#last-car')?.scrollIntoView?.({block:'end'});
  return;
 }
 if(atDesk){
  if(key==='file'&&p.lastCar?.reply){p.lastCar.read=true;save();stationPage('concourse');return}
  if(p.lastCar?.sent||p.lastCar?.later)return;
  if(key==='later'){
   (p.lastCar??={}).later=true;
   log('The last car · I tucked Tobin’s waybills beside '+(carriesKezTicket()?'Kez’s half-ticket.':'Kez Marr’s stone.'));
   save();stationPage('concourse');return;
  }
  if(key!=='open')return;
  if(p.lastCar?.matched)return openCopy();
  notebookGroup='artifact';notebookChoice=book;openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  return;
 }
 if(page!=='notebook')return;
 if(key==='copy'&&p.lastCar?.matched&&notebookChoice===book)return openCopy();
 if(key==='turn'&&p.lastCar?.matched&&notebookChoice===copy&&counter.view?.key===lastCarLog.id){
  const back=counter.view.turn?!counter.view.turn.back:Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
  turnFieldObject(back,'Haven  ·  Lift 04','lastcar:turn','Turn the log over');
  counter.view.turn.back=back;return;
 }
 if(p.lastCar?.sent||notebookChoice!==(p.lastCar?.matched?copy:book))return;
 if(!p.lastCar?.matched){
  const slip=havenCarSlips.find((_,i)=>String(i)===key);
  if(!slip||carriesKezTicket()&&!p.havenStone.readStamp)return;
  const file=p.lastCar??={};
  if(slip.matched){
   file.matched=true;recordLastCar();
   log('The last car · Kez brought a father and daughter down on the hand brake. His thumbprint is still on the log.');
   save();return openCopy();
  }else{
   const rejected=file.rejected??=[];
   if(rejected.includes(+key))return;
   rejected.push(+key);
  }
 }else{
  if(key!=='crew'&&key!=='family')return;
  Object.assign(p.lastCar,{sent:key,from:p.port,system:p.system});
  log('The last car · '+lastCarRecord());
 }
 save();updateLastCar();
 $('#last-car')?.scrollIntoView?.({block:'nearest'});
}
function deliverLastCar(port){
 const file=p.lastCar;
 if(!file?.sent||file.reply||file.system===p.system&&file.from===port)return;
 file.reply=file.sent==='family'?
  'His sister unfolded the sheet and held her thumb against his. “He used to do that on my school reports,” she said. The crews are looking for the two passengers to back up the scan.':
  'They struck “abandoned post” from the register this morning. His sister pinned the copy beside the kettle. I gave her your address. She wants to know who sat with him on the shuttle.';
 log('The last car · Tobin Hobbs · '+file.reply);
}

// An oil-marked flyleaf from the lift ledger. Render at reading resolution
// once per browser session. Both impressions turn with the folded sheet.
function havenLogPaper(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
 const g=canvas.getContext('2d'),rand=seeded('Last car · Lift 04');
 const ink='#193c43',rust='#863a2c';
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const type=(t,x,y,font,c=ink)=>{g.fillStyle=c;g.font=font;g.fillText(t,x,y)};
 for(const reverse of [false,true]){
  g.save();g.translate(0,reverse?1024:0);g.scale(1,1024/600);
  const paper=g.createLinearGradient(0,0,1024,36);
  for(const [x,col] of [[0,'#937150'],[.08,'#d6c4a1'],[.44,'#ede5cd'],[.5,'#cab996'],[.54,'#e2d7b3'],[.9,'#d7d0af'],[1,'#ae936a']])paper.addColorStop(x,col);
  rect(0,0,1024,600,paper);
  for(let i=0;i<11;i++){
   const x=reverse?49:975,y=39+52*i;
   g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fillStyle='#765a43';g.fill();
   g.beginPath();g.arc(x-2,y-2,8,0,Math.PI*2);g.fillStyle='#342f2a';g.fill();
  }
  if(reverse){
   type('HAVEN SEVEN',101,115,'bold 65px Georgia,serif');
   type('C A R   M O V E M E N T S',106,159,'bold 28px monospace');
   type('0617',723,122,'bold 76px monospace',rust);
   for(const y of [190,254,344,433,522])rect(93,y,855,y===190?6:2,ink);
   for(const x of [93,265,536,946])rect(x,190,2,334,ink);
   for(const [label,x] of [['CAR',121],['DATE',295],['LOAD',563]])type(label,x,237,'bold 35px monospace');
   for(const [n,slip] of havenCarSlips.entries()){
    const row=[slip.lift,slip.date,slip.summary];
    for(const [j,x] of [125,296,567].entries())type(row[j],x,318+n*89,'italic 52px Georgia,serif',slip.matched?rust:ink);
   }
  }else{
   type('LIFT 04',76,103,'bold 73px Georgia,serif');
   type('BRAKE LOG',644,96,'bold 48px monospace',rust);
   rect(75,126,853,5,ink);
   for(let y=216;y<529;y+=78)rect(69,y,857,2,'#64797a');
   rect(119,133,2,393,'#b66e50');
   g.save();g.translate(139,207);g.rotate(-.019);
   for(const [i,line] of ['Motor gone. Brought the last','two down on the brake.','Can somebody take the wheel?','I can’t open my hand.'].entries())
    type(line,rand()*12,i*78,'italic 51px Georgia,serif','#263947');
   g.restore();
   type('K. M',149,511,'italic 63px Georgia,serif','#2a3844');
   // Broken ridges, missing ink and a short drag at the edge of the mark.
   g.save();g.translate(809,460);g.rotate(.41);
   for(let i=1;i<=22;i++){
    const r=i*3.47;
    g.beginPath();
    for(let j=0;j<=127;j++){
     const t=j*Math.PI/63.5,a=r+1.6*Math.sin(4*t+.22*i)+rand();
     const x=a*Math.cos(t)+.085*r*Math.sin(2*t),y=1.26*a*Math.sin(t)+.003*x*x;
     if(j===0||rand()<.065)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.lineWidth=1.9+rand();g.strokeStyle='rgba(35,29,24,'+(.96-i*.023)+')';g.stroke();
   }
   for(let i=0;i<450;i++)rect((rand()-.5)*103,(rand()-.5)*100,rand()*3,rand()*43,'#312c2320');
   g.restore();
  }
  for(let i=0;i<14500;i++){
   g.globalAlpha=.03+.21*rand();
   rect(rand()*1024,rand()*600,rand()*4,rand()*2,i%3?'#fff7dc':'#4c3524');
  }
  g.restore();
 }
 return canvas;
}
