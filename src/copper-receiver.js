'use strict';

// Kade's canteen receiver. The face is an in-world display under curved
// glass, not a second copy of the choice buttons. Only the public seal can
// leave the ship. A privately captured clearance never enters the atlas key.
const CopperReceiver=(()=>{
 const art='art/copper-receiver.webp',prefix='paper/copper-receiver/';
 const screens=new Map();
 function key(id,pilot){
  if(id==='withhold')return 'withhold';
  const ending=pilot.sunwardWitness;
  const seal=ending==='saved'&&pilot.rellReceipt?.seal;
  const permit=/^SR[–-]\d{3}$/.test(seal)?seal:null;
  const account=ending==='silence'?'silence':permit|| (ending==='saved'?'saved':'unknown');
  return (id==='sign'?'sign':'record')+'/'+account;
 }
 function reading(key){
  const [action,event]=key.split('/');
  const held=action==='withhold',signed=action==='sign',silent=event==='silence';
  const permit=event?.startsWith('SR');
  const summary=held?'COPY ABOARD':silent?'SIGNAL LOST':permit?'PERMIT '+event:event==='saved'?'LIGHTER CLEAR':'FLIGHT RECORD';
  const detail=held?'NO TRANSFER':silent?'FIRE AFTER CLEARANCE':permit?'RELEASE WITNESSED':'NAMES WITHHELD';
  return {held,signed,silent,summary,detail};
 }
 const W=1672,H=941,focal=2450,slope=.11;
 // Back-project surveyed points onto the canteen table. A unit spans
 // 100 guide pixels at the focal plane. Nearer parts follow the same rays
 // so they occlude correctly as the camera travels across the keys.
 function point(u,v,h=0){
  const z=(focal-h)/(1+slope*(v-H*.5)/focal);
  return [(u-W*.5)*z/(100*focal),(H*.5-v)*z/(100*focal),z/100];
 }
 function surface(path){
  const mesh={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:path};
  function face(a,b,c){
   const n=V.cross(V.sub(b[0],a[0]),V.sub(c[0],a[0]));
   if(V.len(n)<1e-9)return;
   const flip=V.dot(n,a[0])>0,axis=V.unit(flip?V.mul(n,-1):n);
   for(const [p,u,v] of flip?[a,c,b]:[a,b,c]){
    mesh.p.push(...p);mesh.n.push(...axis);
    mesh.c.push(.092,.088,.076);mesh.e.push(0);mesh.uv.push(u,v);
   }
  }
  function grid(nx,ny,sample,mapped=false){
   let last;
   for(let j=0;j<=ny;j++){
    const row=[];
    for(let i=0;i<=nx;i++){
     const u=i/nx,v=j/ny,[x,y,h]=sample(u,v);
     row.push([point(x,y,h),mapped?u:x/W,mapped?v:y/H]);
     if(i&&j){
      face(last[i-1],last[i],row[i]);
      face(last[i-1],row[i],row[i-1]);
     }
    }
    last=row;
   }
  }
  function turn(x,y,profile,flutes=0){
   grid(flutes?flutes*4:36,profile.length-1,(u,v)=>{
    const [radius,h]=profile[Math.round(v*(profile.length-1))];
    const a=u*2*Math.PI,r=radius*(1+(flutes?.014*Math.cos(flutes*a):0));
    return [x+Math.cos(a)*r,y+Math.sin(a)*r,h];
   });
  }
  return {mesh,grid,turn};
 }
 // Octagonal casting with folded side rails. Insets are in source pixels.
 // The points on the top lip lead down to the bearing surface of the map.
 function housing(){
  const {mesh,grid,turn}=surface(art);
  const plate=(x,y,w,h,lift)=>grid(8,6,(u,v)=>[x+w*u,y+h*v,lift]);
  plate(0,0,W,H,0);
  const bevel=(x,y,w,h,c,profile)=>{
   const corners=[[c,0],[w-c,0],[w,c],[w,h-c],[w-c,h],[c,h],[0,h-c],[0,c],[c,0]];
   grid(8,profile.length-1,(u,v)=>{
    const [d,lift]=profile[Math.round(v*(profile.length-1))],[i,j]=corners[Math.round(8*u)];
    return [x+i+d*(1-2*i/w),y+j+d*(1-2*j/h),lift];
   });
  };
  // Follow the two sloping edges of the creased map without stretching
  // their raised deckle across the surrounding steel.
  grid(46,38,(u,v)=>{
   const x=182+1449*u-182*v,y=-192+251*u+1020*v;
   const fold=5*Math.exp(-Math.abs(x+.14*y-833)*.032)+4*Math.exp(-Math.abs(.14*x+332-y)*.058);
   return [clamp(x,0,W),clamp(y,0,H),4+fold];
  });
  bevel(254,192,1161,521,68,[[0,9],[4,39],[13,68],[25,89],[44,91],[76,87]]);
  plate(307,251,1055,396,83);
  // Raised grips and alternating knurls around the two metal latches.
  for(const x of [241,1341]){
   bevel(x,282,87,334,19,[[0,36],[3,82],[10,101],[22,105]]);
   grid(8,68,(u,v)=>[x+14+59*u,300+295*v,105+3*Math.sin(Math.PI*u)-5*Math.max(0,Math.cos(v*18*Math.PI))]);
  }
  for(const y of [183,675]){
   for(let i=0;i<14;i++)grid(5,5,(u,v)=>[786+15.55*(i+u),y+41*v,93+13*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)]);
  }
  // The smoked pane is below the enamel lip, including its inside return.
  bevel(350,248,649,397,17,[[0,85],[6,91],[11,94],[15,87],[18,85]]);
  bevel(1138,232,191,166,14,[[0,86],[8,96],[19,99]]);
  for(const y of [266,286,307,329,351,373]){
   const x=y===266||y===373?1171:1157,w=2*(1234-x);
   grid(12,8,(u,v)=>[x+w*u,y-8+16*v,98-12*Math.sin(v*Math.PI)]);
  }
  for(const [x,y,r] of [[344,239,14],[319,630,13],[343,656,12],[1157,250,10],[1310,250,10],
   [1158,382,10],[1311,382,10],[1157,640,10],[1310,640,10]]){
   turn(x,y,[[r,91],[r*.84,101],[r*.64,102],[r*.47,94],[.01,94]]);
  }
  for(const [x,y,r] of [[1079,319,50],[1246,484,68],[1079,606,35],[1226,604,39]]){
   turn(x,y,[[r,85],[r*.97,107],[r*.9,128],[r*.80,134],[r*.66,136],[.01,136]],32);
  }
  bevel(1037,414,83,148,10,[[0,86],[5,97],[13,99],[20,90]]);
  // Six facets on the pencil and a stepped ferrule around the eraser.
  const profile=[[0,.08],[27,4],[60,15],[310,16],[314,17],[321,16],[331,17],[352,16],[358,17],[363,16],[389,15],[399,10]];
  grid(profile.length-1,8,(u,v)=>{
   const [l,r]=profile[Math.round(u*(profile.length-1))],a=v*Math.PI;
   return [1174+.967*l+.255*r*Math.cos(a),860-.255*l+.967*r*Math.cos(a),5+r*(1+Math.sin(a))];
  });
  return mesh;
 }
 function rocker(){
  const {mesh,grid}=surface(art);
  grid(12,16,(u,v)=>[1053+52*u,433+108*v,91+Math.min(20,145*Math.sin(Math.PI*u),105*Math.sin(Math.PI*v))+7*v]);
  return mesh;
 }
 function glass(u,v){
  const d=Math.max(0,12-365*Math.min(v,1-v));
  const edge=12-Math.sqrt(144-d*d);
  return [365+edge+u*(620-2*edge),263+365*v,86+1.2*16*u*(1-u)*v*(1-v)];
 }
 function pane(path){
  const {mesh,grid}=surface(path);
  grid(30,38,glass,true);
  return mesh;
 }
 function print(path){
  if(screens.has(path))return screens.get(path);
  const image=Art.image(art);if(!image)return null;
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=600;
  const g=sheet.getContext('2d'),rand=seeded('Copper Reach / personal set');
  const {held,signed,silent,summary,detail}=reading(path.slice(prefix.length));
  const green='#9cffdb',amber='#ffc378',accent=held||silent?amber:green;
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const type=(word,x,y,size,width,color)=>{
   g.font='bold '+size+'px "Courier New",monospace';g.fillStyle=color;
   g.shadowBlur=8;g.shadowColor=color;g.fillText(word,x,y,width);g.shadowBlur=0;
  };
  // Keep the photographed scratches on the actual glass, including the
  // cold reflection on the right rim. Warm phosphor falls off at the edges.
  g.drawImage(image,365,263,620,365,0,0,1024,600);
  const wash=g.createRadialGradient(440,279,24,470,300,688);
  wash.addColorStop(0,held?'#73462973':'#0c554b90');
  wash.addColorStop(.84,'#0614146b');wash.addColorStop(1,'#000506c9');
  rect(0,0,1024,600,wash);
  for(let x=58;x<1000;x+=23)rect(x,115,1,296,'#a6f8d311');
  for(let y=114;y<=409;y+=23)rect(58,y,908,1,'#9cead222');
  type('SUNWARD  /  FLIGHT LOG',61,83,42,647,green);
  type('N. KADE',773,83,38,194,amber);
  rect(58,111,908,3,'#88cec4');
  // A short carrier trace breaks up after Shear fires. No invented flight
  // numbers, passenger names or information from the Willow tally appear.
  for(let i=0;i<224;i++){
   const x=i/224,amp=held||silent&&x>.53?1:1+(17+13*Math.sin(x*56))*(.28+.72*rand());
   rect(61+i*4,165-amp,2,amp*2,held?'#985b3a':silent?'#ee9746':'#85e9c5');
  }
  g.textAlign='center';
  type(summary,510,300,104,865,accent);
  type(detail,510,387,59,854,'#f2fddd');
  rect(58,425,908,3,'#88cec4');
  type(held?'RECEIVER EMPTY':signed?'SIGNED  /  E. ROOK':'AWAITING SIGNATURE',512,509,58,854,signed?green:amber);
  for(let i=0;i<5;i++)rect(461+i*20,544,12,5,i<3?accent:'#86a393');
  for(let y=1;y<601;y+=4)rect(0,y,1024,1,'#00091356');
  for(let i=0;i<8300;i++)rect(1024*rand(),600*rand(),rand()*3,1,'#deffd82b');
  screens.set(path,sheet);return sheet;
 }
 function camera(t,aspect,short){
  const u=1-Math.exp(-.33*t);
  const eye=[-.39+.79*u,-.58+.41*u,.43+.94*u];
  const aim=short?point(951,446,86):point(809-19*u,507,86);
  // In short landscape layouts the choice occupies the right 45%.
  const span=short?Math.min(860,1384/aspect):Math.min(844,1450/aspect);
  const view=lookAt(eye,aim,2*Math.atan(span/(200*dist(eye,aim))));
  view.closeupDetail=view.serviceInspection=true;
  return view;
 }
 function render({id,age,elapsed}){
  const r=renderer;
  if(!Art.image(art))return r.storyFrame(art);
  const h=r.canvas.clientHeight||r.canvas.height||720,w=r.canvas.clientWidth||r.canvas.width||1280;
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const time=still?3:elapsed,cam=camera(time,w/h,h<=540&&w>h);
  r.fog=null;r.spaceDust=null;r.canvasBody=null;r.projectorContacts=null;r.projectorContact=null;r.riftDetail=null;
  r.begin(cam,null,'#29180c',prefs.quality);
  const origin=[0,0,0],basis=V.basis();
  const draw=(name,make,depth,pos=origin,axes=basis)=>{
   r.mesh('copper-receiver-'+name,make,pos,1,axes,30,'#ffffff',null,null,null,[0,0,depth]);
  };
  draw('body',housing,23);
  const path=prefix+key(id,p);
  draw(path,()=>pane(path),22);
  const pivot=point(1079,485,108);
  const pressed=id==='record'?0:(id==='withhold'?-1:1);
  const pulse=still?0:Math.sin(Math.PI*clamp(age/.42,0,1));
  const axes=V.basis(0,.18*pulse*pressed);
  const shift=V.sub(pivot,mountToWorld(pivot,origin,axes,1));
  draw('rocker',rocker,21,shift,axes);
  const sample=(u,v)=>point(...glass(u,v));
  const progress=still?1:clamp(age/.86,0,1);
  if(!still&&id==='record'){
   const phase=(age*.34)%1;
   const x=.059+phase*.876;
   r.beam(sample(x,.216),sample(x,.336),'#86eee1',.009);
   r.glow(sample(x,.276),'#98ffef',.16);
  }
  if(pressed&&progress<1){
   const x=.08+.84*progress;
   r.glow(sample(x,.90),pressed>0?'#bbffdf':'#ffa341',.43*Math.sin(Math.PI*progress));
  }
  r.finish(true);
 }
 return {render,print,reading,key,camera,housing,rocker,glass,point,pane};
})();
function copperReceiverTexture(path){return CopperReceiver.print(path)}
function renderCopperReceiver(cue){CopperReceiver.render(cue)}
