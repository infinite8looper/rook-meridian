// Derive the foot volume from the 04 skin and the heel and toe silhouette
// of the two orderly profiles. Angles wind from the outer edge to the heel.
import {patternRow} from './cast-pattern.mjs';
import {cord,grid} from './tailor-coat.mjs';
import {rounded} from './orderly-stance.mjs';
import {bell,clamp} from './orderly-lower.mjs';
const {sin,cos,PI,abs,sign}=Math;
const power=(v,n)=>sign(v)*abs(v)**n;
const centre=z=>141+.192*(z+49)+4.2*bell(z-42,63);

// Y, radius, back edge, front edge, curvature of the squared toe.
// The heel stays high while the vamp slopes quickly towards the ankle.
const profiles=[
 [19,57,-117,155,.69],[33,56,-117,154,.67],[54,55,-114,151,.66],
 [64,54,-113,145,.64],[71,53,-112,134,.65],[77,53,-111,111,.69],
 [82,52,-111,87,.73],[91,52,-110,67,.77],[106,51,-109,47,.81],
 [124,49,-108,27,.85],[145,48,-108,14,.89],[166,47,-109,7,.91],
 [187,47,-109,6,.94],[204,48,-109,7,.94]
];
export function boot(s,a,y,h=0){
 const [r,b,f,n]=patternRow(profiles,y);
 const z=(b+f)*.5-((f-b)*.5+h)*power(sin(a),n);
 const w=r+4.4*bell(z-69,68)*bell(y-42,41)-4*bell(z+81,50);
 const wrinkle=bell(y-143,33)*1.76*sin(y*.18+sin(3*a)+.8*s);
 return [s*(centre(z)+(w+h+wrinkle)*power(cos(a),n)),y,z];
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
const lift=z=>8*clamp((z-100)/57)**2;
const arch=z=>8.7*clamp((z+54)/15)*clamp((2-z)/18);
function outsole(s,add){
 const rim=(a,u,h)=>{const z=18-(141+h)*power(sin(a),.66);
  return [s*(centre(z)+(59+h+5*bell(z-76,71)-5*bell(z+79,43))*power(cos(a),.67)),u+lift(z)+arch(z)*clamp((26-u)/16),z]};
 add(band('Welt '+s,'weltSole',layer,132,7,(a,t)=>rim(a,10+19*t,1.84*sin(t*PI)),'bt',s<0));
 add(band('Edge bead '+s,'edgeSole',layer,104,4,(a,t)=>rim(a,24+4*t,-.33+3.2*sin(t*PI)),'',s<0));
 // The heel is deeper at the rear. The gap before the first forefoot
 // block is visible in the side paintings. Tread underfoot is inferred.
 add(band('Heel '+s,'heel',layer,58,4,(a,t)=>{
  const z=-80-41*power(sin(a),.54);
  return [s*(centre(z)+48*power(cos(a),.52)),3+t*18,z];
 },'bt',s<0));
 for(const [i,z0] of [-105,-80,-56,4,25,45,67,90,116,140].entries()){
  const half=[36,48,50,53,57,58,58,54,47,28][i];
  for(const p of [-1,1]){
   add(band('Grip '+[s,i,p],'lug',layer,16,2,(a,t)=>{
    const x=(half*.5-1)*power(cos(a),.32)+p*(half*.5+2),z=z0-(i===9?8:9)*power(sin(a),.32)+.105*p*x;
    return [s*(centre(z)+x),lift(z)+14*t,z];
   },'bt',s<0));
  }
 }
}

function leather(s,add){
 add(band('Leather boot '+s,'boot',layer,108,67,(a,v)=>boot(s,a,22+182*v),'b',s<0));
 const line=(name,kind,n,fn,r)=>add(seam(name+' '+s,kind,layer,n,fn,r));
 const panel=(name,kind,n,m,fn)=>add(grid(name+' '+s,kind,layer,n,m,fn,s<0));
 const cap=(u,v)=>{
  const a=(u-.5)*(2.95-1.19*v)-PI/2;
  const y=26+v*(52-16*(2*u-1)**2);
  return boot(s,a,y,-.57+2.73*Math.min(1,9*u,9*(1-u),9*v,12*(1-v)));
 };
 panel('Rounded toe','toe',62,22,cap);
 line('Toe fold','shoeEdge',76,u=>cap(u,.94),2.49);
 line('Toe thread','shoeThread',72,u=>cap(u,.84),1.31);
 const heel=(u,v)=>boot(s,PI/2+(u-.5)*(3.47-1.12*v),25+v*(83-30*(2*u-1)**2),-.55+2.74*Math.min(1,8*u,8*(1-u),9*v,12*(1-v)));
 panel('Heel counter','counter',51,29,heel);
 line('Counter edge','shoeEdge',63,u=>heel(u,.95),2.13);
 line('Counter stitch','shoeThread',63,u=>heel(u,.89),1.29);
 for(const [i,u] of [0,1].entries()){
  line('Toe side '+i,'shoeEdge',36,t=>cap(u,.94*t),1.81);
  line('Toe side stitching '+i,'shoeThread',31,t=>cap(i?.964:.036,.84*t),1.36);
  line('Counter return '+i,'shoeEdge',35,t=>heel(u,.95*t),1.88);
  line('Counter seam '+i,'shoeThread',32,t=>heel(i?.975:.025,.89*t),1.66);
 }
 for(const [i,t] of [.12,.88].entries())
  line('Heel tape '+i,'shoeEdge',42,v=>boot(s,PI/2+(t-.5)*.27,28+158*v,1.03),2.16);
 for(const p of [-1,1]){
  const anch=(u,v)=>boot(s,-PI/2+p*(.6+(p>0?u:1-u)*1.14),51+33*v+
   21*(p>0?u:1-u),-.65+3.1*sin(PI*u)**.7);
  panel('Quarter overlay '+p,'tab',32,12,anch);
  line('Quarter fold '+p,'shoeEdge',40,t=>anch(t,.96),2.48);
  line('Quarter stitch '+p,'shoeThread',40,t=>anch(t,.82),1.38);
 }
 const tongue=(u,v)=>boot(s,-PI/2+(u-.5)*1.02,83+107*v,-.94+3.41*sin(PI*u)**.53);
 panel('Tongue','tongue',21,42,tongue);
 for(const p of [-1,1]){
  const tab=(u,v)=>{
   const h=(1-v)*.07+.421;
   return boot(s,-PI/2+p*(h+.43*(p>0?u:1-u)),79+112*v,-.71+3.83*sin(PI*u));
  };
  panel('Lace tab '+p,'tab',14,43,tab);
  line('Tab thread '+p,'shoeThread',52,v=>tab(p>0?.87:.13,v),1.24);
 }
}

export function orderlyBoots(){
 const out=[],add=m=>out.push(rounded(m));
 for(const s of [-1,1]){outsole(s,add);leather(s,add);fasten(s,add)}
 return out;
}

// Project each row onto the angled front and seat the eyelet under
// both strands. The crossing order is consistent through the five intervals.
function fasten(s,add){
 const levels=[88,106,125,146,167,185];
 const offset=y=>.67+.063*(1-clamp((y-86)/102));
 for(const [i,y] of levels.entries()){
  for(const p of [-1,1]){
   const a=-PI/2+p*offset(y);
   add(band('Eye '+[s,i,p],'eye',layer,18,5,(u,t)=>{
    const r=[.91,1,.94,.59,.48,.48][Math.round(t*5)];
    const h=[1.2,3.7,5.4,5.7,4.34,2.8][Math.round(t*5)];
    return boot(s,a+r*.093*cos(u),y-r*5.38*sin(u),h);
   },'',s>0));
   if(i===levels.length-1)continue;
   const end=levels[i+1];
   add(seam('Lace '+[s,i,p],'lace',layer,24,t=>{
    const v=y+t*(end-y);
    return boot(s,-PI/2+p*(1-2*t)*offset(v),v,3.82+(p>0?4.7:2.45)*sin(t*PI));
   },2.41));
  }
 }
}
