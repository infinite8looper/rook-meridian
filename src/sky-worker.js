'use strict';
importScripts('sky-surface.js');
self.onmessage=({data})=>{
 try{
  const [source,tile]=data;
  const make=()=>new OffscreenCanvas(1,1);
  const image=joinSkySeam(source,make);
  source.close();
  const layer=paintSkyClouds(image,tile,null,make);
  tile.close();
  const {width,height}=layer;
  const pixels=layer.getContext('2d').getImageData(0,0,width,height).data.buffer;
  self.postMessage({width,height,pixels},[pixels]);
 }catch{
  // An unsupported canvas leaves the normal painter in charge.
  self.postMessage(null);
 }
};
