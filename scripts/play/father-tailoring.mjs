// Turned collar leaves, storm flaps and trims on the arrivals father's
// open raincoat. Follow each fitted surface, including reverse faces.
import {grid} from './tailor-coat.mjs';
import {strip,seam,binding} from './senet-stitch.mjs';
import {depthField} from './cast-strands.mjs';
import {patternRow,trimPanel,panelEdges} from './cast-pattern.mjs';
import {fatherCloth,opening,fatherRow,sleeveAxis,cuffLine,fatherHem} from './father-shirt.mjs';

const {abs,min,max,cos,sin,hypot,PI}=Math,tau=PI*2;
const mix=(a,b,u)=>a+(b-a)*u;
const blend=(a,b,u)=>a.map((x,k)=>mix(x,b[k],u));
const bump=x=>Math.exp(-x*x);
const sides=[[1,'Right'],[-1,'Left']];
const distance=(a,b)=>hypot(...a.map((x,k)=>x-b[k]));
const panel=(name,kind,n,m,fn,flip=false)=>grid(name,kind,'coat',n,m,fn,flip);
const row=(name,n,fn,r=.47,kind='stitch')=>seam(name,kind,'coat',n,fn,r);
function reverse(m,kind='lining'){
 return {...m,name:m.name+' inside',kind,triangles:m.triangles.map(([a,b,c])=>[a,c,b])};
}
function edges(parts,cloth){
 for(const loop of panelEdges(cloth)){
  const [x,y]=loop[0];
  const start=y>1420?'Neck':abs(x)>185?(x>0?'Right sleeve':'Left sleeve'):'Lower edge';
  const line=[loop[0]];
  for(const p of loop.slice(1))if(distance(line.at(-1),p)>1.8)line.push(p);
  if(distance(line[0],line.at(-1))<1.7)line.pop();
  line.push(line[0]);
  const check=cloth.kind==='check';
  parts.push(binding((check?'Shirt ':'Coat ')+start+' fold',check?'check':'tab',cloth.layer,line,check?.92:1.45));
 }
}

function stud(name,kind,at,r,layer='coat'){
 const shape=[[.74,-.34],[.99,.25],[1,1.29],[.92,1.95],[.77,2.32],[.56,1.72],[.48,.84],[0,.95]];
 return strip(name,kind,layer,22,shape.length-1,(u,v)=>{
  const [a,h]=shape[Math.round(v*(shape.length-1))];
  return at(r*a*cos(tau*u),r*a*sin(tau*u),h);
 },false,true);
}

function shirtParts(parts,shirt){
 const face=depthField(shirt);
 const place=(x,y,h=0)=>[x,y,face(x,y)+h];
 const placket=(u,v,r=0)=>{
  const x=-14+25*u+.96*sin(v*8),y=865+509*v;
  return place(x,y,1.1+1.27*sin(u*PI)+r);
 };
 const piece=(name,kind,n,m,fn,flip=false)=>grid(name,kind,'shirt',n,m,fn,flip);
 parts.push(piece('Folded check front','placket',12,147,placket));
 for(const t of [.065,.946])parts.push(seam('Placket seam '+t,'placket','shirt',155,v=>placket(t,v,.61),.44));
 for(const [i,y] of [881,972,1064,1160,1257,1353].entries()){
  const [x,,z]=placket(.5,(y-865)/509);
  parts.push(stud('Horn button '+i,'button',(a,b,h)=>[x+a,y+b,z+h],5.15,'shirt'));
  for(const d of [-1,1])parts.push(seam('Button tie '+i+' '+d,'placket','shirt',6,t=>
   [x+1.12*d,y+3.2*t-1.6,z+1.35+1.72*sin(PI*t)],.55));
 }
 for(const [s,label] of sides){
  // Cloth rolls forward, then turns down to a point at either side
  // of the open V. The weave follows the roll on each separate leaf.
  const leaf=(u,v,r=0)=>{
   const [x,y,z]=blend(blend([16,1393,106],[69,1388,128],u),
    blend([57,1471,68],[75,1494,42],u),v);
   return [s*(x+8.8*sin(v*PI)*u),y+20.1*sin(u*PI)*(1-v),
    z+sin(v*PI)*(10.2-2.4*u)+r+2.2*sin(u*PI)];
  };
  const flap=piece(label+' checked leaf','checkCollar',32,42,leaf,s<0);
  parts.push(flap,reverse(flap,'checkCollar'));
  const roll=(u,v)=>{
   const [x,y,z]=leaf(0,v);
   return [x+s*(13*u+2.4*sin(u*PI)),y-7*u,z-u*24];
  };
  const turn=piece(label+' checked return','checkCollar',12,42,roll,s>0);
  parts.push(turn,reverse(turn,'checkCollar'));
  const stand=piece(label+' neckband','placket',24,28,(u,v)=>{
   const a=roll(1,v),b=[s*(3+61*v),1376+85*v,96-30*v];
   return blend(a,b,u);
  },s>0);
  parts.push(stand,reverse(stand,'checkCollar'));
  for(const v of [0,.056])parts.push(seam(label+' collar seam '+v,'checkCollar','shirt',48,u=>leaf(u,v,.44),v?.38:.98));
 }
}

