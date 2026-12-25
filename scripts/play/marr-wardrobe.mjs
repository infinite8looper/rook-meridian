// Olin Marr, hearth/marr-01. Measurements below are millimetres in the
// 1743 mm fitting frame. +X is Marr's right, +Z is anterior. The front
// and both profiles set section sizes. The rear views inform the cut,
// roll, seams and adjuster. All features follow the same draped surfaces.
import {marrCollar,marrButtons} from './marr-collar.mjs';
import {cord,grid} from './tailor-coat.mjs';
import {drape,soften} from './tailor-layers.mjs';

const {sin,cos,PI,abs}=Math;
const circle=2*PI;
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const bell=x=>Math.exp(-x*x);
const power=(x,k)=>Math.sign(x)*abs(x)**k;
const sides=[[1,'Right'],[-1,'Left']];

function section(rows,y){
 let i=0;
 while(i+2<rows.length&&rows[i+1][0]<y)i++;
 const a=rows[Math.max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,rows.length-1)];
 const h=c[0]-b[0],t=clamp((y-b[0])/h);
 return b.slice(1).map((x,j)=>{
  const v=c[j+1],p=(v-a[j+1])*h/(c[0]-a[0]),q=(d[j+1]-x)*h/(d[0]-b[0]);
  return mix(x,v,t*t*(3-2*t))+t*(1-t)*((1-t)*p-t*q);
 });
}

// A section is [height, lateral centre, back, front, half-width].
// Interpolate the *settled* panels before tracing edges and fasteners.
// Use the same resolution for the closed turn and the contact solver.
function form(body,name,rows,k,fold=()=>0,n=64){
 const base=rows[0][0],top=rows.at(-1)[0],h=Math.ceil((top-base)/5);
 const vertices=[];
 for(let j=0;j<=h;j++){
  const y=mix(base,top,j/h),[x,b,f,w]=section(rows,y);
  for(let i=0;i<n;i++){
   const a=circle*i/n,r=fold(a,y);
   vertices.push([x+power(sin(a),k)*(w+r),y,(b+f)/2+power(cos(a),k)*((f-b)/2+r)]);
  }
 }
 if(body){
  const mesh={vertices,segments:n};
  drape(mesh,{name},body,name==='shirt'||name.endsWith(' sleeve')?7:4);
  if(name==='shirt'||name.endsWith(' sleeve')){
   soften(mesh);
   soften(mesh);
   drape(mesh,{name},body,2.8);
  }
 }
 return (a,y,extra=0)=>{
  const col=(a/circle%1+1)%1*n,i=Math.floor(col)%n;
  const row=clamp((y-base)/(top-base))*h,j=Math.min(h-1,Math.floor(row));
  const at=r=>lerp(vertices[r*n+i],vertices[r*n+(i+1)%n],col-Math.floor(col));
  const [x,,z]=lerp(at(j),at(j+1),row-j);
  return [x+extra*sin(a),y,z+extra*cos(a)];
 };
}

function workshop(out){
 const sew=(name,kind,layer,w,h,fn,flip=false)=>out.push(grid(name,kind,layer,w,h,fn,flip));
 const edge=(name,kind,layer,n,fn,r=1)=>out.push(cord(name,kind,layer,Array.from({length:n+1},(_,i)=>fn(i/n)),r));
 return {sew,edge,add:m=>out.push(m)};
}

