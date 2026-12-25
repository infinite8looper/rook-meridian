import {strand,depthField,radialField} from './cast-strands.mjs';
import {glaze,fade} from './van-esch-skin.mjs';

const tau=Math.PI*2;
function seeded(q){
 return ()=>{q=Math.imul(q,1664525)+1013904223|0;return (q>>>0)/4294967296};
}
function curve(row,t){
 const p=Math.min(t,.999999)*(row.length-1),k=Math.floor(p),f=p-k;
 const a=row[k-1]||row[k],b=row[k],c=row[k+1],d=row[k+2]||c;
 return b.map((v,i)=>v+.5*f*(c[i]-a[i]+f*(2*a[i]-5*v+4*c[i]-d[i]+f*(3*v-3*c[i]+d[i]-a[i]))));
}
const normal=p=>p.map(v=>v/Math.hypot(...p));
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function append(mesh,i,count){
 for(let j=0;j<count;j++){
  const a=i*count+j,b=i*count+(j+1)%count;
  mesh.triangles.push([a-count,b-count,a],[a,b-count,b]);
 }
}
function band(name,kind,layer,control,tone){
 return {name,kind,layer,control,tone,vertices:[],triangles:[]};
}
export function vanCollar(){
 const parts=[];
 for(let k=0;k<3;k++){
  const m=band('Paisley fold '+(k+1),'scarf','scarf','scarf',1);
  for(let i=0;i<28;i++){
   const b=tau*i/27,roll=Math.cos(b),puff=Math.sin(b);
   for(let j=0;j<128;j++){
    const a=tau*j/128,f=(1+Math.cos(a))/2,fold=glaze((f-.54)/.17);
    const r=1.5*Math.sin(6*a+3*k)+Math.sin(a*11+b)+.85*Math.sin(5*b+3*a);
    const x=(68+3.4*k-12*puff+r)*Math.sin(a);
    const y=1517-17*k-103*f**3.62+19*roll+r+6*Math.sin(a*2+k);
    const z=7+(62+4*k-13*puff+r+12*f)*Math.cos(a)+11*f;
    m.vertices.push([x+4*fold*Math.sin(a*2),y,z]);
   }
   if(i)append(m,i,128);
  }
  parts.push(m);
 }
 return parts;
}

