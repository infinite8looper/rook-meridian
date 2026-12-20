import {depthField} from './cast-strands.mjs';
import {guardCuff} from './guard-jacket.mjs';

// 82 samples on the inner edge of the frozen 05 facing. Continue that
// edge toward a second, oblique cross-section around the 04 wrist.
export function guardCuffs(skin,upper){
 const additions=[];
 for(const side of [1,-1]){
  const label=side>0?'Right':'Left';
  const lip=upper.find(m=>m.name===label+' cuff return 0').vertices.slice(-82);
  const center=[side*263,side>0?61:69],n=lip.length;
  const vertices=[],triangles=[],clearance=[],rows=14;
  const hand=skin.triangles.filter(t=>t.some(i=>{
   const [x,y]=skin.vertices[i];
   return x*side>206&&y>829&&y<943&&skin.areas[i].endsWith('arm');
  }));
  const indices=[...new Set(hand.flat())],index=new Map(indices.map((i,j)=>[i,j]));
  const tris=hand.map(t=>t.map(k=>index.get(k)));
  for(const [i,[x,y,z]] of lip.entries()){
   const dx=x-center[0],dz=z-center[1],r=Math.hypot(dx,dz),u=dx/r,v=dz/r;
   const surface=depthField({vertices:indices.map(k=>{
    const [X,Y,Z]=skin.vertices[k],a=X-center[0],b=Z-center[1];
    return [v*a-u*b,Y-guardCuff(X,Z)+2.54,u*a+v*b];
   }),triangles:tris});
   const gap=r-surface(0,0);
   if(!(gap>1&&gap<44))throw Error('Lost wrist surface '+label+' '+i);
   clearance.push(+gap.toFixed(3));
   for(let j=0;j<=rows;j++){
    const t=j/rows,h=9.8*t*t;
    const dr=r-surface(0,h);
    const margin=1.04+.16*Math.cos(5*i*Math.PI/41);
    const pull=(dr-margin)*(1-(1-t)**2);
    const X=x-pull*u,Z=z-pull*v;
    const k=vertices.push(j?[X,guardCuff(X,Z)+h-2.54,Z].map(q=>+q.toFixed(3)):[x,y,z])-1;
    const l=((i+1)%n)*(rows+1)+j;
    if(j)triangles.push([k-1,l-1,k],[k,l-1,l]);
   }
  }
  if(side>0)for(const t of triangles)t.reverse();
  additions.push({kind:'inside',layer:'coat',name:label+' wrist return',vertices,triangles,clearance});
 }
 return additions;
}
