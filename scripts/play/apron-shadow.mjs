// Extend the apron receiver in world space. Reuse the hall's lightmap,
// including all static supports and distant actors. The shadow of each
// fitted person follows its actual posed surface down to the boot lugs.
export function apronShadow(){
 let map;
 function floor(entry){
  if(entry.key!=='Hearth eastern apron')return;
  const base=entry.rest[3],k=6,w=base.w*k,h=base.h*k,density=base.density*k;
  const pixels=new Uint8Array(w*h);
  for(let y=0;y<h;y++){
   const v=Math.max(0,(y+.5)/k-.5),iy=Math.min(Math.floor(v),base.h-2),t=v-iy;
   for(let x=0;x<w;x++){
    const u=Math.max(0,(x+.5)/k-.5),ix=Math.min(Math.floor(u),base.w-2),s=u-ix;
    const i=iy*base.w+ix,p=base.pixels,j=i+base.w;
    pixels[y*w+x]=(1-t)*((1-s)*p[i]+s*p[i+1])+t*((1-s)*p[j]+s*p[j+1]);
   }
  }
  map=entry.rest[3]={...base,w,h,pixels,density};
 }
 function person(p,layers,origin){
  if(!map)return;
  const {density:d,x0,z0,w,h,pixels}=map;
  const n=d*4,mask=new Uint8Array(n*n);
  const cx=Math.round(d*(origin[0]-x0))-n/2,cz=Math.round(d*(origin[2]-z0))-n/2;
  for(let i=0;i<layers.length;i++)if(layers[i]){
   const y=p[3*i+1],x=Math.floor((2+p[3*i]-.186*y)*d),z=Math.floor((2+p[3*i+2]-.40*y)*d);
   const rad=y<.18?2:3,shade=y<.032?203:y<.17?127:105;
   for(let j=-rad;j<=rad;j++)for(let k=-rad;k<=rad;k++){
    const a=(z+j)*n+x+k;
    mask[a]=Math.max(mask[a],shade*(1-(j*j+k*k)/(rad*rad)));
   }
  }
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
   if(cx+x<0||cx+x>=w||cz+z<0||cz+z>=h)continue;
   const at=(cz+z)*w+cx+x;
   pixels[at]=Math.round(pixels[at]*(1-mask[z*n+x]/255));
  }
 }
 function trolley(z){
  if(!map)return;
  const {density:d,x0,z0,w,h,pixels}=map;
  for(let k=-2*d;k<=2*d;k++)for(let j=-d;j<=d;j++){
   const x=j/d,y=k/d,index=(Math.round((z-z0)*d)+k)*w+Math.round(-x0*d)+j;
   if(index<0||index>=w*h)continue;
   const body=.37*Math.max(0,1-((x+.13)/.58)**4-((y+.29)/1.27)**8);
   const wheel=Math.max(0,1-((Math.abs(x)-.338)/.093)**2-((Math.abs(y)-.83)/.183)**2);
   pixels[index]=Math.round(pixels[index]*(1-body)*(1-.8*wheel));
  }
 }
 return {person,trolley,floor};
}
