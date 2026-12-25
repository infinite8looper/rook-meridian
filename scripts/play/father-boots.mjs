// Father 01. The side profile is measured in body-3/5. Rear-1/2 show
// the split heels, curved foam moulding and woven panels at twice scale.
// The footbed and hidden collar use the registered father 04 foot.
import {patternRow} from './cast-pattern.mjs';
import {grid} from './tailor-coat.mjs';
import {pow} from './portable-pow.mjs';
import {strip,seam,rigidRing} from './senet-stitch.mjs';

const {PI,sin,cos,exp,abs,sign,max,min}=Math,turn=PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=x=>min(1,max(0,x));
const ease=t=>ramp(t)**2*(3-2*ramp(t));
const bell=x=>exp(-x*x);
const round=x=>sign(x)*pow(abs(x),.8);

// Height, longitudinal extent, heel and ball half widths. The foot
// spreads just ahead of the arch. Left heel is 2 mm further out.
const sections=[
 [16,-83,198,46,58],[37,-83,198,46,58],[49,-83,192,46,58],
 [60,-82,179,45,57],[67,-82,152,45,53],[76,-81,119,44,49],
 [88,-80,91,43,45],[100,-78,74,42,42],[111,-77,58,41,41],
 [125,-76,46,40,41],[146,-74,39,39,40]
];
function axis(z,y){
 const base=125+.217*(z+63)-.125*(Math.hypot(z-108,24)+z-108);
 return mix(base,135+.114*(z+10),ease((y-68)/65));
}
function width(z,rear,front){
 return mix(rear,front,ease((z-4)/70));
}
function form(s,a,y,r=0){
 const [rear,front,w,h]=patternRow(sections,y);
 const c=cos(a),b=sin(a);
 const z=mix(rear,front,.5+.5*c);
 const flex=bell((y-65)/10)*bell((z-130)/21)*cos(.29*z+b*3.5+.51*s);
 const fold=bell((y-96)/23)*sin(.2*y+2.7*a+.3*s)*.57;
 const d=r+flex*.85+fold;
 return [s*(axis(z,y)+(1-s)+round(b)*(width(z,w,h)+d)),y,z+c*d];
}

// A single watertight tread block with a narrower ground face. Share
// the edges along the bevels to keep the moulding smooth in close-up.
function lug(name,at,flip){
 const vertices=[],triangles=[],index=new Map(),n=6;
 function id(i,j,h){
  const key=(h*7+j)*7+i;
  if(!index.has(key))index.set(key,vertices.push(at(i/n,j/n,h/2))-1);
  return index.get(key);
 }
 function face(a,b,c,d){
  triangles.push([a,b,c],[a,c,d]);
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  face(id(i,j,2),id(i+1,j,2),id(i+1,j+1,2),id(i,j+1,2));
  face(id(i,j,0),id(i,j+1,0),id(i+1,j+1,0),id(i+1,j,0));
 }
 for(let i=0;i<n;i++)for(let h=0;h<2;h++){
  face(id(i,0,h),id(i+1,0,h),id(i+1,0,h+1),id(i,0,h+1));
  face(id(i,n,h),id(i,n,h+1),id(i+1,n,h+1),id(i+1,n,h));
  face(id(0,i,h),id(0,i,h+1),id(0,i+1,h+1),id(0,i+1,h));
  face(id(n,i,h),id(n,i+1,h),id(n,i+1,h+1),id(n,i,h+1));
 }
 if(flip)for(const t of triangles)t.reverse();
 return {name,kind:'shoeRubber',layer:'lower',vertices,triangles};
}

