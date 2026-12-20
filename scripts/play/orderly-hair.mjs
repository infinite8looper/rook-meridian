import {depthField,radialField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';

const {abs,sin,cos,PI,min,max}=Math;
const rad=PI/180;
export const skull=[2,1635,11],radii=[72,101,99];
const fade=(v,a,b)=>{const t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
function stream(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
// Follow the receding temple, low front tuft, short sideburn,
// negative space over the ear, then the nape. Angles in degrees.

export function orderlyEdge(a){
 const margin=[
  [0,46],[15,43],[26,43],[41,41],[50,46],[54,54],[58,66],[65,74],
  [69,88],[73,98],[77,111],[82,107],[86,89],[94,85],[103,85],
  [109,89],[111,100],[116,109],[122,118],[132,128],[143,133],[157,135],[171,133],[180,130]
 ];
 const {abs,sin,cos}=Math;
 const v=abs((a+540)%360-180);
 return patternRow(margin,v)[0]+.91*sin(.31*a)+.78*cos(.71*a)+1.38*sin(.093*a);
}
function height(a,b){
 return 1.34+fade(b,96,46)*1.04+fade(b,59,30)*1.38+
  fade(abs(a),90,134)*fade(b,86,42)*2.06+.37*sin(.24*a+.42*b)*sin(.92*b-.22*a);
}
export function orderlyGroom(head){
 const field=radialField(head,skull,radii);
 const random=stream(680423),parts=[];
 function shell(a,b,d){
  const dir=[sin(a*rad)*sin(b*rad),cos(b*rad),cos(a*rad)*sin(b*rad)];
  const k=field(dir)+d/Math.hypot(...dir.map((x,i)=>x*radii[i]));
  return dir.map((n,j)=>skull[j]+n*k*radii[j]);
 }
 // Continuous crop beneath the coils. Feather the perimeter down
 // through the scalp, with a single vertex at the thinning crown.
 const vertices=[shell(0,0,height(0,0))],triangles=[];
 const steps=227,rows=70;
 for(let j=1;j<=rows;j++)for(let i=0;i<steps;i++){
  const a=-180+360*i/steps,b=(orderlyEdge(a)-1)*j/rows;
  const t=fade(orderlyEdge(a)-b,1,12);
  const r=height(a,b)+.29*cos(1.54*a+2.1*b)*sin(b*rad);
  vertices.push(shell(a,b,(r+.24*sin(.76*a-2.34*b))*t-.62*(1-t)));
  const n=1+(j-1)*steps+i,k=1+(j-1)*steps+(i+1)%steps;
  if(j===1)triangles.push([0,n,k]);
  else triangles.push([n-steps,n,k],[n-steps,k,k-steps]);
 }
 parts.push({name:'Short crop',kind:'wool',layer:'hair',control:'mass',vertices,triangles});
 // Scattered, locally coiled groups flow away from the front and
 // around a slightly off-centre whorl. Deliberately spare the crown.
 for(let i=0;i<18240;i++){
  const a=360*random()-180,b=180/PI*Math.acos(1-1.79*random());
  const room=orderlyEdge(a)-b+random()*4.42;
  if(room<0||b<1.85)continue;
  const silver=random()<.035+.073*fade(abs(a),46,85)*fade(abs(a),132,91);
  const loose=random()<.038;
  const tone=random(),wave=2*PI*random(),width=.33+1.19*random();
  const length=2.53+4.46*random(),twist=(random()>.57?-1:1)*(2.81+4.4*random());
  const sweep=sin(a*rad)*.72+.44*cos(b*rad)+.31*sin(a*.131+b*.18);
  const path=[];
  for(let j=0;j<=8;j++){
   const t=j/8,phase=wave+t*twist;
   const du=width*(sin(phase)-sin(wave))+length*t*sweep;
   const dv=width*(cos(phase)-cos(wave))-.72*length*t*cos(a*rad);
   const u=a+du/max(.21,sin(b*rad)),v=b+dv;
   const h=height(a,b)*fade(room,0,9);
   const lift=j?.34+(.5+.65*tone+(loose?.62:0))*sin(PI*t)+h-.26*cos(phase):-1.06;
   path.push(shell(u,v,lift));
  }
  if(path.some((point,j)=>j&&Math.hypot(...point.map((u,k)=>u-path[j-1][k]))>6.25))continue;
  const m=strand('Kink '+i,silver?'silver':'coil',path,((loose?.084:.166)+.118*random())*(.62+.38*fade(room,0,12)),tone);
  parts.push({...m,control:'hair'});
 }
 return parts;
}

// Mask the brows separately. Lashes track the visible opening of the
// actual globe. Avoid defining their start from a generic lid curve.
export function orderlyFaceHair(head,eyes){
 const front=depthField(head),random=stream(631574),out=[];
 function add(name,kind,points,r,control,lateral){
  const m=strand(name+' '+out.length,kind,points,r,random());
  for(const [x,y,z] of m.vertices.slice(0,3)){
   const dz=lateral?lateral(z,y)-abs(x):front(x,y)-z;
   if(!Number.isFinite(dz)||dz<.035||dz>3.1)return;
  }
  out.push({...m,control});
 }
 for(const eye of eyes){
  const [cx,cy]=eye.center,s=Math.sign(cx),globe=depthField(eye);
  const mid=cx-s*30.77;
  for(let i=0;i<243;i++){
   const t=random(),x=mid+s*(12+39*t);
   const y=1649.4+4.63*sin(t*PI)-1.4*t+(random()-.47)*(5.81-4*t);
   const w=2.5+5.4*random(),lift=1.6*random(),path=[];
   for(let j=0;j<=6;j++){
    const v=j/6,p=x+s*w*v,q=y+(4.92-8.6*t)*v+lift*sin(v*PI);
    path.push([p,q,front(p,q)+(j?.3+.37*sin(v*PI):-.85)]);
   }
   add('Arch','brow',path,.075+.069*random(),'brows');
  }
  for(let i=0;i<105;i++){
   const t=i/104,x=cx+s*(24.45*t-10.35);
   let y=cy+7;
   while(y>cy-4.5&&globe(x,y)<=front(x,y))y-=.092;
   if(y<=cy-4.5)continue;
   y+=.325;
   const z=front(x,y),path=[];
   const h=2.23+1.31*random();
   if(z<68)continue;
   for(let j=0;j<=6;j++){
    const v=j/6;
    path.push([x+s*(.4+1.34*t)*v,y-.42*sin(v*PI)+.65*v*v,z-.53+h*v]);
   }
   add('Lid','lash',path,.09+random()*.054,'brows');
  }
  function bristle(label,x,y,length,dir,r){
   const z=front(x,y),path=[];
   if(!Number.isFinite(z)||z<31)return;
   const curl=random()-.5;
   for(let j=0;j<=4;j++){
    const t=j/4,u=x+s*dir*t+curl*sin(t*PI),v=y-t*length;
    const sample=front(u,v);
    const lift=j?.31+(.64+length*.13)*sin(t*PI*.86):-.68;
    path.push([u,v,z+min(2,max(-1.85,sample-z))+lift]);
   }
   add(label,'stubble',path,r,'ends');
  }
  for(let i=0;i<751;i++){
   const a=.24+random()*35,t=a/34;
   const y=1594.1-16.89*t*t-2.09*Math.exp(-((a/3)**2))-random()*(7.88-1.7*t);
   bristle('Moustache',mid+s*a,y,2.18+random()*2.97,1.52+random()*1.59,.123+.106*random());
  }
  for(let i=0;i<3127;i++){
   const a=random()*43;
   const y=1526+random()*43;
   if(y<1527+.0087*a*a||y>1548+4.1*random()-3.08*Math.exp(-(((a-13)/9)**2))+.015*a*a||y>1554&&a<28)continue;
   bristle('Chin',mid+s*a,y,1.7+random()*2.74,random()*2.79-1.21,.12+.149*random());
  }
  for(let i=0;i<198;i++){
   const a=random()*11.8,y=1561.4-random()*(6.17-.45*a);
   bristle('Soul patch',mid+s*a,y,2.02+random()*2.69,.12+.48*random(),.08+.078*random());
  }
  for(let i=0;i<2000;i++){
   const a=29+random()*43,y=1531+random()*93;
   if(y<1529+.009*a*a||y>1579+.94*(a-36)+2.4*random()||y>1583&&a<43)continue;
   bristle('Stubble',mid+s*a,y,.84+random()*1.52,-random()*.88,.071+.092*random());
  }
  // Continue the very short stubble around the angle of the jaw,
  // where a ray from the front grazes the cheek before the root.
  const flank=depthField({vertices:head.vertices.map(([x,y,z])=>[z,y,s*x]),triangles:head.triangles});
  for(let i=0;i<3589;i++){
   const z=13+random()*102,y=1529+random()*94;
   const x=flank(z,y);
   if(x<18||y<1532+.21*(95-z)||y>1622-.59*(z-14)+random()*12)continue;
   if(z>78&&y>1565)continue;
   if(z<24&&y>1581||x>72)continue;
   const t=fade(z,83,116),length=1.09+random()*(1.78+1.8*t);
   const spread=random()*1.09;
   const path=[];
   for(let j=0;j<=3;j++){
    const d=j/3,u=z-d*spread,v=y-d*length;
    const drift=min(.81,max(-.91,flank(u,v)-x));
    path.push([s*(x+drift+(j?.32+.52*sin(d*PI):-.62)),v,u]);
   }
   add('Rasp','stubble',path,.093+.078*random(),'ends',flank);
  }
 }
 return out;
}
