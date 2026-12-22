'use strict';

// The seals struck into the twelve tokens in the clerk's drawer must
// agree with the pay sheet in the courier's capsule, including lead zeroes.
const pumpWages=[
 ['047','Voss'],['156','Calder'],['038','Iyer'],['512','Merin'],
 ['091','Lemi'],['162','Alen'],['238','Sarto'],['722','Neves'],
 ['821','Oduya'],['054','Ida'],['611','Orin'],['189','Silva']
];
const wageStock='art/cobalt-register.webp',wageAtlas='paper/cobalt-register';
function pumpWageTexture(){
 if(Art.images.has(wageAtlas))return Art.images.get(wageAtlas);
 const stock=Art.image(wageStock);
 if(!stock)return null;
 const sheet=document.createElement('canvas');sheet.width=3072;sheet.height=1536;
 const g=sheet.getContext('2d'),rnd=seeded('Voss · outer pump');
 g.drawImage(stock,0,0,3072,1536);
 const ink='#2c2520',blue='#283940',oxide='#82341e';
 function print(text,x,y,font,color=ink){g.fillStyle=color;g.font=font;g.fillText(text,x,y)}
 function line(x,y,w,h,color='#655038a8'){g.fillStyle=color;g.fillRect(x,y,w,h)}
 g.globalCompositeOperation='multiply';
 print('COBALT CROSSING    /    WATERWORKS',106,122,'bold 30px monospace',blue);
 print('Outer pump',103,212,'bold 86px Georgia',ink);
 print('NIGHT WAGES',1090,145,'bold 43px monospace',oxide);
 print('Midnight to six',1090,198,'34px Georgia',blue);
 line(100,244,1330,5,blue);
 for(const [x,label] of [[120,'TOKEN'],[340,'FITTER'],[770,'HRS'],[927,'RECEIVED BY']])
  print(label,x,301,'bold 32px monospace',blue);
 for(const x of [304,720,881])line(x,252,2,1098);
 for(const [i,[serial,name]] of pumpWages.entries()){
  const y=336+i*84;
  if(i%2===0)line(101,y,1329,84,'#87683915');
  line(100,y,1330,1.7);
  print(serial,131,y+60,'bold 49px monospace');
  print(name,342,y+60,'bold 47px Georgia');
  print('6',791,y+60,'44px monospace');
  // The same writer closes each name with an unusual loop that crosses
  // the baseline twice. Pressure, slant and position vary between rows.
  g.save();g.translate(955+19*rnd(),y+16+4*rnd());g.rotate(-.038*rnd());
  nightShiftHand(g,name,0,2,2.82+.24*rnd(),rnd);
  const lead=22*name.length,loop=206+16*rnd(),rise=32+24*rnd();
  g.translate(8*rnd(),3*rnd());g.lineWidth=2.4+1.3*rnd();g.strokeStyle='#2a2724ec';
  g.beginPath();g.moveTo(lead-10,35+rnd()*9);
  g.bezierCurveTo(loop+97,52,loop+55,-rise,loop,25);
  g.bezierCurveTo(loop-44,85+rnd()*9,loop-6,47,311,35);
  g.lineTo(319+46*rnd(),18+15*rnd());g.stroke();g.restore();
 }
 line(100,1344,1330,4,blue);
 print('12 FITTERS     /     72 HOURS',124,1424,'bold 39px monospace',blue);
 g.save();g.translate(1115,1415);g.rotate(-.11);g.strokeStyle=oxide;g.lineWidth=5;
 g.strokeRect(-164,-52,344,98);g.strokeRect(-157,-45,330,84);
 print('DISBURSED',-133,14,'bold 50px monospace',oxide);g.restore();
 g.globalCompositeOperation='source-over';
 // Contact shadow of the raised clip at the top fold.
 const shadow=g.createLinearGradient(0,46,0,113);
 shadow.addColorStop(0,'#1e130bec');shadow.addColorStop(1,'#26190500');
 g.fillStyle=shadow;g.fillRect(566,4,414,109);
 Art.images.set(wageAtlas,sheet);
 return sheet;
}

