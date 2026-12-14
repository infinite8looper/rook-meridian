'use strict';
// At a few kilometres, thousands of hull faces can fit behind a single
// sight bracket. Work in small screen-space patches instead of submitting
// each opaque triangle as its own path to the browser. Consume the original
// painter's order, colours (including material samples), lighting and fog.
class CanvasPatches{
 static rgbaLE=new Uint8Array(Uint32Array.of(1).buffer)[0]===1;
 // Sample centres are a quarter and three quarters of a pixel from each
 // integer tile origin. Keep both edges on a tie. The rasterizer decides
 // which triangle owns a shared edge.
 static missesSamples(x0,x1,y0,y1){
  return Math.ceil(x0*2-.5)>x1*2-.5||Math.ceil(y0*2-.5)>y1*2-.5;
 }
 static atlasWords(tile){
  // Use a single fetch per sample. Keep R in the low byte on all hosts,
  // including an atlas supplied as a view into a larger byte buffer.
  const p=tile.data;
  if(CanvasPatches.rgbaLE&&!(p.byteOffset&3))return new Uint32Array(p.buffer,p.byteOffset,p.length/4);
  const words=new Uint32Array(p.length/4);
  for(let i=0;i<words.length;i++)words[i]=p[i*4]|p[i*4+1]<<8|p[i*4+2]<<16;
  return words;
 }
 constructor(){
  this.samples=new Int32Array(256*256*4);
  this.pages=new Map();
 }
 static rockTexture(material){
  if(material.rockTile)return material.rockTile;
  const {width:w,height:h}=material.image;
  if(w!==h||w>1024||w<4||(w&(w-1)))return null;
  const ctx=orbitalTile(w,h).getContext('2d',{willReadFrequently:true});
  ctx.drawImage(material.image,0,0);
  const tile=ctx.getImageData(0,0,w,h);
  // Recover grain softened by the four coverage samples. Wrap the
  // neighbourhood in texture space, away from screen-space silhouettes.
  const pixels=tile.data,source=pixels.slice(),mask=w-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=4*(y*w+x),north=4*(((y-2)&mask)*w+x),south=4*(((y+2)&mask)*w+x);
   const west=4*(y*w+((x-2)&mask)),east=4*(y*w+((x+2)&mask));
   for(let k=0;k<3;k++){
    const mean=(source[north+k]+source[south+k]+source[west+k]+source[east+k])*.25;
    pixels[i+k]+=.30*(source[i+k]-mean);
   }
  }
  material.rockTile=tile;
  return tile;
 }
 // Each bit-24 flag distinguishes opaque black from an uncovered sample.
 // Hit four subpixel centres per pixel. Half-open spans give a shared edge
 // to exactly one face regardless of input winding or submission order.
 raster(faces,order,start,end,left,top,width,height,data,materials=null){
  const {xy,first,ink}=faces,sw=width*2,sh=height*2,buf=this.samples;
  buf.fill(0,0,sw*sh);
  // A depth layer of the cliff can cover only a few disjoint ledges
  // inside a full window. Track the 32 by 8 blocks touched by any face.
  const blocks=(width+31)>>5,blockCount=blocks*((height+7)>>3);
  const sparse=materials&&width*height>60000;
  if(sparse&&(!this.touched||this.touched.length<blockCount))this.touched=new Uint8Array(blockCount);
  const touched=this.touched,packed=CanvasPatches.rgbaLE&&!(data.byteOffset&3)?
   new Uint32Array(data.buffer,data.byteOffset,width*height):null;
  if(sparse){touched.fill(0,0,blockCount);data.fill(0,0,width*height*4)}
  for(let k=start;k<end;k++){
   const t=order[k],p=first[t];
   const colour=ink[t]|0x1000000;
   let x0=(xy[p]-left)*2-.5,x1=(xy[p+2]-left)*2-.5,x2=(xy[p+4]-left)*2-.5;
   let y0=(xy[p+1]-top)*2-.5,y1=(xy[p+3]-top)*2-.5,y2=(xy[p+5]-top)*2-.5;
   if(y1<y0){let q=y0;y0=y1;y1=q;q=x0;x0=x1;x1=q}
   if(y2<y1){let q=y1;y1=y2;y2=q;q=x1;x1=x2;x2=q}
   if(y1<y0){let q=y0;y0=y1;y1=q;q=x0;x0=x1;x1=q}
   const lo=Math.max(0,Math.ceil(y0)),hi=Math.min(sh,Math.ceil(y2));
   if(lo>=hi)continue;
   if(sparse){
    const firstBlock=Math.floor(Math.max(0,Math.min(x0,x1,x2))/64);
    const lastBlock=Math.floor(Math.min(sw-1,Math.max(x0,x1,x2))/64);
    for(let row=lo>>4;row<=((hi-1)>>4);row++)
     for(let col=firstBlock;col<=lastBlock;col++)touched[row*blocks+col]=1;
   }
   const slope=(x2-x0)/(y2-y0);
   const upper=y1>y0?(x1-x0)/(y1-y0):0,lower=y2>y1?(x2-x1)/(y2-y1):0;
   // Compute texture gradients once per face. Sample the source atlas
   // at all four subpixel centres, with the same light as the path pass.
   if(materials&&faces.textureAt[t]>=0){
    const mesh=materials[faces.part[t]],uv=mesh.uv,i=faces.textureAt[t];
    const ax=xy[p],ay=xy[p+1],bx=xy[p+2]-ax,by=xy[p+3]-ay,cx=xy[p+4]-ax,cy=xy[p+5]-ay;
    const det=bx*cy-cx*by,bu=uv[i+2]-uv[i],bv=uv[i+3]-uv[i+1],cu=uv[i+4]-uv[i],cv=uv[i+5]-uv[i+1];
    if(Math.abs(det)>1e-8){
     let du=(bu*cy-cu*by)/det,dv=(bv*cy-cv*by)/det;
     let eu=(cu*bx-bu*cx)/det,ev=(cv*bx-bv*cx)/det;
     const {width:w}=mesh.rockTile,mask=w-1;
     const words=mesh.rockTile.words??=CanvasPatches.atlasWords(mesh.rockTile);
     const u0=(uv[i]+du*(left+.25-ax)+eu*(top+.25-ay))*w;
     const v0=(uv[i+1]+dv*(left+.25-ax)+ev*(top+.25-ay))*w;
     du*=w*.5;eu*=w*.5;dv*=w*.5;ev*=w*.5;
     // 0x010101 / 2^24 is 1/255 to more than enough precision for
     // byte products. The closest product is 1/510 away from a tie.
     const light=faces.lightInk[t],red=(light>>16)*0x010101,green=(light>>8&255)*0x010101,blue=(light&255)*0x010101;
     for(let y=lo;y<hi;y++){
      const a=x0+(y-y0)*slope,b=y<y1?x0+(y-y0)*upper:x1+(y-y1)*lower;
      const stop=Math.min(sw,Math.ceil(Math.max(a,b))),row=sw*y;
      const u=u0+eu*y,v=v0+ev*y;
      for(let x=Math.max(0,Math.ceil(Math.min(a,b)));x<stop;x++){
       const v32=words[(Math.floor(u+du*x)&mask)|Math.imul(w,Math.floor(v+dv*x)&mask)];
       buf[row+x]=0x1000000|((Math.imul(v32&255,red)+0x800000)>>>8&0xff0000)|
        ((Math.imul(v32>>8&255,green)+0x800000)>>>16&0xff00)|((Math.imul(v32>>16&255,blue)+0x800000)>>>24);
      }
     }
     continue;
    }
   }
   for(let y=lo;y<hi;y++){
    const a=x0+(y-y0)*slope,b=y<y1?x0+(y-y0)*upper:x1+(y-y1)*lower;
    const stop=Math.min(sw,Math.ceil(Math.max(a,b))),row=sw*y;
    for(let i=Math.max(0,Math.ceil(Math.min(a,b)));i<stop;i++)buf[row+i]=colour;
   }
  }
  // ImageData takes straight RGB. Only covered samples contribute to
  // colour, so a half covered edge won't acquire a dark fringe.
  for(let y=0;y<height;y++)for(let x=0;x<width;x+=32){
   if(sparse&&!touched[(y>>3)*blocks+(x>>5)])continue;
   for(let j=sw*2*y+2*x,i=4*(y*width+x),last=j+Math.min(32,width-x)*2;j<last;j+=2,i+=4){
    const a=buf[j],b=buf[j+1],c=buf[j+sw],d=buf[j+sw+1];
    if(!(a|b|c|d)){data[i+3]=0;continue}
    if(a&b&c&d&0x1000000){
     // Resolve two independent ten-bit sums in one integer. Adding one
     // plus the low quotient bit before dividing by four rounds ties
     // to even, exactly as ImageData's clamped byte stores do.
     let rb=(a&0xff00ff)+(b&0xff00ff)+(c&0xff00ff)+(d&0xff00ff);
     let g=(a&0xff00)+(b&0xff00)+(c&0xff00)+(d&0xff00);
     rb+=0x10001+((rb>>2)&0x10001);g+=0x100+((g>>2)&0x100);
     if(packed)packed[i>>2]=0xff000000|(rb>>18)|((g>>2)&0xff00)|((rb&1020)<<14);
     else{data[i]=rb>>18;data[i+1]=g>>10;data[i+2]=rb>>2&255;data[i+3]=255}
     continue;
    }
    const n=(a>>24)+(b>>24)+(c>>24)+(d>>24);
    data[i]=((a>>16&255)+(b>>16&255)+(c>>16&255)+(d>>16&255))/n;
    data[i+1]=((a>>8&255)+(b>>8&255)+(c>>8&255)+(d>>8&255))/n;
    data[i+2]=((a&255)+(b&255)+(c&255)+(d&255))/n;
    data[i+3]=n*255/4;
   }
  }
 }
 // Joined rock can supply a tiled atlas. An independent structure must
 // fit entirely in the patch, with no textures or compositing barriers.
 opaque(g,order,start,total,parts=null){
  const {xy,first,size,ink,textureAt,part,lightInk}=canvasFaces;
  let l=g.canvas.width,r=0,t=g.canvas.height,b=0,i=start;
  for(;i<total;i++){
   const f=order[i];
   if(size[f]!==3||ink[f]<0)break;
   if(textureAt[f]>=0&&(!parts||!parts[part[f]].rockTile||lightInk[f]<0))break;
   const j=first[f];
   l=Math.min(l,xy[j],xy[j+2],xy[j+4]);r=Math.max(r,xy[j],xy[j+2],xy[j+4]);
   t=Math.min(t,xy[j+1],xy[j+3],xy[j+5]);b=Math.max(b,xy[j+1],xy[j+3],xy[j+5]);
  }
  l=Math.max(0,Math.floor(l));t=Math.max(0,Math.floor(t));
  const w=Math.min(g.canvas.width,Math.ceil(r))-l,h=Math.min(g.canvas.height,Math.ceil(b))-t;
  if(!parts&&(i!==total||w*h>(i-start)*24))return start;
  if(i-start<1500||w<=0||h<=0||w*h>Math.min(1200000,(i-start)*85))return start;
  if(!this.cliff||this.cliff.width<w||this.cliff.height<h){
   const width=Math.ceil(w/128)*128,height=Math.ceil(h/128)*128;
   const tile=orbitalTile(width,height),ctx=tile.getContext('2d',{willReadFrequently:true});
   this.cliff={tile,ctx,width,height,image:new ImageData(width,height)};
   if(this.samples.length<width*height*4)this.samples=new Int32Array(width*height*4);
  }
  const page=this.cliff;
  this.raster(canvasFaces,order,start,i,l,t,page.width,h,page.image.data,parts);
  page.ctx.putImageData(page.image,0,0,0,0,w,h);
  g.drawImage(page.tile,0,0,w,h,l,t,w,h);
  return i;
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