// The toes flare slightly outwards. Back/front bounds at y40 in profiles
// 3 and 5 are roughly -110/+190 mm. Keep an arch between heel and tread.
function footwear(kit,skin,s,label){
 const {sew,edge}=kit,layer='boots';
 const last=[[16,139,-117,181,53],[25,139,-117,181,54],[40,139,-115,180,54],
  [56,139,-114,170,53],[68,138,-113,134,52],[76,137,-112,105,51],
  [90,135,-110,78,50],[115,134,-109,45,48],[145,133,-108,26,47],[162,133,-107,21,46]];
 const profile=last.map(([y,x,b,f,w])=>[y,x*s,b,f,w]);
 const boot=form(skin,label+' boot',profile,.72);
 const shoe=(a,y,r=0)=>{
  const [x,,z]=boot(a,y,r);
  return [x+s*(z+10)*.094,y,z];
 };
 const turn=(name,kind,h,fn)=>sew(label+' '+name,kind,layer,64,h,(u,v)=>fn(circle*u,v));
 turn('boot upper','boot',35,(a,v)=>shoe(a,mix(19,139,v),.75*sin(a*8)*bell((v-.3)/.15)));
 const floor=a=>Math.max(0,11*bell((cos(a)+.235)/.26)+7*bell((cos(a)-1)/.19)-1);
 turn('outsole','sole',5,(a,v)=>shoe(a,mix(floor(a),23,v),v<.1?1:4));
 turn('welt','boot',3,(a,v)=>shoe(a,20+5*v,5.3+sin(PI*v)));
 edge(label+' welt stitch','thread',layer,80,t=>shoe(circle*t,24,6),.8);
 // Low rectangular stacked heel and the seam around the quarter.
 turn('heel','sole',3,(a,v)=>[s*129+50*power(sin(a),.5),18*v,-72+46*power(cos(a),.5)]);
 for(const [name,angle] of [['counter',2.12],['toe cap',.91]])for(const side of [-1,1]){
  edge(label+' '+name+' '+side,'thread',layer,20,t=>shoe(side*(angle-.35*t*t),mix(26,name==='counter'?104:69,t),.9),.9);
 }
 for(const side of [-1,1]){
  sew(label+' lace facing '+side,'boot',layer,5,16,(u,v)=>shoe(side*(.35+.37*u),mix(63,132,v),3),side<0);
  for(let i=0;i<5;i++){
   const y=71+i*11;
   edge(label+' eyelet '+side+' '+i,'buckle',layer,12,t=>shoe(side*.45+.079*cos(t*circle),y+3.1*sin(t*circle),4),1.2);
   if(i<4)edge(label+' lace '+side+' '+i,'lace',layer,18,t=>shoe(side*mix(.45,-.45,t),y+11*t,5.5+side*1.5*sin(PI*t)),1.8);
  }
 }
 return shoe;
}

function trousers(kit,skin,s,label,shoe){
 const {sew,edge}=kit,layer='trousers';
 // Between the hem at row 513 and the ankle at 669, Marr's trousers
 // narrow by ~28 mm. Reverse folds gather over the boot and behind knee.
 const leg=form(skin,label+' leg',[
  [92,134,-109,58,52],[115,134,-112,56,55],[148,134,-110,42,60],[161,133,-99,32,55],
  [179,132,-114,33,62],[210,131,-119,36,66],[240,129,-122,43,64],
  [279,127,-123,38,63],[322,126,-124,35,68],[373,124,-127,47,70],
  [407,121,-127,54,71],[450,118,-120,67,68],[487,113,-117,79,72],
  [537,108,-108,84,76],[635,101,-85,95,84],[746,93,-83,110,91],
  [855,85,-91,111,88],[932,84,-96,104,82]
 ].map(([y,x,...r])=>[y,x*s,...r]),.91,(a,y)=>{
  const ankle=bell((y-185)/65),knee=bell((y-436)/66);
  return 1.9*cos(5*a+.021*y)+1.6*sin(8*a-.027*y)+ankle*(5.1*sin(.135*y+s*2.2*cos(3*a))+3*sin(.22*y+3*sin(a)))
   +knee*(3.2*cos(.09*y+s*3*sin(a))+1.85*sin(5*a-.15*y));
 });
 const at=(a,y,r=0)=>{
  a%=circle;
  const p=leg(a,y,r);
  if(y>183)return p;
  const q=shoe(a,y,r+6);
  for(const [k,d] of [[0,sin(a)],[2,cos(a)]])if((q[k]-p[k])*d>0)p[k]=mix(p[k],q[k],clamp((183-y)/39));
  return p;
 };
 const hem=a=>99+8*cos(a)+4*s*sin(a);
 sew(label+' trouser leg','trouser',layer,64,170,(u,v)=>at(circle*u,mix(hem(circle*u),932,v)));
 sew(label+' trouser turn','trouser',layer,64,3,(u,v)=>at(circle*u,hem(circle*u)+16*v,2.2));
 edge(label+' trouser stitching','thread',layer,64,t=>at(circle*t,hem(circle*t)+14,2.8),.95);
 edge(label+' outseam','trouser',layer,145,t=>at(s*(1.59+.06*sin(10*t)),98+801*t,1.3),2.1);
}

