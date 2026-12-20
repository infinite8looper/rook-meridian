import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

export const mairGearColors=Object.fromEntries([
 'gearHide','gearBrass','gearLead','gearWood','gearOchre','gearSilver','gearCase','gearBuff','gearStitch'
].map(k=>[k,'#808080']));

// All coordinates are in Mair's front painting. The larger rivet at
// face-1 (155,495) resolves a brass rim and face. Stay inside its edge.
export function mairGearMaps(sheets){
 function sample(x,y,w,h,sheet='body'){
  const map=pigmentIsland(sheets[sheet],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  const base=[0,0,0];
  for(let i=0;i<map.count;i++)for(let j=0;j<3;j++)base[j]+=map.rgb[3*i+j]/map.count;
  return {...map,base};
 }
 return {
  pocket:sample(218,226,30,29),band:sample(215,218,24,5),
  insert:sample(220,209,20,4),brass:sample(152,493,6,5,'face'),
  shaft:sample(214,206,1,4),paint:sample(215,210,1,4),
  wood:sample(211,199,2,3),silver:sample(247,204,2,3),
  roll:sample(260,214,4,22),linen:sample(269,225,6,13),tail:sample(263,257,5,9)
 };
}

export function mairGearFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const {sin,cos,abs,exp,min,max,floor}=Math;
 const maps=mairGearMaps(sheets),a=[],b=[];
 const materials={gearHide:maps.pocket,gearStitch:maps.band,gearCase:maps.insert,
  gearBuff:maps.linen,gearOchre:maps.paint,gearLead:maps.insert,
  gearWood:maps.wood,gearSilver:maps.silver,gearBrass:maps.brass};
 const kinds=meshes.map(m=>m.layer==='apron'&&materials[m.kind]?m.kind:null);
 const tile=(x,n)=>(1-abs(x-2*floor(.5*x)-1))*(n-1);
 const bell=t=>exp(-t*t);
 for(let i=0;i<ids.length;i++){
  const k=kinds[ids[i]],j=4*i;
  if(!k||!pixels[j+3])continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const light=pixels[j]/128,map=materials[k];
  const noise=sin(floor(x*1.51)*56.1+floor(y*1.3)*79.1+floor(z*1.72)*32.12)*6031;
  const speck=noise-floor(noise)-.5;
  // Leather and rolled lip. Opposing grain directions suppress the
  // strong square repeats that a single native patch would give.
  if(k==='gearHide'){
   const axis=(x+2)/62;
   const d=1229+7*abs(axis)**3+1.1*cos(3*(axis+1))-y;
   const warp=sin(y*.06+x*.083)+.68*cos(y*.089-z*.1);
   pigmentAt(map,tile(x/71+.026*warp,map.w),tile(y/76+.018*warp,map.h),a);
   pigmentAt(map,tile((y+.32*x)/57,map.w),tile((x-.35*z)/55,map.h),b);
   const crease=1+.33*bell(d/2)-.22*bell((d-15)/1.9)-.1*bell((d-4)/1.4);
   const wear=1+.14*bell((abs(axis)-.92)/.05)+.14*bell((y-1112)/3);
   const shadow=1-.41*bell((x+53)/12)*bell((y-1185)/62)-.14*bell((y-1222)/4)*bell((x-47)/5);
   const shade=(.36+.76*light)*crease*wear*shadow*(1+.16*speck+.037*warp);
   for(let c=0;c<3;c++)pixels[j+c]=shade*(.63*a[c]+.44*b[c]-.07*map.base[c]);
  }else if(k==='gearBuff'){
   const u=x+.08*y+.018*z,v=y-.21*z;
   pigmentAt(map,tile(u/17,map.w),tile(v/33,map.h),a);
   pigmentAt(maps.roll,tile((x+.14*z)/18,maps.roll.w),tile(v/46,maps.roll.h),b);
   const weave=1+.022*sin(4.33*u+.04*z)+.019*cos(5.4*v)+.105*speck;
   const behind=max(0,min(1,(201-z)/16));
   const edge=1127+.76*(-x-43)-.65*max(0,-x-82);
   const hem=bell((y-edge-3)/1.2),seam=bell((y-edge-5)/.96);
   const under=bell((y-edge+2)/8)*max(0,min(1,(203-z)/9));
   const pleat=-71-.043*(1250-y)+2.1*sin(y*.039);
   const valley=bell((x-pleat)/3)*bell((y-1214)/42);
   const contact=(1-.09*behind-.24*bell((y-1240)/15)*behind)*
    (1+.14*hem-.12*seam-.28*under-.32*valley);
   const shade=(.194+.948*light)*weave*contact;
   for(let c=0;c<3;c++)pixels[j+c]=shade*(.23*a[c]+.15*b[c]+.62*
    (maps.roll.base[c]*(1-behind)+maps.tail.base[c]*behind));
  }else{
   let shade=.33+.78*light+.045*speck;
   if(k==='gearStitch'){
    const u=abs(x)>54&&y>1120&&y<1212?y:x;
    shade*=1.06+.49*sin(1.37*u);
   }else if(k==='gearCase')shade*=.72+.84*bell((y-1244)/1.7);
   else if(k==='gearOchre')shade=.45+.69*light;
   else if(k==='gearSilver'||k==='gearBrass'){
    const highlight=bell((light-1.04)/.14);
    shade=.17+.93*light+.24*highlight+.06*speck;
    if(k==='gearSilver')shade*=1-.3*bell((y-1249)/1.2);
    else if(y>1240)shade*=.51;
   }
   if(k==='gearSilver'||k==='gearOchre')shade*=1-.36*bell((y-1230)/6);
   for(let c=0;c<3;c++){
    const source=k==='gearOchre'?.53*map.base[c]+.47*maps.shaft.base[c]:map.base[c];
    pixels[j+c]=shade*source;
   }
  }
 }
}
export const mairGearHelpers=[pigmentAt,pigmentIsland,mairGearMaps];
