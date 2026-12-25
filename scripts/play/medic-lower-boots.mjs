// Slate 06, body-3 and body-5 side silhouettes plus 04 horizontal cuts.
// The front two rows turn out with the toes. The shaft rises nearly plumb.
import {patternRow} from './cast-pattern.mjs';
import {cord,grid} from './tailor-coat.mjs';
import {rounded} from './medic-stance.mjs';
import {bell,clamp} from './medic-lower.mjs';
const {sin,cos,PI,abs,sign,min}=Math;
const power=(v,n)=>sign(v)*abs(v)**n;
const centre=(z,y=25)=>148+(5.3+.135*(z+60))*clamp((144-y)/83);
const profiles=[
 [24,44,-104,146,.63],[47,44,-104,143,.62],[61,44,-104,139,.61],
 [70,44,-104,134,.63],[78,44,-103,122,.66],[84,44,-102,96,.74],
 [94,43,-100,72,.78],[111,42,-98,46,.86],[127,42,-97,27,.88],
 [145,41,-95,16,.91],[173,41,-94,11,.94],[214,42,-94,10,.945],
 [237,43,-94,11,.94],[258,45,-95,13,.947]
];
export function boot(s,a,y,d=0){
 const [r,b,f,n]=patternRow(profiles,y);
 const z=(b+f)*.5-((f-b)*.5+d)*power(sin(a),n);
 const w=r+3.45*bell(z-68,63)*bell(y-50,28)-3.46*bell(z+76,44);
 const wrinkle=bell(y-139,35)*1.84*sin(y*.234+1.42*sin(3*a)+s);
 return [s*(centre(z,y)+(w+d+wrinkle)*power(cos(a),n)),y,z];
}

export function band(name,kind,layer,n,rows,at,caps='',reverse=false){
 const vertices=[],triangles=[];
 for(let j=0;j<=rows;j++){
  const row=j*n;
  for(let i=0;i<n;i++){
   vertices.push(at(2*PI*i/n,j/rows));
   const a=row+i,b=row+(i+1)%n;
   if(j)triangles.push([a-n,b-n,b],[a-n,b,a]);
  }
 }
 for(const [end,tag] of [[0,'b'],[rows,'t']])if(caps.includes(tag)){
  const o=end*n,mid=[0,0,0];
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)mid[k]+=vertices[o+i][k]/n;
  const c=vertices.push(mid)-1;
  for(let i=0;i<n;i++){
   const a=o+i,b=o+(i+1)%n;
   triangles.push(end?[a,b,c]:[b,a,c]);
  }
 }
 if(reverse)for(const t of triangles)t.reverse();
 return {name,kind,layer,vertices,triangles};
}
export function seam(name,kind,layer,n,fn,r){
 const points=Array.from({length:n+1},(_,i)=>fn(i/n)),m=cord(name,kind,layer,points,r);
 for(const i of [0,n]){
  const c=m.vertices.push(points[i])-1;
  for(let j=0;j<7;j++){
   const u=i*7+j,v=i*7+(j+1)%7;
   m.triangles.push(i?[u,v,c]:[v,u,c]);
  }
 }
 return m;
}
const layer='boots';
const lift=z=>5.4*clamp((z-86)/65)**2;
const arch=z=>10.2*clamp((z+45)/19)*clamp((7-z)/23);
function sole(s,add){
 const rim=(a,u,h)=>{
  const z=19-(131+h)*power(sin(a),.61);
  return [s*(centre(z)+(46.8+h+3.8*bell(z-60,72)-5.7*bell(z+76,45))*power(cos(a),.64)),u+lift(z)+arch(z)*clamp((30-u)/19),z];
 };
 add(band('Welt '+s,'weltSole',layer,112,8,(a,v)=>rim(a,10+21*v,1.35*sin(v*PI)),'bt',s<0));
 for(const y of [21,27])add(band('Edge roll '+[y,s],'edgeSole',layer,100,4,(a,v)=>rim(a,y+4*v,-.33+2.86*sin(v*PI)),'',s<0));
 add(band('Heel '+s,'heel',layer,64,4,(a,v)=>{
  const z=-75-35.4*power(sin(a),.51);
  return [s*(centre(z)+38.8*power(cos(a),.48)),3+19*v,z];
 },'bt',s<0));
 // The underside is only constrained by the visible grooves at the edge.
 for(const [i,z0] of [-100,-77,-54,5,26,47,68,89,110,131].entries()){
  const half=[31,39,39,42,46,47,47,46,40,31][i];
  for(const p of [-1,1]){
   add(band('Grip '+[s,i,p],'lug',layer,16,2,(a,t)=>{
    const x=half*.5*(power(cos(a),.36)+p)+p,z=z0-8.22*power(sin(a),.34)+.076*p*x;
    return [s*(centre(z)+x),lift(z)+15*t,z];
   },'bt',s<0));
  }
 }
}