function tread(s,band,line,block){
 const spring=z=>13*ease((z-128)/78);
 const base=z=>7+spring(z)+10.8*bell((z-17)/24)+4*ease((-z-66)/25);
 const foam=z=>base(z)+4.8+9*ease((-z-47)/38)+3.3*bell((z-98)/22);
 const welt=z=>27+spring(z)+14*ease((-z-39)/42)+6*bell((z-8)/32);
 function edge(a,d){
  const z=57.5+(140.5+d)*cos(a);
  return [s*(axis(z,16)+(1-s)+round(sin(a))*(width(z,46,58)+d)),0,z];
 }
 const level=(a,from,to,t,d)=>{
  const p=edge(a,d);
  p[1]=mix(from(p[2]),to(p[2]),t);
  return p;
 };
 const rubber=(a,t,d)=>level(a,base,foam,t,d);
 const wall=(a,t,d)=>level(a,foam,welt,t,d);
 band('Rubber sole','shoeRubber',100,4,(u,v)=>rubber(turn*u,v,[3,4.6,5.2,5.1,4.6][Math.round(v*4)]));
 band('Recessed shank','shoeRubber',100,19,(u,v)=>{
  const [x,,z]=edge(turn*u,3),q=mix(z,56,v);
  return [mix(x,s*(axis(56,16)+1-s),v),base(q),q];
 },s>0,true);
 const ridges=[[0,4.6],[.09,5.6],[.27,5.4],[.44,4.5],[.55,4.16],[.66,4.9],[.87,5.1],[.96,3.9],[1,-.5]];
 band('Sculpted foam','shoeFoam',100,ridges.length-1,(u,v)=>wall(turn*u,...ridges[Math.round(v*8)]));
 line('Foam channel','shoeGroove',140,t=>wall(t*turn,.51+.087*sin(turn*4*t),4.68),.66);
 line('Raised welt','shoeWelt',140,t=>wall(t*turn,.88,4.81),1.11);
 // Individual tread blocks are inset toward the centre at their ends.
 // The pivot channel leaves separate heel and metatarsal contact patches.
 for(const [label,start,end,n] of [['Heel',-85,-11,4],['Forefoot',43,197,8]]){
  const pitch=(end-start)/n;
  for(let i=0;i<n;i++)for(const k of [-1,1]){
   const at=(u,v,d)=>{
    const inset=.045+.12*d*d;
    const z=start+pitch*(i+mix(inset,1-inset,v))+2.35*sin(u*PI)*k;
    const side=round(Math.sqrt(max(0,1-((z-57.5)/145.3)**2)))*(width(z,46,58)+4.8);
    const x=axis(z,16)+1-s+k*mix(2.2,side-1.4*(1-sin(PI*v))-d*.86,u);
    return [s*x,max(0,base(z)+.9-d*(7.9+1.2*ease((-z-65)/20))),z];
   };
   const id=label+' tread '+(i+1)+' '+k;
   block(id,at,s*k<0);
  }
 }
}