// A continuous apron, with a centre back seam and two side seams. The
// prompt and front cell agree on *his* left. Both oblique rear cells
// show near-side tails, so their position cannot be copied literally.
function apron(kit){
 const {sew,edge}=kit,layer='jacket';
 const canvas=form(null,'apron',[
  [494,0,-141,133,203],[620,0,-138,135,199],[746,0,-139,134,196],[832,0,-142,137,190],
  [880,0,-143,137,185],[924,0,-137,132,175],[970,0,-127,125,166],[1010,0,-120,121,158]
 ],.755,(a,y)=>2.1*sin(8*a+y*.006)+1.4*cos(13*a-y*.011)+2.8*bell((y-899)/50)*sin(21*a+cos(a*5)));
 const hem=a=>498-4*cos(a)+2.4*cos(2*a);
 sew('Wrap apron','apron',layer,96,83,(u,v)=>canvas(circle*u,mix(hem(circle*u),1010,v)));
 sew('Apron hem','apron',layer,96,4,(u,v)=>canvas(circle*u,hem(circle*u)+19*v,2.4));
 for(const i of [3,16])edge('Apron hem stitch '+i,'thread',layer,96,t=>canvas(circle*t,hem(circle*t)+i,3),1);
 for(const a of [-PI/2,PI/2,PI]){
  edge('Apron panel '+a.toFixed(2),'apron',layer,55,t=>canvas(a,mix(hem(a),979,t),1),2);
  edge('Panel stitch '+a.toFixed(2),'thread',layer,55,t=>canvas(a+.019,mix(hem(a),979,t),.8),.85);
 }
 for(const s of [-1,1]){
  const belt=(u,v,r=0)=>{
   const a=circle*u;
   return canvas(a,941+13*s*sin(a+.52)-16*cos(a)+(v-.5)*24,6+3*s+1.3*sin(PI*v)+r);
  };
  sew('Apron tie '+s,'tie',layer,96,5,belt);
  edge('Tie edge '+s,'thread',layer,96,t=>belt(t,.12,1),.85);
 }
 const angle=-.60;
 const knot=canvas(angle,923,15);
 for(const [i,len] of [185,274,58].entries()){
  const end=(u,v,r=0)=>{
   const a=angle+[.16,-.09,-.37][i]*Math.sqrt(1-v)+.15*(u-.5);
   const y=922-len*(1-v)+(u-.5)*[3,-10,20][i];
   return canvas(a,y,10+5*v+3*sin(7*v+i)+2*sin(PI*u)+r);
  };
  sew('Tie end '+i,'tie',layer,8,32,end);
  sew('Tie back '+i,'tie',layer,8,32,(u,v)=>end(u,v,-1),true);
  for(const u of [.08,.92])edge('Tail stitch '+i+' '+u,'thread',layer,29,t=>end(u,t,1),.82);
 }
 sew('Apron knot','tie',layer,32,18,(u,v)=>{
  const a=circle*u,b=(v-.5)*PI*.99,R=17+1.8*cos(9*b-2*a);
  return [knot[0]+R*sin(a)*cos(b)-6*sin(b),knot[1]+14*sin(b),knot[2]+R*cos(a)*cos(b)];
 });
}

