'use strict';
// Use exactly the same overlap, filtering and light blend in the page
// and the optional arrival worker. Only the canvas factory differs.
function skyOverlap(width){return Math.max(1,Math.round(width*.085))}
function joinSkySeam(img,make=()=>document.createElement('canvas'),willReadFrequently=true){
  // Overlap the two painted ends so a full turn joins neighboring pixels.
  const overlap=skyOverlap(img.width),width=img.width-overlap,height=img.height;
  if(width<1)return img;
  const sky=make();sky.width=width;sky.height=height;
  // The software projector reads pixels back. WebGL only copies the
  // result to a texture, so let the browser composite on the GPU there.
  const ctx=sky.getContext('2d',{willReadFrequently});ctx.drawImage(img,0,0);
  const seam=make();seam.width=overlap;seam.height=height;
  const g=seam.getContext('2d',{willReadFrequently});g.drawImage(img,width,0,overlap,height,0,0,overlap,height);
  const fade=g.createLinearGradient(.5,0,overlap+.5,0);
  for(let i=0;i<=16;i++){const t=i/16;fade.addColorStop(t,'rgba(0,0,0,'+(1-t*t*(3-2*t))+')')}
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,overlap,height);
  ctx.drawImage(seam,0,0);
  return sky;
}
// Scale the cloud stamp from the original image on both paths. Browser
// filtering changes if an ImageBitmap is substituted before the downsample.
function skyCloudStamp(width,height,filaments){
  const tile=document.createElement('canvas');tile.width=Math.ceil(width/14);tile.height=Math.ceil(height/7);
  tile.getContext('2d',{willReadFrequently:true}).drawImage(filaments,0,0,tile.width,tile.height);
  return tile;
}
function paintSkyClouds(image,tile,overlay=null,make=()=>document.createElement('canvas')){
  const layer=make();layer.width=image.width;layer.height=image.height;
  const g=layer.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,0,0);g.scale(layer.width/(14*tile.width),layer.height/(7*tile.height));
  g.globalCompositeOperation='soft-light';g.globalAlpha=.87;g.fillStyle=g.createPattern(tile,'repeat');
  g.fillRect(0,0,14*tile.width,7*tile.height);
  if(overlay){
   g.resetTransform();g.globalCompositeOperation='screen';g.globalAlpha=.46;
   const color=g.createLinearGradient(0,0,0,layer.height);
   for(const [at,tint] of [[0,'#000'],[.37,'#14081d'],[.49,'#087950'],[.6,'#551e4a'],[.7,'#000']])color.addColorStop(at,tint);
   g.fillStyle=color;g.fillRect(0,0,layer.width,layer.height);
   g.globalCompositeOperation='overlay';g.globalAlpha=.85;
   g.drawImage(overlay,0,0,layer.width,layer.height);
  }
  return layer;
}
