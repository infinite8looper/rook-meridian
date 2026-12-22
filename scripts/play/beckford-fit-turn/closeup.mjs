import {nailSpace,fade,bell} from '../van-esch-hands.mjs';
import {detail} from '../van-esch-hands-pigment.mjs';

// The seam stays fixed in the translation frame as the outer facets
// turn. Track a point on the visible section of the same luminous plane
// used by the lamp shader, slightly behind its front glint.
export function focus(stone){
 const x=.002,z=.029;
 return [stone[0]+x,stone[1]+.003-1.19*x-.19*z,stone[2]+z];
}

export function highlights(meshes,pixels,ids,xyz,depth,w,h,body,focal){
 const {chains}=body.dyes.hands;
 const cap=x=>Math.max(0,x);
 for(let i=w+1;i<ids.length-w-1;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=4*i;
  if(m.kind!=='eye'&&m.layer!=='hands')continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(m.kind==='eye'){
   const o=body.eyes[x>0?0:1],u=x-o[0],v=y-o[1],r=Math.hypot(u,v);
   const iris=fade((6.1-r)/.9),pupil=fade((3.08-r)/.9);
   const ring=iris*(1-pupil),white=fade((r-5.53)/1.48);
   const window=105*bell((u-1.35)/1.1)*bell((v-1.19)/.78);
   const amber=77*bell((u+2.01)/.82)*bell((v+1.53)/.63);
   for(let q=0;q<3;q++){
    const base=pixels[j+q];
    const edge=ring*[17,10,4][q]+white*[7,4,3][q];
    pixels[j+q]=base*(1-.32*pupil-.22*white)+edge+.63*window+.49*amber*[1,.75,.42][q];
   }
   continue;
  }
  // Estimate the camera-space normal from adjacent posed samples.
  // Suppress discontinuities at occluding fingers and sleeve edges.
  const d=1/depth[i];
  const gradient=stride=>{
   const a=1/depth[i-stride],b=1/depth[i+stride];
   const L=Math.abs(a-d)<3.4,R=Math.abs(b-d)<3.4;
   const count=Number(L)+Number(R);
   return count?((R?b-d:0)+(L?d-a:0))*focal/(d*count):0;
  };
  const u=gradient(1),v=gradient(w),len=Math.hypot(u,v,1);
  const shine=cap((.51*u-.33*v+.795)/len);
  const rim=cap((-.73*u-.5*v+.462)/len);
  const window=cap((-.48*u-.79*v+.37)/len);
  const top=cap((.51*u-.81*v-.28)/len);
  let offset,gain;
  if(m.kind==='nail'){
   const [s,t]=nailSpace(m.frame,x,y,z),r=Math.hypot(s,t);
   const fold=fade((1.06-r)/.35),end=fade((t-.48+.082*s*s)/.38);
   const gloss=bell((s+.2)/.29)*bell((t-.11)/.73);
   offset=fold*(21+42*gloss+36*end)+43*shine**13+26*rim**8;
   gain=1+.125*fold-.24*(1-fold);
  }else{
   const {articulation,crease,occlusion}=detail(x>0?chains.right:chains.left,x,y,z);
   gain=1+.09*articulation-.165*crease-.095*occlusion;
   const gloss=26*shine**6+32*rim**5+27*top**4+76*window**4;
   offset=(1-.65*occlusion)*(8+gloss*(1+.51*articulation));
  }
  for(let q=0;q<3;q++)pixels[j+q]=pixels[j+q]*gain+offset*[1,.78,.61][q];
 }
}