// Dense silver along the jaw ridge. Profile fields let the cheek
// fibres turn back over the mandibular angle into each sideburn.
export function vanWhiskers(skin){
 const parts=[],r=seeded(982611),front=depthField(skin,([,y,z])=>z>50&&y>1496);
 function lay(name,control,path,size,tone){
  const m=strand(name,control==='brows'?'brow':'hair',path,size,tone);
  m.control=control;parts.push(m);
 }
 for(const s of [1,-1]){
  const side=depthField({vertices:skin.vertices.map(([x,y,z])=>[z,y,s*x]),triangles:skin.triangles},
   ([z,y,x])=>y>1496&&x>16&&z<116);
  for(let i=0;i<58;i++){
   const a=21+25*(i+r())/58,x=s*a-1;
   // Search the actual free rim of each fitted upper lid.
   let h=1619;
   while(h>1611&&front(x,h)>83)h-=.1;
   if(h<=1611)continue;
   h+=.24;
   const z=front(x,h),size=.74+r()*.64;
   const path=Array.from({length:6},(_,j)=>{
    const u=j/5;
    return [x+s*(.85+.07*(a-20))*u*size,h-size*Math.sin(2.86*u),z+u*size*3];
   });
   lay('Lash','brows',path,.135+r()*.08,.56+.32*r());
  }
  for(let i=0;i<176;i++){
   const t=r(),a=10+39*t,b=(r()-.5)*(6-4*t);
   const length=4+r()*9,arch=1625+5*Math.sin(3*t)+b+.7*s;
   const path=Array.from({length:9},(_,j)=>{
    const u=j/8,x=s*(a+length*u)-1;
    const y=arch+Math.sin(3*u)*(1.2+r()*.1)+u*(4-8*t);
    return [x,y,front(x,y)+.08+1.53*Math.sin(u*2.83)+r()*.3];
   });
   lay('Silver brow','brows',path,.12+r()*.225,r()<.17?2.73:.63+1.27*r());
  }
  for(let i=0;i<194;i++){
   const u=r(),z=26+u*24,y=1624+11*r(),x=side(z,y);
   if(!Number.isFinite(x))continue;
   const length=20+19*r(),phase=r()*6;
   const path=Array.from({length:16},(_,j)=>{
    const t=j/15,h=y-length*t,q=z+5*Math.sin(phase+4*t)*t+3*Math.sin(7*t);
    const outer=Math.min(x+3,side(q,h));
    return [s*(Math.max(x-4,outer)+.3+4.8*Math.sin(t*3)+.8*Math.sin(phase+9*t)),h,q];
   });
   lay('Temple filament','hair',path,.15+.24*r(),.62+.7*r());
  }
  for(let i=0;i<500;i++){
   const t=r(),a=22*t,base=1567-6*t*t-r()*6;
   const len=6.4+r()*4.4+t*t*10.5;
   const zz=front(s*a-1,base),phase=r()*6;
   const path=Array.from({length:10},(_,j)=>{
    const u=j/9,x=s*(a+u*(-.58+13*t)+Math.sin(phase+u*6)*.66)-1;
    const y=base-len*u;
    return [x,y,zz+5.1*Math.sin(u*2.5)+.91*Math.cos(phase+u*6)-14*t*u];
   });
   lay('Moustache','beard',path,.26+.33*r(),.25+.91*r());
  }
  for(let i=0;i<980;i++){
   const t=r(),a=t*41,high=1536+7*glaze(t/.27)+26*t**3;
   const y=1519+11*t*t+(high-1519-11*t*t)*r(),x=s*a-1;
   const z=front(x,y);
   if(!Number.isFinite(z)||z<65)continue;
   const len=Math.min(y-1510-9*t*t+5*r(),7+13*r());
   const phase=tau*r(),shift=r()*6-3;
   const path=Array.from({length:9},(_,j)=>{
    const u=j/8,wave=Math.sin(phase+7*u);
    return [x+s*(shift*u+wave*1.12),y-len*u,z+(4-2*t)*Math.sin(3.5*u)-u*u*6+wave];
   });
   lay('Chin whisker','beard',path,.19+r()*.31,.29+.88*r());
  }
  for(let i=0;i<1260;i++){
   const t=r(),z=28+t*81,lo=1540-22*t+4*r(),hi=1598-40*t+29*glaze(t/.24)+6*(r()-.43);
   const y=lo+(hi-lo)*r()**1.42,x=side(z,y);
   if(x<27||!Number.isFinite(x))continue;
   const len=5+r()*11,phase=tau*r(),shift=7*r()-.9;
   const path=Array.from({length:9},(_,j)=>{
    const u=j/8,wave=Math.sin(phase+6*u),b=y-len*u,c=z+shift*u+wave;
    const next=side(c,b);
    const a=Math.max(x-8*u,Math.min(x+3*u,next));
    return [s*(a+1.5*Math.sin(2.75*u)+wave*.75),b,c];
   });
   lay('Cheek whisker','beard',path,.135+r()*.26,.34+.84*r());
  }
 }
 return parts;
}

