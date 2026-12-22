'use strict';
// Second Register • recovered canisters and the manifold they lock into.
// Metres. The two orange bands, flutes and valve seat are a single turned
// profile so the rim has an open throat even when looking down the axis.
const condenserLamp=[.383,1.46,-.325];
function buildCondenser(part,{mesh,box,tube,join,quad,tri,shade,grow}){
 const m=mesh(),rng=grow(4171),tau=Math.PI*2;
 const navy='#374960',gun='#45464a',iron='#272930',seam='#11151b',steel='#97908a',
  edge='#c9bca9',orange='#f17721',copper='#c67849',alloy='#ada8a2';
 const block=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const pipe=(a,b,r,c,n=12,e=0)=>tube(m,a,b,r,r,c,n,e);
 const upright=(x,y0,y1,z,r,c,n=16,e=0)=>pipe([x,y0,z],[x,y1,z],r,c,n,e);
 const radial=(a,r,y)=>[r*Math.sin(a),y,-r*Math.cos(a)];
 if(part==='module'){
  const count=40;
  const circle=(r,y)=>Array.from({length:count},(_,j)=>radial(tau*j/count,r,y));
  let previous=circle(.512,-.83);
  function turn(y,r,c){
   const next=circle(r,y);
   for(let j=0;j<count;j++){
    const k=(j+1)%count;
    quad(m,previous[j],next[j],next[k],previous[k],shade(c,.93+rng()*.1));
   }
   previous=next;
  }
  const end=[
   [.87,.54,gun],[.88,.60,steel],[.955,.60,gun],[.966,.545,edge],
   [1.04,.54,iron],[1.052,.608,gun],[1.074,.635,orange],[1.30,.635,orange],
   [1.335,.607,'#e48b43'],[1.335,.543,steel],[1.27,.543,iron],
   [1.27,.39,seam],[1.352,.39,gun],[1.366,.355,steel],[1.366,.31,iron],
   [1.484,.31,gun],[1.497,.294,edge],[1.497,.221,steel],[1.46,.207,iron],
   [1.454,.19,copper],[1.454,.169,edge],[1.35,.169,iron],[1.35,0,seam]
  ];
  for(let i=0;i<29;i++){
   const y=-.83+i*1.66/29;
   turn(y+.013,.543,gun);turn(y+.041,.543,shade(alloy,.91+.14*rng()));
   turn(y+1.66/29,.512,edge);
  }
  for(const [y,r,c] of end)turn(y,r,c);
  previous=circle(0,-1.35);
  for(let i=end.length-1;i>=0;i--){
   const [y,r]=end[i-1]||[.83,.512];
   turn(-y,r,end[i][2]);
  }
  for(let i=0;i<8;i++){
   const a=tau*(i+.5)/8;
   pipe(radial(a,.575,-.985),radial(a,.575,.985),.036,gun,10);
   for(const s of [-1,1]){
    box(m,radial(a,.585,s*.918),[.102,.15,.114],gun,0,-a);
    for(const y of [.92,1.118]){
     pipe(radial(a,.63,y*s),radial(a,.648,y*s),.032,steel,6);
     pipe(radial(a,.648,y*s),radial(a,.6498,y*s),.014,seam,6);
    }
    pipe(radial(a,.26,s*1.494),radial(a,.26,s*1.50),.014,seam,6);
    // Exposed chips at the tool edges of the safety paint.
    for(let j=0;j<6;j++){
     const angle=a+rng()*.76,y=s*(rng()<.6?1.08+rng()*.022:1.29-rng()*.08);
     box(m,radial(angle,.634,y),[.01+.038*rng(),.009+.024*rng(),.009],j%2?steel:gun,0,-angle);
    }
   }
  }
  upright(.383,1.26,1.38,-.325,.105,iron);
  upright(.383,1.35,1.398,-.325,.111,steel);
 }else if(part==='amber'||part==='green'||part==='off'){
  const c=part==='green'?'#31ff86':part==='off'?'#af5610':'#ffb418',e=part==='off'?.05:1.12;
  tube(m,[0,-.062,0],[0,.04,0],.073,.062,c,16,e);
  upright(0,.038,.04,0,.053,part==='green'?'#99ffdd':'#ffd470',16,e);
  block(0,-.005,-.065,.062,.069,.008,c,e*1.8);
 }else if(part==='rack'){
  // Place the deep bulkhead, panel joints and fittings in separate layers.
  for(let i=-4;i<=3;i++)for(let j=-2;j<=2;j++){
   const x=1.36*i,y=j*1.48;
   block(x,y,1.3,1.364,1.484,.8,seam);
   block(x,y,.827,1.322,1.445,.17,shade(iron,.84+.4*rng()));
   for(const s of [-1,1])pipe([x+.59*s,y+.628,.75],[x+.59*s,y+.628,.70],.034,gun,6);
  }
  for(const x of [-3.03,-2.37,-.8,.8,2.37,3.65]){
   upright(x,-2.43,2.58,.58,.068,gun);
   for(const y of [-2,-.48,1.78])upright(x,y,y+.13,.58,.097,steel,10);
  }
  for(const y of [-3.14,-2.97,2.01,2.87,3.12]){
   pipe([-5.9,y,.36],[4.38,y,.36],.084,y===2.01?'#976043':gun);
   for(const x of [-4.8,-2.85,-.78,1.22,2.48,3.77])pipe([x,y,.36],[x+.12,y,.36],.116,iron);
  }
  // Bevel each face and add the heads and the inset centres of the fasteners.
  function plate(x,y,z,w,h,d,c=navy){
   const face=(dz,k)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[x+a*(w*.5-k),y+b*(h*.5-k),dz]);
   block(x,y,z+.025+d/2,w,h,d,c);
   const a=face(z+.025,0),b=face(z,.027);
   join(m,a,b,shade(c,1.32));quad(m,...b,c);
   for(const s of [-1,1])for(const t of [-1,1]){
    const u=x+s*(w*.5-.075),v=y+t*(h*.5-.075);
    pipe([u,v,z],[u,v,z-.022],.035,steel,6);
    pipe([u,v,z-.022],[u,v,z-.024],.017,iron,6);
   }
   for(let i=0;i<Math.floor((w+h)*4);i++){
    const px=x+(rng()-.5)*(w-.08),py=y+(h/2-.036-rng()*.022)*(i%2?1:-1);
    block(px,py,z-.003,.012+.038*rng(),.008+.013*rng(),.009,i%3?gun:steel);
   }
  }
  function grille(x,y,z,w,lit){
   block(x,y,z,w,.35,.07,iron);
   for(let i=-1;i<=1;i++){
    block(x,y+i*.088,z-.045,w-.062,.069,.04,seam);
    block(x,y+i*.088,z-.067,w-.115,.032,.014,lit?'#ffa52d':gun,lit?1.25:0);
   }
  }
  for(let i=0;i<5;i++){
   const x=-3.56+i*1.65;
   plate(x,2.49,-.469,1.644,.47,1.1);
   plate(x,-2.655,-.46,1.644,.535,1.03);
   if(i<4)plate(x,-3.35,-.165,1.62,.812,.82);
  }
  for(const s of [-1,1]){
   const x=s*4.085;
   plate(x,.04,-.403,.565,4.51,1.15);
   block(x,.605,-.412,.5,.272,.02,'#d46a24');
   for(const y of [-1.83,1.62])plate(x,y,-.595,.44,.492,.29,gun);
   for(const y of [-2.235,2.166]){
    const sign=Math.sign(y);
    pipe([x,y-sign*.41,-.32],[x-.48*s,y+sign*.32,-.32],.235,navy,8);
   }
  }
  plate(-5.16,-1.31,-.24,1.65,1.88,.95);
  plate(-5.21,-1.32,-.34,.865,1.275,.12);
  plate(-3.13,-2.32,-.68,1.02,1.2,1.23);
  plate(3.96,-2.08,-.58,.77,.814,.93);
  plate(4.53,.041,-.052,.385,3.64,1.24);
  plate(-2.825,.184,-.185,.472,1.02,.84,gun);
  grille(-3.11,-2.24,-.72,.561,true);
  grille(1.43,-2.644,-.51,.87,true);
  grille(-1.62,2.513,-.52,.58,false);
  block(3.158,-2.65,-.51,.612,.227,.109,seam);
  for(let i=-1;i<=1;i++)pipe([3.158+i*.175,-2.65,-.55],[3.158+i*.175,-2.65,-.58],.046,'#3cff72',10,1.16);
  // Left insulated return pair with closely spaced bindings.
  for(const x of [-3.616,-3.322]){
   upright(x,-2,1.23,.034,.132,steel);
   for(let i=0;i<31;i++)upright(x,i*.094-1.71,i*.094-1.68,.034,.139,shade(steel,.52+rng()*.4),10);
   for(const y of [-1.39,-.61,.751])upright(x,y,y+.116,.034,.162,gun);
   pipe([x,1.23,.034],[x-.33,1.557,.034],.132,steel);
   pipe([x-.33,1.557,.034],[-4.11,1.557,.034],.132,steel);
  }
  for(const x of [-3.12,3.37]){
   plate(x,1.944,-.263,.756,.442,.67,gun);
   pipe([x-.255,1.944,-.396],[x+.255,1.944,-.396],.139,'#ffa92e',14,1.15);
   for(const s of [-1,1]){
    upright(x+s*.188,1.77,2.12,-.541,.014,gun,6);
    pipe([x-.306,1.944+s*.074,-.531],[x+.306,1.944+s*.074,-.531],.015,gun,6);
   }
  }
 }else if(part==='plumbing'){
  for(const x of [-1.6,0,1.6]){
   upright(x,1.477,2.30,0,.169,gun,20);
   for(let i=0;i<3;i++){
    const y=1.644+i*.18,r=.284+.03*i;
    upright(x,y,y+.144,0,r,iron,24);
    upright(x,y+.042,y+.115,0,r+.018,steel,24);
   }
   block(x,2.494,-.476,.391,.658,.32,gun);
   for(const s of [-1,1])block(x+s*.107,2.494,-.56,.076,.672,.281,steel);
   upright(x,-1.693,-1.47,0,.175,gun);
   upright(x,-1.576,-1.474,0,.251,steel);
   upright(x,x===-1.6?-1.825:-2.08,-1.605,0,.149,copper,20);
  }
  // Swept quarter bends, tangent to each straight run.
  function bend(x,side){
   let prev;
   for(let i=0;i<=9;i++){
    const a=i*tau/36;
    const ring=Array.from({length:20},(_,j)=>{
     const t=tau*j/20,r=.255+.149*Math.cos(t);
     return [x+side*r*Math.cos(a),-1.825-r*Math.sin(a),.149*Math.sin(t)];
    });
    if(prev)join(m,prev,ring,copper);
    prev=ring;
   }
  }
  bend(-1.345,-1);bend(2.765,1);
  pipe([-1.345,-2.08,0],[2.765,-2.08,0],.149,copper,20);
  for(const x of [-1.02,-.18,.375,1.417,2,2.218,2.4]){
   pipe([x-.052,-2.08,0],[x+.074,-2.08,0],.185,gun,16);
   pipe([x-.034,-2.08,0],[x+.045,-2.08,0],.212,steel,20);
  }
  for(const s of [-1,1]){
   upright(3.02,s*1.185,s*(s===1?2.3:1.825),0,.149,copper,20);
   for(const [y,r,c] of [[.92,.419,steel],[1.013,.448,gun],[1.106,.423,steel],[1.199,.297,iron],[1.292,.218,steel],[1.552,.191,steel]]){
    upright(3.02,s*y,s*(y+.095),0,r,c,24);
   }
   upright(3.02+s*.334,-.949,.949,-.197,.041,gun);
   upright(3.02+s*.29,-.95,.95,-.228,.009,'#94cedc',8,.34);
   upright(3.02+s*.275,-.95,.95,.204,.027,steel);
  }
 }else if(part==='liquid'||part==='meniscus'){
  // Model the liquid surface separately so that its crest does not
  // stretch along with the rising water column.
  const top=part==='meniscus';
  for(let i=0;i<32;i++){
   const wall=j=>{
    const a=tau*j/32;
    return [radial(a,.312,0),radial(a,.312,top?.025+.006*Math.sin(7*a):1)];
   };
   const [a,b]=wall(i),[c,d]=wall(i+1),k=Math.sin(i*tau/32)**2;
   quad(m,a,b,d,c,top?'#91fffc':shade('#159eb8',.55+.43*k+.116*rng()),top?1.3:.3);
   if(top)tri(m,b,[0,.02,0],d,'#35cced',.9);
  }
 }else if(part==='glass'){
  // A dark inner wall seen through the unfilled section, reflection
  // strips and a graduated scale on the outer surface of the tube.
  for(let i=0;i<20;i++){
   const a=Math.PI*(.5+i/20),b=a+Math.PI/20;
   quad(m,radial(a,.316,0),radial(b,.316,0),radial(b,.316,1.84),radial(a,.316,1.84),shade('#225066',.44+.42*rng()),.23);
  }
  for(const [a,w,v] of [[-.747,.029,.23],[-.66,.009,.16],[.543,.008,.29],[.626,.032,.45]]){
   quad(m,radial(a,.322,0),radial(a,.322,1.84),radial(a+w,.322,1.84),radial(a+w,.322,0),'#85bdc2',v);
  }
  for(let i=1;i<23;i++)block(.234,i*.08,-.235,i%4?.042:.082,.009,.012,alloy,.24);
 }else if(part==='bubble'){
  for(let i=0;i<8;i++){
   const a=tau*i/8,b=a+tau/8;
   const corner=(t,r)=>[r*Math.cos(t),r*Math.sin(t),0];
   quad(m,corner(a,.64),corner(b,.64),corner(b,1),corner(a,1),i<2?'#cdffff':'#5ddae5',i<2?1.35:.72);
  }
 }else throw Error('Unknown condenser part '+part);
 m.materialScale=part==='rack'?2.36:3.2;
 return m;
}

