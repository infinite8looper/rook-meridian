'use strict';

// The carbon stays in Rook's book. Only the returned copy carries the
// sample the clerk used to establish ownership.
const shoeDrawingId='haven-shoes';
function shoeEdition(){
 const a=p?.eyelet;
 if(a?.choice==='pocket')return 'pocket';
 if(a?.choice!=='send'&&a?.choice!=='fare')return null;
 return a.answer==='home'||a.answer==='queue'?a.answer:'sent';
}
function fileShoeDrawing(){
 if(shoeEdition())recordObservation('artifact',shoeDrawingId,'The third eyelet','Copper Reach · Canteen',{},'California');
}
const shoeVerso={
 pocket:['The captain gave me his pencil.','If I find him, I’ll ask about','the lace before I show him this.'],
 sent:['I’ve got the top sheet. You keep','the carbon. If she makes me wait,','I’m sending you the bill for lunch.','— Strider'],
 queue:['My brother stood in line all morning.','His little girl drew the umbrella.','I’ll leave the notice up another week.'],
 home:['He stood on one leg to tie each','shoe. Said he’d done enough','sitting on that boat.']
};
function shoeDrawingNote(){
 const edition=shoeEdition();
 return eyeletNote()+(p.eyelet.verso===edition?' On the back, “'+shoeVerso[edition].join(' ')+'”':' There’s writing on the back.');
}
function viewingShoeDrawing(){
 return mode==='menu'&&page==='notebook'&&shoeEdition()&&notebookChoice===JSON.stringify(['artifact',shoeDrawingId])&&counter.view?.key===shoeDrawingId+'-'+shoeEdition();
}
function turnShoeDrawing(){
 if(!viewingShoeDrawing())return;
 const back=counter.view.turn?!counter.view.turn.back:Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
 turnFieldObject(back,'Haven · Lost property','eyelet:turn','Turn the drawing over');
 counter.view.turn.back=back;
}
function readShoeDrawing(){
 if(!viewingShoeDrawing()||p.eyelet.verso===shoeEdition()||counter.view.turn||Math.cos(counter.heading)*Math.cos(counter.tilt)>-.82)return;
 p.eyelet.verso=shoeEdition();
 const note=ui.querySelector('#shoe-note');
 if(note)note.textContent=shoeDrawingNote();
 save();
}

// Same printer coordinates and UVs as the ticket. The right shoe starts
// at 580,180. Its third eyelet is 69,15.6 in the drawing at 2.7x scale.
const shoePunch={x:766,y:222,r:11};
function buildShoeDrawing(parts,edition){
 const claimed=edition==='home',punch=claimed?shoePunch:{x:66,y:59,r:12};
 const xs=[48,94,140,192,240,294,350,410,465,499,508,512,516,525,574,626,687,734,797,838,889,918,951,975];
 const model=punchedPaper(parts,'paper/shoes-'+edition,punch,xs.filter(x=>x<punch.x-punch.r),xs.filter(x=>x>punch.x+punch.r));
 if(!claimed)return model;
 // Both legs cross the stock inside the opening. Wind two strands about
 // the centreline and bend the ends away from the rear of the paper.
 const {tube}=parts;
 const origin=paperPoint([punch.x,punch.y],0);
 const point=(x,y,z)=>V.add(origin,[x/232,y/232,z/232]);
 const path=[point(45,-34,-16),point(29,-31,-14),point(10,-17,-14),point(5,-4,-10),point(5,0,10)];
 for(let i=0;i<=36;i++){
  const t=i*Math.PI/36;
  path.push(point(5*Math.cos(t)+23*Math.sin(2*t)*Math.sin(t),5+52*Math.sin(t),14+9*Math.sin(t)));
 }
 path.push(point(-5,0,10),point(-5,-4,-10),point(-12,-16,-13),point(-21,-29,-12),point(-35,-34,-11));
 let phase=0,side=[0,0,1],last;
 for(let i=0;i<path.length;i++){
  const axis=V.unit(V.sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));
  const across=V.unit(V.cross(axis,side));side=V.cross(across,axis);
  if(i)phase+=dist(path[i-1],path[i])*84;
  const twist=V.add(V.mul(side,.006*Math.sin(phase)),V.mul(across,.006*Math.cos(phase)));
  const ends=[V.add(path[i],twist),V.sub(path[i],twist)];
  if(last)for(let j=0;j<2;j++)tube(model,last[j],ends[j],.009,.009,j?'#367c4f':'#173e2d',8);
  last=ends;
 }
 return model;
}