// A swept part above the left brow. Angles are azimuth around his
// skull and colatitude below the crown. Both use degrees.
function cap(a,b,d=0){
 a*=tau/360;b*=tau/360;
 const w=Math.sin(b);
 const rise=glaze((b-.78)/.5)*glaze(a/.87);
 const front=Math.max(0,Math.cos(a));
 const q=fade((b-1.38)/.71);
 return [(89-22*q+d)*Math.sin(a)*w-1,
  1612+(116+d)*Math.cos(b)+rise*3,
  9+(92+22*front+d)*Math.cos(a)*w+8*rise];
}
export function vanWaves(skin){
 const r=seeded(70039),parts=[];
 const base=band('Wavy silver undergrowth','hair','hair','mass',.52);
 const n=144;
 for(let i=0;i<=44;i++){
  const t=i/44;
  for(let j=0;j<n;j++){
   const a=j*360/n-180,g=Math.abs(a),e=fade((g-25)/24);
   const edge=46-3.2*Math.sin((a+11)*.15)+37*e-15*glaze((g-84)/12)+38*fade((g-92)/28);
   const b=.08+edge*t;
   const d=2.8*glaze((g-56)/26)*glaze((b-65)/21)+1.2*Math.sin(.39*a+.18*b)*t+1.7*Math.sin(.29*b-.21*a)*t+2.8*glaze((b-78)/22)*e-23*fade((t-.76)/.24);
   base.vertices.push(cap(a,b,d));
  }
  if(i)append(base,i,n);
 }
 // Ring order advances from the crown down to the nape.
 for(const tri of base.triangles)tri.reverse();
 parts.push(base);
 function lock(row,size,tone,name,count=48){
  const tier=2*r(),pulse=tau*r();
  const path=Array.from({length:31},(_,i)=>{
   const [a,b,d]=curve(row,i/30);
   return cap(a+1.55*Math.sin(i*.41+pulse),b+1.68*Math.cos(i*.47+pulse),d+2*Math.sin(i*.5+tier));
  });
  const frames=path.map((p,i)=>{
   const t=normal(sub(path[Math.min(i+1,30)],path[Math.max(0,i-1)]));
   const n=normal([p[0],(p[1]-1612)*.77,p[2]-10]);
   const u=normal(cross(n,t)),v=normal(cross(t,u));
   return {p,u,v};
  });
  const m=band(name,'hair','hair','mass',tone*.55);
  const arc=(i,a,h,s)=>{
   const {p,u,v}=frames[i],w=.12+.88*Math.sin(Math.PI*i/30)**.55;
   return p.map((x,j)=>x+w*size*((h*Math.cos(a)+s)*u[j]+.74*h*Math.sin(a)*v[j]));
  };
  for(let i=0;i<frames.length;i++){
   for(let j=0;j<12;j++)m.vertices.push(arc(i,j*tau/12,.90,0));
   if(i)append(m,i,12);
  }
  parts.push(m);
  for(let j=0;j<count;j++){
   const loose=j%4===0,phase=tau*r(),a=tau*(r()*.65-.073);
   const h=1+r()*(loose?.84:.31),bend=r()*.32-.16;
   const pts=frames.map((_,i)=>arc(i,a+.16*Math.cos(i*.28+phase)+bend*(i-15)/4,h+.11*Math.sin(i*.54+phase),.11*Math.cos(i*.38+phase)));
   const strandTone=tone*(.61+.56*r()+.14*Math.sin(6*a));
   const part=strand(name+' filament','hair',pts,(loose?.12:.245)+r()*.21,strandTone);
   part.control=loose?'ends':'hair';parts.push(part);
  }
 }
 // Hand-traced S shapes across the forehead and down both temples.
 const part=[
 [[-28,57,-14],[-24,49,1],[-10,46,7],[10,48,8],[19,54,8],[29,60,8],[48,56,9],[69,48,3],[89,42,0]],
 [[-28,55,-8],[-23,43,4],[1,39,10],[20,45,7],[33,50,6],[59,45,11],[82,42,10],[98,52,1]],
 [[-37,48,-3],[-25,36,6],[7,29,8],[36,37,10],[64,34,10],[96,24,11],[124,35,4]],
 [[-33,47,-7],[-37,26,12],[0,17,10],[55,23,11],[84,20,6],[111,17,6],[155,12,2]],
 [[-32,54,-10],[-37,49,2],[-48,50,6],[-53,62,5],[-66,67,6],[-78,60,7],[-97,57,6],[-118,65,-1]],
 [[-34,56,-9],[-37,49,4],[-45,41,8],[-64,40,8],[-80,48,6],[-103,51,4],[-111,56,1]]
 ];
 part.forEach((row,i)=>lock(row,i===0?9:10.8,i===0?1.14:1.03,'Parting',82));
 for(const s of [1,-1]){
  for(let j=0;j<4;j++){
   const a=j*4;
   const row=[[47+a,90,-15],[43+a,82,-6],[41+a,74,1],[34+a,65,3],[31+a,55,4],[35+a,51,-7]];
   lock(row.map(([a,t,d])=>[s*a,t+1.9*s,d]),6.3,.90,'Sideburn',42);
  }
  for(let j=0;j<4;j++){
   const b=j*6;
   const row=[[36,79-b,-19],[39,73-b,-3],[51,76-b,4],[64,79-b,10],[86,79-b,8],
    [97,72-b,6],[111,78-b,5],[121,89-b,5],[129,92-b,-7]];
   lock(row.map(([a,t,d])=>[s*a,t+s*1.3+2*Math.sin(j*4+a),d]),8.1,1.01,'Temple wave',67);
  }
  for(let j=0;j<5;j++){
   const a=j*17+3,offset=4*r(),sway=8*r();
   const row=[[94+a,64,-9],[98+a,73,2],[108+a,83,6],[111+a+sway,94,6],
    [102+a,102,9],[111+a+sway,113,12],[120+a,119,3],[110+a,113,-9]];
   lock(row.map(([a,t,d])=>[s*a,t+2.6*Math.sin(j*3+a)+offset,d]),13,.58+.33*r(),'Nape wave',60);
  }
 }
 for(let i=0;i<11;i++){
  const a=114+i*14;
  const row=[[a,55,-9],[a+4,73,6],[a+9,86,9],[a-3,93,10],[a-4,102,9],[a+11,111,10],[a+4,117,2],[a-6,112,-10]];
  lock(row.map(([a,b,d])=>[a+7*r(),b+9*r()-8,d+4*r()]),7+6*r(),.7+.22*r(),'Lower wave',40);
 }
 for(let i=0;i<8;i++){
  const a=99+i*21;
  const row=[[a+19,95,-8],[a+21,106,5],[a+16,115,12],[a+7,118,12],[a,113,8],[a-1,105,2],[a+1,101,-10]];
  lock(row.map(([a,t,d])=>[a,t+r()*3,d+r()*3]),9.4,.74+.16*r(),'Occipital wave',50);
 }
 for(let i=0;i<16;i++){
  const a=77+i*14;
  const row=[[a,18,-3],[a-14,34,6],[a-5,46,9],[a+13,54,8],[a+14,65,7],[a+3,76,7],[a+2,79,1],[a+11,86,-13]];
  lock(row.map(([a,b,d])=>[a,b+4.5*Math.sin(i*4+a*.11),d+5*r()]),11.4,.82+.3*r(),'Crown wave',57);
 }
 for(const s of [1,-1]){
  for(let i=0;i<165;i++){
   const t=r(),a=t*57-21,b=50+28*fade((a-21)/26),phase=tau*r();
   const pts=Array.from({length:19},(_,j)=>{
    const u=j/18;
    return cap(s*(a+u*(16+5*t)),b+4+2*Math.sin(u*5+phase)-10*u,
     -10+23*fade(u*2)+3*Math.sin(phase+8*u));
   });
   const w=strand('Feathered edge','hair',pts,.14+.2*r(),.66+.62*r());
   w.control='ends';parts.push(w);
  }
 }
 // Pull the occipital lengths forward, taper behind the pinnae
 // and fit the root shell just outside the actual subdivided skull.
 const origin=[-1,1612,8];
 const support=radialField(skin,origin,[1,1,1]);
 for(const m of parts)for(const p of m.vertices){
  const [x,y,z]=p;
  const nape=fade((1629-y)/63),back=fade((33-z)/66);
  p[0]+=3.6*fade((y-1595)/60)-x*.145*nape*fade((57-z)/44);
  p[1]+=6*back*nape+6*fade((z-25)/50)*glaze((y-1630)/32);
  p[2]+=4*back+7*nape*back-10*fade((z-64)/43)*fade((y-1629)/55);
  p[2]-=16*fade((1622-y)/27)*fade((z+34)/22)*fade((27-z)/14)*fade((Math.abs(x)-47)/18);
  if(m===base&&(p[1]>1668||p[2]<-15&&p[1]>1548||p[1]>1619&&Math.abs(p[0])>52)){
   const dir=normal(sub(p,origin)),radius=support(dir)+2.25;
   if(radius>Math.hypot(...sub(p,origin)))for(let i=0;i<3;i++)p[i]=origin[i]+dir[i]*radius;
  }
 }
 return parts;
}
