// Arrivals father, 01. The short dark curls turn back above the ear.
// Use the fitted scalp for each root and the traced outer envelope for
// volume. Angles run from front through his right temple to the nape.
import {radialField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';

const {PI,abs,sin,cos,min,max,hypot,atan2,exp}=Math;
const rad=PI/180,turn=2*PI;
const origin=[0,1613,5],radii=[75,95,94];
const smooth=v=>{const q=max(0,min(1,v));return q*q*(3-2*q)};
const unit=p=>{const r=hypot(...p);return p.map(v=>v/r)};
const mix=(x,y,q)=>x+(y-x)*q;
const bell=t=>exp(-t*t);
const vector=(a,b)=>[sin(rad*a)*sin(rad*b),cos(rad*b),cos(rad*a)*sin(rad*b)];
const angles=([x,y,z])=>[atan2(x,z)/rad,atan2(hypot(x,z),y)/rad];

// Colatitudes of the two hairlines read from face-1, 3, 4 and 5.
// The forelock bows down at (230,98) and rises at (302,85).
// The profile sideburns descend to (279,231) and (231,230) just
// forward of the helix. Keep the helix visible below the wisps.
const edges=[
 [0,55,55],[9,56,54],[17,57.5,53],[25,58,53],[34,60.5,54.5],
 [42,64,58],[48,67,65],[53,70,71],[57,76,75],[60,82,80],
 [63,91,90],[65,98,97],[69,99,98],[72,98,97],[75,95,94],
 [78,92,92],[82,88,87],[87,85,85],[94,85,85],[99,87,87],[102,89,89],
 [105,96,95],[108,109,108],[112,124,123],[118,132,132],
 [128,139,139],[142,144,144],[162,147.6,147.6],[180,149.4,149.4]
];
function edge(a){
 const t=patternRow(edges,abs(a));
 return t[a>=0?0:1]+(.62*sin(.5*a)+.35*sin(1.11*a))*smooth((180-abs(a))/9);
}

// Outer clearance in mm along measured scalp rays. Columns are front,
// front oblique, temple, side, rear oblique, rear quarter, centre back.
// The back of his head needs much more depth than the flat crown.
const clearance=[
 [0,5,5,5,5,5,5,5],[10,3,4,5,6,6,6,6],[20,5,6,7,8,8,7,7],
 [30,7,10,10,8,10,12,10],[40,9,12,13,11,14,15,13],
 [50,11,17,18,14,18,19,14],[60,9,17,22,19,25,24,18],
 [70,8,13,19,18,25,29,18],[80,6,9,14,16,26,32,21],
 [90,5,7,8,12,26,35,24],[100,4,5,5,8,26,35,27],
 [110,4,5,5,7,25,35,29],[120,4,5,5,7,22,35,31],
 [130,4,5,5,7,20,33,32],[140,3,3,3,4,10,24,28],[150,2,2,2,2,3,7,11]
];
function volume(a,b){
 const values=patternRow(clearance,b),j=min(5,Math.floor(abs(a)/30));
 const width=mix(values[j],values[j+1],smooth(abs(a)/30-j));
 const ear=2.1*bell((abs(a)-98)/28)*bell((b-81)/17);
 const crest=1.55*bell(a/30)*bell((b-54)/9);
 const wave=(.68*sin(.27*b+.16*a)+.43*cos(.34*b-.24*a))*smooth((180-abs(a))/9);
 return max(1,width+wave-ear-crest-1.15-1.2*bell((b-28)/21)-1.5*bell((abs(a)-171)/34)*bell((b-90)/33));
}

function scalp(skin){
 const head=radialField(skin,origin,radii);
 // Cache the radial relief at one degree intervals. Root seating below
 // the skin uses the full mesh independently of this interpolation.
 const table=Array.from({length:360},()=>new Float64Array(156));
 function lookup(a,b){
  const i=(a+360)%360;
  if(!table[i][b]){
   const v=vector(a,b);
   const len=hypot(...v.map((x,k)=>x*radii[k]));
   table[i][b]=head(v)*len;
  }
  return table[i][b];
 }
 function point(a,b,extra=0,root=false,absolute=false){
  const q=vector(a,b),v=q.map((s,i)=>s*radii[i]),len=hypot(...v);
  const i=Math.floor(a),j=Math.floor(b);
  const row=k=>mix(lookup(i,k),lookup(i+1,k),a-i);
  const skinDepth=root?head(q)*len:mix(row(j),row(j+1),b-j);
  if(root||absolute){
   const at=skinDepth+(root?-1.55:extra);
   return v.map((x,k)=>origin[k]+x*at/len);
  }
  const dist=edge(a)-b;
  const ridge=volume(a,b);
  const pad=mix(-1.35,max(.6,ridge-4.9),smooth(dist/(9+4*smooth((b-96)/30))));
  const at=skinDepth+pad+extra;
  return v.map((x,k)=>origin[k]+x*at/len);
 }
 return point;
}

// Soften the change of tangent as a stroke leaves the scalp and
// crosses an adjacent curl. Keep the seated root and free tip fixed.
function fair(path){
 for(let j=0;j<2;j++){
  path=path.map((p,i)=>!i||i===path.length-1?p:p.map((v,k)=>
   .48*v+.26*(path[i-1][k]+path[i+1][k])));
 }
 const points=[path[0]];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  if(hypot(...b.map((v,k)=>v-a[k]))>5.5)points.push(b.map((v,k)=>(v+a[k])*.5));
  points.push(b);
 }
 return points;
}

