// Relative to each eye and to the lip corners on the father's portrait.
// Brow tips fan out over the temple. Stubble follows the jaw downwards.
import {depthField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';

export function fatherFacialHair(skin){
 const z=depthField(skin,([x,y,d])=>Math.abs(x)<70&&y>1490&&y<1657&&d>24);
 const out=[];
 let n=110739;
 function random(){
  n=(Math.imul(1664525,n)+1013904223)>>>0;
  return n/4294967296;
 }
 const {sin,cos,sign,max,min,sqrt,abs}=Math;
 function emit(kind,path,r,tone){
  const part=strand('Father · '+kind+' '+out.length,kind,path,r,tone);
  part.control='brows';
  out.push(part);
 }
 const brow=[[10,1626.5,1],[15,1628.5,4.3],[24,1631,4.6],[31,1632.1,4.13],
  [39,1631.21,3.02],[46,1628.2,2.1],[56,1622,0]];
 for(const [cx,cy,cz] of skin.eyes){
  const s=sign(cx);
  for(let i=0;i<442;i++){
   const a=9+40*random()+1.3*sin(7*i);
   const [,spread]=patternRow(brow,a);
   const v=random()*2-1,lift=(a<21?2.5:.44)-1.17*v+random()*2-1;
   const len=2.2+random()*5;
   const path=[];
   for(let j=0;j<=6;j++){
    const t=j/6,u=a+len*t*(a<18?.57:1);
    const x=cx+s*(u-31),y=patternRow(brow,u)[0]+spread*v+lift*t-.95+random()*.44;
    path.push([x,y,z(x,y)-.54+1.66*sin(2.28*t)+.4*t]);
   }
   emit('brow',path,.059+.122*random(),random());
  }
  // Follow the upper lid's real intersection with this globe.
  for(let i=0;i<71;i++){
   const u=-12.1+25.7*(i+random())/71,x=cx+s*u;
   let v=-2;
   for(;v<8.6;v+=.08){
    const d=cz+16*sqrt(max(0,1-(u/14.8)**2-(v/14.2)**2));
    if(z(x,cy+v)>d)break;
   }
   if(v>=8.6||v===-2)continue;
   const y=cy+v+.31,d=z(x,y),len=1.48+2.7*random()+.045*u;
   const path=[];
   for(let j=0;j<6;j++){
    const t=j/5;
    path.push([x+s*t*(.92+.11*u),y+.93*t*t-.61*t,d-.56+t*len]);
   }
   emit('lash',path,.076+.088*random(),random());
  }
  // Short, uneven regrowth on each cheek, jaw and upper lip.
  for(let i=0;i<1190;i++){
   let a=1+56*random(),y=1508+64*random();
   if(i<310){a=3+24*random();y=1558+11*random()}
   if(y>1569-.06*a||y<1506+.52*a||a>53+3*cos(.2*y))continue;
   if(a<29&&abs(y-1552)<(10-4*a/29))continue;
   if(a>29&&a<54&&y>1553+13*sin(a*.13))continue;
   const x=s*a-.53,d=z(x,y);
   if(!Number.isFinite(d)||d<35)continue;
   const dx=s*(random()-.22)*1.3,dy=.47+random()*1.43;
   const tip=z(x+dx,y-dy);
   if(!Number.isFinite(tip)||abs(tip-d)>3)continue;
   const length=.24+.62*random();
   emit('stubble',[[x,y,d-.28],[x+dx*.46,y-dy*.42,d*.54+tip*.46+length],
    [x+dx,y-dy,tip+length]],.047+.066*random(),min(1,.24+random()));
  }
 }
 return out;
}
