'use strict';

// Kez was to match this torn edge to the half held by the buyer.
// Map the two imprints to the same sheet so the nick, crease and wear turn too.
const kezTicket={type:'artifact',id:'kez-ticket',name:'Kez’s half-ticket'};
function carriesKezTicket(){return p.havenStone?.evidence==='ticket'}
function recordKezTicket(){
 if(carriesKezTicket())recordObservation(kezTicket.type,kezTicket.id,kezTicket.name,'Hearth · Landing apron',{},'New York');
}
function buildKezTicket({mesh,quad,grow}){
 const m=mesh(),roll=grow(617);
 m.surfaceAtlas='paper/kez-ticket';
 const rows=96,tear=Array.from({length:rows+1},(_,i)=>
  2.02+.058*Math.sin(.24*i)+.082*(roll()-.5)-.26*Math.max(0,1-Math.abs(i-34)/6));
 const xs=[-2.2,-2.09,-1.85,-1.4,-.8,-.3,-.095,-.035,0,.032,.085,.28,.79,1.25,1.6,1.82];
 function corner(i,j,side){
  const x=xs[j]??tear[i],y=1.29-2.58*i/rows;
  const fold=.093*Math.abs(x)+.016*Math.exp(-Math.abs(x)*36);
  const curl=.072*Math.pow(Math.max(0,-x-y-2.44),2)+.024*Math.sin(4*y)*Math.pow(Math.abs(x)/2.2,4);
  return [-x,y,fold+curl+.015*x*y+side*.009];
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
 if(p.quillProof==='receipt')return 'Rowan held the lift receipt up to the lamp. His thumbnail went straight to 31 April. He folded the ticket along Kez’s crease before he gave it back.';
 if(p.havenStone?.readStamp)return 'The tailor wrote “left lining”. On the back, Haven’s lift clerk stamped 31 April. April has thirty days. I’d like to put this beside the original waybill.';
 return 'Kez gave me the tailor’s half. The buyer was to match the tear. There’s ink showing through from the other side.';
}
function ticketViewer(){
 return modelViewerControls('Haven  ·  0617')+
  '<section class="hearth-dialogue"><span class="eyebrow">Rook’s notebook · Kez’s half-ticket</span>'+
  '<p id="ticket-note" aria-live="polite">'+esc(kezTicketNote())+'</p><div class="actions">'+
  button('Turn the ticket over','ticket:turn','act primary')+button('Put the ticket away','ticket:close','act')+'</div></section>';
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
  changed=true;
 }
 if(changed)save();
}
function ticketAction(action){
 if(!carriesKezTicket())return;
 const m=p.mission,inBook=page==='notebook'&&notebookChoice===JSON.stringify(['artifact',kezTicket.id]);
 const wick=page==='station'&&lastPortTab==='expedition'&&m?.wickVisit&&wickLines[m.quillLine]==='map';
 const mine=page==='station'&&lastPortTab==='bell'&&bellRoom()==='mine'&&bellLines('mine')[m.bellLine]==='stop';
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