// A gathered hood. Horizontal sections arc around the upper back. The
// two side creases collapse inward above the round heel of the fold.
function hood(parts){
 // In profile, the drawcord sits above the shoulder. Continue from
 // the centre of the back round onto the shoulder seam in a single
 // panel. Cast radial rays onto the actual waterproof beneath it.
 const pattern=[
  // station, height at spine, angle at edge, air gap
  [0,1297,.377,5],[.08,1303,.59,22],[.2,1316,.95,36],
  [.4,1340,1.232,43],[.56,1371,1.481,46],[.74,1413,1.79,42],
  [.85,1443,1.72,22],[1,1485,1.48,3]
 ];
 const shell=(u,v,r=0)=>{
  const [height,angle,air]=patternRow(pattern,v);
  const t=2*u-1,a=t*angle,dx=sin(a),dz=-cos(a);
  const y=height+41*a*a*(1-v)+2.7*sin(4*t+4*v)*sin(PI*v);
  const f=fatherRow(y,true);
  let lo=0,hi=290;
  for(let i=0;i<15;i++){
   const d=(lo+hi)/2;
   if(f(dx*d,-12+dz*d)<0)lo=d;else hi=d;
  }
  const pinch=bump((abs(t)-.46)/.26)*bump((v-.49-.15*t*t-.022*t)/.083);
  const valley=bump((v-.61-.18*t*t)/.065)*bump((abs(t)-.69)/.33);
  const fold=1.7*sin(13*a+8*v)+1.32*sin(19*v-6*a)+.86*sin(23*a+4*v)-18*pinch-9*valley;
  const fabric=air*(1-.86*t*t)+sin(PI*v)*fold;
  const d=lo+max(3.7,fabric)+r;
  return [dx*d,y,-12+dz*d];
 };
 const piece=panel('Collapsed hood','hood',126,64,shell,true);
 parts.push(piece,reverse(piece));
 for(const [s,label] of sides){
  const edge=s>0?1:0;
  parts.push(row(label+' hood gore',82,v=>shell(.5+s*(.165-.041*sin(4*v)),v,.68),.51));
  const gusset=(u,v)=>{
   const p=shell(edge,v),d=hypot(p[0],p[2]+12);
   return shell(edge,v,-min(18,d*.068)*u);
  };
  const hem=panel(label+' hood gusset','hood',9,89,gusset,s<0);
  parts.push(hem,reverse(hem,'hood'));
  const [x,y,z]=shell(edge,.718,1);
  const tie=t=>[x+s*(10*sin(t*PI)-3*t),y+6*sin(PI*t)-20*t,z-13*t];
  parts.push(row(label+' hood drawcord',31,tie,1.95,'cord'));
  parts.push(row(label+' hood lock',10,t=>tie(.44+.27*t),3.42,'zipTeeth'));
 }
 for(const v of [.74,.773,.961])parts.push(row('Hood binding '+v,145,u=>shell(u,v,1.03),v===.74?1.45:.51));
 for(const v of [0,1]){
  const facing=panel(v?'Hood stand':'Hood return','shellCollar',128,9,(u,t)=>shell(u,v,-6*t),v===1);
  parts.push(facing,reverse(facing));
 }
}
function lapels(parts){
 for(const [s,label] of sides){
  const flap=(u,v,h=0)=>{
   const inside=patternRow([[0,34,1280,160],[.36,61,1371,132],[.68,78,1442,100],[1,79,1503,17]],v);
   const outside=patternRow([[0,72,1311,151],[.36,164,1396,104],[.68,128,1443,64],[1,113,1498,-38]],v);
   const [x,y,z]=blend(inside,outside,u);
   return [s*x,y+2.6*sin(u*PI)+1.8*s-7.1*bump((v-.39)/.16)*u,z+9*sin(u*PI)+6.2*sin(9*v+u)+h+8.6*bump((v-.45)/.24)];
  };
  const leaf=panel(label+' storm collar','shellCollar',36,64,flap,s<0);
  parts.push(leaf,reverse(leaf));
  for(const u of [.01,.063,.945,.993])parts.push(row(label+' lapel edge '+u,96,v=>flap(u,v,1),u>.99?1.28:.5));
  for(const v of [.371,.41])parts.push(row(label+' collar turn '+v,42,u=>flap(u,v,1),.64));
  if(s<0){
   const [x,y,z]=flap(.92,.345,1.8);
   parts.push(stud('Upper left storm stud','steel',(a,b,h)=>[x+a,y+b,z+h+.28*a],6.2));
  }
 }
}

