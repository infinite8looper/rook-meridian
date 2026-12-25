import {fitterHandsFinish} from './fitter-hand-render.mjs';
import {fitterFace} from './fitter-pigment.mjs';

// Keep the portrait guides and every 03 root. Feather the fine silver
// ends into his own temple sample at the two lower corners of the burn.
export function fitterStandingFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C,scale,body,revised=true){
 fitterHandsFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C);
 if(!revised||!textured||!sheets.fitter)return;
 const {max,min,sin,abs,exp,cos}=Math;
 const bell=q=>exp(-q*q);
 const fade=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 const tap=[],face=[];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const y=xyz[i*3+1];
  if(y<1324)continue;
  const m=meshes[ids[i]],x=xyz[3*i],z=xyz[3*i+2],a=abs(x),k=i*4;
  if(m.kind==='wave'){
   if(m.burn){
    const v=sin(.54*z+.42*x+4*m.tone)+.53*cos(.83*z+.17*y);
    const hem=1581+.021*(z-48)**2+2.8*v;
    const blend=fade(hem+8.3,hem-4.6,y)*(.93-.23*m.tone);
    if(blend>0)fitterFace(face,tap,sheets.fitter,x,y,z,.87);
    for(let c=0;c<3;c++){
     const salt=fade(.62,.96,m.tone)*9;
     const tone=pixels[k+c]+salt;
     pixels[k+c]=blend>0?tone+blend*(face[c]-tone):tone;
    }
   }else{
    const crest=fade(1658,1690,y)*fade(12,86,z);
    const fine=fade(.72,.94,m.tone)*(.57+.43*sin(.14*y+.056*x+.062*z));
    const glint=27*fine*(.21+.79*crest)+12*fine*m.silver;
    const dark=1-.07*crest-.095*fade(1685,1710,y);
    for(let c=0;c<3;c++)pixels[k+c]=pixels[k+c]*dark+glint;
   }
  }else if(m.kind==='skin'){
   const jaw=bell((y-1584)/16)*bell((a-59)/14)*fade(49,80,z);
   const shade=bell((y-1450-.004*x*x)/9)*fade(20,47,z);
   const side=bell((a-48)/9)*bell((y-1488)/42)*fade(1,41,z);
   for(let c=0;c<3;c++){
    const value=pixels[k+c];
    const brighten=jaw*.21*max(0,[114,76,57][c]-value);
    pixels[k+c]=(value+brighten)*(1-.37*shade-.25*side);
   }
  }else if(m.layer==='coat'){
   const flat=m.kind==='cotton'||m.kind==='rib';
   const fold=m.kind==='collar',stand=m.kind==='stand';
   const front=fade(21,87,z);
   const seam=1449+.16*(105-a);
   const under=front*bell((y-seam)/8)*fade(119,104,a)*fade(42,63,a);
   const contact=bell((y-1503+.18*a)/7)*fade(15,-62,z);
   const band=flat?.92+.07*cos(.77*x+.14*y)+.03*sin(2.11*y):1;
   const leaf=fold?.88+.11*cos(.094*a+.086*y)-.07*front:1;
   const wash=m.kind==='drill'?1-.46*under-.33*contact-.11*fade(1350,1460,y):1;
   const t=leaf*wash*band*(stand?.67:1);
   for(let c=0;c<3;c++)pixels[k+c]=pixels[k+c]*t;
  }
 }
}
