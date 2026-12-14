'use strict';
importScripts('sky-surface.js');
const make=()=>new OffscreenCanvas(1,1);
self.onmessage=async({data:url})=>{
 let source;
 try{
  const response=await fetch(url);
  if(!response.ok)throw Error('Sky unavailable');
  source=await createImageBitmap(await response.blob());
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