function cap(at){
 const vertices=[at(0,0)],triangles=[],m=126;
 // Put more columns at the steep cut either side of the ears.
 const meridians=[];
 for(let a=-180;a<180;){
  meridians.push(a);
  const side=abs(a);
  const steep=(side>56&&side<74)||(side>99&&side<116);
  a+=steep?.25:1;
 }
 const n=meridians.length;
 for(let j=1;j<=m;j++)for(let i=0;i<n;i++){
  const a=meridians[i],k=j/m;
  const b=56*k+(edge(a)-56)*(1.5*k*k-.5*k**3);
  const id=vertices.push(at(a,b))-1,next=i===n-1?id-n+1:id+1;
  if(j===1)triangles.push([0,id,next]);
  else triangles.push([id-n,id,next],[id-n,next,next-n]);
 }
 return {name:'Father · short wave foundation',kind:'roots',control:'mass',layer:'hair',vertices,triangles};
}

// Construct the guide tangent in 3D so a lock can cross the top of the
// head without wrapping in longitude. A cowlick sits just to his right
// on face-4. The front wave parts on the opposite side.
function comb(v,spin){
 const [x,y,z]=v;
 const back=smooth((-z+.03)/.58),top=smooth((y-.28)/.5);
 const part=smooth((x+.43)/.39);
 const front=[mix(-.52,.78,part)-.65*top,.86-.18*top,-.42-top];
 const temple=[.22*x,-.31,-1];
 const fringe=smooth((z-.16)/.5);
 const g=front.map((s,i)=>mix(temple[i],s,fringe+top*(1-fringe)));
 const u=x-.107,w=y-.708,r=hypot(u,w);
 const twist=bell(r/.5),sweep=[u*.71+twist*w,-.89+twist*(.95-u*1.48),-.72];
 const d=g.map((s,i)=>mix(s,sweep[i],back));
 const tangent=unit([v[1]*d[2]-v[2]*d[1],v[2]*d[0]-v[0]*d[2],v[0]*d[1]-v[1]*d[0]]);
 const along=[tangent[1]*z-tangent[2]*y,tangent[2]*x-tangent[0]*z,tangent[0]*y-tangent[1]*x];
 return [along.map((s,i)=>s*cos(spin)+tangent[i]*sin(spin)),
  tangent.map((s,i)=>s*cos(spin)-along[i]*sin(spin))];
}