function condenserMesh(r,part,pos,scale=1,basis=null){
 // Scale metal grain to the hardware. Clear glass, water and gas use
 // the untextured lighting path, never the default hull panels.
 const metal=part==='rack'||part==='module'||part==='plumbing';
 r.mesh('condenser-'+part,()=>Landmarks.condenser(part),pos,scale,basis,metal?0:7);
}
function drawCondenser(r,pos,basis,t,installed=false){
 const owner=r.canvasBody;
 if(!r.gl&&!owner)r.canvasBody=pos;
 condenserMesh(r,'module',pos,1,basis);
 const tip=mountToWorld(condenserLamp,pos,basis,1),flash=(t*1.19)%1<.35;
 condenserMesh(r,installed?'green':flash?'amber':'off',tip,1,basis);
 if(!r.gl)r.canvasBody=owner;
 if(installed||flash){
  // Depth-tested glow starts on the lens surface, not inside its housing.
  const lens=r.cam?V.add(tip,V.mul(V.unit(V.sub(r.cam.eye,tip)),.069)):tip;
  r.glow(lens,installed?'#36fb72':'#ffb132',installed?.51:1.62);
 }
}

function drawWaterPlant(r,t){
 // All parts share a single depth sort in Canvas, including the inside
 // and outside walls of the glass and the travelling column of bubbles.
 const previous=r.canvasBody;
 if(!r.gl)r.canvasBody=drawWaterPlant;
 const origin=[0,0,0],basis=V.basis();
 condenserMesh(r,'rack',origin);
 condenserMesh(r,'plumbing',origin);
 for(const x of [-1.6,0,1.6])drawCondenser(r,[x,0,0],basis,t,true);
 for(const x of [-3.12,3.37])r.glow([x,1.944,-.548],'#ffab37',2.22);
 const h=.32+.82*(1-Math.exp(-Math.max(t,0)*.55))+.014*Math.sin(4*t);
 const foot=[3.02,-.92,0];
 condenserMesh(r,'liquid',foot,[1,h,1]);
 condenserMesh(r,'meniscus',[3.02,h-.92,0]);
 condenserMesh(r,'glass',foot);
 for(let i=0;i<59;i++){
  const phase=i*2.399963,age=(i*.56984+t*(.52+.22*Math.sin(phase)))%1;
  const x=.164*Math.sin(phase)+.046*Math.sin(5*age+phase);
  const y=age*(h-.045)+.025,radius=.007+.014*(.5+.5*Math.cos(phase*7))*(1+.48*age);
  condenserMesh(r,'bubble',[3.02+x,y-.92,-Math.sqrt(.314**2-x*x)-.006],radius);
 }
 r.glow([3.02,-.897,-.294],'#1cefff',1.16);
 r.glow([3.02,h-.92,-.302],'#56e5ff',.62);
 if(!r.gl)r.canvasBody=previous;
}
