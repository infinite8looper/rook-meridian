// Dimensions for the small features come from the higher resolution
// portrait cells and from the hardware, in the same frame as the loft.
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
function sample(rows,y,col){
 let hi=1;
 while(hi<rows.length-1&&rows[hi][0]<y)hi++;
 const a=rows[hi-1],b=rows[hi];
 return mix(a[col],b[col],clamp((y-a[0])/(b[0]-a[0])));
}
const point=(marks,name)=>marks.find(m=>m.name===name).xyz;
const bell=t=>Math.exp(-t*t);
const distance=8000;

export function measureProfile(views,marks,{start,end,spans}){
 const front=views['face-1'],right=views['face-3'],left=views['face-5'];
 const [rx,ry,rz]=point(marks,'Right pupil'),[lx,ly,lz]=point(marks,'Left pupil');
 const axis=(lx+rx)/2,eyeY=(ry+ly)/2;
 const edges=[];
 for(const [v,sign,name] of [[right,1,'Right pupil'],[left,-1,'Left pupil']]){
  if(Math.abs(v.sin-sign)>1e-6||v.rollSin)throw Error('A level profile is required');
  const rows=[];
  const eyeRow=marks.find(m=>m.name===name).marks[v.name][1];
  const factor=1-sign*axis/distance;
  for(let row=start;row<=end;row++){
   const line=v.mask.subarray(row*v.width,(row+1)*v.width);
   const x=sign===1?line.lastIndexOf(1)+1:line.indexOf(1);
   if(x<=0||x>=v.width)throw Error('Missing facial profile at '+row);
   const z=sign*((x-v.width/2)*factor+v.width/2-v.center)/v.scale;
   const y=eyeY-(row+.5-eyeRow)*factor/v.scale;
   const frontRow=front.height/2+(front.level-y)*front.scale/(1-z/distance);
   const width=(sample(spans,frontRow,2)-sample(spans,frontRow,1))*(1-z/distance)/front.scale;
   rows.push([y,z,width]);
  }
  edges.push(rows.reverse());
 }
 // Each sample stores the separate depths so conflicting references
 // remain visible. No portrait wall colour or rendered model is used.
 const samples=edges[0].map(([y,z,w])=>[y,z,sample(edges[1],y,1),w]);
 return {axis,eyeY,eyeDepth:(rz+lz)/2,eyeOffset:(rx-lx)/2,samples,chin:point(marks,'Chin')};
}

// Preserve the lateral skull and rear half. Blend from a broad lower
// face to a narrower bridge using the front spans. Depth at the centre
// follows the two profiles, with a separate symmetric orbital recess.
export function sculptHead(vertices,segments,profile){
 const {axis,eyeY,eyeDepth,eyeOffset,samples}=profile;
 // Suppress the sharp horizontal ridges where two measured sections
 // meet. Only the head is resampled, before imposing the profile.
 const original=vertices.map(p=>p.slice());
 for(let i=segments*4;i<vertices.length-4*segments;i++){
  for(const d of [0,2]){
   let sum=0;
   for(let k=-4;k<=4;k++)sum+=(5-Math.abs(k))*original[i+segments*k][d];
   vertices[i][d]=sum/25;
  }
 }
 for(let start=0;start<vertices.length;start+=segments){
  const [cx,y,cz]=vertices[start+segments/4],radius=vertices[start][0]-cx;
  const fall=clamp((samples.at(-1)[0]-y)/10);
  if(!fall)continue;
  const average=h=>(sample(samples,h,1)+sample(samples,h,2))*.5;
  const center=mix(profile.chin[2],(average(y-1)+2*average(y)+average(y+1))/4,clamp((y-profile.chin[1])/5));
  const width=sample(samples,y,3)/2;
  const nose=bell((y-1575)/28);
  const base=cz-(cz-vertices[start][2])*(1-Math.sqrt(Math.max(0,1-(eyeOffset/radius)**2)));
  for(let j=0;j<segments;j++){
   const p=vertices[start+j];
   p[0]+=fall*(axis-cx);
   if(j>=segments/2||j===0)continue;
   const x=Math.abs(p[0]-axis);
   const orbital=bell((x-eyeOffset)/16)*bell((y-eyeY)/10);
   const mask=bell(x/(width*mix(.85,.66,nose)))*clamp(3*(1-x/radius));
   const frontal=clamp((radius-x)/18);
   const brow=bell((y-eyeY-11)/6)*bell((x-eyeOffset)/22);
   const cheek=bell((y-eyeY+20)/15)*bell((x-eyeOffset-11)/19);
   p[2]+=fall*((center-cz)*mask+(eyeDepth-base)*orbital+frontal*(4*brow+4*cheek));
  }
 }
}