export function fatherTailoring(shirt=fatherCloth(false),coat=fatherCloth(true)){
 const parts=[shirt,coat];
 for(const m of [shirt,coat]){
  edges(parts,m);
  const side=trimPanel(m,(x,y)=>max(y-1330,abs(x)-184,901-y,65-abs(x)));
  parts.push(reverse(side,m===shirt?'check':'lining'));
 }
 shirtParts(parts,shirt);
 const rear=depthField({...coat,vertices:coat.vertices.map(([x,y,z])=>[x,y,-z])});
 hood(parts);
 lapels(parts);
 const front=depthField(coat);
 fronts(parts,front);
 cuffs(parts);
 yoke(parts,front,rear);
 return parts;
}

// Stand-off tape separates the two rows of teeth. The pulls have
// an open centre and a short length of dark cord through the slider.
function pull(parts,name,[x,y,z],s){
 const track=t=>[x+s*5.25*sin(tau*t)+s*2.2*cos(tau*t),y-11+13.7*cos(tau*t),z+6.2-3*cos(tau*t)];
 parts.push(row(name+' pull',42,track,1.13,'steel'));
 parts.push(row(name+' link',36,u=>[x+s*3.1*sin(tau*u),y+2.8*cos(tau*u),z+3.2+2.9*sin(tau*u)],1.85,'zipTeeth'));
 parts.push(row(name+' cord',12,u=>[x-s*(2+2.3*u),y-22-13*u,z+9+sin(4*u)],1.44,'cord'));
}

function fronts(parts,front){
 const at=(x,y,h=0)=>[x,y,front(x,y)+h];
 for(const [s,side] of sides){
  const offset=(y,t)=>s*(opening(s,y)+t);
  // Roll the thickened plackets over the cut, following its changing depth.
  const storm=(u,v,h=0)=>{
   const y=838+463*v;
   return at(offset(y,1.7+u*(s>0?38:48)),y,h+1.6+1.36*sin(PI*u));
  };
  parts.push(panel(side+' weather flap','navy',12,133,storm,s<0));
  for(const u of [.08,.92])parts.push(row(side+' flap row '+u,143,v=>storm(u,v,.43),.52));
  const tape=(u,v,h=0)=>{
   const y=841+453*v;
   return at(offset(y,1.03+u*8),y,h+4.18+.45*sin(u*PI));
  };
  parts.push(panel(side+' zipper tape','zipTape',5,132,tape,s<0));
  parts.push(row(side+' zipper flange',160,v=>tape(.29,v,.91),1.25,'zipTeeth'));
  const teeth={name:side+' zipper teeth',kind:'steel',layer:'coat',vertices:[],triangles:[]};
  for(let i=0;i<115;i++){
   const v=(i+.24)/115;
   const tooth=panel('','steel',3,3,(p,q)=>tape(.025+.45*p,v+.0046*q,1.54+.68*sin(PI*q)),s<0);
   const n=teeth.vertices.length;
   teeth.vertices.push(...tooth.vertices);
   for(const tri of tooth.triangles)teeth.triangles.push(tri.map(j=>j+n));
  }
  parts.push(teeth);
  const snaps=s>0?[[51,1288],[56,1168],[61,1061],[66,957],[69,850]]:[[-49,850]];
  for(const [i,[x,y]] of snaps.entries()){
   parts.push(stud(side+' storm stud '+(i+1),'steel',(a,b,h)=>at(x+a,y+b,3.45+h),5.45));
  }
  if(s<0)pull(parts,'Main zip',at(-70,841,4),s);
  // Keep the pocket inside the receding side panel in profile. Follow
  // its true depth around the chest instead of drawing a line on top.
  const pocket=(u,v,h=0)=>{
   const x=s*(mix(156,117,v)+(s<0?2:0)+(u-.5)*13);
   const y=944+131*v+(u-.5)*6;
   return at(x,y,3+h+1.27*sin(PI*u));
  };
  parts.push(panel(side+' pocket facing','tab',9,80,pocket,s<0));
  parts.push(row(side+' pocket track',94,t=>pocket(.5,t,1.55),1.79,'zipTape'));
  for(const u of [.08,.91])parts.push(row(side+' pocket edge '+u,87,v=>pocket(u,v,1.1),.58));
  pull(parts,side+' pocket',pocket(.5,.64,3.5),s);
  const tab=(u,v)=>pocket(u-1,v*.126+.55,1.55);
  parts.push(panel(side+' pocket keeper','tab',9,9,tab,s<0));
  const [x,y,z]=tab(.58,.62);
  parts.push(stud(side+' pocket rivet','brass',(a,b,h)=>[x+a,y+b,z+1.09+h],3.2));
 }
}

