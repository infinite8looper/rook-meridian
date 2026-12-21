// Software equivalent of the additive card path in SpaceRenderer.bill.
// Operates on the 3D scene depth and a fresh projection for each camera.
export function projectBlast(surface,texture,card,f){
 const {width,height,depth}=surface,pixels=surface.frame.data,{w,h,pixels:texels}=texture;
 const {x,y,z}=card.proj;
 if(z<=.25)return;
 const u=x*width,v=y*height,pad=card.width*f/(2*z);
 const c=Math.cos(card.angle),s=Math.sin(card.angle);
 const top=Math.max(0,Math.floor(v-pad*1.42)),bottom=Math.min(height,v+pad*1.42);
 const left=Math.max(0,Math.floor(u-pad*1.42)),right=Math.min(width,u+pad*1.42);
 for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
  const index=j*width+i;
  if(depth[index]>1/z)continue;
  const a=(i+.5-u)/pad,b=(v-j-.5)/pad;
  const px=Math.floor((1+card.flip*(a*c+b*s))*.5*w),py=Math.floor((1+a*s-b*c)*.5*h);
  if(px<0||py<0||px>=w||py>=h)continue;
  const at=4*(py*w+px),gain=texels[at+3]/255*card.intensity;
  for(let k=0;k<3;k++)pixels[index*4+k]+=gain*texels[at+k];
 }
}
