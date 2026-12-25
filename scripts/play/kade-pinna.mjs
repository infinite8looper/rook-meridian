import {flyaways} from './kade-flyaways.mjs';
// Kade's two profile paintings locate the inner opening at very
// different depths. Use lobe-relative coordinates in the registered
// head. Keep the rear surface and the piercing at rest.
const clamp=t=>Math.min(1,Math.max(0,t));
const fall=t=>Math.exp(-t*t);
export function earSection([x,y,z]){
 const a=Math.abs(x),s=Math.sign(x),right=s>0;
 const v=y-(right?1589:1595);
 const u=z-(right?5.3:1.35);
 if(a<49||v< -24||v>28||u>17||u< -35)return [x,y,z];
 // Anterior lip of the helix. Turn it outward on the front
 // surface without dragging the rear edge or the stud with it.
 const curve=z+(right?14:13)+.56*v;
 const reach=fall((v+3)/18)*fall(curve/6.3)*clamp((a-65)/7);
 const lip=(right?1.15:1.8)*reach*clamp((v+24)/8)*clamp((28-v)/9);
 const mass=clamp((a-49)/12)*clamp((v+17)/6)*clamp((28-v)/9)*clamp((17-u)/7);
 // Follow the crescent of the tragus around the canal and turn
 // the lower fold back around the concha. The opening itself is
 // a depression on the same surface as the rim.
 const canal=fall((u+.26*v)/2.65)*fall(v/4.55);
 const tragus=fall((u-4.2+.32*v)/2.65)*fall(v/5.7);
 const bridge=fall((v-5.9+.31*u)/2.35)*fall((u+3.6)/6.7);
 const notch=fall((u-3.6)/2.9)*fall((v+8.2)/3.1);
 const lower=fall((v+10+.42*u)/2.45)*fall((u+3.6)/5.3);
 const arch=z+(right?15.7:16.2)+.38*v-.012*v*v;
 const roll=fall((v-4)/17)*(fall((arch+.35)/3)-.61*fall((arch-3.6)/2.5));
 const relief=1.8*tragus-1.1*canal+.78*bridge-.87*notch+.89*lower+.44*roll;
 const tail=right?fall((v+7)/5)*fall((z+11)/5)*clamp((a-61)/12):0;
 return [x+s*(mass*relief+lip),y,z-2.9*tail];
}
export function finishTempleHair(model){
 // The end of the crop sits higher on the short side. Tuck
 // the thicker locks behind the loose hairs at the temple.
 for(const m of model)if(m.layer==='hair'){
  const heavy=m.name.startsWith('Side curl ')||m.name.startsWith('Hair guide -1 2 ');
  for(const p of m.vertices){
   const [x,y,z]=p;
   const t=fall((z-23)/13)*fall((Math.abs(x)-67)/16)*clamp((1616-y)/23);
   p[1]+=t*(x>0?(heavy?4:1):(heavy?12:5));
   p[0]-=Math.sign(x)*t*(heavy?3.7:1.6);
  }
 }
 model.push(...flyaways());
 return model;
}