function shoeDrawingPaper(edition){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
 const g=sheet.getContext('2d'),rand=seeded('Copper Reach · duplicate 037');
 const ink='#203544',graphite='#344252',red='#983f29',blue='#285484',claimed=edition==='home';
 const text=(str,x,y,font,color=ink,max=900)=>{
  g.font=font;g.fillStyle=color;g.fillText(str,x,y,max);
 };
 function pencil(d,w,color=graphite,dashed=false){
  const path=new Path2D(d);g.strokeStyle=color;g.setLineDash(dashed?[2.2,1.5]:[]);
  for(let i=0;i<4;i++){
   g.save();g.translate(rand()-.5,rand()-.5);g.lineWidth=w*(.65+.43*rand());
   g.globalAlpha=i===0?.77:.34;g.stroke(path);g.restore();
  }
  g.setLineDash([]);
 }
 function shoe(x,right){
  g.save();g.translate(x,180);g.scale(2.7,2.7);
  for(const [d,w,dashed] of eyeletInk)pencil(d,w,graphite,dashed);
  for(let i=0;i<4;i++){
   g.save();g.translate(53+8*i,23-i*3.7);
   pencil('M-2.4 0A2.4 2.4 0 1 1 2.4 0A2.4 2.4 0 1 1 -2.4 0M0 0l-5 -7',.89);g.restore();
  }
  if(right)pencil('M80 13C82 2 60 4 60 16C59 27 79 26 80 12Q79 4 70 6M75 24L91 52H119',1.65,red);
  g.restore();
 }
 function stamp(){
  g.save();g.translate(739,451);g.rotate(-.071);
  const tint=claimed?'#206044':edition==='pocket'?red:blue;
  g.strokeStyle=tint;g.lineWidth=4;g.strokeRect(-11,-35,226,49);
  text(({pocket:'HOLD',home:'RETURNED',sent:'FILED',queue:'ON DISPLAY'})[edition],6,2,'bold 34px monospace',tint,189);
  g.restore();
 }
 g.scale(2,2);g.lineCap='round';g.lineJoin='round';
 for(const back of [false,true]){
  g.save();if(back)g.translate(0,512);
  const stock=g.createRadialGradient(403,214,20,508,247,578);
  for(const [k,c] of [[0,'#f5eed8'],[.79,'#e1d7bf'],[.94,'#d1be99'],[1,'#a38461']])stock.addColorStop(k,c);
  g.fillStyle=stock;g.fillRect(0,0,1024,512);
  g.fillStyle='#3854654a';
  for(let y=132;y<465;y+=56)g.fillRect(62,y,886,1.3);
  g.fillStyle='#914c3445';g.fillRect(116,36,2,440);
  if(!back){
   text('HEARTH    /    LOST PROPERTY',133,75,'bold 39px monospace',ink,612);
   text('Nº  037',786,74,'bold 32px monospace',red);
   text('HAVEN LAUNCH     •     PAIR OF SHOES',133,121,'bold 25px monospace',blue);
   shoe(75,false);shoe(580,true);
   text('Left',207,365,'italic 33px Georgia, serif');
   text('Right',708,365,'italic 33px Georgia, serif');
   text('Right shoe, third hole up.',128,453,'italic 40px Georgia, serif',red,562);
   stamp();
  }else{
   text(edition==='pocket'?'E. ROOK    /    PRIVATE':edition==='sent'?'STRIDER    /    CARBON':'HEARTH    /    ENQUIRIES',138,89,'bold 34px monospace',blue);
   const lines=shoeVerso[edition];
   const pen='italic 43px Georgia, serif';
   for(let i=0;i<lines.length;i++){
    g.save();g.translate((claimed?337:135)+rand()*9,181+i*56);g.rotate(-.009+rand()*.012);
    text(lines[i],0,0,pen,ink,claimed?599:807);g.restore();
   }
   if(edition==='queue'){
    g.save();g.translate(740,320);g.rotate(.23);g.scale(4,4);
    pencil('M13 -3V21q0 7 5 2M0 11Q10 -10 26 11Q22 7 17 11Q13 7 9 11Q4 7 0 11Z',1.4,blue);
    for(let i=4;i<23;i++)pencil('M'+i+' 10l1 -'+(9-Math.abs(i-13)*.62),.6,blue);
    g.restore();
   }
  }
  for(let i=0;i<44000;i++){
   g.fillStyle=rand()<.5?'#34281719':'#ffffff38';
   g.fillRect(rand()*1024,rand()*512,.4+rand()*2,rand()*1.6);
  }
  for(const [x,w,c] of [[503,9,'#60462318'],[512,2,'#5b462e51'],[514,5,'#ffffff74']]){
   g.fillStyle=c;g.fillRect(x,0,w,512);
  }
  g.restore();
 }
 return sheet;
}
