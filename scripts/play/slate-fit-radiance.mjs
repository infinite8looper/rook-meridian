// Deferred light pass for DeckRaster. Reconstruct the actual receiver
// from reciprocal depth. Reflections, heat shimmer and lit vapour stay
// attached to the physical deck when the eye moves around the trolley.
const clamp=t=>Math.max(0,Math.min(1,t));
const hash=(x,y)=>{
 let n=Math.imul(x,1597334677)^Math.imul(y,3812015801);
 n=Math.imul(n^(n>>>16),2246822519);
 return ((n^(n>>>13))>>>0)/4294967296;
};
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y);
 let u=x-a,v=y-b;
 u*=u*(3-2*u);v*=v*(3-2*v);
 return (1-v)*((1-u)*hash(a,b)+u*hash(a+1,b))+v*((1-u)*hash(a,b+1)+u*hash(a+1,b+1));
}
const deckY=-.01;
// Door jambs, seal, wall strips, port pressure door and two amber
// maintenance lamps beneath the parked hull. Dimensions in metres.
const lights=[
 [-3.68,3.25,18.28,.32,1.1],[3.68,3.25,18.28,.32,1.1],[0,4.73,18.50,1.12,.94],
 [-14.79,2,11.35,.42,.84],[-14.79,2,15.65,.42,.91],
 [-5.41,1.92,4.32,.24,1.26],[-6.24,1.68,1.9,.18,.88]
];
for(const side of [-1,1])for(let i=0;i<4;i++)lights.push([side*(5.4+3.2*i),2.5,18.50,.82,.42]);
function reflectors([ex,ey,ez]){
 return lights.map(([lx,ly,lz,w,power])=>{
  const t=(ey-deckY)/(ey+ly-2*deckY),dx=lx-ex,dz=lz-ez,D=Math.hypot(dx,dz);
  return {x:ex+dx*t,z:ez+dz*t,u:dx/D,v:dz/D,width:.069+w*t*.71+.006*D,length:.56+.161*D,power};
 });
}
function reflection(sources,x,z){
 // Directional wear breaks the virtual image into streaks. Perturb the
 // cross-slope more sharply than the long axis of the reflection.
 const roll=noise(9*x,42*z)-.5,wave=noise(1.9*x,14*z)-.5;
 const dx=.086*wave+.049*roll,dz=.84*wave+.31*roll;
 let shine=0;
 for(const src of sources){
  const a=x-src.x,b=z-src.z;
  const cross=(a*src.v-b*src.u+dx)/src.width;
  if(Math.abs(cross)>4)continue;
  const along=(a*src.u+b*src.v+dz)/src.length;
  const r=cross*cross+along*along;
  if(r<16)shine+=src.power*(1-r/16)/(1+4*r);
 }
 const film=clamp((noise(x*1.43,z*1.72)+.38*noise(3*x,6*z)+.27*roll-.40)*2.8);
 const scatter=.73+.54*noise(x*64,z*137)+.37*wave;
 return shine*(.153+1.02*film)*scatter;
}
function mist(x,y,z,t){
 // A low drifting plume around the grated drain.
 const wind=t*.18;
 const v=noise(x*1.1+wind,y*2.5+z*.87-wind*.8);
 const edge=noise(x*4+y*2.8-wind,y*7+z*2.3+wind);
 return clamp((v+.44*edge-.32)*1.12);
}
export function bayLight(scene){
 const {width:w,height:h,pixels,depth,cam,t}=scene;
 const [ex,ey,ez]=cam.eye,[r,u,f]=cam.basis,scale=2*Math.tan(cam.fov/2)/h;
 const lamps=reflectors(cam.eye);
 for(let py=0;py<h;py++){
  const dy=(h*.5-py-.5)*scale;
  for(let px=0,i=py*w;px<w;px++,i++){
   if(!depth[i])continue;
   const dx=(px+.5-w*.5)*scale,j=i*4,zeye=1/depth[i];
   const rx=f[0]+dx*r[0]+dy*u[0],ry=f[1]+dx*r[1]+dy*u[1],rz=f[2]+dx*r[2]+dy*u[2];
   const x=ex+rx*zeye,y=ey+ry*zeye,z=ez+rz*zeye;
   const a=pixels[j],b=pixels[j+1],c=pixels[j+2],base=(a+2*b+c)/4;
   const far=clamp((zeye-4)*.046);
   const bounce=.11+.18/(1+.35*(x+3)**2+.16*(z-3)**2)+.10/(1+.06*(z-17)**2);
   let red=a*(.93+bounce)-5,green=b*(.92+.33*bounce)-5,blue=c*(1.01-.33*bounce)-4;
   let warm=0,cool=0,fog=.054*far;
   const floor=Math.abs(y-deckY)<.006;
   if(floor){
    const wet=noise(.63*x,.83*z);
    const attenuation=.48+.17*wet+.129*noise(8*x,7*z);
    red*=attenuation;green*=attenuation;blue*=attenuation;
    const visible=clamp((base-12)/71);
    warm=204*reflection(lamps,x,z)*visible;
    cool=visible*clamp((wet-.29)*2.62)*(12+22*far)*(1+.84*(noise(11*x,47*z)-.5));
    // The narrow inlaid route lights pick out small puddles at their edges.
    const skid=(x+.18*z),scratch=clamp((noise(skid*33,z*1.8)-.78)*6)*noise(x*4,z*6);
    cool+=scratch*11;
    if(Math.abs(Math.abs(x)-2.42)<.75){
     const dz=z-(2*Math.round((z+1)/2)-1);
     warm+=visible*31/(1+26*(Math.abs(x)-2.42)**2+21*dz*dz);
    }
   }else if(y<.036&&Math.abs(Math.abs(x)-2.42)<.154&&base>116){
    red=a*.90+15;green=b*.75+9;blue=c*.58;
   }else if(z>17.8){
    const edge=Math.abs(Math.abs(x)-3.68);
    const dirt=noise(5*x,12*y)*.13+noise(1.74*x,2.23*y)*.21;
    const wall=.51+dirt;
    red*=wall;green*=wall;blue*=wall;
    const light=1/(1+12*edge*edge+4*(y-3.25)**2);
    const strip=1/(1+22*(y-2.5)**2);
    warm=184*light+(Math.abs(x)>4?33*strip:23/(1+(y-4.73)**2));
    if(Math.abs(x)>4&&Math.abs(y-2.5)<.09){
     red+=57;green*=.79;blue*=.39;
    }
    if(y>4.51&&y<5.49&&Math.abs(x)>4&&z<18.4){
     const fx=Math.abs(x)%3.2;
     const panel=(fx-.03)*18;
     const slot=clamp(1-Math.abs(panel-Math.round(panel))*4);
     cool+=slot*(5+noise(x*13,2*y)*15)*clamp((y-4.42)*2);
    }
    if(y>3.5&&base<126){
     const grain=noise(8*x,11*y)*.12+noise(x*1.4,y*1.66)*.18;
     const patina=.78+grain;
     red*=patina;green*=patina;blue*=patina;
    }
   }else if(y>.18&&y<2.4){
    // Soft amber return from the illuminated deck on the undersides.
    const grazing=clamp((2.25-y)/1.8)*clamp(base/122);
    warm=13*grazing;
    if(x< -2.2)warm+=47/(1+.4*(x+5.2)**2+.19*(z-3.2)**2);
   }
   // Intersect the camera ray with a thin bank of vapour along the
   // port drain. A foreground surface cuts off the ray at zeye.
   if(rx<-.025&&ex> -3.45){
    const d=(-3.45-ex)/rx;
    if(d<zeye+.45){
     const py=ey+ry*d,pz=ez+rz*d;
     if(py>-.25&&py<1.85&&pz>-1&&pz<11){
      const coverage=clamp((zeye-d+.45)/.72);
      const vapor=mist(pz,py,-3.45,t);
      const cloud=coverage*vapor/(1+2.8*(py-.43)**2+.19*(pz-4.35)**2);
      fog+=.40*cloud;warm+=18*cloud;
     }
    }
   }
   // Light scattering around the real wall fixtures and beneath the ship.
   if(rz>.1){
    const m=(18.28-ez)/rz,xx=Math.abs(ex+m*rx),yy=ey+m*ry;
    if(m>0&&m<zeye+.65){
     warm+=82/(1+7*(xx-3.68)**2+4*(yy-3.25)**2);
    }
    const s=(4.45-ez)/rz;
    if(s>0&&s<zeye+.75){
     const xx=ex+s*rx,yy=ey+s*ry;
     warm+=50/(1+2*(xx+5.41)**2+3*(yy-1.78)**2);
    }
   }
   if(x< -2&&z<7&&y>1.2&&y<4.7){
    const panel=.76+.24*noise(1.2*x+z*3,3*y)+.074*noise(23*x+z*32,26*y);
    red*=panel;green*=panel;blue*=panel;
    warm+=16/(1+.72*(x+4)**2+.75*(y-1.85)**2);
   }
   pixels[j]=red*(1-fog)+fog*137+warm+cool*.66;
   pixels[j+1]=green*(1-fog)+fog*145+warm*.625+cool*.87;
   pixels[j+2]=blue*(1-fog)+fog*162+warm*.297+cool*1.22;
  }
 }
 return scene;
}
