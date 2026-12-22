'use strict';
// Both the worker and the immediate flight view use these same
// plate coordinates, alpha thresholds and raster operations.
function buildWindshieldMask(im,make){
 const cols=160,rows=90,stride=cols+1;
 const canvas=make();canvas.width=cols;canvas.height=rows;
 const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,cols,rows);
 const alpha=g.getImageData(0,0,cols,rows)?.data;if(!alpha)return null;
 const mask=new Uint16Array(stride*(rows+1));
 for(let y=0;y<rows;y++){
  let solid=0;for(let x=0;x<cols;x++){
   if(alpha[(y*cols+x)*4+3]>100)solid++;
   mask[(y+1)*stride+x+1]=mask[y*stride+x+1]+solid;
  }
 }
 return mask;
}

// Estimate where the starter's light catches a raised lip or a rivet from
// the local highlights on this particular casting. Sample the metal before
// filling the screen apertures. No blue veil over space or instrument text.
function projectorMetalResponse(plate,displays,out){
 const {data:p,width:w,height:h}=plate;
 const luma=i=>(p[i]+2*p[i+1]+p[i+2])*.25;
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const k=y*w+x,i=k*4;
  if(p[i+3]<240||displays?.[k])continue;
  const light=luma(i),base=.25*(luma(i-8)+luma(i+8)+luma(i-8*w)+luma(i+8*w));
  const lip=clamp((light-base-3)/42,0,1);
  const bright=clamp((light-60)/120,0,1);
  out[i]=112+lip*96;out[i+1]=209+lip*39;out[i+2]=255;
  out[i+3]=Math.round(35*bright+162*lip);
 }
}
function buildProjectorMask(im,deck,aft,make){
 const mask=make();mask.width=700;mask.height=394;
 const g=mask.getContext('2d',{willReadFrequently:true});
 g.drawImage(im,0,0,700,394);
 // Keep a narrow unlit gasket around each aperture when the low-resolution
 // phosphor image is magnified to the full windshield.
 g.globalCompositeOperation='destination-in';
 for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2]])g.drawImage(im,x,y,700,394);
 // Instruments and their bezels also obscure the world, including where an
 // aperture in the art accepts a live DOM display. The shell passes in front.
 const plate=g.getImageData(0,0,mask.width,mask.height);
 for(let i=3;i<plate.data.length;i+=4)plate.data[i]=clamp((plate.data[i]-175)*4,0,255);
 g.globalCompositeOperation='source-over';g.fillStyle='white';
 const traceDisplays=ctx=>{
  ctx.beginPath();
  for(const name of ['center','port','starboard','rail']){
   for(const [i,[x,y]] of deck[name].entries())ctx[i?'lineTo':'moveTo'](x,y);
   ctx.closePath();
  }
 };
 if(!aft){
  // Readouts remain behind the shell. Reserve their lettering and a small
  // gutter for captions only, without cutting holes in the wire returns.
  g.clearRect(0,0,mask.width,mask.height);traceDisplays(g);
  g.lineWidth=14;g.stroke();g.fill();
  const pixels=g.getImageData(0,0,mask.width,mask.height).data;
  mask.displays=new Uint8Array(mask.width*mask.height);
  for(let i=0;i<mask.displays.length;i++)mask.displays[i]=pixels[4*i+3];
 }
 g.putImageData(plate,0,0);
 if(!aft)g.fill();
 // Sights must meet the glass exactly. The wireframe's inset gasket would
 // otherwise cut off a bracket lying just below the lip of the window.
 mask.sight=make();mask.sight.width=mask.width;mask.sight.height=mask.height;
 const sight=mask.sight.getContext('2d');
 sight.drawImage(im,0,0,700,394);
 if(!aft){traceDisplays(sight);sight.fill()}
 mask.field=make();mask.field.width=mask.width;mask.field.height=mask.height;
 const field=mask.field.getContext('2d');
 // Reduce gain along the line of sight and let the outer glass carry a
 // stronger curve. The surface behind the lettering remains transparent.
 const gain=field.createRadialGradient(350,197,20,350,197,390);
 gain.addColorStop(0,'rgba(255,255,255,.35)');gain.addColorStop(.42,'rgba(255,255,255,.60)');
 gain.addColorStop(1,'rgba(255,255,255,.96)');
 field.fillStyle=gain;field.fillRect(0,0,mask.width,mask.height);
 field.globalAlpha=.76;field.drawImage(mask,0,0);
 // Separate the narrow strip bordering a window or instrument. Optical
 // softness and slight misregistration belong only to that strip.
 const copy=()=>{const c=make();c.width=mask.width;c.height=mask.height;return c};
 mask.metal=copy();
 const metal=mask.metal.getContext('2d'),response=metal.createImageData(mask.width,mask.height);
 projectorMetalResponse(plate,mask.displays,response.data);
 metal.putImageData(response,0,0);
 mask.coverage=g.getImageData(0,0,mask.width,mask.height).data;
 mask.core=copy();const core=mask.core.getContext('2d');
 core.drawImage(mask,0,0);core.globalCompositeOperation='destination-in';
 for(const [x,y] of [[-4,0],[4,0],[0,-4],[0,4]])core.drawImage(mask,x,y);
 mask.edge=copy();const edge=mask.edge.getContext('2d');
 edge.drawImage(mask,0,0);edge.globalCompositeOperation='destination-out';edge.drawImage(mask.core,0,0);
 // The wire image is still in front of the readouts. Reduce its gain on
 // the lit glass only. Do this after extracting the rim so a readout
 // doesn't acquire a second, blurred wire image.
 if(!aft){
  traceDisplays(core);
  core.globalCompositeOperation='destination-out';core.globalAlpha=.39;core.fill();
 }
 return mask;
}

function buildHullPlot(points,make){
 const faces=[];
 let extent=.01;
 for(let i=0;i<points.length;i+=9){
  const face=[];
  for(let j=i;j<i+9;j+=3){
   face.push([points[j],points[j+1],points[j+2]]);
   extent=Math.max(extent,Math.abs(points[j]),Math.abs(points[j+2]));
  }
  faces.push(face);
 }
 const canvas=make();canvas.width=canvas.height=160;
 const g=canvas.getContext('2d');g.translate(80,80);g.scale(73/extent,-73/extent);
 faces.sort((a,b)=>a[0][1]+a[1][1]+a[2][1]-b[0][1]-b[1][1]-b[2][1]);
 for(const face of faces){
  const [a,b,c]=face;
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  const light=.35+.65*Math.abs(-.46*x+.8*y+.38*z)/(Math.hypot(x,y,z)||1);
  g.fillStyle='rgb('+[105,188,186].map(channel=>Math.round(channel*light)).join(',')+')';
  g.beginPath();g.moveTo(face[0][0],face[0][2]);g.lineTo(face[1][0],face[1][2]);g.lineTo(face[2][0],face[2][2]);g.closePath();g.fill();
 }
 return canvas;
}