function leather(s,add){
 add(band('Leather boot '+s,'boot',layer,112,86,(a,v)=>boot(s,a,25+233*v),'b',s<0));
 const line=(name,kind,n,fn,r)=>add(seam(name+' '+s,kind,layer,n,fn,r));
 const panel=(name,kind,n,m,fn)=>add(grid(name+' '+s,kind,layer,n,m,fn,s<0));
 const edge=(u,v)=>-.7+2.83*min(1,11*u,11*(1-u),11*v,12*(1-v));
 const cap=(u,v)=>boot(s,(u-.5)*(2.28-.66*v)-PI/2,30+v*(51-7*(2*u-1)**2),edge(u,v));
 const counter=(u,v)=>boot(s,PI/2+(u-.5)*(3.33-1.32*v),29+v*(84-33*(2*u-1)**2),edge(u,v));
 for(const [name,kind,fn] of [['Toe','toe',cap],['Counter','counter',counter]]){
  panel(name,kind,52,26,fn);
  line(name+' fold','shoeEdge',60,u=>fn(u,.951),2.31);
  line(name+' thread','shoeThread',61,u=>fn(u,.875),1.3);
  for(const u of [0,1]){
   line(name+' side '+u,'shoeEdge',31,t=>fn(u,t*.951),1.84);
   line(name+' seam '+u,'shoeThread',31,t=>fn(u?.955:.045,t*.871),1.29);
  }
 }
 panel('Heel tape','stay',15,53,(u,v)=>boot(s,PI/2+.49*(u-.5),31+212*v,-.44+2.29*sin(u*PI)));
 for(const p of [-1,1]){
  line('Stay seam '+p,'shoeThread',59,t=>boot(s,PI/2+p*.189,32+t*210,.87),1.19);
  const mid=(u,v)=>{
   const q=p>0?u:1-u;
   return boot(s,-PI/2+p*(.82+q*1.17),54+v*(27-8*sin(PI*q))+11*q,edge(u,v));
  };
  panel('Side facing '+p,'tab',36,14,mid);
  line('Side seam '+p,'shoeEdge',44,u=>mid(u,.92),1.68);
  line('Side stitch '+p,'shoeThread',40,u=>mid(u,.75),1.37);
 }
 panel('Tongue','tongue',26,62,(u,v)=>boot(s,-PI/2+(u-.5)*1.21,82+158*v,-.77+3.34*sin(PI*u)**.71));
 for(const p of [-1,1]){
  const tab=(u,v)=>boot(s,-PI/2+p*(.409+.489*(p>0?u:1-u)+.1*(1-v)),81+155*v,-.63+3.67*sin(PI*u));
  panel('Lace tab '+p,'tab',15,61,tab);
  line('Tab thread '+p,'shoeThread',62,v=>tab(p>0?.884:.116,v),1.14);
 }
}
function lace(s,add){
 const levels=[88,101,117,136,157,180,203,225];
 const offset=y=>.654+.1*clamp((236-y)/155);
 for(const [i,y] of levels.entries())for(const p of [-1,1]){
  const a=-PI/2+p*offset(y);
  add(band('Eye '+[s,i,p],'eye',layer,20,5,(u,t)=>{
   const j=Math.round(5*t),r=[.91,1,.942,.63,.514,.51][j],d=[1.3,3.75,5.03,5.37,4.41,2.72][j];
   return boot(s,a+r*.11*cos(u),y-r*4.9*sin(u),d);
  },'',s>0));
  if(i+1===levels.length)continue;
  add(seam('Lace '+[s,i,p],'lace',layer,26,t=>{
   const h=y+t*(levels[i+1]-y);
   return boot(s,-PI/2+p*(1-2*t)*offset(h),h,3.77+(p>0?2.8:1.27)*sin(t*PI));
  },2.48));
 }
}
export function medicBoots(){
 const out=[],add=m=>out.push(rounded(m));
 for(const s of [-1,1]){sole(s,add);leather(s,add);lace(s,add)}
 return out;
}
