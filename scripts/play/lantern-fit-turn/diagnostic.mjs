import {execFileSync} from 'node:child_process';
// Reciprocal camera depth is affine in screen space. Compare the nearest
// visible skin sample against the nearest strap at each occupied pixel.
export function diagnostic({V,eye,focus,aim=focus,span,file,draw}){
 const W=1140,H=740;
 const forward=V.unit(V.sub(aim,eye));
 const right=V.unit(V.cross(forward,[0,1,0])),up=V.cross(right,forward);
 const center=V.sub(focus,eye),zoom=W*V.dot(center,forward)/span;
 const sx=W*.5-zoom*V.dot(center,right)/V.dot(center,forward),sy=H*.5+zoom*V.dot(center,up)/V.dot(center,forward);
 function project(p){
  const v=V.sub(p,eye),iz=1/V.dot(v,forward);
  return [sx+V.dot(v,right)*iz*zoom,sy-V.dot(v,up)*iz*zoom,iz];
 }
 const layers=Array.from({length:4},()=>new Float64Array(W*H));
 const img=Buffer.alloc(W*H*3);for(let k=0;k<img.length;k+=3){img[k]=22;img[k+1]=31;img[k+2]=40;}
 function tri([a,b,c],layer,colors){
  const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0])));
  const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-ex*dy;
  if(!det)return;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=((x-a[0])*ey-(y-a[1])*ex)/det,v=(dx*(y-a[1])-dy*(x-a[0]))/det,w=1-u-v;
   if(u<0||v<0||w<0)continue;
   const i=x+y*W,depth=w*a[2]+u*b[2]+v*c[2];
   if(depth>layers[layer][i])layers[layer][i]=depth;
   if(depth<=layers[3][i]||!layer)continue;
   layers[3][i]=depth;
   for(let k=0;k<3;k++)img[3*i+k]=Math.max(0,Math.min(255,305*(colors[0][k]*w+colors[1][k]*u+colors[2][k]*v)));
  }
 }
 draw((points,layer,colors)=>tri(points.map(project),layer,colors));
 let overlap=0,reversed=0,gap=Infinity;
 for(let i=0;i<W*H;i++)if(layers[0][i]&&layers[1][i]){
  overlap++;if(layers[0][i]>layers[1][i])reversed++;
  gap=Math.min(gap,1000/layers[0][i]-1000/layers[1][i]);
 }
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',W+'x'+H,'-i','pipe:0','-frames:v','1','-vf','scale=855:555:flags=lanczos',file],{input:img});
 return {overlap,reversed,gap};
}
