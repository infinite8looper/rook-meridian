// A cubic displacement field in standing model space (millimetres).
// Each control affects four cells along each axis. A single field covers
// all garments and body parts so a common seam cannot be pulled apart.
function lattice(spacing,size,origin){
 const count=size[0]*size[1]*size[2];
 const strides=[1,size[0],size[0]*size[1]];
 // The first row of each plane has no neighbour on its negative side.
 function hasPrevious(i,step){
  return step===1?i%size[0]!==0:step===size[0]?i%strides[2]>=step:i>=step;
 }
 function node(x,y,z){return x+size[0]*(y+size[1]*z)}
 function position(i){
  return [i%size[0],Math.floor(i/size[0])%size[1],Math.floor(i/strides[2])].map((v,j)=>origin[j]+v*spacing);
 }

 function cubic(t,w,k){
  w[k]=(1-t)**3/6;
  w[k+1]=(4+t*t*(3*t-6))/6;
  w[k+2]=(1+3*t*(1+t-t*t))/6;
  w[k+3]=t*t*t/6;
 }
 function stencil(){
  const w=new Float64Array(12),index=new Int32Array(64),weight=new Float64Array(64);
  function set(x,y,z){
   const u=(x-origin[0])/spacing,v=(y-origin[1])/spacing,s=(z-origin[2])/spacing;
   const a=Math.floor(u),b=Math.floor(v),c=Math.floor(s);
   if(a<1||b<1||c<1||a+2>=size[0]||b+2>=size[1]||c+2>=size[2])throw Error('Vertex outside neutral lattice');
   cubic(u-a,w,0);cubic(v-b,w,4);cubic(s-c,w,8);
   let i=0;
   for(let k=0;k<4;k++)for(let j=0;j<4;j++){
    const start=node(a-1,b+j-1,c+k-1),yz=w[4+j]*w[8+k];
    for(let l=0;l<4;l++,i++){index[i]=3*(start+l);weight[i]=w[l]*yz}
   }
  }
  return {index,weight,set};
 }
 function displacement(grid){
  const {set,index,weight}=stencil();
  return (x,y,z,out)=>{
   set(x,y,z);
   let dx=0,dy=0,dz=0;
   for(let k=0;k<64;k++){
    const j=index[k],w=weight[k];
    dx+=grid[j]*w;dy+=grid[j+1]*w;dz+=grid[j+2]*w;
   }
   out[0]=x+dx;out[1]=y+dy;out[2]=z+dz;
   return out;
  };
 }
 function readGrid(rows){
  const grid=new Float64Array(3*count);
  for(const [i,x,y,z] of rows){
   if(!Number.isInteger(i)||i<0||i>=count||![x,y,z].every(Number.isFinite))throw Error('Invalid volume control');
   grid.set([x,y,z],3*i);
  }
  // Each derivative is a convex combination of adjacent differences.
  // Bound the Jacobian change below one so the volume cannot fold.
  for(const step of strides)for(let j=3*step;j<grid.length;j+=3){
   if(!hasPrevious(j/3,step))continue;
   const prev=j-3*step;
   if(Math.hypot(grid[j]-grid[prev],grid[j+1]-grid[prev+1],grid[j+2]-grid[prev+2])>.46*spacing)
    throw Error('Excessive stretch near vertex '+j/3);
  }
  return grid;
 }

 return {spacing,count,strides,hasPrevious,node,position,stencil,displacement,readGrid};
}

export const coarse=lattice(24,[35,82,23],[-408,-96,-264]);
export const fine=lattice(14,[53,135,35],[-364,-56,-238]);
export const lowerLeg=lattice(9,[59,120,45],[-261,-36,-198]);
export const shoulders=lattice(9,[77,86,51],[-342,1053,-225]);
// Full sleeves and the long jacket cross the lower limit of this
// local field. Keep a zero displacement outside its active region.
const shoulderField=shoulders.displacement;
shoulders.displacement=grid=>{
 const move=shoulderField(grid);
 return (x,y,z,out)=>{
  if(y<1063){out[0]=x;out[1]=y;out[2]=z;return out}
  return move(x,y,z,out);
 };
};
export const crown=lattice(8,[42,58,44],[-152,1328,-168]);

export function modelPoint(draw,i,out){
 const {basis,scale,pos,obj:{m:{p}}}=draw;
 for(let j=0;j<3;j++)out[j]=1000*(pos[j]+basis[0][j]*scale[0]*p[i]+basis[1][j]*scale[1]*p[i+1]+basis[2][j]*scale[2]*p[i+2]);
 return out;
}

// Recompute the normal via the cofactor of the same spatial transform.
// Neither fitting nor application touches a camera, UV or source image.
export function applyVolume(draws,rows,volume=coarse){
 const {displacement,readGrid}=volume;
 transformSurface(draws,displacement(readGrid(rows)));
}
export function transformSurface(draws,move){
 const coord=[],q=[],a=[],b=[],c=[],v=[],r=[];
 for(const draw of draws){
  const {basis,scale,pos,obj:{m}}=draw;
  const p=new Float64Array(m.p.length),n=new Float64Array(m.n.length);
  for(let i=0;i<p.length;i+=3){
   modelPoint(draw,i,coord);
   const [x,y,z]=coord;
   move(x,y,z,q);move(x+.01,y,z,a);move(x,y+.01,z,b);move(x,y,z+.01,c);
   for(let j=0;j<3;j++){
    a[j]-=q[j];b[j]-=q[j];c[j]-=q[j];
    r[j]=basis[0][j]*m.n[i]/scale[0]+basis[1][j]*m.n[i+1]/scale[1]+basis[2][j]*m.n[i+2]/scale[2];
   }
   for(let j=0;j<3;j++){
    const l=(j+1)%3,h=(j+2)%3;
    v[j]=r[0]*(b[l]*c[h]-b[h]*c[l])+r[1]*(c[l]*a[h]-c[h]*a[l])+r[2]*(a[l]*b[h]-a[h]*b[l]);
    q[j]=q[j]*.001-pos[j];
   }
   let length=0;
   for(let j=0;j<3;j++){
    const axis=basis[j];
    p[i+j]=(axis[0]*q[0]+axis[1]*q[1]+axis[2]*q[2])/scale[j];
    n[i+j]=(axis[0]*v[0]+axis[1]*v[1]+axis[2]*v[2])*scale[j];
    length+=n[i+j]**2;
   }
   const len=Math.sqrt(length)||1;
   for(let j=0;j<3;j++)n[i+j]/=len;
  }
  draw.obj.m={...m,p,n};
 }
}