function sleeve(kit,skin,s,label,tailored,rolled){
 const {sew,edge}=kit,layer='shirt';
 // The turn-up slopes in front, with an outer join and a raised lip
 // that continues behind the elbow. Folds compress above the roll.
 const tube=form(skin,label+' sleeve',[
  [1006,251,-85,29,45],[1048,246,-89,20,47],[1085,241,-96,17,47],
  [1118,234,-105,12,51],[1146,228,-108,12,54],[1180,219,-110,16,52],
  [1230,210,-115,23,51],[1280,202,-117,35,53],[1321,190,-120,56,58],
  [1360,178,-118,59,56],[1390,167,-110,48,49],[1414,152,-91,29,36],
  [1429,136,-65,1,21],[1444,120,-54,-16,13]
 ].map(([y,x,...r])=>[y,x*s,...r]),.98,(a,y)=>{
  const roll=bell((y-1124)/55),flat=clamp((1440-y)/65);
  const cap=tailored?3.5*bell((y-1387)/42)*(1+.26*cos(14*a+.057*y)):0;
  return cap+flat*(1.7*sin(6*a-.03*y)+1.2*cos(10*a+.016*y)+
   roll*(4.1*sin(.132*y+s*3*sin(a)+1.5*cos(2*a))+2.9*sin(.20*y+2.7*cos(a))));
 },48);
 const hem=a=>1030+11*sin(a)*s-5*cos(a)+(rolled?2.1*sin(3*a+s)-3:0);
 const height=a=>rolled?49+3*sin(s*a+1.8)+2*cos(3*a):53;
 sew(label+' sleeve','shirt',layer,48,rolled?184:92,(u,v)=>{
  const y=mix(hem(circle*u),1450,v),t=clamp((y-1430)/20);
  // The outer ridges buckle up after the fabric settles on the elbow.
  // Only add material outside the fitted tube so troughs cannot cut skin.
  const a=circle*u;
  let fold=0;
  if(rolled&&y>1080&&y<1250){
   const first=1101+11*s*sin(a)-8*cos(a)+4*sin(2*a);
   const second=1143-14*s*sin(a)+6*cos(2*a);
   const third=1186+16*s*sin(a)+6*sin(3*a+s);
   fold=clamp((y-1080)/24)*clamp((1250-y)/44)*(
    7.4*bell((y-first)/6)+9*bell((y-second)/9)+5*bell((y-third)/16));
  }
  return lerp(tube(a,y,fold),[s*102,y,-35],.96*t*t);
 });
 const cuff=(a,t,r=0)=>{
  const ridge=rolled?1.45*sin(a*5+5*t)+1.25*cos(s*a*2-8*t)+1.95*bell((t-.48+.19*sin(a*2+s))/.1):0;
  return tube(a,hem(a)+height(a)*t,6+1.5*sin(t*PI)+1.5*cos(a*4+2*t)+r+ridge);
 };
 sew(label+' cuff','shirt',layer,48,rolled?24:11,(u,v)=>cuff(circle*u,v));
 sew(label+' cuff lining','shirt',layer,48,11,(u,v)=>tube(circle*u,hem(circle*u)+v*height(circle*u),-1.2),true);
 for(const t of [0,1]){
  sew(label+' cuff fold '+t,'shirt',layer,48,3,(u,v)=>{
   const a=circle*u;
   return lerp(tube(a,hem(a)+height(a)*t,-1.2),cuff(a,t),v);
  },t===1);
  edge(label+' rolled lip '+t,'shirt',layer,64,u=>cuff(circle*u,t),3.4);
  edge(label+' cuff stitch '+t,'shirt',layer,64,u=>cuff(circle*u,t ? .89 : .11,.5),.75);
 }
 edge(label+' cuff join','shirt',layer,16,t=>cuff(s*(1.53+.15*t),t,1),2.1);
 if(rolled){
  // The small overlap sits on the outside of the roll in both profiles.
  // The inner and outer stitch lines follow the same curved surface.
  const flap=(u,v,r=0)=>cuff(s*(1.49+.15*v-.54*u),.025+v*.95,1.1+3.3*u+r);
  sew(label+' cuff overlap','shirt',layer,10,24,flap,s===1);
  sew(label+' cuff return','shirt',layer,3,24,(u,v)=>flap(1,v,-4.6*u),s===1);
  edge(label+' cuff welt','shirt',layer,28,t=>flap(1,t),1.65);
  edge(label+' cuff topstitch','shirt',layer,28,t=>flap(.84,t,.4),.65);
 }
 edge(label+' armhole seam','shirt',layer,40,t=>tube(s*mix(-.9,PI+.9,t),1344+75*sin(PI*t),1),1.35);
}

