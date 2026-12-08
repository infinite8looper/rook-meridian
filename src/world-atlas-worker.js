'use strict';
importScripts('world-atlas.js');
self.onmessage=({data})=>{
 const {id,identity,kind,weather,width,height,profile}=data;
 try{
  const atlas=worldAtlasPainter(identity,kind,weather,width,height,profile);
  for(let y=0;y<height;y++)atlas.row(y);
  self.postMessage({id,pixels:atlas.pixels},[atlas.pixels.buffer]);
 }catch(error){self.postMessage({id,error:String(error)})}
};