export function fatherHair(skin){
 const at=scalp(skin),out=[cap(at)];
 let seed=932375;
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 let group=0;
 function tuft(a,b,rim=false){
  const anchor=vector(a,b),side=abs(a);
  const temporal=side>56&&side<111&&b>75;
  const front=side<55&&b>29;
  const short=temporal||b>120;
  const [dir,across]=comb(anchor,(random()-.5)*1.16);
  const phase=random()*turn,cycles=.69+.64*random();
  const span=(short?15:front?30:26)+random()*(short?8:17);
  const size=(short?1.63:front?4.9:4.15)*(.65+.73*random());
  const count=rim?5:8;
  const hue=random(),coil=random()<.36;
  const lift=(short?1.4:3.6)+random()*(short?1.7:2.8);
  const id=group++;
  for(let j=0;j<count;j++){
   const loose=j===count-1&&random()<(rim?.63:.39);
   const splay=(random()-.5)*(short?4:6);
   const lead=(random()-.5)*6;
   const len=span*(.84+.39*random()),phi=phase+.42*(random()-.5);
   const puff=lift*(.66+.44*random())+(loose?1.2+3.1*random():0);
   const width=(loose?.07+.073*random():.23+.34*random())*(short?.76:1);
   const path=[];
   const segments=short?19:26;
   for(let k=0;k<=segments;k++){
    const t=k/segments,h=smooth(t/.29),theta=phi+turn*cycles*t;
    const bend=size*(sin(theta)-sin(phi))*h;
    const along=lead+t*len+size*(coil?1.42:.56)*(cos(theta)-cos(phi))*h;
    const acrossMm=splay*(.79+.38*t)+bend+(.48+.39*loose)*sin(11*t+phi);
    const q=anchor.map((n,i)=>n+(dir[i]*along+across[i]*acrossMm)/89);
    const [u,w]=angles(q),limit=edge(u);
    const lat=min(w,limit-(rim?1.6:2.2));
    const seat=h<1?at(u,lat,0,true):null;
    if(!k){path.push(seat);continue}
    const height=puff*(.32+.68*sin(PI*t))+.85*sin(theta)+.36*cos(13*t+.9*phi);
    const dx=u<0?188+u:u-172;
    const whorl=bell(dx/12)*bell((lat-43.5-.36*dx)/3.4);
    const surface=at(u,lat,height-8*whorl);
    path.push(h===1?surface:surface.map((n,i)=>mix(seat[i],n,h)));
   }
   const m=strand('Father · wave '+id+' / '+j,'wave',fair(path),width,.63*hue+.37*random());
   m.control=loose?'ends':'hair';
   m.silver=(temporal?.065:.015)*(1+random());
   out.push(m);
  }
 }
 // Spread normal locks by equal area on the underlying sphere.
 for(let i=0;i<820;i++){
  const a=((i*137.507764+random()*6)%360)-180;
  const b=Math.acos(1-(i+.6)*1.83/820)/rad;
  if(b<edge(a)-3)tuft(a,b);
 }
 for(let j=0;j<151;j++){
  const a=-180+360*(j+random()*.63)/151;
  tuft(a,edge(a)-1.9-4.1*random(),true);
 }
 // Locks traced in scalp coordinates. Each node is longitude,
 // colatitude and stand-off from the scalp in mm. The longer waves
 // cross the hairline and roll over the neighbouring locks.
 function lock(nodes,n,spread,size,grey=.01){
  const curve=nodes.map((p,i)=>[i,...p]),id=group++;
  const steps=6*(nodes.length-1);
  for(let j=0;j<n;j++){
   const loose=j%7===1;
   const phase=random()*turn,f=.78+random()*.22;
   const a=(random()-.5)*2,b=(random()-.5)*2,h=(random()-.5)*1.7;
   const width=size*(loose?.42:.76+.59*random());
   const path=[];
   for(let k=0;k<=steps;k++){
    const t=k/steps,s=(nodes.length-1)*t*f;
    const [u,v,z]=patternRow(curve,s);
    const w=spread*(1-.37*t+.2*loose);
    const theta=u+w*(a+.24*sin(8*t+phase));
    const lat=v+w*(b+.2*cos(13*t+phase));
    const height=z+w*(h+.23*sin(9*t+phase))+(loose?1.7:0);
    const rear=smooth((abs(theta)-114)/25);
    const relief=1-.59*smooth((67-abs(theta))/43)*smooth((65-lat)/9)
     -.165*rear*smooth((115-lat)/27)
     -.15*bell((abs(theta)-107)/25)*bell((lat-78)/20);
    path.push(at(theta,lat,mix(-1.5,max(.32,height*relief),smooth(t/.24)),!k,true));
   }
   const mesh=strand('Father · roll '+id+' / '+j,'wave',fair(path),width,.1+.9*random());
   mesh.control=loose?'ends':'hair';
   mesh.silver=grey*random();
   out.push(mesh);
  }
 }
 // Two staggered breaks across face-1, at x=231 and x=304.
 lock([[-22,47,0],[-17,48,8],[-8,46,14],[4,49,15],[16,56,12],[27,55,12],[35,47,10]],63,3.5,.29);
 lock([[-13,49,0],[-7,51,5],[2,51,10],[9,56,7],[18,57,6],[24,54,6]],25,2.3,.162);
 lock([[0,51,0],[3,44,12],[13,43,14],[22,51,15],[37,57,17],[48,51,18],[47,44,14]],49,4.1,.35);
 lock([[15,56,0],[25,55,10],[37,60,13],[46,59,16],[55,53,14],[64,58,12]],52,3.4,.35);
 lock([[-11,47,0],[-19,40,11],[-33,42,17],[-44,54,17],[-55,56,14],[-61,49,13]],54,4,.37);
 lock([[-27,52,0],[-30,51,7],[-38,57,9],[-49,59,13],[-63,53,15]],34,3.3,.31);
 lock([[28,39,0],[16,35,8],[-6,38,12],[-24,31,10],[-38,34,11]],36,3.9,.35);
 for(const sign of [-1,1]){
  const curl=(nodes,...params)=>lock(nodes.map(([u,v,z])=>[sign*u,v,z]),...params);
  // Irregular wisps breaking up the forehead edge.
  for(let i=0;i<16;i++){
   const a=i*3.47+random()*3.8,b=edge(sign*a),d=random()<.36?-1:1;
   const h=.12+1.44*random(),q=.5+random()*5;
   curl([[a,b-2,0],[a+d,b,2],[a+q*d,b+h,2],[a+(q+1)*d,b+h-1,3],[a+(q+3)*d,b-1,5]],4,1.22,.101);
  }
  curl([[52,63,0],[58,68,8],[69,72,13],[79,69,16],[90,62,17],[102,64,17]],41,3.5,.31,.04);
  curl([[48,62,0],[54,62,6],[61,61,15],[76,54,17],[84,47,13],[99,48,14]],46,3.7,.34);
  curl([[56,72,0],[63,75,6],[75,78,10],[87,75,11],[100,70,15]],38,3.5,.33,.10);
  curl([[60,81,0],[69,85,5],[77,84,8],[87,81,9],[97,79,11],[110,83,14]],32,3.3,.32,.12);
  // Taper the two sideburns down to y230 on faces 3 and 5.
  for(let j=0;j<9;j++){
   const a=64+j*1.2,h=107+random()*4-1.24*abs(a-68);
   curl([[a+2,86,0],[a,91,3],[a-.8,95,4],[a+.4,100,3],[a-.8,h,1.4]],12,1.84,.23,.14);
  }
  for(let j=0;j<8;j++){
   const a=75+3.85*j,b=edge(sign*a);
   curl([[a,b-4,0],[a+1,b-.5,3],[a+4,b+1.9,2],[a+6,b+2.2,.5]],8,2,.18,.08);
  }
  // Wave behind the ear and loose hairs over the neck.
  curl([[92,74,0],[106,74,18],[113,81,23],[118,91,26],[130,95,31],[142,88,31]],38,4,.35);
  curl([[112,93,0],[111,104,16],[116,115,21],[125,121,24],[138,119,30]],31,3.7,.32);
  for(let j=0;j<8;j++){
   const a=111+7.8*j,b=edge(sign*a)-1.8;
   curl([[a,b-12,0],[a-2,b-6,5],[a,b-2,6],[a+5,b,4],[a+9,b-1,2]],9,1.4,.17);
  }
 }
 for(const sign of [-1,1]){
  const arc=(nodes,...args)=>lock(nodes.map(([a,b,d])=>[sign*a,b,d]),...args);
  arc([[89,83,0],[92,85,4],[98,87,4],[103,90,3],[104,97,2]],25,1.7,.24,.08);
  arc([[72,90,0],[78,90,4],[83,87,4],[89,87,3],[95,87,3]],28,1.5,.24,.07);
  arc([[49,64,0],[54,68,6],[56,73,5],[61,79,5],[71,81,6],[78,77,10]],31,3.1,.25,.16);
  arc([[51,65,0],[52,69,2],[54,75,2],[59,78,3],[64,76,5]],23,1.9,.18,.12);
  arc([[104,100,0],[106,104,4],[107,111,4],[109,118,3],[110,122,2]],13,1.83,.19,.05);
  arc([[114,109,0],[112,116,6],[114,126,6],[119,132,4],[126,133,4]],25,3.4,.25,.05);
  arc([[152,123,0],[160,134,24],[167,140,15],[177,142,8],[185,143,4]],24,2.1,.22);
 }
 // Rolls fan away from the small part in face-4. Extend guides
 // over 180° to carry the wave across the back without a join.
 lock([[173,43,0],[177,37,11],[188,38,13],[197,48,16],[210,53,20],[216,47,16]],52,3.7,.38);
 lock([[176,45,0],[178,50,14],[188,58,20],[196,56,20],[206,50,19]],43,3.8,.37);
 lock([[167,41,0],[161,44,14],[155,54,19],[145,59,22],[132,53,20]],48,4.1,.37);
 lock([[171,48,0],[166,52,17],[169,61,19],[175,67,20],[185,66,22],[192,72,27]],39,3.9,.38);
 lock([[142,59,0],[148,65,28],[159,65,25],[166,71,22],[164,82,25],[157,86,31]],46,3.8,.37);
 lock([[212,67,0],[203,67,30],[197,78,27],[189,86,23],[176,84,23],[168,88,24]],51,4.3,.36);
 lock([[127,82,0],[136,85,32],[146,94,36],[156,98,34],[169,95,25],[177,100,26]],52,4.8,.37);
 lock([[230,91,0],[221,92,35],[211,99,37],[201,103,34],[190,101,27],[182,107,28]],48,4.7,.37);
 lock([[157,108,0],[166,108,30],[177,114,30],[191,114,31],[201,120,32]],39,4.3,.34);
 lock([[190,118,0],[174,118,28],[166,125,32],[153,128,32],[144,125,31]],38,4.5,.34);
 // A few loose arcs over the crest and at the break on his left.
 lock([[27,36,0],[11,31,8],[-6,22,8],[-27,22,10],[-49,34,8]],7,2.1,.118);
 lock([[-8,30,0],[-29,23,9],[-55,22,9],[-66,31,12],[-69,43,9]],5,1.8,.125);
 lock([[-21,44,0],[-29,38,13],[-39,42,20],[-54,44,16],[-63,40,13]],11,1.9,.132);
 lock([[36,47,0],[45,45,14],[51,50,17],[63,43,18],[67,41,11]],8,2.2,.137);
 // Fine crossing hairs soften the roots below the broad forelock.
 lock([[-25,50,0],[-22,52,3],[-17,54,4],[-11,53,5],[-5,48,9]],11,1.8,.12);
 lock([[-14,51,0],[-10,54,4],[-4,54,6],[4,51,7],[11,53,8]],14,2.25,.11);
 lock([[-19,51,0],[-13,54,4],[-11,55,4],[-8,54,6],[-3,51,8]],6,1.35,.089);
 lock([[-23,51,0],[-20,54,3],[-18,56,4],[-16,56,4],[-10,52,5]],4,1.3,.08);
 lock([[-7,52,0],[-2,55,4],[4,54,5],[9,57,7],[17,59,5],[23,57,6]],9,1.68,.093);
 lock([[3,51,0],[8,54,4],[11,57,5],[18,58,6],[29,53,7]],13,1.54,.095);
 return out;
}
