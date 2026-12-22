'use strict';
// Stable ids count from the start of the radio script, even when Ward has
// already delivered some or all of it before touchdown.
const homewardShots=['signal','signal','divert','divert','balance','medical','medical','medical',
 'clearance','ore','isar','statement'].map(name=>'foundry-'+name);
function homewardCue(ci=cinema){
 if(!p?.homewardDebrief||!ci||ci.chapter!==ClassicStory[0])return null;
 const id=ci.frames[ci.index]?.homeward;
 return Number.isInteger(id)?{id,age:ci.age,elapsed:ci.shotAge}:null;
}
// Older pilots may still be flying the original short patrol. Match
// the surface of their actual destination through landing and Continue.
function homewardPlanet(){
 return world.find(body=>body.kind==='planet'&&body.name==='Pittsburgh')||
   {name:'Pittsburgh',texture:'desert',r:1500};
}
function primeHomeward(heard){
 if(heard<8)Art.cache('art/foundry-receiver.webp');
 for(const path of ['art/foundry-printer.webp','art/sky-liberty.webp','art/fx-detonation.webp'])Art.cache(path);
 for(const body of [homewardPlanet(),{name:'Manhattan',texture:'terran'}]){
  const path=planetSurfacePath(body,'New York'),[detail,,weather]=orbitalMaterials[path];
  for(const item of [path,detail,weather])Art.cache(item);
 }
}
// Dispatch transients as the playhead crosses a tooth or a tap. Scheduling
// an entire recording up front would leak it across Skip and Next.
const foundryMarks=[180,420,660],feedHz=18;
function homewardFoley(ci,dt){
 const id=ci.frames[ci.index].homeward;
 const crosses=(t,at)=>t<at&&t+dt>=at;
 if(id<2){
  if(foundryMarks.some(x=>crosses(ci.shotAge,x*3.5/888)))sound('foundryTap');
 }else if(id===4||id===11){
  const tooth=t=>clamp(Math.floor((t-.08)*feedHz)+1,0,18);
  if(tooth(ci.age)!==tooth(ci.age+dt))sound('foundryFeed');
 }else if(id===10&&crosses(ci.age,2.15))sound('foundryImpact');
}
function renderHomeward(cue){
 if(cue.id===10)return renderHomewardIsar(cue);
 if([2,3,8,9].includes(cue.id))return renderHomewardConvoy(cue);
 FoundryDesk.render(cue);
}

