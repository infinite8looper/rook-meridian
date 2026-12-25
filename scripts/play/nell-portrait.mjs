// Nell Ives after golden-anchor-loading-cut.webp. Her auburn curls are swept
// off the neck into a loose knot, with a few strands down at the temples.
// She wears the porter 08 body, so the face is reshaped in place and every
// landmark moves with it.
import {strand} from './cast-strands.mjs';
import {hairEdge,scalp} from './porter-curls.mjs';

const {sin,cos,PI,exp,abs,min,max,hypot}=Math;
const bell=x=>exp(-x*x),ease=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

// Porter landmarks in millimetres: chin 1516, lips 1559, nose 1589, eyes 1626.
// The eye openings stay rigid so the fitted lids still close over the globes.
export function nellFace([x,y,z]){
 if(y<1440)return [x,y,z];
 const head=ease(y,1452,1500),front=ease(z,18,62),side=ease(abs(x),18,58);
 const jaw=head*(1-ease(y,1548,1604));
 // A narrower jaw, a shorter chin and fuller cheekbones.
 let u=x*(1-.095*jaw*side-.04*jaw);
 u*=1+.022*bell((y-1597)/17)*side*front;
 let v=y+5.2*(1-ease(y,1512,1549))*head*front,w=z;
 // Slim the bridge and wings, then lift the tip a little.
 const nose=ease(z,97,112)*bell((y-1594)/21)*bell(x/21);
 u*=1-.17*nose;w-=3.1*nose*bell((y-1590)/12);v+=1.9*nose*bell((y-1588)/11);
 w+=1.5*bell((y-1559)/7)*bell(x/19)*ease(z,100,116);
 // Soften the brow ridge above the lids.
 w-=2.0*bell((y-1647)/9)*front*(1-bell(x/9));
 return [u,v,w];
}

export function nellHair(skin){
 let seed=81173;
 const r=()=>((seed=Math.imul(seed,22695477)+1|0)>>>0)/4294967296;
 const at=scalp(skin),out=[];
 const add=(name,path,size,tone)=>out.push({...strand('Nell • '+name,'hair',path,size,tone),control:'locks'});
 const knot=at(180,58,14),centre=[knot[0]+3,knot[1]+17,knot[2]-17];
 const D=PI/180,toward=(a,b)=>[sin(b*D)*sin(a*D),cos(b*D),sin(b*D)*cos(a*D)];
 // Locks run from the hairline to the knot, over the opaque foundation.
 for(let i=0;i<250;i++){
  const a=-179+358*(i+.5*r())/250,edge=hairEdge(a),phase=6.28*r(),wave=1.4+2.7*r(),lift=4+7*r(),start=.6+4*r()+(i%4===0?16*r():0);
  // Comb along the great circle, so the front sweeps back over the crown.
  const u=toward(a,edge-start),v=toward(180+24*(r()-.5),48+20*r()),path=[];
  const angle=Math.acos(max(-.999,min(.999,u[0]*v[0]+u[1]*v[1]+u[2]*v[2])));
  for(let k=0;k<=15;k++){
   const t=k/15,p=sin((1-t)*angle)/sin(angle),q=sin(t*angle)/sin(angle);
   const [x,y,z]=[0,1,2].map(j=>p*u[j]+q*v[j]),loose=sin(PI*min(1,t*1.2));
   path.push(at(Math.atan2(x,z)/D+wave*1.3*loose*sin(7*t+phase),Math.acos(max(-1,min(1,y)))/D+wave*loose*cos(8*t+phase),-1.5+lift*ease(t,0,.2)+2.6*sin(9*t+phase)));
  }
  add('swept lock '+i,path,1.25+.95*r(),.62+.95*r());
 }
 // The knot is a loose ball of turns, wider than it is deep.
 for(let i=0;i<150;i++){
  const n=[2*r()-1,2*r()-1,2*r()-1],l=hypot(...n)||1;for(let k=0;k<3;k++)n[k]/=l;
  const s=abs(n[1])<.9?[0,1,0]:[1,0,0];
  let e=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]];const m=hypot(...e);e=e.map(v=>v/m);
  const f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];
  const radius=19+20*r(),phase=6.28*r(),span=3.4+2.5*r(),slip=n.map(v=>v*(r()-.35)*20),path=[];
  for(let k=0;k<=15;k++){
   const q=phase+span*k/15,R=radius*(1+.11*sin(3*q+phase));
   path.push([0,1,2].map(j=>centre[j]+slip[j]+[1.16,.92,.98][j]*R*(e[j]*cos(q)+f[j]*sin(q))));
  }
  add('knot turn '+i,path,1.3+.8*r(),.55+1.1*r());
 }
 // Loose curls leave the pins at the temples, the nape and the knot itself.
 // They hang clear of the cheek and never cross the eyes.
 const fall=(root,direction,length,size,turns,width)=>{
  const phase=6.28*r(),path=[];
  for(let k=0;k<=17;k++){
   const t=k/17,q=phase+turns*6.28*t,c=size*ease(t,0,.35);
   path.push([root[0]+direction[0]*ease(t,0,.6)+c*cos(q),root[1]-length*t+direction[1]*sin(PI*min(1,t*1.5)),root[2]+direction[2]*t+c*sin(q)]);
  }
  add('loose curl '+out.length,path,width,.75+.8*r());
 };
 for(const side of [-1,1])for(let j=0;j<7;j++){
  const a=side*(58+4.2*j),root=at(a,hairEdge(a)-7,3);
  fall(root,[side*(7+4*r()),5+4*r(),5-9*r()],44+34*r(),2.4+2.6*r(),1+1.1*r(),.95+.45*r());
 }
 for(let j=0;j<9;j++){
  const a=(j%2?-1:1)*(128+48*r()),root=at(a,hairEdge(a)-3,2);
  fall(root,[4*(r()-.5),2,-4-4*r()],22+20*r(),2.2+2*r(),1+r(),.9+.4*r());
 }
 for(let j=0;j<12;j++){
  const q=6.28*r(),root=[centre[0]+25*cos(q),centre[1]+14+9*r(),centre[2]+20*sin(q)];
  fall(root,[20*cos(q),13+9*r(),16*sin(q)],12+21*r(),3+3*r(),1+r(),.9+.4*r());
 }
 return out;
}
