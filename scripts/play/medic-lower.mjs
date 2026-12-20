// Medic 06. Sections are in 04 neutral coordinates, floor at 0.
import {patternRow} from './cast-pattern.mjs';
import {rounded} from './medic-stance.mjs';
const {min,max,sin,cos,PI}=Math;
export const bell=(d,w)=>Math.exp(-((d/w)**2)),clamp=x=>max(0,min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

// Hem, gathered calf, knee and thigh. Each row records the inside and
// outside x, then back and front z. The patch pockets add separate bulk.
const leg=[
 [232,94,197,-103,24],[243,92,198,-105,25],[257,83,208,-111,33],
 [294,75,207,-117,32],[338,72,210,-121,31],[376,70,206,-118,37],
 [420,65,202,-112,43],[453,61,198,-108,51],[483,57,196,-103,64],
 [511,48,190,-95,81],[549,38,184,-82,93],[592,31,181,-76,103],
 [623,29,183,-74,110],[670,18,188,-73,124],[715,10,192,-76,134],
 [744,5,193,-77,135],[775,3,192,-80,134],[802,2,191,-87,133]
];
const trunk=[
 [733,194,22,134,-79],[777,193,18,133,-87],[802,191,14,132,-94],
 [831,187,12,130,-103],[869,181,12,128,-115],[904,175,12,128,-117],
 [941,169,16,132,-110],[969,162,20,135,-100],[996,159,24,140,-89]
];

// Offset d displaces topstitching out along the radius. The two fronts
// merge at t=-1 and the seat merges at +1. The final quarter ring closes
// underneath the seat and becomes a single shared inseam at 802.
export function trouserPoint(s,t,y,d=0){
 const a=t*.75*PI,u=cos(a),v=-sin(a),[inside,outside,b,f]=patternRow(leg,y);
 const join=smooth((y-730)/72),top=smooth((y-239)/18);
 const low=bell(y-291,60),knee=bell(y-467,68);
 const wave=sin(.119*y+2.84*cos(2*a+.03*y)+.59*s)+.46*sin(.207*y+4*a+s*.78);
 const bias=sin(.084*y-2.54*sin(3*a-.019*y)+.76*s)+.38*cos(.137*y+3*a+s);
 const ease=top*(1-join)*(low*(7.89*wave+1.33)+knee*(4.35*bias+3.75)
  +sin(5*a+.03*y+.39*s)*1.66+cos(.049*y-3*a)*1.27+bell(y-657,64)*3.78*sin(.096*y+1.93*sin(3*a+.026*y)+s));
 let x=(outside+inside)*.5+u*((outside-inside)*.5+ease);
 let z=(f+b)*.5+v*((f-b)*.5+ease);
 if(join>0){
  let xx=0,zz=-50+142*(t-1)*1.5;
  if(t<=1){
   const [r,c,front,seat]=patternRow(trunk,y);
   const C=max(0,cos(.5*PI*t)),q=Math.sqrt(max(0,1-C**(2.59+2.3*bell(y-812,55)+.51*bell(y-915,44))));
   xx=r*C;
   const dart=bell(xx,42)*smooth((903-y)/101),fold=bell(xx-95,53)*bell(y-824,53)*sin(.088*y-.066*xx+s);
   zz=c+q*((t<0?front:seat)-c)+(t<0?-40:44)*dart+(t<0?3.23:5.19)*fold;
   xx+=1.08*bell(y-827,66)*bell(xx-158,31)*sin(.078*y+.4*s);
  }
  x+=(xx-x)*join;z+=(zz-z)*join;
 }
 const angle=t*PI*(.75-.25*join),hem=smooth((309-y)/77)*(v*4+sin(4*a+s)*2.8);
 return [s*(x+d*cos(angle)),y+hem,z-d*sin(angle)];
}

export function medicTrousers(){
 const vertices=[],triangles=[],bridge=new Map();
 const span=84,n=112;
 for(const s of [1,-1]){
  let prev;
  for(let j=0;j<=162;j++){
   const y=j<=114?232+5*j:802+(j-114)*194/48;
   const row=[],whole=j<=114;
   for(let i=0;i<(whole?n:span+1);i++){
    const shared=j>=114&&(!i||i>=span),key=j*n+i;
    if(s<0&&shared)row.push(bridge.get(key));
    else{
     const p=trouserPoint(s,2*i/span-1,y);
     if(shared){bridge.set(key,vertices.length);p[0]=0}
     row.push(vertices.push(p)-1);
    }
   }
   if(prev)for(let i=0;i<(whole?n:span);i++){
    const k=(i+1)%n,a=prev[i],b=prev[k],c=row[k],d=row[i];
    if(s>0)triangles.push([a,b,c],[a,c,d]);
    else triangles.push([a,c,b],[a,d,c]);
   }
   prev=row;
  }
 }
 return rounded({name:'Cargo trousers',kind:'drill',layer:'trousers',vertices,triangles});
}
