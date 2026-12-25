import {depthField} from './cast-strands.mjs';
import {grid,cord} from './tailor-coat.mjs';
import {patternRow,panelEdges,trimPanel} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';
import {lowerShells,bootAt,trouserEnd} from './kez-lower.mjs';

const {abs,sin,cos,PI}=Math;
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const depth=(mesh,fn)=>depthField({...mesh,vertices:mesh.vertices.map(fn)});
const reverse=([x,y,z])=>[x,y,-z];

// Turn a visible raised edge back onto its support. Trace the original
// winding in reverse and close each border, including periodic seams.
function backing(m,inside){
 const n=m.vertices.length;
 const lookup=new Map(m.vertices.map((p,i)=>[p,i]));
 const loops=panelEdges(m);
 const triangles=m.triangles.map(([a,b,c])=>[c+n,b+n,a+n]);
 for(const loop of loops)for(const [i,p] of loop.entries()){
  const a=lookup.get(p),b=lookup.get(loop[(i+1)%loop.length]);
  triangles.push([a,a+n,b+n],[a,b+n,b]);
 }
 return {...m,vertices:m.vertices.concat(m.vertices.map(inside)),triangles:m.triangles.concat(triangles)};
}
function canvas(mesh,add,line){
 const front=depthField(mesh),back=depth(mesh,reverse);
 const lining=trimPanel(mesh,(_,y)=>166-y);
 const turn=backing(lining,([x,y,z])=>[x-(x-Math.sign(x)*137)*.018,y,z-(z+48)*.013]);
 // Reuse the outer triangles of the trousers once.
 turn.triangles=turn.triangles.slice(lining.triangles.length);
 add({...turn,name:'Inside trouser hems',kind:'under'});
 const ends=panelEdges(mesh).filter(loop=>loop[0][1]<300);
 for(const loop of ends){
  const side=Math.sign(loop[0][0]);
  // Follow the actual folded hem around each boot shaft. A return on
  // the inside shades the upper edge of the sole when viewed upwards.
  const angles=loop.map(([x,,z])=>[Math.atan2((x-137*side)/66,(z+48)/95),Math.hypot((x-137*side)/66,(z+48)/95)]);
  const hem=(t,lift)=>{
   const a=2*PI*t;
   let sum=0,weight=0;
   for(const [theta,r] of angles){
    const d=Math.cos(a-theta);
    if(d<.977)continue;
    const k=(d-.977)**3;
    sum+=k*r;weight+=k;
   }
   const x=137*side+(66*sum/weight+lift)*sin(a),z=-48+(95*sum/weight+lift)*cos(a);
   return [x,trouserEnd(x,z),z];
  };
  const band=(t,u)=>{
   const [x,y,z]=hem(t,1.1+1.1*sin(PI*u));
   return [x,y+u*21,z-u*Math.max(0,z-1)*.05];
  };
  const inner=([x,y,z])=>[x-.035*(x-137*side),y,z-.031*(z+48)];
  add(backing(grid('Ankle band '+side,'hem','trousers',96,5,band),inner));
  for(const h of [.1,.87])add(backing(grid('Ankle stitching','flax','trousers',108,2,(t,u)=>{
   const [x,y,z]=band(t,h+.068*(u-.5));
   return [x+.8*sin(2*PI*t),y,z+.8*cos(2*PI*t)];
  }),inner));
 }
 for(const side of [1,-1]){
  // Pentagonal pockets span most of each back panel, ending just above
  // the seat crease. Build the inner and outer topstitch independently.
  const pocket=(u,v)=>{
   const x=side*(69+105*u+6*(1-v));
   const bottom=741+19*abs(2*u-1);
   const y=bottom+(854-bottom)*v+3*u;
   return [x,y,-back(x,y)-1.4-2*sin(PI*u)*sin(PI*v)];
  };
  add(backing(grid('Rear patch '+side,'patch','trousers',32,26,pocket,side>0),([x,y,z])=>[x,y,z+1.9]));
  for(const gap of [.018,.06]){
   for(const u of [gap,1-gap])line('Pocket sides','flax',path(30,t=>pocket(u,t)),.86);
   for(const h of [gap,1-gap])line('Pocket edge','flax',path(34,t=>pocket(t,h)),.86);
  }
  const out=depth(mesh,([x,y,z])=>[z,y,x*side]);
  const stitch=(t,u)=>{
   const y=125+734*t;
   const z=patternRow([[125,-57],[220,-58],[390,-33],[470,-19],[655,-25],[775,-34],[860,-40]],y)[0]
    +3*sin(y*.055+side)+14*(u-.5);
   const x=out(z,y);
   return [side*(x+.9+sin(PI*u)),y,z];
  };
  add(backing(grid('Felled outseam '+side,'seam','trousers',166,4,stitch,side>0),([x,y,z])=>[x-side*2,y,z]));
  for(const u of [.13,.87])line('Outseam stitch','flax',path(166,t=>stitch(t,u)),.88);
 }
 // The centre seam rises between the two patches.
 for(const x of [-5,0,5]){
  const seat=path(36,t=>{
   const y=751+t*108;
   return [x,y,-back(x,y)-.6];
  });
  line('Seat seam',x?'flax':'under',seat,x?.92:1.6);
 }
 const fly=(u,t)=>{
  const x=6-u*39*(.25+.75*Math.sin(Math.min(1,t*3.5)*PI/2)),y=769+103*t;
  return [x,y,front(x,y)+1.3+.9*sin(PI*u)];
 };
 add(backing(grid('Button fly','seam','trousers',14,32,fly,true),([x,y,z])=>[x,y,z-1.9]));
 for(const u of [.01,.16,.9,1])line('Fly edge',u<.1?'under':'flax',path(30,t=>fly(u,t)),u<.1?1.8:.93);
 // The exposed rip is on Kez's right knee. Keep the skin covered by
 // a dark repair, with two narrow raised frayed edges.
 const rip=(u,t)=>{
  const x=126+31*u,y=493+3*u+sin(u*9)+4*t*sin(PI*(u*.96+.02));
  return [x,y,front(x,y)+1.2];
 };
 add(grid('Knee repair','under','trousers',24,4,rip));
 for(const h of [0,1])line('Frayed edge','fray',path(24,t=>rip(t,h)),1.05);
}
function footwear(side,boot,add,line){
 const front=depthField(boot),top=depth(boot,([x,y,z])=>[x,z,y]);
 const upper=(y,t,d)=>bootAt(side,y,t,d);
 // A raised toe cap wraps over the instep. Continue the edge below
 // the curved toe seam and seat the counter on the opposite quarter.
 for(const heel of [false,true]){
  const start=heel?.5:0;
  const face=(u,v)=>{
   const a=2*u-1;
   const y=22+v*((heel?73:41)-(heel?5:23)*a**4);
   const width=heel?.148:.148;
   const [x,,z]=upper(y,start+a*width,.83+.85*sin(PI*v));
   return [x,y,z];
  };
  const panel=grid(heel?'Heel counter':'Toe cap',heel?'counter':'cap','boots',48,15,face,side<0);
  add(backing(panel,([x,y,z])=>[x-(x-139*side)*.039,y,z-(z-7)*.014]));
  for(const u of [0,1])line('Panel stay','wax',path(18,t=>face(u,t)),1.08,'boots');
 }

 for(const dir of [-1,1]){
  // The heel counter seam rolls up from the welt and continues along
  // each quarter to the eye stays. Trace both sides in the boot frame.
  const seam=(t,u)=>{
   const y=20+71*t;
   const angle=patternRow([[0,.30],[.38,.259],[.69,.165],[1,.096]],t)[0]+u*.02;
   return upper(y,dir*angle,1.1);
  };
  for(const u of [0,.6])line('Quarter stitching','wax',path(24,t=>seam(t,u)),.83,'boots');
  for(const u of [-1,1])line('Heel seam','wax',path(24,t=>upper(18+70*t,.5+dir*(.03+u*.009),1.1)),.94,'boots');
  const edge=(t,u)=>{
   const y=65+43*t,x=side*(139+dir*(20+11*u)+7*(1-t));
   return [x,y,front(x,y)+1.4];
  };
  add(backing(grid('Lace stay','trim','boots',30,5,edge,side*dir>0),([x,y,z])=>[x,y,z-2]));
  line('Stay edge','wax',path(30,t=>edge(t,.93)),1,'boots');
  for(let j=0;j<5;j++){
   const [x,y,z]=edge(.06+j*.219,.38);
   add(grid('Eyelet','oxide','boots',16,8,(t,u)=>{
    const a=2*PI*t,b=2*PI*u,r=3.6+1.08*cos(b);
    return [x+r*cos(a),y+.48*r*sin(a)+.95*sin(b),z+2-.88*r*sin(a)+.52*sin(b)];
   }));
  }
  for(let j=0;j<4;j++){
   const lace=t=>{
    const y=67.6+9.4*(t+j),x=side*(139+dir*24*(1-2*t)+7*(1-(y-65)/43));
    return [x,y,front(x,y)+1.3+(3.1+(dir>0?3.5:0))*sin(PI*t)**.5];
   };
   line('Cross lace','lace',path(20,lace),1.98,'boots');
  }
 }
 for(const k of [0,1]){
  line('Toe stitch','wax',path(46,t=>{
   const x=side*(153+86*(t-.5)),z=90+8*sin(PI*t)+4*k;
   return [x,top(x,z)+1.04,z];
  }),.85,'boots');
 }
 add(backing(grid('Welt piping','wax','boots',96,4,(t,u)=>upper(17+3*u,t,1.2+sin(PI*u)),side<0),([x,y,z])=>[x-.04*(x-139*side),y,z-.016*(z-8)]));
 // Short heel and forefoot bars leave individual notches below the
 // sole, including a smooth gap under the arch.
 for(const z of [-116,-99,-82,-65,-9,10,29,48,67,86,105,124,140]){
  const x=139+.107*(z+44),w=z>137?23:z>119?40:z===-116?36:z<0?43:50;
  const rise=4*Math.max(0,(z-108)/47)**2;
  const bars=[[0,0],[.1,1],[.9,1],[1,0]];
  const lug=(u,t)=>{
   const [height]=patternRow(bars,t);
   return [side*(x+(2*u-1)*w),rise+2.9-2.9*Math.min(1,height),z+12*(t-.5)];
  };
  add(backing(grid('Tread bar '+z,'tread','boots',1,10,lug,side<0),([x,y,z])=>[x,3.6+rise,z]));
 }
}

export function kezLower(){
 const parts=lowerShells();
 function add(m){
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Unsupported trim '+m.name);
  // Close periodic grids on shared indices after rounding. Distinct
  // pieces retain separate boundaries for contact checks.
  const {vertices,triangles}=roundPart(m),unique=[],keys=new Map();
  const index=vertices.map(p=>{
   const k=p.join(',');
   if(!keys.has(k))keys.set(k,unique.push(p)-1);
   return keys.get(k);
  });
  parts.push({...m,vertices:unique,triangles:triangles.map(t=>t.map(i=>index[i]))});
 }
 const line=(name,kind,path,r,layer='trousers')=>{
  const tube=cord(name,kind,layer,path,r);
  const end=tube.vertices.length-7;
  for(let j=1;j<6;j++)tube.triangles.push([0,j+1,j],[end,end+j,end+j+1]);
  add(tube);
 };
 canvas(parts[0],add,line);
 footwear(1,parts[1],add,line);
 footwear(-1,parts[5],add,line);
 return parts;
}
