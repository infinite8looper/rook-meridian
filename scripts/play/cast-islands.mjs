// Register pigment at rest, independently of the camera used for a turn.
// Work in sheet pixel centres and keep every bilinear tap in one material.
export function pigmentIsland(sheet,cell,regions,holes=[],accept){
 const [left,top,w,h]=cell;
 if(![left,top,w,h].every(Number.isInteger)||w<=0||h<=0||left<0||top<0||
    left+w>sheet.w||(top+h)*sheet.w*4>sheet.pixels.length)throw Error('Invalid pigment cell');
 const n=w*h,mask=new Uint8Array(n);
 function trace(loop,value){
  if(loop.length<3)throw Error('Expected closed material boundary');
  for(let y=0;y<h;y++){
   const hits=[];
   for(let j=0;j<loop.length;j++){
    const [x0,y0]=loop[j],[x1,y1]=loop[(j+1)%loop.length];
    if((y0>y+.5)===(y1>y+.5))continue;
    const x=x0+(x1-x0)*(y+.5-y0)/(y1-y0);
    hits.push(Math.min(w,Math.max(0,Math.ceil(x-.5))));
   }
   hits.sort((a,b)=>a-b);
   for(let k=0;k<hits.length;k+=2)mask.fill(value,y*w+hits[k],y*w+hits[k+1]);
  }
 }
 for(const p of regions)trace(p,1);
 for(const p of holes)trace(p,0);
 const rgb=new Uint8Array(n*3),distance=new Uint16Array(n);
 const queue=new Int32Array(n);
 let count=0;
 for(let i=0;i<n;i++)if(mask[i]){
  const x=i%w,y=Math.floor(i/w),q=4*((top+y)*sheet.w+left+x),p=sheet.pixels;
  if(!p[q+3]||accept&&!accept(p[q],p[q+1],p[q+2],x,y)){mask[i]=0;continue}
  queue[count++]=i;
  for(let c=0;c<3;c++)rgb[3*i+c]=p[q+c];
 }
 if(!count)throw Error('Empty pigment island');
 // Propagate from all valid samples. Average the previous distance
 // shell where several fronts meet under a removed hair or strap.
 let end=count;
 for(let head=0;head<end;head++){
  const i=queue[head],x=i%w;
  let taps=0,r=0,g=0,b=0;
  for(let k=0;k<4;k++){
   if(k===0&&!x||k===1&&x===w-1)continue;
   const j=k===0?i-1:k===1?i+1:k===2?i-w:i+w;
   if(j<0||j>=n)continue;
   if(!mask[j]&&!distance[j]){
    queue[end++]=j;distance[j]=distance[i]+1;
   }else if(distance[j]<distance[i]){
    taps++;r+=rgb[3*j];g+=rgb[3*j+1];b+=rgb[3*j+2];
   }
  }
  if(taps){
   rgb[3*i]=Math.round(r/taps);rgb[3*i+1]=Math.round(g/taps);rgb[3*i+2]=Math.round(b/taps);
  }
 }
 // Relax only padded samples. Nearest valid texels alone stretch into
 // long streaks in a close-up. Do not blur a single measured texel.
 const scratch=rgb.slice();
 for(let round=0;round<28;round++){
  const src=round%2?scratch:rgb,dst=round%2?rgb:scratch;
  for(let j=count;j<n;j++){
   const i=queue[j];
   if(distance[i]>24)break;
   const l=i%w?i-1:i,r=i%w===w-1?i:i+1,t=i<w?i:i-w,b=i>=n-w?i:i+w;
   for(let c=0;c<3;c++)dst[3*i+c]=Math.round((src[3*i+c]*2+src[3*l+c]+src[3*r+c]+src[3*t+c]+src[3*b+c])/6);
  }
 }
 return {rgb,distance,count,w,h};
}

// Return interpolated distance from the valid island so callers can
// replace deep padding with a separate patch of the same material.
export function pigmentAt(map,x,y,out){
 const {w,h,rgb,distance}=map;
 x=Math.max(0,Math.min(w-1,x));y=Math.max(0,Math.min(h-1,y));
 const u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v;
 const i=v*w+u,j=u===w-1?i:i+1,d=v===h-1?0:w;
 const l=(1-a)*(1-b),r=a*(1-b),m=(1-a)*b,n=a*b;
 for(let c=0;c<3;c++)
  out[c]=rgb[3*i+c]*l+rgb[3*j+c]*r+rgb[3*(i+d)+c]*m+rgb[3*(j+d)+c]*n;
 return distance[i]*l+distance[j]*r+distance[i+d]*m+distance[j+d]*n;
}