// The studs sit on a layered leather placket. Triangulated depths from
// only two views can conflict, so share the correction across the chest.
export function shapeJacket(mesh,marks){
 const studs=['Right','Left'].map(side=>point(marks,side+' pocket stud'));
 const offset=(a,b)=>Math.abs(a-b)/2;
 const center=(studs[0][0]+studs[1][0])/2;
 const width=offset(studs[0][0],studs[1][0]);
 const height=(studs[0][1]+studs[1][1])/2;
 const goal=(studs[0][2]+studs[1][2])/2-6;
 const depth=(studs.map(([x,y])=>frontDepth(mesh,x,y)).reduce((a,b)=>a+b))/2;
 for(const p of mesh.vertices){
  const [x,y,z]=p;
  const weight=bell((Math.abs(x-center)-width)/51)*bell((y-height)/93)*clamp((z-15)/55);
  p[2]+=weight*(goal-depth);
 }
}

export function frontDepth(mesh,x,y){
 let z=-Infinity;
 for(const tri of mesh.triangles){
  const a=mesh.vertices[tri[0]],b=mesh.vertices[tri[1]],c=mesh.vertices[tri[2]];
  if(y<Math.min(a[1],b[1],c[1])||y>Math.max(a[1],b[1],c[1])||
     x<Math.min(a[0],b[0],c[0])||x>Math.max(a[0],b[0],c[0]))continue;
  const d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(!d)continue;
  const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/d;
  const v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/d;
  if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001)z=Math.max(z,a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
 }
 return z;
}

// Generate front-facing panels as grids over the measured surface.
// Sample depth for each vertex separately so the seams follow the cloth.
export function fastenJacket(jacket,{marks,jacket:pattern,views},hem){
 const camera=views['body-1'],s=camera.scale;
 const list=[];
 function panel(name,kind,n,m,fn){
  const vertices=[],triangles=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [x,y,h]=fn(i/n,j/m),z=Math.max(frontDepth(jacket,x,y),frontDepth(hem,x,y));
   if(!Number.isFinite(z))throw Error('Outside jacket '+name+' at '+[x,y]);
   const k=vertices.length;
   vertices.push([x,y,z+h]);
   if(i&&j)triangles.push([k-n-2,k-n-1,k],[k-n-2,k,k-1]);
  }
  list.push({name,kind,vertices,triangles,displacement:0,grid:n+1});
 }
 function pixel(u,v){
  // First-order projection at 110 mm. The supporting depth is then
  // determined exactly on the triangle mesh, along the local Z axis.
  return [(camera.center-u+(u-camera.width/2)*110/distance)/s,
   camera.level-(v-camera.height/2)*(1-110/distance)/s];
 }
 for(const side of ['Right','Left']){
  const [a,b,c,d,e]=pattern[side.toLowerCase()];
  const [low,mid,high]=pattern.flapRows;
  const stud=point(marks,side+' pocket stud');
  const [sx,sy]=marks.find(m=>m.name===side+' pocket stud').marks['body-1'];
  function xy(u,v,flap){
   const t=u<=.5?u*2:2*u-1;
   const p=u<=.5?e:d,q=u<=.5?d:c;
   const px=mix(mix(a[0],b[0],u),mix(p[0],q[0],t),flap ? .19*v : v);
   const py=mix(mix(a[1],b[1],u),flap?mix(u<=.5?low:mid,u<=.5?mid:high,t):mix(p[1],q[1],t),v);
   const [x,y]=pixel(px,py),[cx,cy]=pixel(sx,sy);
   return [x+stud[0]-cx,y+stud[1]-cy];
  }
  panel(side+' pocket','pocket',16,16,(u,v)=>[...xy(u,v,false),2+.85*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)]);
  panel(side+' flap','flap',16,6,(u,v)=>[...xy(u,v,true),4.5+.5*v]);
  const radius=pattern.studDiameter/(2*s);
  panel(side+' stud','hardware',16,4,(u,v)=>{
   const angle=-2*Math.PI*u,r=radius*mix(.03,1,v);
   return [stud[0]+r*Math.cos(angle),stud[1]+r*Math.sin(angle),5.8+1.6*(1-v*v)];
  });
 }
 const top=point(marks,'Zipper pull'),end=point(marks,'Zipper foot');
 const width=pattern.tapeWidth/s;
 const zip=(u,v)=>[mix(top[0],end[0],v)+(.5-u)*width,mix(top[1],end[1],v)];
 panel('Zipper tape','flap',4,40,(u,v)=>[...zip(u,v),3]);
 panel('Zipper teeth','hardware',2,40,(u,v)=>[...zip(.39+u*.22,v),4.6]);
 panel('Zipper pull','hardware',4,6,(u,v)=>[...zip(.15+.7*u,v*.093),7+2*v]);
 return list;
}
