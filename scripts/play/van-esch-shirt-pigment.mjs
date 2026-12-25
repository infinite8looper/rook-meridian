import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

export const swatches={
 twill:[858,757,58,179],wax:[966,759,53,187],pocket:[836,423,26,45],
 silk:[218,445,40,95],linen:[930,25,24,35],bronze:[918,203,9,12],steel:[1054,126,22,20]
};
export function vanShirtAtlas(){
 const file=fileURLToPath(new URL('../../assets/art/beckford-researcher.webp',import.meta.url));
 const source=digest(readFileSync(file));
 if(source!=='16f9c152acacacd161acf46653860f796b40af4fa76a5d211105a227ed8a6088')throw Error('Expected Van Esch original');
 const pixels=execFileSync('ffmpeg',['-v','error','-i',file,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:7e6});
 const maps={},sampling={source,patches:{}};
 for(const [key,cell] of Object.entries(swatches)){
  const [,,w,h]=cell;
  const accept=(r,g,b)=>key==='steel'?r>120&&b>113&&Math.abs(r-b)<38:
   key==='silk'?r>g*1.27&&r<160:key==='linen'?r>g&&g>b:r>g+6&&r>b+16;
  const map=pigmentIsland({pixels,w:1254},cell,[[[0,0],[w,0],[w,h],[0,h]]],[],accept);
  const mean=[0,1,2].map(c=>{
   let sum=0;
   for(let k=0;k<w*h;k++)if(!map.distance[k])sum+=map.rgb[3*k+c];
   return Math.round(sum/map.count);
  });
  sampling.patches[key]={cell,mean,count:map.count};
  maps[key]={...map,mean};
 }
 return {maps,sampling};
}

// Both texture passes use coordinates on the rest surface, so a turn
// never moves the mineral spots, paisley curls or worn edges on the coat.
export function vanShirtFinish(meshes,pixels,ids,xyz,depth,width,height,{maps}){
 const a=[],b=[],d=[];
 const wrap=(q,n)=>Math.abs(q-n*2*Math.floor((q+n)/(n*2)));
 function read(m,x,y,out){
  pigmentAt(m,wrap(x,m.w-1),wrap(y,m.h-1),out);
 }
 const milled={ink:[40,33,31],lining:[43,27,19],steel:maps.steel.mean};
 for(let i=0;i<width*height;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]];
  if(m.layer!=='coat')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],k=m.kind;
  const l=pixels[i*4]/128;
  if(k==='bronze'){
   for(let c=0;c<3;c++)pixels[4*i+c]*=maps.bronze.mean[c]/85;
   continue;
  }
  const metal=milled[k];
  if(metal){
   const prism=.65+.42*l+.24*Math.sin(.48*x+.086*y+z*.14);
   for(let c=0;c<3;c++)pixels[4*i+c]=metal[c]*prism;
   continue;
  }
  const a1=x*.76+z*.48+y*.038+3.1*Math.sin(.091*y+.03*x);
  const a2=.72*y+.058*z+.07*x+2.3*Math.cos(.136*x-.046*y);
  const noise=Math.sin(.47*x+.13*y+.53*z)*Math.sin(.19*x-.37*y+.081*z);
  const silk=k==='silk',linen=k==='linen',cloth=silk?maps.silk:linen?maps.linen:maps.twill;
  read(cloth,a1,a2,a);
  read(silk||linen?cloth:maps.wax,.53*z-.57*x+.28*y+noise,.61*y-.37*x-.45*z,b);
  read(maps.pocket,x*1.37+z*1.89,y*1.55+z*.54,d);
  let pigment=1,light=.43+.59*l;
  if(k==='thread')pigment=Math.sin(.78*x+1.96*y+.92*z)>.25?1.48:.81;
  if(k==='fold')pigment=.67;
  if(k==='welt')pigment=.54;
  if(k==='facing')pigment=1.09;
  if(k==='pocket')pigment=1.025-.14*Math.exp(-(((y-1030)/19)**2));
  // Neighbouring raised details darken only the lower receiving surface.
  // Weight nearby heights, retaining the fine cast line below each welt.
  let shade=0;
  const row=Math.floor(i/width),col=i%width;
  for(const radius of [2,5,9])for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[.7,-.7],[-.7,-.7]]){
   const X=col+Math.round(radius*u),Y=row+Math.round(radius*v);
   if(X<0||X>=width||Y<0||Y>=height)continue;
   const j=X+Y*width;
   if(!depth[j])continue;
   const delta=1/depth[i]-1/depth[j];
   if(delta<=1.3||delta>=105)continue;
   const visibility=ids[i]===ids[j]?.29:1;
   shade+=Math.min(1,(delta-1.3)/5)*visibility*(v<0?1.4:.67);
  }
  light*=Math.max(.53,1-shade*.043);
  if(k==='canvas'){
   const h=Math.abs(x);
   const shadow=(d,r)=>Math.exp(-((d/r)**2));
   if(z<0&&h<185){
    const dart=h-(135+8*Math.cos((y-801)*.011));
    light*=1-.18*shadow(h,8)-.33*shadow(y-1383+37*(x/182.5)**2,5)
     -.28*shadow(y-1058,5)-.14*shadow(dart,9);
   }
   if(z>20&&h>53&&h<167)light*=1-.21*shadow(y-1173,7)-.18*shadow(y-873,6);
   if(h>216){
    light*=1-.27*shadow(y-1187,7);
    const t=Math.atan2(z+(1100-y)*-.21+24,h-238);
    const fold=.094*y+1.04*Math.sin(t*2+y*.028)+.025*z+.021*x;
    light*=1-.27*shadow(Math.sin(fold*.5+.84),.32)*shadow(y-1045,128);
   }
   if(z>30)light*=1-.12*Math.exp(-(((h-60)/8)**2))-.19*Math.exp(-(((y-870)/9)**2))*Math.min(1,h/54);
   if(h>140&&h<235)light*=1-.24*Math.exp(-(((y-1140)/160)**2)-((h-180)/40)**2);
  }
  const weave=1.8*Math.sin(2.5*x+2.03*y+.99*z+noise)+4.2*noise;
  for(let c=0;c<3;c++){
   const base=cloth.mean[c];
   const tint=silk||linen?.78*a[c]+.31*b[c]:base+.64*(a[c]-base)+.44*(b[c]-maps.wax.mean[c])+.41*(d[c]-maps.pocket.mean[c]);
   pixels[4*i+c]=(tint+weave)*light*pigment;
  }
 }
}
