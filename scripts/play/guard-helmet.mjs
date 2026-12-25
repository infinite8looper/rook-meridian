import {patternRow} from './cast-pattern.mjs';
import {radialField} from './cast-strands.mjs';
import {grid,cord} from './tailor-coat.mjs';
const {PI,sin,cos,abs,atan2,max,min,sqrt}=Math;
const blend=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x));
const trace=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
// Bottom of the opening, taken from the profile and frontal cells.
// The lip sits high in front, drops over the temple, clears the ear
// and drops again behind it. The back has a narrow central relief.
const contour=[[0,1697],[.28,1694],[.55,1687],[.77,1676],[.94,1663],
 [1.02,1650],[1.12,1647],[1.41,1645],[1.74,1639],[1.99,1632],
 [2.063,1616],[2.129,1598],[2.33,1600],[2.61,1607],[2.89,1612],[PI,1613]];
const edge=a=>patternRow(contour,abs(atan2(sin(a),cos(a))))[0];
export function guardHelmet(head){
 const parts=[],origin=[0,1615,18],axes=[96.6,121,108],skin=radialField(head,origin,axes);
 const layer='wardrobe';
 const add=mesh=>parts.push({...mesh,layer,control:'ends'});
 function sew(name,kind,n,r,fn){add(cord(name,kind,layer,trace(n,fn),r))}
 // Elevation b from the pole. Flaring the front of the bill separately
 // lets its exact projected length agree with the profiles.
 const bottom=a=>Math.acos((edge(a)-1615)/121);
 function point(a,b,offset=0){
  const f=sin(b),s=sin(a),c=cos(a),crown=cos(b);
  const brim=max(0,c)**4*max(0,1-((crown-.52)/.49)**2);
  const dir=[f*s*(1+.314*max(0,-c)**2),crown,f*c*(1+.26*brim)];
  const factor=max(1,skin(dir)+.086)+offset/106;
  return origin.map((n,j)=>n+axes[j]*factor*dir[j]);
 }
 function rim(a,h=0,d=0){return point(a,bottom(a)-h/121,d)}
 const N=192,M=56,vertices=[point(0,0)],triangles=[];
 // A welded dome also gives a continuous normal around the rear seam.
 for(let j=1;j<=M;j++)for(let i=0;i<N;i++){
  const a=i*2*PI/N,k=vertices.length,l=k+1-(i+1===N?N:0);
  vertices.push(point(a,bottom(a)*j/M));
  if(j===1)triangles.push([0,k,l]);
  else triangles.push([k-N,k,l],[k-N,l,l-N]);
 }
 add({name:'Ballistic cover',kind:'navy',vertices,triangles});
 add({name:'Inner shell',kind:'foam',vertices:vertices.map(p=>blend(p,origin,.029)),triangles:triangles.map(([a,b,c])=>[a,c,b])});
 add(grid('Padded opening','foam',layer,N,8,(u,v)=>{
  const p=rim(2*PI*u,v*11,-1.25),dir=p.map((t,k)=>(t-origin[k])/axes[k]);
  return blend(p,origin,v*(1-skin(dir)-.026));
 }));
 add(grid('Bound lower hem','binding',layer,N,9,(u,v)=>rim(u*2*PI,v*13,1.42+.36*sin(v*PI))));
 sew('Lower piping','rubber',288,2.37,t=>rim(t*2*PI,.32));
 sew('Upper welt','binding',288,.85,t=>rim(t*2*PI,13,1.48));
 sew('Hem stitch','thread',288,.24,t=>rim(t*2*PI,10.94,1.8));
 // Wrapped hook and loop rectangles with bound edges.
 function panel(name,kind,width,height,fn,reverse=false){
  add(grid(name,kind,layer,width,height,(u,v)=>fn(u,v,.54*sin(u*PI)*sin(v*PI)),reverse));
  for(const j of [0,1]){
   // Sink the edge returns below the outer ply. A grazing angle
   // otherwise shows daylight under the plate and the fabric patches.
   add(grid(name+' return '+j,'welt',layer,width,2,(u,v)=>fn(u,j,-v*3.68),!!j!==reverse));
   add(grid(name+' end '+j,'welt',layer,height,2,(u,v)=>fn(j,u,-v*3.68),!!j===reverse));
   sew(name+' selvedge','welt',width,.73,t=>fn(t,j,0));
   sew(name+' bound end','welt',height,.73,t=>fn(j,t,0));
   sew(name+' seam','thread',width,.19,t=>fn(t,.047+.906*j,.23));
  }
 }
 // Sagittal cover panel and the two square attachment patches.
 function center(u,t,h){
  const x=.51*(2*u-1),f=sqrt(1-x*x);
  return point(atan2(x,f*sin(t)),Math.acos(f*cos(t)),h);
 }
 panel('Crown reinforcement','band',26,78,(u,v,h)=>center(u,.78-1.96*v,.97+h));
 panel('Front loop field','pile',32,29,(u,v,h)=>center(.154+.692*u,.735-.511*v,2.68+h));
 panel('Back loop field','pile',28,30,(u,v,h)=>center(.22+.56*u,-.902+.551*v,2.63+h),true);
 panel('Nape tape','pile',35,10,(u,v,h)=>point(PI+.7*(u-.5),1.328-.194*v,1.88+h));
 panel('Rear notch','rubber',24,6,(u,v,h)=>rim(PI+(u-.5)*(.67-.135*v),1+v*16,1.73+h));
 function screw(title,a,b,rise,r){
  const label=(a>0?'Right ':'Left ')+title;
  const spot=(x,y,h)=>point(a+x/93,b-y/120,rise+h);
  const vertices=[spot(0,0,1.79)],triangles=[];
  for(const [j,[f,h]] of [[.36,1.81],[.42,2.42],[.65,2.59],[.87,2.24],[1,.97],[1,-1.1]].entries()){
   for(let k=0;k<28;k++){
    const t=2*PI*k/28,i=vertices.length,l=i+(k===27?-27:1);
    vertices.push(spot(r*f*cos(t),r*f*sin(t),h));
    if(j===0)triangles.push([0,i,l]);
    else triangles.push([i-28,i,l],[i-28,l,l-28]);
   }
  }
  add({name:label,kind:'rivet',vertices,triangles});
  for(const sign of [1,-1])sew(label+' slot','slot',5,.37,t=>spot((t-.5)*r*.53,(t-.5)*sign*r*.53,1.94));
 }
 for(const s of [1,-1]){
  const side=s>0?'Right ':'Left ';
  const strip=(u,v,h)=>{
   const a=.69+1.556*u,b=1.015+.271*u-.339*v+.028*(u-.54)**2;
   return point(s*a,b,h);
  };
  panel(side+'temple plate','plate',52,16,(u,v,h)=>strip(u,v,1.88+h),s<0);
  panel(side+'side loop field','pile',42,15,(u,v,h)=>strip(.177+.726*u,.03+.932*v,3.32+h),s<0);
  panel(side+'crown tape','pile',24,6,(u,v,h)=>point(s*(.87+.97*u),.367-.127*v,1.64+h),s<0);
  for(const [j,[u,v]] of [[.089,.228],[.103,.787],[.955,.26]].entries()){
   const a=.69+1.556*u,b=1.015+.271*u-.339*v+.028*(u-.54)**2;
   screw('plate screw '+(j+1),s*a,b,2.04,3.63);
  }
  screw('temple rivet',s*1.061,bottom(1.061)-.16,1.45,4.66);

  screw('nape rivet',s*2.495,bottom(2.495)-.147,1.31,4.71);
 }
 return parts;
}
