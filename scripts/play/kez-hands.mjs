// Kez 05 already contains recessed nail beds. Read their transverse
// and longitudinal rails in the rounded skin. The corresponding left
// vertices were checked by aligning the two twelve-point rim traces.
const bases={thumb:2766,index:2068,middle:2260,ring:2452,pinky:2644};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>v.map(x=>x/Math.hypot(...v));
const sub=(a,b)=>a.map((x,k)=>x-b[k]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const {sin,cos,abs,hypot,exp,min,max}=Math;
const clamp=t=>max(0,min(1,t));
const bell=t=>exp(-t*t);

export function handFrames(skin){
 return Object.fromEntries(['right','left'].map((side,j)=>{
  const fingers=Object.entries(bases).map(([finger,i])=>{
   const id=i+j*6668,rails=skin.vertices.slice(id,id+12);
   const base=rails[0],axis=sub(rails[1],base),along=unit(axis);
   const chord=sub(rails[5],rails[6]);
   const normal=unit(cross(along,chord)).map(v=>j?-v:v);
   const across=unit(cross(normal,along));
   const digits=skin.digits[side+'-'+finger];
   const joints=digits.slice(0,3).map((p,i)=>{
    const a=digits[Math.max(0,i-1)],b=digits[i+1];
    const shift=sub(b,p);
    return {p,t:unit(sub(b,a)),width:i===0?15:i===1?11:9,shift,sq:dot(shift,shift)};
   });
   const wrist=side==='right'?[249,838,25]:[-248,840,33];
   const start=digits[0],span=sub(wrist,start);
   return {side,finger,id,base,along,normal,across,
    width:abs(dot(chord,across)),length:hypot(...axis),joints,start,span,len2:dot(span,span)};
  });
  return [side,fingers];
 }));
}

function relative(frame,x,y,z,a){
 return (x-frame.base[0])*a[0]+(y-frame.base[1])*a[1]+(z-frame.base[2])*a[2];
}
// A soft cuticle and worn free edge remain seated on each individual
// nail bed, even when another finger passes in front.
export function plateAt(f,x,y,z){
 const h=relative(f,x,y,z,f.normal);
 if(h < -1.84||h>1.84)return;
 const t=relative(f,x,y,z,f.along)/f.length;
 if(t<-.1||t>1.1)return;
 const u=relative(f,x,y,z,f.across)/(.5*f.width);
 if(abs(u)>1.22)return;
 const v=2*t-1;
 const edge=(abs(u/(.95+.06*t))**3.2+abs(v)**3.55)**(1/3.3);
 if(edge>1.2)return;
 return {t,u,edge,h};
}

function nail(f,{u,t,edge},swatch,light,out,i){
 const bed=clamp((1.03-edge)*11),tip=clamp((t-.844-.022*cos(5*u))*16);
 const crescent=bell((t-.12+.052*u*u)/.082);
 const ridges=1.85*sin(u*40+cos(t*2))+1.4*cos(u*32-.5*t);
 const rim=bell((edge-1.042)/.058);
 const spec=12*bell((u-.19)/.32)*bell((t-.55)/.45);
 const polish=.54+.5*light;
 for(let k=0;k<3;k++){
  const c=out[i+k];
  const wear=3*sin(22*t+u)+4*sin(13*u+2*t);
  const tint=swatch[k]-(f.finger==='thumb'?1:14)+wear+crescent*8-27*edge**3+tip*(20+k*3);
  out[i+k]=c+bed*(tint*polish+spec+ridges-c)-rim*18;
 }
 return bed>.5;
}

// The tendons leave the wrist along the four rays to the proximal
// knuckles. Creases instead run across the local joint direction.
function folds(fingers,x,y,z){
 let ridge=0,blush=0,creases=0,vein=0,nearest=1e6,second=1e6;
 const back=clamp((abs(x)-205-.36*(y-722)+.38*(z-27))/21);
 for(const f of fingers){
  const dx=x-f.start[0],dy=y-f.start[1],dz=z-f.start[2];
  if(f.finger!=='thumb'&&y>f.start[1]&&y<842){
   const [a,b,c]=f.span,u=clamp((a*dx+b*dy+c*dz)/f.len2);
   const taper=back*sin(Math.PI*u),drift=1.5*sin(y*.089+z*.071);
   const q=z-f.start[2]-c*u+drift+sin(.24*y+.031*z);
   ridge+=taper*(10*bell(q/3.1)-10*bell((q-4)/2.6));
   vein+=taper*bell((q-6+sin(y*.17))/1.25);
  }
  // The second-nearest digit shades the inner finger edges. Let its
  // influence fall off across the back of the hand and near the nail.
  let d=1e6;
  for(const {p,t,width,shift,sq} of f.joints){
   const a=x-p[0],b=y-p[1],c=z-p[2],rr=a*a+b*b+c*c;
   const along=a*shift[0]+b*shift[1]+c*shift[2],u=clamp(along/sq);
   d=min(d,rr+u*(u*sq-2*along));
   if(rr>width*width*3.5)continue;
   const q=a*t[0]+b*t[1]+c*t[2]+.45*sin(x*.56+z*.5);
   const spot=exp(-rr/(width*width));
   blush=max(blush,spot);
   ridge+=spot*(11*bell((q-3)/2.3)-9*bell((q+6)/2.5));
   const scratch=.66+.34*cos((x-z)*.54);
   creases+=scratch*spot*(36*bell(q/.64)+22*bell((q+2.4)/.5)+16*bell((q-2.55)/.5));
  }
  if(d<nearest){second=nearest;nearest=d}
  else if(d<second)second=d;
 }
 const shade=clamp((18-Math.sqrt(second))/8)*clamp((775-y)/26);
 const cuff=bell((y-829-.041*z+2*sin(.05*x))/.88);
 const palm=clamp((235-abs(x))/18)*clamp((y-739)/28)*clamp((828-y)/20);
 const arc=y-785-.27*(z-45)-.003*(z-40)**2+1.7*sin(.14*z);
 creases+=palm*(12*bell(arc/1.6)+9*bell((arc-10)/1.3))+7*cuff;
 return {ridge,blush,creases,vein,shade};
}

export function finishHand(charts,frames){
 const {mean}=charts;
 return (x,y,z,direct,shade,out,i,detail=true)=>{
  const side=x>0?'right':'left',fingers=frames[side];
  const light=(.61+.49*direct)*shade;
  const palm=clamp((243-abs(x)-.33*(z-18))/32);
  const low=clamp((760-y)/49);
  const warm=clamp((y-735)/48)*clamp((826-y)/61);
  const wrist=mean[side+'Wrist'],knuckle=mean[side+'Knuckle'],pad=mean[side+'Pad'];
  const mottling=charts.texture(side,x,y,z);
  const {blush,ridge,creases,vein,shade:gap}=detail?folds(fingers,x,y,z):{blush:0,ridge:0,creases:0,vein:0,shade:0};
  const noise=sin(x*85.1+z*67.7+y*213.3)*452.6;
  const flecks=(noise-Math.floor(noise)-.5)*15;
  const grain=sin(2.7*x+1.53*y+2.04*z+2.9*sin(1.24*y+.67*z)+1.4*cos(.91*x-.52*z))+
   sin(y*2.3-x*1.77+1.71*z+3.6*cos(.82*y+.55*z)+2.2*sin(.93*x));
  const spot=bell((sin(.25*z+.173*y+.051*x)+sin(.41*y-.12*z)-1.98)/.092);
  const micro=mottling+flecks+grain*1.8-spot*11;
  for(let k=0;k<3;k++){
   const base=wrist[k]+warm*(knuckle[k]-wrist[k])+palm*.32*(pad[k]-wrist[k])-low*(9-k*2);
   const red=blush*(k===0?12:.6)-vein*(k===0?11:1)+9*blush*direct**3;
   out[i+k]=(base+red+ridge-creases+micro)*light*(1-.38*gap**1.5);
  }
  if(!detail||y>761)return;
  for(const f of fingers){
   const q=plateAt(f,x,y,z);
   if(q&&nail(f,q,mean[side+'Nail'],direct*shade*(1-.38*gap**1.5),out,i))return f.finger;
  }
 };
}
