// Mair Bell 06. The visible boot in body-3 spans x108–229, with the
// ankle seam near x137. Rear-1 resolves a stacked heel, lug channels
// and separate counter. All dimensions below are in stance millimetres.
import {patternRow} from './cast-pattern.mjs';
const {PI,sin,cos,abs,max,min,exp}=Math;
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
const blend=(a,b,t)=>a+(b-a)*t;

// y, heel, toe (or instep), width radius. The last is wider at the
// ball. Across the heel follow the measured shift of the ankle.
const profile=[
 [26,-89,169,48],[36,-89,169,48],[46,-88,166,47.4],
 [55,-87,162,46.4],[63,-86,154,44],[68,-84,139,42.7],
 [74,-82,108,42.5],[83,-81,87,41.2],[96,-80,69,40],
 [108,-80,55,39.4],[119,-80,46,39.7],[139,-79,33,40],[163,-76,25,40]
];
const axis=(z,y)=>153+.11*z-.00063*z*z-4.1*smooth((y-57)/71);
function seat(z){
 return 26.5-7.6*smooth((z+26)/94)+14.2*smooth((z-107)/67);
}
export function mairBootPoint(s,a,y,out=0){
 const [b,f,r]=patternRow(profile,y),g=cos(a),h=sin(a);
 const z=(f+b)*.5+((f-b)*.5+out)*g;
 const toe=smooth((z-6)/85)*(1-smooth((y-45)/43));
 const roll=(1.54*sin(.191*y+.022*z+s*.62)+.87*sin(.31*y-.09*z))*
  smooth((y-60)/32)*smooth((161-y)/16);
 const width=(r+toe*8.8+out+roll)*(1+.42*g*g+.17*g**6);
 const splay=smooth((z-53)/116)*(21+.85*s)*(.47+.55*h+.21*g)-(3.4+4.3*smooth((114-y)/61))*smooth(-z/96);
 const x=axis(z,y)+h*width+splay;
 return [s*x,y+(seat(z)-26)*(1-smooth((y-26)/17)),z];
}

export function bootMesh(s,label,kind){
 return {name:(s>0?'Right ':'Left ')+label,layer:'lower',kind,vertices:[],triangles:[]};
}
function rings(s,label,kind,n,rows,point){
 const m=bootMesh(s,label,kind);
 for(const [j,row] of rows.entries())for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n;
  m.vertices.push(point(2*PI*i/n,row));
  if(j)m.triangles.push([a-n,b-n,b],[a-n,b,a]);
 }
 if(s<0)for(const t of m.triangles)t.reverse();
 return m;
}

// Raised arch between the heel block and ball, with a slight rocker
// past the last contact. The transverse grooves and longitudinal cut
// widths below the visible tread edge are inferred.
function tread(z,t){
 const arch=14.9*smooth((z+23)/5)*(1-smooth((z+15)/52));
 const toe=13.1*smooth((z-108)/67);
 const notch=1-smooth((abs(z+14)-.5)/4);
 const band=abs(z-17*Math.round(z/17));
 const groove=(1-smooth((band-1.7)/2))*smooth((abs(z+18)-6)/14);
 const split=(1-smooth((abs(abs(t)-.39)-.018)/.083))*smooth((.99-abs(t))*3);
 return max(arch,notch*11,toe+4*max(groove,split));
}

function sole(s,n){
 const band=(label,kind,rows)=>rings(s,label,kind,n,rows,(a,[d,out])=>{
  const p=mairBootPoint(s,a,26,out);
  p[1]=typeof d==='number'?p[1]-d:tread(p[2],1)+d.bias;
  return p;
 });
 const welt=band('welt','bootWelt',[[4.7,3.3],[3.92,4.6],[1.7,4.9],[.35,3.8],[0,0]]);
 const mid=band('heel stack','bootStack',[[9.2,3.3],[8,3.52],[6.5,3.33],[5,3.67],[4.7,3.3]]);
 const sole=band('tread','bootSole',[[{bias:0},2.5],[{bias:1.52},3.46],[9.2,3.3]]);
 const half=n/2,across=20,rows=[];
 // Reuse the edge and tip vertices. Cross sections run from the outer
 // to the inner edge. Keep the sole and the sidewall one manifold.
 for(let i=0;i<=half;i++){
  const l=i,r=(n-i)%n,a=sole.vertices[l],b=sole.vertices[r],row=[];
  for(let k=0;k<=across;k++){
   const t=k/across;
   if(l===r||k===0)row.push(l);
   else if(k===across)row.push(r);
   else row.push(sole.vertices.push([blend(a[0],b[0],t),tread(a[2],2*t-1),a[2]])-1);
   if(k&&i){
    const c=rows[i-1][k-1],d=rows[i-1][k],e=row[k],f=row[k-1];
    if(c!==d)sole.triangles.push(s>0?[c,d,e]:[c,e,d]);
    if(e!==f)sole.triangles.push(s>0?[c,e,f]:[c,f,e]);
   }
  }
  rows.push(row);
 }
 return [welt,mid,sole];
}

export function mairBoots(){
 const n=160,out=[];
 for(const s of [1,-1]){
  const rows=Array.from({length:72},(_,i)=>26+137*i/71);
  out.push(rings(s,'work boot','bootHide',n,rows,(a,y)=>mairBootPoint(s,a,y)),...sole(s,n));
 }
 return out;
}
