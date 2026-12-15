'use strict';
const clamp=(x,low,high)=>Math.max(low,Math.min(x,high));
importScripts('glass-stencils.js');

self.onmessage=async({data:{url,deck,aft,points}})=>{
 let source;
 try{
  const make=()=>new OffscreenCanvas(1,1);
  if(!url&&points){
   const plot=buildHullPlot(points,make).transferToImageBitmap();
   self.postMessage({plot},[plot]);
   return;
  }
  const response=await fetch(url);
  if(!response.ok)throw Error('Plate unavailable');
  source=await createImageBitmap(await response.blob());
  const glass=buildWindshieldMask(source,make);
  const mask=buildProjectorMask(source,deck,aft,make);
  const {width,height,coverage,displays}=mask;
  const shell={width,height,coverage,displays};
  const transfer=[glass.buffer,coverage.buffer];
  if(displays)transfer.push(displays.buffer);
  for(const key of ['edge','core','sight','field','metal']){
   shell[key]=mask[key].transferToImageBitmap();
   transfer.push(shell[key]);
  }
  const plot=points?buildHullPlot(points,make).transferToImageBitmap():null;
  if(plot)transfer.push(plot);
  self.postMessage({glass,shell,plot},transfer);
 }catch{
  self.postMessage(null);
 }finally{source?.close()}
};