function fastening(kit,name,p,r){
 const {sew,edge}=kit;
 const [x,y,z]=p;
 sew(name,'button','band',20,8,(u,v)=>{
  const a=circle*u,b=(v-.5)*PI*.993;
  return [x+r*sin(a)*cos(b),y+r*sin(b),z+r*.49*cos(a)*cos(b)];
 });
 edge(name+' rim','buckle','band',24,u=>[x+r*.81*cos(circle*u),y+r*.81*sin(circle*u),z+r*.30],r*.105);
}

function uniform(kit,skin,tailored){
 const {sew,edge}=kit;
 const lower=form({...skin,triangles:skin.triangles.filter(t=>t.some(i=>skin.areas[i]==='core'))},'shirt',[
  [930,0,-126,114,154],[1000,0,-111,113,148],[1060,0,-99,114,138],
  [1126,0,-106,113,134],[1178,0,-119,112,143],[1240,0,-132,112,152],
  [1290,0,-139,106,159],[1345,0,-141,84,167],[1385,0,-133,76,165],
  [1411,0,-118,62,157],[1433,0,-104,59,139],[1456,0,-91,61,105],
  [1479,0,-83,63,74],[1505,0,-66,63,62]
 ],.79,(a,y)=>1.2*sin(8*a-y*.013)+.9*cos(12*a+.02*y),96);
 // Open placket and fold-down collar. The back portrait shows a high
 // stand, the two profiles show the rise toward the nape.
 // The collar follows the narrowing neck. Trace the skin contact from
 // the button side to the nape in portrait and profile. Constrain the
 // turned edge separately, since it hangs forward of the stand.
 const stand=[
  [0,0,1457,59],[.23,24,1461,57],[.55,44,1473,48],
  [.9,57,1491,33],[1.23,63,1503,13],[1.57,64,1511,-6],
  [1.95,59,1517,-24],[2.54,38,1520,-45],[PI,0,1521,-55]
 ];
 const gap=y=>tailored?.123*clamp((y-1427)/22)+.183*clamp((y-1448)/14):.174*clamp((y-1425)/26);
 const rise=a=>section(stand,Math.acos(cos(a)))[1];
 const shirt=(a,y,r=0)=>{
  const [x,h,z]=section(stand,Math.acos(cos(a)));
  const low=lower(a,y,r),side=Math.sign(sin(a));
  const t=clamp((y-1416)/(h-1416));
  const u=t**2.05;
  const flare=5*bell((y-1470)/18)*sin(a)**4+13*bell((y-1436)/17)*sin(a)**6;
  return lerp([low[0]+flare*side,y,low[2]],[x*side+r*sin(a),y,z+r*cos(a)],u);
 };
 const linen=(a,y,r=0)=>{
  if(!tailored)return shirt(a,y,r);
  const [x,,z]=shirt(a,y,r);
  // Open facings turn toward the first button and thicken over the chest.
  const front=bell(Math.acos(cos(a))/.33);
  const fall=clamp((y-1360)/56);
  const roll=front*fall*(9.8+6*bell((y-1449)/16)+1.1*sin(a*28+y*.11));
  // Between 100° and 130° the right scapula projects 2 mm
  // through the fitted cloth. Add ease around that cross section.
  const turn=Math.atan2(x,z);
  const ease=(turn>0?6.1:2.1)*bell((Math.abs(turn)-1.97)/.43)*bell((y-1478)/20);
  return [x-3*front*fall+ease*sin(turn),y,z+roll+ease*cos(turn)];
 };
 const body=(u,v,r=0)=>{
  const height=rise(mix(.174,circle-.174,u)),y=mix(934,height,v),a=mix(gap(y),circle-gap(y),u);
  return linen(a,y,r);
 };
 sew('Linen shirt','shirt','shirt',96,126,body);
 sew('Shirt facing','shirt','shirt',96,14,(u,v)=>body(u,.87+.13*v,-.5),true);
 for(const [s,label] of sides){
  if(tailored){
   // Turn the sloping shoulder back under the stand. The open boundary
   // of the old shirt stopped short of the neck at both side seams.
   const shoulder=(u,v)=>{
    const p=body(s===1?u*.5:1-u*.5,1);
    const a=.174+(PI-.174)*u;
    const q=shirt(s*a,p[1]-19,-.28);
    const out=4*bell((a-PI/2)/.96)*sin(PI*v);
    return [mix(q[0],p[0],v)+s*out,mix(q[1],p[1],v),mix(q[2],p[2],v)];
   };
   sew(label+' shoulder backing','shirt','shirt',48,8,shoulder,s<0);
  }
  const placket=(u,v)=>{
   const y=1323+(tailored?136:127)*v;
   return linen(s*(gap(y)+(tailored?.127:.142)*u),y,3.4+1.05*sin(PI*u));
  };
  sew(label+' placket','shirt','shirt',4,32,placket,s<0);
  edge(label+' placket edge','shirt','shirt',30,t=>placket(.97,t),1.45);
  edge(label+' placket lip','shirt','shirt',30,t=>placket(.006,t),1.15);
  if(tailored){
   // Fold the placket back to the chest. Seen obliquely the slit
   // otherwise exposes the inside of the opposite sleeve.
   const turn=(u,v)=>{
    const y=1424+78*v;
    const p=linen(s*gap(y),y,3.3);
    const a=clamp((y-1458)/39);
    const tip=[s*(33+27*a+3*sin(PI*a)),y,70-40*a-14*a*a];
    const outer=lerp(p,tip,clamp((y-1457)/5));
    const inner=[outer[0]+s*(2-4*a),y,30-19*a];
    return [mix(outer[0],inner[0],u)+s*2.4*sin(PI*u),y,mix(outer[2],inner[2],u)];
   };
   sew(label+' placket return','shirt','shirt',8,26,turn,s>0);
   sew(label+' placket lining','shirt','shirt',8,26,(u,v)=>{
    const [x,y,z]=turn(u,v);return [x+s*.26,y,z];
   },s<0);
   continue;
  }
  const collar=(u,v,r=0)=>{
   const a=mix(.247+.009*(1-v),PI,u);
   const y=rise(a)+1-22*(1-v)-5.5*(1-v)*clamp(1-u/.125);
   const [x,,z]=shirt(s*a,y,2+3*sin(PI*v)+9*(1-v)+r);
   return [x-s*10*bell((u-.15)/.18)*(1-v),y,z+5*bell((u-.09)/.11)*(1-v)];
  };
  sew(label+' collar','shirt','shirt',45,9,collar,s<0);
  sew(label+' inner stand','shirt','shirt',45,9,(u,v)=>shirt(s*mix(.174,PI,u),rise(mix(.174,PI,u))+2-36*(1-v),-.5),s>0);
  sew(label+' inner collar','shirt','shirt',45,9,(u,v)=>collar(u,v,-1.7),s>0);
  sew(label+' collar return','shirt','shirt',45,4,(u,v)=>{
   const a=mix(.256,PI,u),p=collar(u,0);
   return lerp(shirt(s*a,p[1],-1),p,v);
  },s<0);
  edge(label+' collar fold','shirt','shirt',47,t=>collar(t,1),2.6);
  edge(label+' collar point','shirt','shirt',15,t=>collar(0,t),1.75);
  edge(label+' collar hem','shirt','shirt',47,t=>collar(t,0),1.65);
  edge(label+' collar stitching','shirt','shirt',47,t=>collar(t,.14,.9),.6);
 }
 if(tailored){
  marrCollar(kit,shirt,section);
  marrButtons(kit,linen,gap);
 }else{
  fastening(kit,'Shirt placket button',shirt(-.055,1418,6.8),5.2);
  fastening(kit,'Shirt collar button',shirt(.159,1446,6.8),5.1);
 }

 // The V begins at row 188, with five buttons 59 mm apart.
 // Both front points hang below the single back edge of the waistcoat.
 const hem=a=>986-46*bell((abs(a)-.27)/.29)+27*bell(a/.14)+10*sin(a)**2;
 const opening=y=>tailored?.237*clamp((y-1308)/128)+.054*clamp((y-1408)/27)+.169*clamp((y-1437)/21):.287*clamp((y-1308)/127);
 const vest=(a,y,r=0)=>{
  const bottom=clamp((1110-y)/107);
  const crumple=bell((y-1117)/64)*(2*sin(7*a+.101*y)+1.45*sin(.151*y-5*a));
  const cap=4*bell((y-1432)/19)*sin(a)**6;
  return shirt(a,y,8+cap+bottom*(9+6*sin(a)**2)+8*bell((y-953)/38)*bell(a/.67)+crumple+r);
 };
 for(const [s,label] of sides){
  // Two halves meet below each armhole. Vary the missing arc
  // across the top 200 mm to curve around the deltoid.
  const cut=(y,back)=>{
   const t=clamp((y-1254)/184);
   return (back ? .786 : .687)*Math.sqrt(4*t*(1-t))*(.934+.2*t);
  };
  const shoulder=t=>mix(1254,1438,(1-cos(PI*t))/2);
  const panel=(u,v,r=0,back=false)=>{
   const t=(back?1+u:u)*PI/2,lower=hem(t),upper=rise(back?t:mix(.287,PI/2,u))-(tailored?13+10*bell((t-PI/2)/.61):18);
   const y=v<.5?mix(lower,1254,v*2):v<.9?shoulder((v-.5)/.4):mix(1438,upper,(v-.9)/.1);
   const a=back?mix(PI/2+cut(y,back),PI,u):mix(opening(y),PI/2-cut(y,back),u);
   return vest(s*a,y,r);
  };
  if(tailored){
   // Continue the waistcoat a few mm under the roll. Taper toward
   // the collar instead of ending on a raised open ridge.
   const seam=(t,r=0,shift=0)=>{
    // Use the actual panel through its final row. Beyond this the
    // fabric returns under the collar and no topstitch is visible.
    const u=.046*t+shift;
    return panel(u>=0?u:1+u,.9+.1*t,r,u>=0);
   };
   edge(label+' shoulder join','vest','jacket',32,t=>seam(t,.52),1.15);
   for(const side of [-1,1])edge(label+' shoulder topstitch '+side,'thread','jacket',33,t=>seam(t,.45,side*.024),.41);
   for(const back of [false,true]){
    const name=label+(back?' rear':' front')+' neckline';
    sew(name,'vest','jacket',32,10,(u,v)=>{
     const p=panel(u,1,0,back);
     const a=(back?1+u:u)*PI/2;
     const blend=bell((a-PI/2)/.78);
     const x=p[0]-s*v*(.066*p[0]*s+7.8*blend);
     return [x,p[1]+v*(2.9+7.5*blend),p[2]-v*(7.3*cos(a)+1.7)];
    },s<0);
   }
  }
  for(const back of [false,true]){
   const name=label+(back?' back':' front');
   sew(name+' waistcoat','vest','jacket',32,120,(u,v)=>panel(u,v,0,back),s<0);
   edge(name+' waistcoat hem','vest','jacket',40,t=>panel(t,0,0,back),2);
   edge(name+' hem stitch','thread','jacket',40,t=>panel(t,.012,1,back),.91);
   edge(name+' armhole','vest','jacket',48,t=>{
    const y=shoulder(t);
    return vest(s*(PI/2+(back?1:-1)*cut(y,back)),y,1.5);
   },2.45);
  }
  if(tailored){
   for(const [name,dir] of [['front',-1],['rear',1]]){
    edge(label+' '+name+' armhole piping','thread','jacket',54,t=>{
     const y=shoulder(t);
     return vest(s*(PI/2+dir*(cut(y,dir>0)+.048)),y,1.8);
    },.64);
   }
  }
  edge(label+' waistcoat front','vest','jacket',98,t=>panel(0,t),2.3);
  edge(label+' waistcoat facing','thread','jacket',98,t=>panel(.016,t,.8),.95);
  for(const [j,a] of [.70,2.49].entries()){
   edge(label+' dart '+j,'vest','jacket',52,t=>vest(s*(a+.085*sin(PI*t)),mix(hem(a),1368,t),.5),1.45);
   edge(label+' dart stitch '+j,'thread','jacket',52,t=>vest(s*(a+.104*sin(PI*t)),mix(hem(a),1368,t),1),.74);
  }
  for(const chest of s<0?[true,false]:[false]){
   const name=label+(chest?' breast':' waist')+' welt';
   const welt=(u,v,r=0)=>vest(s*(.37+u*(chest ? .47 : .65)),(chest?1321:1056)+16*v+u*(chest?4:14),5+r);
   sew(name,'vest','jacket',16,4,welt,s<0);
   for(const v of [0,1])edge(name+' edge '+v,'thread','jacket',16,t=>welt(t,v,.36),1.29);
   edge(name+' opening','vest','jacket',16,t=>welt(t,.79,1),2.85);
  }
 }
 for(let i=0;i<5;i++){
  const y=1275-59*i;
  fastening(kit,'Waistcoat button '+(i+1),vest(-.065,y,4.6),9.25);
  edge('Buttonhole '+i,'thread','jacket',6,t=>vest(-.04-.14*t,y,1.5),1.23);
 }
 edge('Waistcoat centre back','vest','jacket',65,t=>vest(PI,mix(hem(PI),1502,t),1),2);
 if(tailored)for(const dir of [-1,1]){
  edge('Back shoulder topstitch '+dir,'thread','jacket',56,t=>vest(PI+dir*.043,mix(1270,1503,t),1.2),.46);
 }
 const adjust=(u,v,r=0)=>vest(PI+1.14*(u-.5),1056+29*v,5+r);
 sew('Back adjuster','vest','band',30,5,adjust);
 for(const i of [0,1]){
  edge('Adjuster hem '+i,'thread','band',32,t=>adjust(t,i,1),.85);
  for(const j of [0,1])edge('Adjuster cross '+i+j,'thread','band',10,t=>adjust(i*.73+.037+t*.194,j?1-t:t,1),.95);
 }
 for(const t of [0,1]){
  edge('Adjuster bar '+t,'buckle','band',12,u=>adjust(.414+.172*u,t?1.07:-.07,3),2.65);
  edge('Adjuster rail '+t,'buckle','band',12,u=>adjust(.414+.172*t,mix(-.07,1.07,u),3),2.65);
 }
}

export function marrWardrobe(data,skin,tailored=false,rolled=false){
 if(data.meta.role!=='marr'||!skin.areas)throw Error('Expected fitted Marr with body region tags');
 const meshes=[],kit=workshop(meshes);
 for(const [s,label] of sides){
  const shoe=footwear(kit,skin,s,label);
  trousers(kit,skin,s,label,shoe);
  sleeve(kit,skin,s,label,tailored,rolled);
 }
 // Under the apron the trouser seat is inferred. Enclose the hips
 // across the inseam and bring the waistband up under the shirt.
 const seat=form(skin,'Trouser seat',[
  [778,0,-82,99,169],[824,0,-101,109,174],[877,0,-132,112,169],
  [926,0,-128,112,159],[970,0,-118,114,149]
 ],.77);
 kit.sew('Trouser seat','trouser','trousers',72,40,(u,v)=>seat(circle*u,mix(784,970,v)));
 kit.sew('Trouser waist','trouser','trousers',72,6,(u,v)=>seat(circle*u,mix(944,970,v),1.7));
 apron(kit);
 uniform(kit,skin,tailored);
 return meshes;
}
