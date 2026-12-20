import {depthField} from './cast-strands.mjs';
import {grid} from './tailor-coat.mjs';
import {bell,ramp} from './daughter-knit.mjs';

const tau=2*Math.PI;
export const bootCentre=z=>133+.138*(z+24);
// Unroll a sloping tongue across the actual vamp. Both axes stay in
// boot space when the eyelets and laces are viewed from the rear.
export function bootChart(m){
 const side=m.side;
 const face=depthField({...m,vertices:m.vertices.map(([x,y,z])=>[side*x-bootCentre(z),.6*y-.8*z,.8*y+.6*z])});
 return (x,t,h)=>{
  const d=face(x,t)+h,y=.6*t+.8*d,z=-.8*t+.6*d;
  if(!Number.isFinite(y))throw Error('Lacing outside quarter at '+[x,t]);
  return [side*(x+bootCentre(z)),y,z];
 };
}
function circle(name,kind,n,m,loc,mirror){
 const vertices=[],triangles=[];
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
  const k=vertices.push(loc(i*tau/n,j/m))-1;
  if(k<n)continue;
  const b=i===n-1?k+1-n:k+1;
  triangles.push([k-n,b-n,b],[k-n,b,k]);
 }
 if(mirror)for(const t of triangles)t.reverse();
 return {kind,name,layer:'boot',vertices,triangles};
}
const gap=t=>21.5+2*ramp((t+45)/77);
export const holes=[-49,-34,-19,-4,11,26];
function eyelet(name,at,sign,t,side){
 const rows=[[5.1,4.05],[5.2,5.07],[4.4,5.79],[3.5,5.85],[2.95,5.52],[2.65,4.1]];
 return circle(name,'eyelet',18,rows.length-1,(a,v)=>{
  const [r,h]=rows[Math.round(v*(rows.length-1))];
  return at(sign*gap(t)+r*Math.cos(a),t+r*Math.sin(a),h);
 },side<0);
}

export function bootDetails(m){
 const at=bootChart(m),s=m.side,prefix=m.name+' ';
 const panels=[grid(prefix+'tongue','tongue','boot',18,66,(u,v)=>{
  const t=-60+100*v,x=32*u-16;
  return at(x,t,1.48+.25*Math.cos(t*.38)-.54*bell((v-.06)/.05));
 },s<0)];
 for(const sign of [1,-1]){
  panels.push(grid(prefix+'facing '+sign,'facing','boot',16,58,(u,v)=>{
   const t=-56+99*v+4*u*(1-v);
   const x=gap(t)-8+u*(19-4*ramp((t+4)/36));
   return at(sign*x,t,3.53-.95*ramp((u-.77)/.22));
  },s*sign<0));
  for(const t of holes)panels.push(eyelet(prefix+'eyelet '+sign+' '+t,at,sign,t,s));
 }
 for(const [i,t] of holes.entries()){
  // Lower diagonal stays below the bars. At either end the short
  // return disappears behind the edge of the leather facing.
  if(i)panels.push(circle(prefix+'cross '+i,'cross',8,24,(a,v)=>{
   const x=(i%2?1:-1)*(24*v-12);
   return at(x,t-14+12*v+1.06*Math.cos(a),3.26+1.04*Math.sin(a));
  },(i%2?1:-1)*s<0));
  panels.push(circle(prefix+'lace '+i,'lace',10,40,(a,v)=>{
   const t0=t+.9*Math.sin(Math.PI*v)*(i%2?-1:1);
   const x=-gap(t)*Math.cos(Math.PI*v);
   const h=4.24+3.75*ramp(Math.sin(Math.PI*v)/.48)+.29*Math.sin(Math.PI*v);
   const twist=1.84+.16*Math.sin(2*a+42*v);
   const roll=(1-ramp(Math.min(v,1-v)/.16))*Math.sign(v-.5)*Math.PI/2;
   return at(x+twist*Math.sin(a)*Math.sin(roll),t0+twist*Math.cos(a),h+twist*Math.sin(a)*Math.cos(roll));
  },s<0));
 }
 return panels;
}
