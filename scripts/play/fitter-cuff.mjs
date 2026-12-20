import {depthField} from './cast-strands.mjs';
import {cuffLevel} from './fitter-overall.mjs';

// 80 samples on the inner edge of the frozen 05 facing. Continue that
// edge toward a second, oblique cross-section around the 04 wrist.
export function fitterCuffs(skin,upper){
 const additions=[];
 for(const side of [1,-1]){
  const label=side>0?'Right':'Left';
  const lip=upper.find(m=>m.name===label+' cuff turn').vertices.slice(-80);
  const center=[side*280.52,58],n=lip.length;
  const vertices=[],triangles=[],clearance=[],rows=14;
  const hand=skin.triangles.filter(t=>t.some(i=>{
   const [x,y]=skin.vertices[i];
   return x*side>206&&y>822&&y<909&&skin.areas[i].endsWith('arm');
  }));
  const indices=[...new Set(hand.flat())],index=new Map(indices.map((i,j)=>[i,j]));
  const tris=hand.map(t=>t.map(k=>index.get(k)));
  for(const [i,[x,y,z]] of lip.entries()){
   const dx=x-center[0],dz=z-center[1],r=Math.hypot(dx,dz),u=dx/r,v=dz/r;
   const surface=depthField({vertices:indices.map(k=>{
    const [X,Y,Z]=skin.vertices[k],a=X-center[0],b=Z-center[1];
    return [v*a-u*b,Y-cuffLevel(X,Z)+3.6,u*a+v*b];
   }),triangles:tris});
   const gap=r-surface(0,0);
   if(!(gap>1&&gap<39))throw Error('Lost wrist surface '+label+' '+i);
   clearance.push(+gap.toFixed(3));
   for(let j=0;j<=rows;j++){
    const t=j/rows,h=9.8*t*t;
    const dr=r-surface(0,h);
    const margin=1.04+.16*Math.cos(5*i*Math.PI/40);
    const pull=(dr-margin)*(1-(1-t)**2);
    const X=x-pull*u,Z=z-pull*v;
    const k=vertices.push(j?[X,cuffLevel(X,Z)+h-3.6,Z].map(q=>+q.toFixed(3)):[x,y,z])-1;
    const l=((i+1)%n)*(rows+1)+j;
    if(j)triangles.push([k-1,l-1,k],[k,l-1,l]);
   }
  }
  if(side>0)for(const t of triangles)t.reverse();
  additions.push({kind:'innerDrill',layer:'coat',name:label+' wrist return',vertices,triangles,clearance});
 }
 return additions;
}

// The two square construction stays support a turned facing. Wrap the
// leading edge in a curve over the stand, keeping it clear of the neck.
export function fitterNeckTurns(skin){
 const face=depthField(skin,p=>p[1]>1410&&p[1]<1560);
 const pieces=[];
 for(const s of [1,-1]){
  const vertices=[],triangles=[],n=18;
  for(let j=0;j<=36;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/36;
   const inside=49.4-1.56*Math.sin(3.14159*v)+1.8*v+10.32*v**12;
   const x=s*(inside+(79-inside)*u);
   const y=1435+79*v-14*u*u-3*Math.sin(Math.PI*u);
   const z=Math.max(21,face(x,y))+5+24*u+7*Math.sin(Math.PI*u)+1.5*(1-v)**4;
   const k=vertices.push([x,y,z].map(q=>+q.toFixed(3)))-1;
   if(i&&j)triangles.push([k-n-2,k-n-1,k],[k-n-2,k,k-1]);
  }
  if(s<0)for(const t of triangles)t.reverse();
  const name=(s>0?'Right':'Left')+' folded stand';
  pieces.push({name,vertices,triangles,kind:'stand',layer:'coat'},
   {name:name+' inside',vertices,triangles:triangles.map(([a,b,c])=>[a,c,b]),kind:'stand',layer:'coat',inner:true});
 }
 return pieces;
}
