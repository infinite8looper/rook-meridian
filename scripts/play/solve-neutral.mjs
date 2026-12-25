// Recover small corrections to a single neutral mesh using all views.
// The fast solver only proposes a fit. Always check it in DeckRaster.
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {studioSpan} from './studio-silhouette.mjs';
import {modelPoint,coarse,fine,crown,lowerLeg,shoulders} from './studio-volume.mjs';

export function referenceViews(ref,cameras,folder){
 return ref.images.flatMap(image=>{
  const bytes=execFileSync('ffmpeg',['-v','error','-i',join(folder,image.name+'.png'),'-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:4*image.width*image.height+1024});
  return image.cells.map(([left,top,width,height],i)=>{
   const [yaw,center,level,field,tilt,roll=0]=cameras[image.name][i];
   if(tilt)throw Error('Calibration requires level cameras');
   const a=yaw*Math.PI/180;
   const mask=new Uint8Array(width*height);
   for(let y=0;y<height;y++){
    const edges=studioSpan(bytes,4*((y+top)*image.width+left),width,false);
    for(let j=0;j<edges.length;j+=2)mask.fill(1,y*width+edges[j],y*width+edges[j+1]);
   }
   return {cell:image.cells[i],camera:cameras[image.name][i],name:image.name+'-'+(i+1),width,height,center,level:1000*level,scale:height/(1000*field),
    mask,cos:Math.cos(a),sin:Math.sin(a),rollCos:Math.cos(roll*Math.PI/180),rollSin:Math.sin(roll*Math.PI/180)};
  });
 });
}

// Silhouette correspondences alone can pull just the foremost fold
// inward. The next fold then becomes the edge. Keep compact groups of
// underlying surface samples behind the measured outer boundary too.
function hullSamples(view,src,rest,observe,pressure,[low,high]=[45,1250]){
 const {width:w,height:h,cos,sin,level,center,scale,mask,rollCos,rollSin}=view;
 const borders=view.borders??=Array.from({length:h},(_,y)=>{
  const row=mask.subarray(y*w,(y+1)*w);
  const l=row.indexOf(1),r=row.lastIndexOf(1)+1;
  // Keep the space between the legs. Ignore gaps too close
  // to the outside to represent two separate trouser legs.
  let gap=0,a=0,b=0;
  for(let i=l+1;i<r;i++){
   if(row[i])continue;
   const start=i;
   while(i<r&&!row[i])i++;
   if(i-start>gap&&start-l>w*.035&&r-i>w*.035){gap=i-start;a=start;b=i}
  }
  return [l,r,a,b];
 });
 const cells=new Map();
 for(let j=0;j<src.length;j+=3){
  const x=src[j],y=src[j+1],z=src[j+2];
  if(y>high||y<low)continue;
  const s=8000/(8000-x*sin-z*cos);
  const u=(center-w/2+scale*(z*sin-x*cos))*s,v=(level-y)*scale*s;
  const px=w/2+(u*rollCos-v*rollSin),py=h/2+(v*rollCos+u*rollSin);
  const row=Math.floor(py);
  if(row<1||row>=h-1)continue;
  const [l,r,a,b]=borders[row];
  if(l<0||r-l<.14*w)continue;
  const target=y<740&&b-a>6&&px>a&&px<b?(px-a<b-px?a:b):Math.min(r,Math.max(l,px));
  const miss=target-px;
  if(Math.abs(miss)<.35||Math.abs(miss)>scale*34)continue;
  // One extreme per 5 mm cell keeps tessellation density from
  // changing the relative influence of fingers, seams and boot laces.
  const step=5;
  const key=Math.floor(rest[j]/step)+128*Math.floor(rest[j+2]/step)+16384*Math.floor(rest[j+1]/step);
  if(cells.has(key)&&Math.abs(cells.get(key).miss)>=Math.abs(miss))continue;
  const dz=(px-w*.5)/(8000*scale);
  cells.set(key,{j,miss,delta:miss/(s*scale),nx:-rollCos*cos+dz*sin,ny:rollSin,nz:rollCos*sin+dz*cos});
 }
 for(const {j,delta,nx,ny,nz} of cells.values())observe(j,j,0,nx,ny,nz,delta,pressure);
}
function surface(draws){
 const points=[],index=[],xyz=[];
 for(const d of draws){
  const known=new Map(),p=d.obj.m.p;
  for(let i=0;i<p.length;i+=3){
   modelPoint(d,i,xyz);
   const key=xyz.map(t=>Math.round(t*1000)).join('/');
   if(!known.has(key)){
    known.set(key,points.length);
    points.push(...xyz);
   }
   index.push(known.get(key));
  }
 }
 return {points:Float64Array.from(points),index:Int32Array.from(index)};
}

// Rasterize each triangle into intervals, keeping a pointer back to
// the edge that touches each end of a run. Vertical scans use the same
// code with the two axes interchanged.
function scan(view,src,index,vertical,observe){
 const {width:w,height:h,cos,sin,level,center,scale,mask,rollCos,rollSin}=view;
 const width=vertical?h:w,height=vertical?w:h;
 const screen=new Float64Array(src.length);
 for(let j=0;j<src.length;j+=3){
  const x=src[j],y=src[j+1],z=src[j+2],s=8000/(8000-x*sin-z*cos);
  const u=(center-w/2+scale*(z*sin-x*cos))*s,v=(level-y)*scale*s;
  screen[j+Number(vertical)]=w/2+(u*rollCos-v*rollSin);
  screen[j+Number(!vertical)]=h/2+(v*rollCos+u*rollSin);
  screen[j+2]=s;
 }
 const paint=new Int32Array(w*h),end=new Int32Array(w*h);
 const mix=new Float32Array(w*h);
 // Entries with a negative index are filled interior pixels.
 for(let i=0;i<index.length;i+=3){
  let a=index[i],b=index[i+1],c=index[i+2];
  if(screen[b+1]<screen[a+1])[a,b]=[b,a];
  if(screen[c+1]<screen[b+1])[b,c]=[c,b];
  if(screen[b+1]<screen[a+1])[a,b]=[b,a];
  const low=screen[a+1],high=screen[c+1],mid=screen[b+1];
  const limit=Math.min(height,Math.ceil(high-.5));
  for(let y=Math.max(0,Math.ceil(low-.5));y<limit;y++){
   const v=y+.5,f=v<mid?a:b,g=v<mid?b:c;
   const u=(v-low)/(high-low),t=(v-screen[f+1])/(screen[g+1]-screen[f+1]);
   const x1=screen[a]+u*(screen[c]-screen[a]),x2=screen[f]+t*(screen[g]-screen[f]);
   const l=Math.max(0,Math.ceil(Math.min(x1,x2)-.5)),r=Math.min(width,Math.ceil(Math.max(x1,x2)-.5));
   if(l>=r)continue;
   const row=y*width;
   if(l+2<r)paint.fill(-1,row+l+1,row+r-1);
   const lo=row+l,hi=row+r-1;
   paint[lo]=1+(x1<x2?a:f);end[lo]=x1<x2?c:g;mix[lo]=x1<x2?u:t;
   paint[hi]=1+(x1<x2?f:a);end[hi]=x1<x2?g:c;mix[hi]=x1<x2?t:u;
  }
 }
 let agree=0,union=0;
 const step=vertical?w:1;
 for(let y=0;y<height;y++){
  const row=y*width,ref=vertical?y:row;
  const edges=[[],[]];
  let last=0;
  for(let x=0;x<width;x++){
   const ink=mask[ref+x*step],covered=paint[row+x]!==0;
   if(ink!==last&&x)edges[ink].push(x);
   last=ink;
   if(covered||ink)union++;
   if(covered&&ink)agree++;
  }
  if(!observe)continue;
  for(let x=1;x<width;x++){
   const enter=!!paint[row+x];
   if(enter===!!paint[row+x-1])continue;
   const k=enter?row+x:row+x-1;
   if(paint[k]<=0)continue;
   // Discard stray hairs and tiny gaps as correspondence anchors.
   const side=enter?1:-1;
   if(x<3||x>width-3||!paint[k+2*side]||paint[k-3*side])continue;
   let delta=Infinity;
   for(const at of edges[+enter])if(Math.abs(at-x)<Math.abs(delta))delta=at-x;
   if(!Number.isFinite(delta)||Math.abs(delta)>55*scale)continue;
   const a=paint[k]-1,b=end[k],t=mix[k];
   const f=screen[a+2]*(1-t),g=screen[b+2]*t,s=f+g;
   const ax=screen[b]-screen[a],ay=screen[b+1]-screen[a+1];
   const len=Math.hypot(ax,ay);
   if(!(len>0)||Math.abs(ay)<.48*len)continue;
   const dx=ay/len,dy=-ax/len;
   const u=vertical?dy:dx,v=vertical?dx:dy;
   const dz=(u*((vertical?y:x)-w/2)+v*((vertical?x:y)-h/2))/(8000*scale);
   const diff=delta*dx/(scale*s);
   // Pull the image normal back through the optical roll. The depth
   // term above already uses screen coordinates in the rolled frame.
   const right=rollCos*u+rollSin*v,down=rollCos*v-rollSin*u;
   observe(a,b,g/s,-right*cos+dz*sin,-down,right*sin+dz*cos,diff,Math.abs(dx)/scale*view.weight);
  }
 }
 return agree/union;
}

// The solver and the measurement workbook share the same pixel-centre test.
// Indices here address x components in a flat XYZ array.
export function silhouetteOverlap(view,xyz,indices){
 return scan(view,xyz,indices,false,null);
}

// Solve the linearized point-to-plane residuals. Penalize both motion
// away from the input and abrupt changes between adjacent controls.
function equations(volume,garments){
 const {stencil,count,position,strides,hasPrevious,spacing}=volume;
 const maxStep=(garments?.387:volume===crown?.36:volume===fine?.255:.415)*spacing;
 const {set,index,weight}=stencil();
 const rows=[];
 const observe=(x,y,z,nx,ny,nz,error,importance)=>{
  set(x,y,z);
  rows.push({indices:index.slice(),weights:Float32Array.from(weight),nx,ny,nz,error,importance});
 };
 const solve=(grid,stiffness,pass)=>{
  const length=grid.length,rhs=new Float64Array(length),lambda=new Float64Array(length);
  const bounds=Array.from({length:count},(_,i)=>{
   const [x,y,z]=position(i);
   if(volume===crown){
    // Protect the fitted face and collar. Only let the outer hair
    // envelope influence the final displacement.
    const limit=y<1496||y<1640&&z>24&&Math.abs(x)<86?0:9;
    for(let j=0;j<3;j++)lambda[3*i+j]=stiffness;
    return [limit,limit,limit];
   }
   const facial=y>=1450&&z>=38&&Math.abs(x)<90;
   const limit=volume===shoulders?6:volume===lowerLeg?(y<100?4:6):volume===fine?(facial?1.4:y>1490?6:y<100?5:9):
     facial?2:y>1490?12:y<100?15:y>645&&y<890&&Math.abs(x)>160?15:33;
   for(let j=0;j<3;j++)lambda[3*i+j]=stiffness*(facial?4:.38);
   return [limit,y<=spacing?0:limit*.75,limit];
  });
  function product(vec,out){
   out.fill(0);
   for(const row of rows){
    const {indices,weights,nx,ny,nz,importance,error}=row;
    let d=0;
    for(let k=0;k<64;k++){
     const j=indices[k];
     d+=weights[k]*(nx*vec[j]+ny*vec[j+1]+nz*vec[j+2]);
    }
    const e=(d+(vec===grid?error:0))*importance;
    for(let k=0;k<64;k++){
     const j=indices[k],s=weights[k]*e;
     out[j]+=nx*s;out[j+1]+=ny*s;out[j+2]+=nz*s;
    }
   }
   if(vec===grid)return;
   for(let j=0;j<length;j++)out[j]+=vec[j]*lambda[j];
   for(const step of strides){
    const off=3*step;
    for(let i=off;i<length;i+=3){
     if(!hasPrevious(i/3,step))continue;
     for(let j=i;j<i+3;j++){
      const d=(vec[j]-vec[j-off])*.23*stiffness;
      out[j]+=d;out[j-off]-=d;
     }
    }
   }
  }
  product(grid,rhs);
  const result=new Float64Array(length),dir=rhs.slice(),Ap=result.slice();
  const dot=(a,b)=>{let v=0;for(let i=0;i<length;i++)v+=a[i]*b[i];return v};
  let err=dot(rhs,rhs);
  for(let it=0;it<18&&err>1e-8;it++){
   product(dir,Ap);
   const alpha=err/dot(dir,Ap);
   for(let i=0;i<length;i++){result[i]+=alpha*dir[i];rhs[i]-=alpha*Ap[i]}
   const next=dot(rhs,rhs),beta=next/err;
   for(let i=0;i<length;i++)dir[i]=rhs[i]+beta*dir[i];
   err=next;
  }
  for(let i=0;i<length;i++){
   const limit=bounds[Math.floor(i/3)][i%3];
   grid[i]+=(pass<3?.7:.34)*(Math.max(-limit,Math.min(limit,result[i]))-grid[i]);
  }
  // Project back into the admissible set without changing foot height.
  for(let p=0;p<8;p++)for(const step of strides){
   const d=step*3;
   for(let i=d;i<length;i+=3){
    if(!hasPrevious(i/3,step))continue;
    const len=Math.hypot(grid[i]-grid[i-d],grid[i+1]-grid[i-d+1],grid[i+2]-grid[i-d+2]);
    if(len<=maxStep)continue;
    for(let j=i;j<i+3;j++){
     const delta=(grid[j]-grid[j-d])*(1-maxStep/len);
     if(j%3===1&&!bounds[(i-d)/3][1])grid[j]-=delta;
     else{grid[j]-=.5*delta;grid[j-d]+=.5*delta}
    }
   }
  }
 };
 return {observe,solve};
}

const weights={'face-3':4,'face-5':3,'face-4':2.5,'body-6':1.35,'rear-1':1.2,'rear-2':1.2};
const fineWeights={...weights,'face-2':2.5,'face-6':5.5,'rear-2':1.5};

function validateLattice(volume,garments){
 if(garments&&volume!==fine&&volume!==lowerLeg)throw Error('Use the fine lattice for garments');
}
export function solveFit(draws,ref,cameras,folder,options={}){
 const {volume=coarse,garments=false,allAngles=false}=options;
 validateLattice(volume,garments);
 // The profile, nape and oblique views share edges with more densely
 // sampled front views. Retain their influence during the joint fit.
 const selected=ref.images.filter(im=>garments?im.name!=='face':allAngles||volume!==crown||im.name==='face');
 const targets=referenceViews({images:selected},cameras,folder);
 return solveSurface(surface(draws),targets,options);
}

export function solveSurface({points,index},targets,{volume=coarse,steps=volume===fine?5:9,stiffness=volume===fine?.085:.13,garments=false,viewWeights={},maxHeight=1285,band,hull,log=console.log}={}){
 validateLattice(volume,garments);
 const {count,displacement,readGrid}=volume;
 const influence=volume===crown?{}:volume===fine?fineWeights:weights;
 const grid=new Float64Array(count*3),moved=points.slice(),move=displacement(grid),tmp=[];
 const residual=(a,b,t,u,v,w,d,weight)=>{
  const value=j=>points[a+j]+(points[b+j]-points[a+j])*t;
  if(band&&(value(1)<band[0]||value(1)>band[1]))return;
  if(garments&&value(1)>maxHeight)return;
  if(volume===crown&&(value(1)<1504||value(1)<1643&&value(2)>22&&Math.abs(value(0))<86))return;
  system.observe(value(0),value(1),value(2),u,v,w,d,weight/Math.hypot(1,d/(garments?9:volume===fine?4:pass<3?18:5)));
 };
 let system,pass;
 for(pass=0;pass<=steps;pass++){
  system=equations(volume,garments);
  if(pass)for(let j=0;j<points.length;j+=3){
   move(points[j],points[j+1],points[j+2],tmp);moved.set(tmp,j);
  }
  const scores=targets.map(view=>{
   view.weight=influence[view.name]??1;
   if(garments)view.weight=view.name.startsWith('rear-')?2.45:view.name==='body-6'?1.5:1;
   view.weight=viewWeights[view.name]??view.weight;
   if(pass<steps&&hull?.[view.name])hullSamples(view,moved,points,residual,hull[view.name],band);
   const score=scan(view,moved,index,false,residual);
   if(pass<steps)scan(view,moved,index,true,residual);
   return (100*score).toFixed(1);
  });
  log('Projection',pass,scores.join(' '));
  if(pass<steps)system.solve(grid,stiffness,pass);
 }
 const rows=[];
 for(let j=0;j<grid.length;j+=3){
  const d=Array.from(grid.subarray(j,j+3),x=>Math.round(x*10)/10);
  if(d.some(Boolean))rows.push([j/3,...d]);
 }
 readGrid(rows);
 return rows;
}
// Angles estimated from the four standing obliques. The previous model
// gets the same cameras in --volume-control. No zoom or stretch.
export function fitCameras(camera,refined=false){
 if(refined)camera.face[3][2]=1.563;
 camera.body[1][0]=50;
 camera.body[5][0]=-32;
 camera.rear[0][0]=139;
 camera.rear[1][0]=-139;
 return camera;
}
