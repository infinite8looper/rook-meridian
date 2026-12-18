// Bind the approved neutral swatches once, before rotating the camera.
// One set of UVs follows each vertex in all views. The eyes, mouth cavity,
// bracelet, zipper and studs keep their individual game materials.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wave=a=>Math.abs(2*(a-Math.floor(a))-1);
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function rookMaterials(draws){
 for(const draw of draws){
   const m=draw.obj.m,k=draw.key;
   const head=k.includes('arrival head'),coat=k.includes('uniform'),binding=k.includes('binding');
   const legs=k.includes('trouser seat'),sleeve=k.includes('sleeve')||k.includes('forearm')&&!k.includes('wrist');
   if(!head&&!legs&&!coat&&!sleeve&&!binding)continue;
   const uv=new Float32Array(m.p.length);
   for(let i=0;i<m.e.length;i++){
     const j=3*i,x=m.p[j],y=m.p[j+1],z=m.p[j+2],e=m.e[i];
     let u=0,v=0,weight=0;
     if(head){
       if(e===-10){
         // Sample curls from the interior of the occipital hair patch.
         // Carry the grain around the temples and over the part.
         const side=ease((Math.abs(x)-.063)/.05);
         u=265+678*x+side*293*z;v=512+clamp(307-820*y+103*z-61*x,54,235);
         // Unroll the sides around the ear to avoid stretching a
         // single highlight across the entire length of a swept lock.
         const temple=ease((Math.abs(x)-.079)/.031);
         u+=(263+Math.sign(x)*(37+460*z)-u)*temple;
         u+=(259+750*x-u)*ease((.03-z)/.07);
         if(i>=m.fineLocks){u=244+540*x+27*Math.sin(37*z);v+=6;}
         weight=i>=m.fineLocks?.27:.69;
       }else if(e!==-7&&e!==-7.5&&m.uv[i*2]<.819){
         // A frontal skin island feathers out before the ears and beard.
         // The boundary of the eyelids blends back into the rigged lids.
         u=278-1080*x;
         v=185-1095*(y-.1454);
         const brow=Math.hypot((Math.abs(x)-.042)/.024,(y-.1454)/.008);
         weight=.84*ease((z-.057)/.034)*ease((.086-Math.abs(x))/.023)*
           ease((.211-y)/.036)*ease((y-.005)/.022)*ease((brow-.72)/.53);
       }
       u/=1536;v/=1024;
     }else{
       if(legs){
         // Indigo canvas, unrolled along the warp. Reflect the interior
         // patch at the join rather than sampling the pocket or boots.
         u=209+49*wave((x+.62*z)*3.25+y*.43);
         v=739+90*wave(y*2.33+.42*x+.11*z);
         weight=.91;
         if(e===-2){u-=9;v+=14;weight=.94}
         if(e===-3){u=190+18*wave(x*8);v=721+9*wave(y*9);weight=.98}
       }else if(binding||coat&&e===-4.25){
         // Turned lining from the inside of the right cuff.
         u=391+13*Math.sin(37*x+z*27);v=497+10*wave(19*y+2*x);
         weight=.14;
       }else if((coat||sleeve)&&m.uv?.[i*2]>=0&&e!==-5&&e!==-6){
         // Leather from the broad back panel. Keep the crease scale
         // consistent between the yoke, sleeves and pocket gussets.
         u=203+132*wave(.19+2.32*x+1.55*z+.14*y);
         v=333+174*wave(.39+1.65*y-.29*z-.06*x);
         weight=.91;
         if(k.includes(' rolled')){u=381+24*wave(5*x+4*z);v=485+31*wave(6*y+3*z);weight=.71}
       }
       u/=1086;v/=1448;
     }
     uv[j]=u;uv[j+1]=v;uv[j+2]=weight;
   }
   draw.obj.m={...m,panelUV:uv,swatch:head?'face':'rear'};
 }
}
