// Extract the zero surface of a signed distance field on a uniform
// grid. Adjacent cubes share a quad at every edge that changes sign.
export function skinSurface(bounds,spacing,field){
 const origin=bounds.map(([lo])=>lo);
 const size=bounds.map(([lo,hi])=>1+Math.ceil((hi-lo)/spacing));
 const [width,height,depth]=size;
 const stride=[1,width,width*height];
 const n=width*height*depth;
 const samples=new Float32Array(n),ids=new Int32Array(n).fill(-1);
 for(let k=0,id=0;k<depth;k++)for(let j=0;j<height;j++)for(let i=0;i<width;i++,id++){
  const d=field(origin[0]+i*spacing,origin[1]+j*spacing,origin[2]+k*spacing);
  if(!Number.isFinite(d))throw Error('Invalid skin field');
  if(d<=0&&(!i||!j||!k||i===width-1||j===height-1||k===depth-1))throw Error('Skin extends outside sample volume');
  samples[id]=d;
 }
 const corners=Array.from({length:8},(_,i)=>(i&1)+((i>>1)&1)*width+((i>>2)&1)*width*height);
 // Four alternating signs on a shared face otherwise create one edge
 // with four incident triangles. Separate the diagonal contacts by
 // moving the nearer interior sample just outside the surface. Only
 // negative samples change, so a repair can never grow a new bridge.
 for(let pass=0;;pass++){
  let changed=false;
  for(let k=0;k<depth-1;k++)for(let j=0;j<height-1;j++)for(let i=0;i<width-1;i++){
   const a=i+width*(j+height*k);
   if(Math.abs(samples[a])>2*spacing)continue;
   for(let axis=0;axis<3;axis++){
    const b=a+stride[axis],c=a+stride[(axis+1)%3],d=b+c-a;
    if((samples[a]<0)===(samples[b]<0)||(samples[b]<0)!==(samples[c]<0)||
       (samples[a]<0)!==(samples[d]<0))continue;
    const u=samples[a]<0?a:b,v=samples[a]<0?d:c;
    const nearer=samples[u]>samples[v]?u:v;
    if(samples[nearer]<-spacing)throw Error('Ambiguous skin field needs finer spacing');
    samples[nearer]=.05*spacing;
    changed=true;
   }
  }
  if(!changed)break;
  if(pass>8)throw Error('Unresolved surface ambiguity');
 }
 const vertices=[],triangles=[];
 for(let k=0;k<depth-1;k++)for(let j=0;j<height-1;j++)for(let i=0;i<width-1;i++){
  const id=i+width*(j+height*k);
  let bits=0;
  for(let l=0;l<8;l++)if(samples[id+corners[l]]<0)bits|=1<<l;
  if(bits===0||bits===255)continue;
  const xyz=[0,0,0];
  let count=0;
  for(let l=0;l<8;l++)for(let axis=0;axis<3;axis++){
   if(l&(1<<axis))continue;
   const a=id+corners[l],b=a+stride[axis];
   if((samples[a]<0)===(samples[b]<0))continue;
   xyz[axis]+=samples[a]/(samples[a]-samples[b]);
   for(let m=0;m<3;m++)xyz[m]+=(l>>m)&1;
   count++;
  }
  const v=ids[id]=vertices.length;
  vertices.push(xyz.map((x,q)=>origin[q]+spacing*([i,j,k][q]+x/count)));
  for(let axis=0;axis<3;axis++){
   if((samples[id]<0)===(samples[id+stride[axis]]<0))continue;
   let a=stride[(axis+1)%3],b=stride[(axis+2)%3];
   if(samples[id]>=0)[a,b]=[b,a];
   const u=ids[id-a],w=ids[id-b],p=ids[id-a-b];
   if(Math.min(u,w,p)<0)throw Error('Missing neighbouring skin cell');
   triangles.push([v,u,p],[v,p,w]);
  }
 }
 return {vertices,triangles};
}