function cuffs(parts){
 for(const [s,side] of sides){
  const track=(v,a,r=0)=>{
   const y=881+475*v;
   const [axis,,centre]=sleeveAxis(s,y);
   const field=fatherRow(y,true);
   const dx=cos(a),dz=sin(a);
   let lo=0,hi=126;
   for(let i=0;i<15;i++){
    const d=(lo+hi)/2;
    if(field(s*(axis+d*dx),centre+d*dz)<0)lo=d;else hi=d;
   }
   return [s*(axis+dx*(lo+r)),y,centre+dz*(lo+r)];
  };
  for(const a of [-.58,-.51])parts.push(row(side+' sleeve seam '+a,141,v=>
   track(v,a+.08*sin(PI*v*2.1)+.27*v,.62),.62));
  const cuff=(u,v,r=0)=>{
   const a=tau*u,dx=sin(a),dz=cos(a);
   let y=838+v*34,x,z;
   for(let j=0;j<3;j++){
    const [axis,,centre]=sleeveAxis(s,y);
    const field=fatherRow(y,true);
    // Bracket the first exit from this sleeve. A long ray towards
    // the waist can enter the coat a second time across the gap.
    let lo=0,hi=35;
    while(hi<86&&field(s*(axis+hi*dx),centre+hi*dz)<0)hi+=2;
    for(let k=0;k<11;k++){
     const d=(lo+hi)/2;
     if(field(s*(axis+d*dx),centre+d*dz)>0)hi=d;else lo=d;
    }
    const d=lo+2.15+1.7*sin(v*PI)+r;
    x=s*(axis+d*dx);z=centre+d*dz;
    y=cuffLine(x,z)+v*34-2.7;
   }
   return [x,y,z];
  };
  const band=strip(side+' adjustable cuff','cuff','coat',96,16,cuff,s<0);
  parts.push(band,reverse(band));
  for(const v of [.12,.88])parts.push(row(side+' cuff row '+v,130,u=>cuff(u,v,.61),.52));
  const tab=(u,v,h=0)=>cuff(.12+.32*u,.15+.7*v,1.4+h+.51*sin(PI*v));
  parts.push(panel(side+' cuff tab','tab',38,9,tab,s<0));
  parts.push(row(side+' tab end',14,v=>tab(.962,v,.5),.56));
  const [x,y,z]=tab(.41,.5,1);
  parts.push(stud(side+' cuff stud','steel',(a,b,h)=>[x+s*h,y+b,z-s*a],4.4));
 }
}

function yoke(parts,front,rear){
 for(const [field,s,label] of [[front,1,'Chest'],[rear,-1,'Back']]){
  for(const side of [-1,1]){
   const yoke=(u,v,r=0)=>{
    const x=side*mix(s>0?47:0,158,u),y=(s>0?1294:1264)-10*u*u+v*8;
    return [x,y,s*(field(x,y)+1.1+.61*sin(PI*v)+r)];
   };
   parts.push(panel(label+' seam '+side,'navy',53,5,yoke,side*s<0));
   parts.push(row(label+' yoke stitch '+side,62,t=>yoke(t,.25,.53),.51));
   const hem=(u,v,r=0)=>{
    const x=side*mix(s>0?41:0,174,u),y=fatherHem(x,s*148)+2+25*v;
    return [x,y,s*(field(x,y)+1.39+.73*sin(PI*v)+r)];
   };
   parts.push(panel(label+' hem '+side,'cuff',72,9,hem,side*s<0));
   parts.push(row(label+' hem stitch '+side,85,t=>hem(t,.86,.58),.5));
  }
 }
}
