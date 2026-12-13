'use strict';
// At a few kilometres, thousands of hull faces can fit behind a single
// sight bracket. Work in small screen-space patches instead of submitting
// each opaque triangle as its own path to the browser. Consume the original
// painter's order, colours (including material samples), lighting and fog.
class CanvasPatches{
 constructor(){
  this.samples=new Int32Array(256*256*4);
  this.pages=new Map();
 }
 // Each bit-24 flag distinguishes opaque black from an uncovered sample.
 // Hit four subpixel centres per pixel. Half-open spans give a shared edge
 // to exactly one face regardless of input winding or submission order.
 raster(faces,order,start,end,left,top,width,height,data){
  const {xy,first,ink}=faces,sw=width*2,sh=height*2,buf=this.samples;
  buf.fill(0,0,sw*sh);
  for(let k=start;k<end;k++){
   const t=order[k],p=first[t],colour=ink[t]|0x1000000;
   let x0=(xy[p]-left)*2-.5,x1=(xy[p+2]-left)*2-.5,x2=(xy[p+4]-left)*2-.5;
   let y0=(xy[p+1]-top)*2-.5,y1=(xy[p+3]-top)*2-.5,y2=(xy[p+5]-top)*2-.5;
   if(y1<y0){let q=y0;y0=y1;y1=q;q=x0;x0=x1;x1=q}
   if(y2<y1){let q=y1;y1=y2;y2=q;q=x1;x1=x2;x2=q}
   if(y1<y0){let q=y0;y0=y1;y1=q;q=x0;x0=x1;x1=q}
   const lo=Math.max(0,Math.ceil(y0)),hi=Math.min(sh,Math.ceil(y2));
   if(lo>=hi)continue;
   const slope=(x2-x0)/(y2-y0);
   const upper=y1>y0?(x1-x0)/(y1-y0):0,lower=y2>y1?(x2-x1)/(y2-y1):0;
   for(let y=lo;y<hi;y++){
    const a=x0+(y-y0)*slope,b=y<y1?x0+(y-y0)*upper:x1+(y-y1)*lower;
    const stop=Math.min(sw,Math.ceil(Math.max(a,b))),row=sw*y;
    for(let i=Math.max(0,Math.ceil(Math.min(a,b)));i<stop;i++)buf[row+i]=colour;
   }
  }
  // ImageData takes straight RGB. Only covered samples contribute to
  // colour, so a half covered edge won't acquire a dark fringe.
  for(let y=0,i=0;y<height;y++)for(let j=sw*2*y,last=j+sw;j<last;j+=2,i+=4){
   const a=buf[j],b=buf[j+1],c=buf[j+sw],d=buf[j+sw+1];
   const n=(a>>24)+(b>>24)+(c>>24)+(d>>24);
   if(!n){data[i+3]=0;continue}
   data[i]=((a>>16&255)+(b>>16&255)+(c>>16&255)+(d>>16&255))/n;
   data[i+1]=((a>>8&255)+(b>>8&255)+(c>>8&255)+(d>>8&255))/n;
   data[i+2]=((a&255)+(b&255)+(c&255)+(d&255))/n;
   data[i+3]=n*255/4;
  }
 }
 paint(g,order,start,end,left,top,width,height,isolated){
  const key=width*512+height;
  let page=this.pages.get(key);
  if(!page){
   if(this.pages.size>=32)this.pages.delete(this.pages.keys().next().value);
   this.pages.set(key,page={image:new ImageData(width,height)});
  }
  this.raster(canvasFaces,order,start,end,left,top,width,height,page.image.data);
  // putImageData ignores the context transform. An isolated mesh owns
  // every pixel of its tile. A group must blend over earlier, deeper faces.
  if(isolated){g.putImageData(page.image,0,0);return}
  if(!page.tile){
   page.tile=orbitalTile(width,height);
   page.ctx=page.tile.getContext('2d',{willReadFrequently:true});
  }
  page.ctx.putImageData(page.image,0,0);
  g.drawImage(page.tile,left,top);
 }
 // Only take a contiguous run. Stop before a cached fitting, clipped
 // polygon, translucent surface or projected texture. The path renderer
 // draws that record at the exact same place in the sorted list.
 batch(g,order,start,total){
  const {xy,first,ink,size,textureAt}=canvasFaces;
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,i=start;
  for(;i<total;i++){
   const f=order[i];
   if(size[f]!==3||ink[f]<0||textureAt[f]>=0)break;
   const j=first[f];
   left=Math.min(left,xy[j],xy[j+2],xy[j+4]);right=Math.max(right,xy[j],xy[j+2],xy[j+4]);
   top=Math.min(top,xy[j+1],xy[j+3],xy[j+5]);bottom=Math.max(bottom,xy[j+1],xy[j+3],xy[j+5]);
   if(right-left>248||bottom-top>248)return start;
  }
  if(i-start<220)return start;
  left=Math.floor(left);top=Math.floor(top);
  const width=(Math.ceil(right)-left+7)&~7,height=(Math.ceil(bottom)-top+7)&~7;
  if(!width||!height||width*height>=(i-start)*18)return start;
  this.paint(g,order,start,i,left,top,width,height,false);
  return i;
 }
}