function shoe(s,meshes){
 const prefix=(s>0?'Right':'Left')+' shoe ';
 const panel=(n,k,w,h,f,flip=s<0)=>meshes.push(grid(prefix+n,k,'lower',w,h,f,flip));
 const band=(n,k,w,h,f,flip=s<0,pole=false)=>meshes.push(strip(prefix+n,k,'lower',w,h,f,flip,pole));
 const line=(n,k,count,f,r)=>meshes.push(seam(prefix+n,k,'lower',count,f,r));
 const point=(a,y,d)=>form(s,a,y,d);
 band('Upper','shoeNubuck',96,64,(u,v)=>point(u*turn,22+124*v,0));
 tread(s,band,line,(id,at,flip)=>meshes.push(lug(prefix+id,at,flip)));
 const cap=(u,v,d=0)=>{
  const t=2*u-1,a=1.24*t;
  const height=63-35*pow(abs(t),2.28)+1.2*sin(8*t);
  return point(a,mix(25,height,v),2.32*ease((1-abs(t))*16)+d);
 };
 panel('Toe guard','shoeGuard',46,14,cap);
 line('Toe guard lip','shoeRubber',54,u=>cap(u,1,.12),1.29);
 line('Toe piping','shoeEdge',54,u=>cap(u,.92,.38),.53);
 const counter=(u,v,d=0)=>point(PI+(u-.5)*(2.89-1.12*v),mix(24,91,v),1.83+d);
 panel('Heel cup','shoeGuard',56,26,counter);
 const tab=(u,v,d=0)=>point(PI+.42*(u-.5),38+56*v,3.18+d-2.45*ease((v-.83)/.17));
 panel('Pull tab','shoeStrap',12,14,tab);
 for(const t of [.08,.91])line('Pull stitch '+t,'shoeThread',23,v=>tab(t,v,.3),.39);
 for(let i=0;i<3;i++)line('Pull bar '+i,'shoeThread',5,u=>tab(.36+.28*u,.25+.117*i,.33),.92);
 // The reinforced top of the toe box rolls underneath the laces.
 const tongue=(u,v,d=0)=>point((u-.5)*(1.05+.36*v),67+69*v,1.51+1.92*sin(PI*u)+d);
 panel('Tongue','shoeTongue',22,32,tongue);
 line('Tongue binding','shoeMesh',22,u=>tongue(u,0,.66),1.19);
 for(const k of [-1,1]){
  const toe=(u,d)=>point(k*(.39+.544*u),67.6-17.2*u-4.4*sin(PI*u),d*ease((1-u)*5));
  line('Vamp piping '+k,'shoeStrap',24,t=>toe(t,1.42),.88);
  line('Vamp seam '+k,'shoeEdge',24,t=>toe(t,1.33),.48);
 }
 for(let i=0;i<3;i++){
  const tie=(t,d=0)=>point(.58*(t-.5),80.3+11*i+sin(t*PI),5.1+d);
  line('Tongue rib '+i,'shoeStrap',23,t=>tie(t,.14),1.71);
 }
 band('Padded collar','shoeMesh',72,8,(u,v)=>point(turn*u,119+27*v,1.05+2*sin(PI*v)));
 for(const k of [-1,1]){
  const side=k===1?'Outer ':'Inner ';
  const leaf=(u,v,d=0)=>{
   const y=mix(23,108+9*(1-u),v);
   const [heel,toe]=patternRow(sections,y);
   const z=mix(101,51,ease((y-54)/45));
   const start=Math.acos(2*(min(z,toe-4)-heel)/(toe-heel)-1);
   const a=mix(start,1.92+.43*v,u);
   return point(k*a,y,1.28+d);
  };
  panel(side+'woven quarter','shoeMesh',32,22,leaf,s*k<0);
  line(side+'mesh edge','shoeEdge',38,v=>leaf(0,v,.25),.69);
  const flank=(t,v,d=0)=>point(k*(PI-(1.445-.56*v)-t),mix(24,91,v),1.92+d);
  line(side+'counter edge','shoeRubber',36,v=>flank(0,v,.14),1.03);
  line(side+'counter stitch','shoeThread',32,v=>flank(-.046,v,.21),.49);
  for(let j=0;j<3;j++){
   const strap=(u,v,d=0)=>{
    const y=mix(33+7*j,77+11*j,v)+u*3;
    const [heel,toe]=patternRow(sections,y);
    const z=mix(93-32*j,101-17*j,v)+6*sin(v*PI);
    const a=Math.acos(min(.97,2*(z-heel)/(toe-heel)-1))+.147*(u-.5);
    const margin=ease(min(u,1-u)*15)*ease(v*21);
    return point(k*a,y,1.1+(1.37+sin(PI*u)*.79)*margin+d);
   };
   const title=side+'rib '+(j+1);
   panel(title,'shoeStrap',10,22,strap,s*k<0);
   for(const edge of [.12,.86])line(title+' stitch '+edge,'shoeEdge',27,v=>strap(edge,.015+.985*v,.51),.49);
   line(title+' bar','shoeMesh',9,u=>strap(u,.087,.56),1.49);
  }
  const eyestay=(u,v,d=0)=>{
   const a=mix(.36,.73,u)+.07*v;
   return point(k*a,69+51*v+u*4,1.22+(3.09+sin(u*PI))*ease(min(u,1-u)*10)*ease(v*20)+d);
  };
  panel(side+'eyestay','shoeMesh',16,32,eyestay,s*k<0);
  line(side+'binding','shoeEdge',26,v=>eyestay(.11,v,.52),.78);
 }
 lacing(point,line);
}

function lacing(point,line){
 const eye=(k,i,t=0,d=0)=>point(k*(.47+.016*i+t),76+11*i,6.1+d);
 for(const k of [-1,1])for(let i=0;i<4;i++){
  const origin=eye(k,i);
  const ring=rigidRing(origin,eye(k,i,.047),eye(k,i+.25),3.54);
  const id=(k>0?'Outer ':'Inner ')+'eyelet '+(i+1);
  line(id,'shoeMetal',18,ring,1.17);
 }
 line('Bridge lace','shoeLace',28,u=>point(.47*(2*u-1),76,6.1+2*sin(u*PI)),1.86);
 // Short folded bights turn through each eyelet into the placket.
 for(const k of [-1,1])for(let i=0;i<4;i++){
  line('Lace tuck '+k+' '+(i+1),'shoeLace',6,t=>eye(k,i,.035*t*t,-4.32*t),1.62);
 }
 for(let i=0;i<3;i++)for(const k of [-1,1]){
  const trace=t=>{
   const u=t-.052*sin(2*PI*t),a=k*mix(.47+.016*i,-.47-.016*(i+1),u);
   const arc=sin(t*PI);
   return point(a,76+11*(i+u),5.71+(k>0?7.36:1.15)*arc+1.37*sin(2*PI*t)**2);
  };
  line('Cross lace '+k+' '+(i+1),'shoeLace',28,trace,1.83);
 }
}

export function fatherBoots(){
 const meshes=[];
 for(const s of [1,-1])shoe(s,meshes);
 return meshes;
}
