// The default map still knows about the old crew's feet. Rebuild its
// moving part around the posed boots, preserving ship occlusion and
// reflected lamps. Both the map and model coordinates are in metres.
export function deckReceiver(source,eye,run){
 const factor=4,w=source.w*factor,h=source.h*factor,density=source.density*factor;
 const {x0,z0,z}=source,pixels=new Uint8Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=Math.max(0,(i+.5)/factor-.5),v=Math.max(0,(j+.5)/factor-.5);
  const a=Math.min(source.w-2,Math.floor(u)),b=Math.min(source.h-2,Math.floor(v));
  const x=Math.min(1,u-a),y=Math.min(1,v-b),k=b*source.w+a,l=k+source.w,p=source.base;
  pixels[j*w+i]=(1-y)*((1-x)*p[k]+x*p[k+1])+y*((1-x)*p[l]+x*p[l+1]);
 }
 const map={w,h,density,x0,z0,pixels,revision:0};
 run('custodyLampFloor')(map,eye);
 const shade=run('shadeDeckFootprint');
 shade(map,pixels,.165,z-.12,1.77,2.58,.68);
 for(const [x,dz]of run('custodyWheelSockets')){
  shade(map,pixels,x,z+dz,.23,.39,.72);
  shade(map,pixels,x,z+dz,.132,.207,.88);
 }
 function project(p,layers,origin){
  const n=density*4,alpha=new Uint8Array(n*n);
  for(let i=0;i<layers.length;i++)if(layers[i]){
   const y=p[3*i+1],u=Math.floor((2+p[3*i]+.24*y)*density),v=Math.floor((2+p[3*i+2]-.38*y)*density);
   const r=y<.165?2:4,amount=y<.032?201:y<.18?147:104;
   for(let k=-r+1;k<r;k++)for(let j=-r+1;j<r;j++){
    const at=(v+j)*n+u+k;
    alpha[at]=Math.max(alpha[at],amount*(1-(k*k+j*j)/(r*r)));
   }
  }
  const cx=Math.round((origin[0]-x0)*density)-n/2,cz=Math.round((origin[2]-z0)*density)-n/2;
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
   if(!alpha[v*n+u])continue;
   const index=(cz+v)*w+cx+u;
   pixels[index]=Math.round(pixels[index]*(1-alpha[v*n+u]/255));
  }
 }
 return {map,project};
}