const FoundryDesk=(()=>{
 // 920 x 518 survey grid. The vanishing point of the paper guides gives
 // the slope of the platen. Coordinates below are world units of 100 ticks.
 const F=1150,eye=[0,0,0],axes=V.basis();
 function ray(u,v,slope=0,lift=0){
  const z=(F-lift)/(1+(v-259)*slope/F);
  return [(u-460)*z/(100*F),(259-v)*z/(100*F),z/100];
 }
 const panel=(u,v,h=0)=>ray(u,v,.067,h-(u-460)*.09);
 const feed=(u,v,h=0)=>ray(u,v,.61,h);
 function uv([x,y,z]){return [clamp((460+F*x/z)/920,0,1),clamp((259-F*y/z)/518,0,1)]}
 function surface(texture){
  const m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:texture};
  function face(a,b,c){
   const normal=V.unit(V.cross(V.sub(b[0],a[0]),V.sub(c[0],a[0])));
   if(normal[2]>0)return face(a,c,b);
   for(const [q,t] of [a,b,c]){
    m.p.push(...q);m.n.push(...normal);m.c.push(.15,.12,.08);m.e.push(0);
    m.uv.push(...(texture?t||uv(q):[-1,-1]));
   }
  }
  function grid(nx,ny,fn){
   const rows=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>fn(i/nx,j/ny)));
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
    face(a,b,c);face(a,c,d);
   }
  }
  // Turn each profile round its own centre line. UVs stay fixed to the metal.
  function turn(x,y,profile){
   grid(48,profile.length-1,(f,t)=>{
    const [r,h]=profile[Math.round(t*(profile.length-1))],a=f*Math.PI*2;
    return [panel(x+r*Math.cos(a),y+r*Math.sin(a),h)];
   });
  }
  return {m,grid,turn};
 }
 function machine(isPaper){
  const {m,grid,turn}=surface('art/foundry-'+(isPaper?'printer':'receiver')+'.webp');
  if(isPaper){
   // Deep side rails above the stock, then three curved rubber rollers.
   grid(26,20,(u,v)=>[feed(u*920,v*518,-4)]);
   for(const [l,r] of [[0,1],[694,684]])grid(5,12,(x,y)=>{
    const edge=241-86*y;
    return [feed(l?l+(r-l)*y+(920-l-(r-l)*y)*x:edge*x,62+316*y,9+9*Math.sin(Math.PI*x))];
   });
   for(const [l,r] of [[145,266],[301,510],[553,678]])grid(5,16,(x,y)=>{
    const a=(y-.5)*Math.PI*.96;
    return [feed(l+(r-l)*x,413+40*Math.sin(a)+7*x*(r-l)/530+(l-145)*.014,5+32*Math.cos(a))];
   });
  }else{
   grid(24,18,(u,v)=>{
    const x=u*920,y=v*518;
    return [panel(x,y,-6-Math.max(0,101+.044*x-y)*1.49-Math.max(0,82-x)*1.3)];
   });
   // Raised instrument fascia and inset ceramic meter.
   grid(17,9,(x,y)=>[panel(85+807*x,110+340*y+29*x*(1-y),0)]);
   grid(8,6,(x,y)=>[panel(653+221*x,154+120*y,7)]);
   turn(790,396,[[48,0],[43,10],[40,21],[36,30],[31,32],[.02,33]]);
   turn(727,309,[[31,0],[27,8],[23,12],[19,10],[12,17],[.02,19]]);
   turn(820,322,[[36,0],[29,6],[22,8],[16,13],[.02,15]]);
   grid(5,8,(x,y)=>[panel(814+31*y+x*19,315-36*y+13*x,17+49*y)]);
   turn(852,286,[[13,61],[10,70],[6,73],[.02,75]]);
  }
  return m;
 }
 // The glass has a shallow compound curve. Sweep marks and lettering share
 // its local coordinates so the phosphor stays registered during the dolly.
 const glass=(u,v)=>panel(115+502*u,169+246*v+5*u,5+13*16*u*(1-u)*v*(1-v));
 function screen(page){
  const {m,grid}=surface('paper/foundry/'+page);
  grid(26,14,(x,y)=>[glass(x,y),[x,y]]);
  return m;
 }
 const left=feed(241,63,2),right=feed(693,69,2),bottom=feed(154,373,2);
 const advance=V.sub(bottom,left);
 function paper(page){
  const {m,grid}=surface('paper/foundry/'+page);
  grid(5,24,(x,y)=>[V.add(V.mix(left,right,x),V.mul(advance,y)),[x,y]]);
  return m;
 }
 function needle(){
  const {m,grid}=surface();
  grid(1,1,(x,y)=>[[(x-.5)*(.031-.016*y),.046+.634*y,0]]);
  return m;
 }
 function print(page){
  const receipt=page.startsWith('paid-')||page==='statement';
  const plate=Art.image('art/foundry-'+(receipt?'printer':'receiver')+'.webp');
  if(!plate)return null;
  const sheet=document.createElement('canvas'),g=sheet.getContext('2d');
  sheet.width=1024;sheet.height=receipt?768:502;
  if(receipt){
   g.drawImage(plate,465,193,710,472,0,0,1024,768);
   for(let j=0;j<15;j++)for(const x of [24,1000]){
    g.beginPath();g.fillStyle='#24160e';g.arc(x,j*52+19,8,0,2*Math.PI);g.fill();
   }
   const paid=page.startsWith('paid-');
   g.fillStyle='#392f29';g.textAlign='center';g.globalCompositeOperation='multiply';
   const type=(s,y,size)=>{
    g.font='bold '+size+'px monospace';g.fillText(s,512,y,885);
   };
   type(paid?'FOUNDRY  /  PATROL':'ISAR  /  STATEMENT',120,54);
   g.fillRect(88,148,848,4);
   type('ELIAS ROOK',241,61);
   type(paid?'+'+num(Number(page.slice(5)))+' CR':'“First day on the job.”',365,paid?93:62);
   g.fillRect(88,412,848,3);
   if(paid){g.fillStyle='#88321f';type('BALANCE CLEARED',510,47)}
   const noise=seeded('ticket');
   for(let i=0;i<68000;i++){
    g.fillStyle='rgba(104,60,36,.075)';g.fillRect(noise()*1024,noise()*768,1,1);
   }
  }else{
   g.drawImage(plate,209,309,912,447,0,0,1024,502);
   g.shadowColor='#5effba';g.shadowBlur=13;g.fillStyle=g.strokeStyle='#91fbc9';g.lineWidth=4;
   const trace=page==='taps',medical=page==='medical';
   const type=(s,x,y,size)=>{
    g.font='bold '+size+'px monospace';g.fillText(s,x,y,884);
   };
   type(trace?'KESTREL 04  /  REPLAY':medical?'KESTREL 04  /  MEDICAL':'KESTREL 04  /  RECORDER',76,113,52);
   if(!trace)type(medical?'LENA':page==='ward'?'WARD  >  WAYSTATION 9':'LAST PATROL FIX',76,256,medical?108:72);
   g.beginPath();
   for(let i=0;i<=888;i++){
    const peak=trace?foundryMarks.reduce((a,x)=>a+Math.exp(-Math.abs(i-x)/17),0):.25*(.6+.4*Math.cos(i*.042));
    const y=(trace?266:333)+(trace?130:80)*peak*Math.cos(i*.54)+Math.sin(i*.39)*1.7;
    g.lineTo(68+i,y);
   }
   g.stroke();g.shadowBlur=0;
   g.fillStyle='#05101049';for(let i=0;i<502;i+=4)g.fillRect(0,i,1024,1);
  }
  return sheet;
 }
 function render({id,age,elapsed}){
  const r=renderer,receipt=id===4||id===11,art='art/foundry-'+(receipt?'printer':'receiver')+'.webp';
  if(!Art.image(art))return r.storyFrame(art);
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const aspect=(r.canvas.clientWidth||16)/(r.canvas.clientHeight||9);
  const t=still?.5:1-Math.exp(-elapsed/(receipt?3:13));
  const aim=receipt?[455,aspect>1.95?214:241]:[452-23*t,279];
  const camera=lookAt([-.17+.39*t,.08-.1*t,.53+.64*t],ray(...aim),2*Math.atan(259/F*clamp(920/(518*aspect),.845,1.08)));
  camera.closeupDetail=camera.serviceInspection=true;
  r.fog=null;r.spaceDust=null;r.canvasBody=null;r.projectorContacts=null;r.projectorContact=null;r.riftDetail=null;
  r.begin(camera,null,'#1b1009',prefs.quality);
  function draw(key,make,depth,pos=eye,basis=axes,clip=null){
   r.mesh('foundry-'+key,make,pos,1,basis,30,'#ffffff',null,null,clip,[0,0,depth]);
  }
  draw(art,()=>machine(receipt),12);
  if(receipt){
   const page=id===4?'paid-'+(p.homewardDebrief.paid||p.homewardDebrief.balance||3000):'statement';
   // The same continuous roll travels under the slot. Advance one tooth
   // per impulse, stopping before the paper hits the lower guide.
   const tick=clamp((age-.08)*feedHz,0,18),n=Math.floor(tick);
   const progress=still?1:(n+smoothStep(Math.min(1,(tick-n)*1.7)))/18;
   const shift=V.mul(advance,-.65*(1-progress));
   draw(page,()=>paper(page),11,shift,axes,{axis:[0,-1,0],origin:left,scale:.01});
   if(!still&&progress<1)r.glow(feed(842,184,16),'#ff963a',.31+.14*Math.cos(tick*Math.PI*2));
  }else{
   const page=id<2?'taps':id===5?'medical':id===6?'fix':'ward';
   draw(page,()=>screen(page),11);
   const phase=elapsed%3.5,sweep=phase/3.5;
   const level=still?.47:id<2?Math.max(...foundryMarks.map(x=>Math.exp(-Math.abs(phase-x*3.5/888)*7))):
    .42+.17*Math.sin(elapsed*8)+.12*Math.cos(elapsed*13);
   draw('needle',needle,10,panel(763,260,11),V.basis(0,0,1.03-level*2));
   if(!still){
    r.glow(panel(730,310,21),'#ff8b20',.13+.34*level);
    if(id<2){
     const u=(68+888*sweep)/1024;
     r.beam(glass(u,.33),glass(u,.73),'#428d68',.005);
     r.glow(glass(u,.53),'#88ffc6',.07+.13*level);
    }
   }
  }
  r.finish(true);
 }
 return {render,print,machine,paper,screen,glass,needle};
})();
