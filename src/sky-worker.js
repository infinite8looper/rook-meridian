'use strict';
importScripts('sky-surface.js');
const make=()=>new OffscreenCanvas(1,1);
self.onmessage=async({data})=>{
 const raw=data?.raw,url=raw?data.url:data;
 let source;
 try{
  const response=await fetch(url);
  if(!response.ok)throw Error('Sky unavailable');
  source=await createImageBitmap(await response.blob());
  if(raw){
   // WebGL joins the longitude seam and lights the clouds in the shader.
   // Hand the renderer native RGBA bytes, avoiding image conversion during draw.
   const {width,height}=source;
   const ctx=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true});
   ctx.drawImage(source,0,0);
   const pixels=ctx.getImageData(0,0,width,height).data.buffer;
   self.postMessage({width,height,pixels},[pixels]);
   return;
  }
  const image=joinSkySeam(source,make);
  const {width,height}=image;
  self.onmessage=({data:tile})=>{
   try{
    const layer=paintSkyClouds(image,tile,null,make);
    const pixels=layer.getContext('2d').getImageData(0,0,width,height).data.buffer;
    self.postMessage({width,height,pixels},[pixels]);
   }catch{
    self.postMessage(null);
   }finally{tile.close()}
  };
  self.postMessage({stamp:true,width,height});
 }catch{
  // An unsupported canvas leaves the normal painter in charge.
  self.postMessage(null);
 }finally{source?.close()}
};
