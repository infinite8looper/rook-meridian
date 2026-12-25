const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const clamp=t=>Math.max(0,Math.min(1,t));
const fade=t=>clamp(t)**2*(3-2*clamp(t));
function turn(p,origin,a,thumb){
 if(!a)return p;
 const [x,y,z]=minus(p,origin),c=Math.cos(a),s=Math.sin(a);
 if(!thumb)return [origin[0]+x*c+y*s,origin[1]+y*c-x*s,p[2]];
 const k=(x+z)*(1-c)/2,v=Math.SQRT1_2*s;
 return [origin[0]+x*c-y*v+k,origin[1]+y*c+(x-z)*v,origin[2]+z*c+y*v+k];
}
// Rotate from the tip back toward the palm in bind space. Angles at
// a hinge affect all its downstream joints, never their segment lengths.
export function grasp(get,curl){
 const digits=Array.from({length:5},(_,i)=>Array.from({length:4},(_,j)=>get('hand-'+(1+i*4+j))));
 const move=(p,i,j,angle)=>turn(p,digits[i][j],angle,i===0);
 function pivot(n){
  const i=Math.floor((n-1)/4);
  let p=get('hand-'+n);
  for(let j=(n-1)%4-1;j>=0;j--)p=move(p,i,j,curl[i][j]);
  return p;
 }
 function skin(p){
  if(p[1]>.858)return p;
  let sum=0;
  const out=[0,0,0];
  for(let d=0;d<5;d++){
   const chain=digits[d];
   let min=Infinity,at=0;
   for(let j=0;j<3;j++){
    const axis=minus(chain[j+1],chain[j]),q=minus(p,chain[j]);
    const t=clamp(dot(q,axis)/dot(axis,axis));
    const r=minus(q,axis.map(x=>x*t)),gap=dot(r,r);
    if(gap<min){min=gap;at=j+t}
   }
   if(min>.00081||at===0)continue;
   const weight=1/((min+.000026)**4);
   let q=p;
   for(let j=2;j>=0;j--)q=move(q,d,j,curl[d][j]*fade((at-j+.25)/.5));
   for(let j=0;j<3;j++)out[j]+=weight*(q[j]-p[j]);
   sum+=weight;
  }
  return sum?p.map((x,i)=>x+out[i]/sum):p;
 }
 return {pivot,skin};
}