function buildPumpWages(part,{mesh,quad,box,tube}){
 const m=mesh();
 // The two horizontal creases are measured from the stationery plate.
 const z=(x,y)=>-.013-.007*Math.sin(x*7+y*6)-.04*Math.exp(-49*Math.abs(y-.292))-
  .033*Math.exp(-50*Math.abs(y+.317))-.055*Math.max(0,Math.abs(x)+Math.abs(y)-1.18)**2;
 if(part==='clip'){
  box(m,[0,.912,-.064],[.513,.096,.067],'#594333');
  box(m,[0,.879,-.096],[.54,.026,.018],'#c0925d');
  tube(m,[-.24,.948,-.105],[.24,.948,-.105],.035,.035,'#aa7c4f',22);
  for(const side of [-1,1]){
   for(const x of [.124,.146,.168,.19,.212])
    tube(m,[x*side,.948,-.105],[(x+.012)*side,.948,-.105],.039,.039,'#e1ba81',16);
   tube(m,[.222*side,.91,-.09],[.222*side,.91,-.112],.015,.014,'#dec499',8);
  }
  return m;
 }
 m.uv=[];m.surfaceAtlas=wageAtlas;
 function face(a,b,c,d){
  // Vertices carry the same texture coordinate on both sides of the fold.
  for(const point of [a,b,c,a,c,d])m.uv.push(...point.slice(3));
  quad(m,...[a,b,c,d].map(p=>p.slice(0,3)),'#deb987');
 }
 if(part==='pad'){
  face([-1.17,1.06,.04,.502,.002],[1.17,1.06,.04,.998,.002],
       [1.17,-1.06,.04,.998,.998],[-1.17,-1.06,.04,.502,.998]);
 }else if(part==='sheet'){
  const rows=[0,.01,.08,.17,.27,.331,.341,.351,.366,.45,.55,.63,.656,.663,.67,.682,.76,.9,.97,1];
  const at=(i,j)=>{
   const u=i/18,v=rows[j],x=(u-.5)*1.76,y=(.5-v)*1.84;
   return [x+(i%18?0:.004*Math.sin(82*v)),y+.002*Math.cos(21*u),z(x,y),.004+.492*u,.008+.984*v];
  };
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<18;i++)
   face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1));
 }else throw Error('Unknown pay sheet part '+part);
 return m;
}

let wageView=null;
const wageDetails=[
 ['Full sheet','Twelve fitters, six hours each. Voss says he handed his brass back fourteen years ago.'],
 ['Token 047','First row. Six hours charged to Voss. He wasn’t there to collect them.'],
 ['Signatures','Look at the loop after each name. Twelve names, one hand.']
];
function wageInspection(){
 if(!arrestDeskReady()||!p.mission.arrest?.brass||!p.mission.arrest.paySheet||mode!=='station'||lastPortTab!=='dispatch'||wageView)return;
 const desk=document.createElement('dialog');
 desk.id='wage-desk';desk.setAttribute('aria-label','Original pay sheet');
 desk.innerHTML='<div class="wage-paper"></div><section><span class="eyebrow">Exhibit · '+esc(arrestJob().seal)+'</span>'+
  '<h2>Night wages</h2><p aria-live="polite"></p><nav>'+wageDetails.map(([label],i)=>'<button class="smallBtn" data-lens="'+i+'">'+label+'</button>').join('')+
  '</nav><button type="button" class="act primary">Back to Dispatch</button></section>';
 ui.append(desk);
 const v=wageView={desk,index:0,pose:[0,0,1],age:1};
 const close=()=>{desk.close();desk.remove();wageView=null};
 desk.oncancel=e=>{e.preventDefault();close()};
 desk.onkeydown=e=>{e.stopPropagation();if(e.code==='Escape'){e.preventDefault();close()}};
 desk.querySelector('.primary').onclick=close;
 const controls=[...desk.querySelectorAll('[data-lens]')];
 const choose=i=>{
  v.index=i;v.from=v.pose;v.age=0;
  desk.querySelector('p').textContent=wageDetails[i][1];
  controls.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 };
 controls.forEach((b,i)=>b.onclick=()=>choose(i));choose(0);
 desk.showModal();attachModelCanvas(desk.querySelector('.wage-paper'));
 if(modelRenderer.cache.size>8)modelRenderer.clearMeshes();
}
function drawWageInspection(dt){
 const v=wageView;
 if(!v.desk.isConnected||!v.desk.open){wageView=null;return}
 if(!pumpWageTexture())return;
 const r=modelRenderer,aspect=r.canvas.clientWidth/Math.max(1,r.canvas.clientHeight);
 const to=[[0,0,Math.max(1.12,1.24/aspect)],[-.4,.457,Math.max(.242,.5/aspect)],[.43,.26,Math.max(.305,.386/aspect)]][v.index];
 const t=smoothStep(clamp(v.age+=dt/.53,0,1)),[x,y,h]=v.pose=V.mix(v.from,to,t);
 const cam=lookAt([x+.19*h,y-.47*h,-4.24*h],[x,y,0],.46);
 cam.closeupDetail=true;
 r.begin(cam,null,'#122329',prefs.quality);
 for(const part of ['pad','sheet','clip'])r.mesh('Cobalt wages '+part,()=>Landmarks.pumpWages(part),[0,0,0],1,null,part==='clip'?0:30);
 r.finish(true);
}
