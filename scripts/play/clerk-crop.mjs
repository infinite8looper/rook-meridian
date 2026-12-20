import {trimPanel} from './cast-pattern.mjs';
import {depthField,strand} from './cast-strands.mjs';
import {clerkBell,clerkEase} from './clerk-head.mjs';

// Signed height above the clipper fade. The front drops at x≈60,
// sweeping around each helix before tapering to the nape.
export function clipEdge(x,y,z){
 const a=Math.abs(x),s=clerkEase,g=clerkBell;
 const nape=1552-3*g((a-42)/18);
 const temple=1607+44*g((z-3)/15);
 const forehead=1709.3-8*g((a-36)/12)-2.2*g((x-4)/17);
 const f=s((z-36)/49),b=s((z+33)/19);
 const edge=nape*(1-b)+b*(temple*(1-f)+forehead*f);
 const border=Math.max(edge,1543+109*s((a-62)/6)*s((28-z)/13)*s((z+33)/10));
 return y-Math.max(border,1569+8*g((a-30)/19))+1.21*Math.sin(.38*x+.37*z)+.81*Math.cos(.83*z+.37*x);
}

export function clerkGroom(head){
 let state=102333;
 const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 const s=clerkEase,g=clerkBell;
 const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
 const unit=p=>p.map(v=>v/(Math.hypot(...p)||1));
 const mass=trimPanel({name:'Crop',kind:'hair',layer:'hair',control:'mass',...{vertices:head.vertices,triangles:head.triangles}},clipEdge);
 mass.vertices=mass.vertices.map(p=>{
  const [x,y,z]=p,n=unit([x/68,(y-1648)/94,(z-13)/90]);
  const rise=.14+s(clipEdge(...p)/34)*(.74+.15*Math.sin(.61*x+.39*z));
  return p.map((q,j)=>q+rise*n[j]);
 });
 const all=[mass];
 function add(name,control,path,size,tone){
  all.push({...strand(name,control==='brows'?'brow':'hair',path,size,tone),control});
 }
 function roots(mesh,crown){
  for(const tri of mesh.triangles){
   const [a,b,c]=tri.map(i=>mesh.vertices[i]);
   if(!crown&&(a[1]<1531||a[1]>1635||a[2]<16))continue;
   const u=b.map((v,j)=>v-a[j]),v=c.map((q,j)=>q-a[j]);
   const normal=cross(u,v),area=Math.hypot(...normal)/2;
   if(area<1e-7)continue;
   const n=unit(normal);
   if(n[0]*a[0]+n[1]*(a[1]-(crown?1641:1581))+n[2]*(a[2]-(crown?13:50))<0)
    for(let j=0;j<3;j++)n[j]*=-1;
   const r=unit(cross(n,Math.abs(n[1])<.97?[0,1,0]:[0,0,1])),w=cross(r,n);
   const count=Math.floor(area*(crown?.372:.55)+rnd());
   for(let i=0;i<count;i++){
    const t=Math.sqrt(rnd()),h=rnd(),p=a.map((q,j)=>q+t*(h*u[j]+(1-h)*v[j]));
    const [x,y,z]=p,l=Math.abs(x);
    let angle,extent,lift,twist,radius;
    if(crown){
     if(rnd()>.25+.75*s(clipEdge(...p)/27))continue;
     angle=Math.atan2(x+11,z+26)+.4+3.7*(rnd()-.5);
     extent=1.65+3.28*rnd();lift=.46+1.03*rnd();twist=(rnd()<.52?-1:1)*(1.17+2.45*rnd());radius=.18+.19*rnd();
    }else{
     const mustache=s((26-l)/8)*s((z-105)/8)*s((y-1591+.21*l)/4)*s((1605-y)/6);
     const bottom=1535+.29*(117-z);
     const cheek=s((1613-y+.38*(l-43))/16)*s((y-bottom)/11)*s((z-20)/16)*
       Math.max(s((1569-y+.08*l)/6),s((l-22)/12));
     if(rnd()>Math.max(.97*mustache,cheek))continue;
     angle=-1.54+Math.sign(x)*(.47+.61*mustache)+1.72*(rnd()-.5);
     extent=.72+1.87*rnd();lift=.26+.45*rnd();twist=(rnd()-.5)*1.67;radius=.106+.137*rnd();
    }
    const path=[];
    for(let j=0;j<=(crown?4:2);j++){
     const q=j/(crown?4:2),ang=angle+twist*q*.66;
     const d=extent*q*(1-.33*q*q);
     path.push(p.map((a,k)=>a+d*(r[k]*Math.cos(ang)+w[k]*Math.sin(ang))+n[k]*(lift*Math.sin(2.16*q)-.047)));
    }
    add(crown?'Tight curl':'Stubble',crown?'hair':'ends',path,radius,(crown?.48:.52)+rnd()*(crown?.8:.51));
   }
  }
 }
 roots(mass,true);roots(head,false);
 const field=depthField(head,p=>p[1]>1635&&p[1]<1676&&p[2]>52);
 for(const sign of [-1,1]){
  for(let i=0;i<236;i++){
   const t=.932*rnd(),a=12+t*37.8;
   const y=1657.8+3.17*Math.sin(t*3.21)-1.33*g((t-.2)/.21)-.54*t+(rnd()-.5)*(6-3.52*t);
   const length=1.88+3.11*rnd(),dy=3.21-5.96*t+1.62*(rnd()-.5);
   const path=[];
   for(let j=0;j<=4;j++){
    const u=j/4,x=sign*(a+length*u),h=y+dy*u+.54*Math.sin(Math.PI*u);
    path.push([x,h,field(x,h)+.06+.48*Math.sin(u*2.61)]);
   }
   add('Brow','brows',path,.087+rnd()*.152,.97+.61*rnd());
  }
  for(let i=0;i<40;i++){
   const a=19+i*.602,t=(a-30)/13,x=sign*a;
   let y=1652;
   while(y>1645&&field(x,y-.08)>80)y-=.08;
   if(y<1645.1)continue;
   const z=field(x,y);
   add('Upper lash','brows',[[x,y,z-.1],[x+.22*t,y-.17,z+.85],[x+.88*t,y+.46,z+1.42+rnd()]],.117,.70+rnd()*.3);
  }
 }
 return all;
}
