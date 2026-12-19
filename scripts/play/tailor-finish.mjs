// The fibre pattern is sampled in the neutral garment's own coordinates.
// The phase stays with the same patch of cloth as the camera orbits.
export function clothFinish(meshes,pixels,ids,xyz,depth,w,h,hair,tone){
 function hash(x,y,z){
  let n=Math.imul(x,2891336453)^Math.imul(y,2246822519)^Math.imul(z,3266489917);
  n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
 }
 const mix=(a,b,t)=>a+(b-a)*t;
 function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const a=x-i,b=y-j,c=z-k;
  return mix(mix(mix(hash(i,j,k),hash(i+1,j,k),a),mix(hash(i,j+1,k),hash(i+1,j+1,k),a),b),
   mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),a),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c);
 }
 const swatch=[];
 const shirt=meshes.some(m=>m.layer==='shirt');
 const dressed=shirt&&meshes.some(m=>m.layer==='trousers');
 const surfaces=meshes.map(m=>['coat','flap','pocket','trim','facing','boot','upper','bootTrim'].includes(m.kind)?1:
  ['cotton','lining','buttonhole'].includes(m.kind)?2:
  ['cloth','denim'].includes(m.kind)?3:0);
 const taps=[-1,1,-w,w,-4,4,-4*w,4*w,-7*w-7,7*w-7,-7*w+7,7*w+7];
 for(let q=0;q<depth.length;q++){
  if(!depth[q])continue;
  let shadow=0;
  const range=1/depth[q];
  if(q>7*w+7&&q<depth.length-7*w-7&&q%w>=7&&q%w<w-7){
   for(const offset of taps){
    const j=q+offset;
    if(ids[q]===ids[j]||depth[j]<=depth[q])continue;
    const dist=range-1/depth[j];
    shadow+=Math.min(1,dist/3)*Math.max(0,1-dist/55);
   }
  }
  const kind=meshes[ids[q]].kind;
  if(tone&&(kind==='body'||kind==='eye')){
   const x=xyz[q*3],y=xyz[q*3+1],z=xyz[q*3+2];
   // Keep the unclothed construction below the neck in blue.
   const weight=dressed?1:Math.min(1,Math.max(0,(y-(shirt?1310:1440))/36));
   if(weight){
    if(kind==='eye')tone.eye(x,y,z,swatch,.86+.0015*pixels[q*4]);
    else tone.skin(x,y,z,swatch,pixels[q*4]/128,noise(x*1.2,y*1.23,z*1.15));
    for(let i=0;i<3;i++)pixels[q*4+i]=mix(pixels[q*4+i],swatch[i],weight);
   }
  }
  if(hair&&meshes[ids[q]].layer==='hair'){
   hair(xyz[3*q],xyz[3*q+1],xyz[3*q+2],swatch,0);
   const gain=.65+.004*pixels[q*4];
   for(let i=0;i<3;i++)pixels[q*4+i]=swatch[i]*gain+.10*pixels[q*4+i];
  }
  let gain=1,wear=0;
  const fabric=surfaces[ids[q]];
  if(fabric){
   const x=xyz[q*3],y=xyz[q*3+1],z=xyz[q*3+2];
   const coarse=noise(x*.047,y*.061,z*.046);
   const grain=noise(x*1.14,y*1.27,z*1.16);
   if(fabric===1){
    const creases=noise((x+z*.4)*.25,y*.29,z*.19);
    const cracks=noise((x+y*.41)*.56,(y-x*.44)*.13,z*.4);
    gain=.65+.35*coarse+.25*(grain-.5)+.25*(creases-.5);
    // Fine fissures catch along raised grain, with pale scuffing
    // where the leather folds back on the collar and pocket flaps.
    const crease=Math.abs(noise(.29*x+.2*coarse,y*.34+.24*grain,.33*z)-.5);
    const split=Math.max(0,1-crease*17);
    const turned=kind==='facing'||kind==='trim'||kind==='flap';
    const wearMap=coarse*.58+creases*.43+cracks*.56+grain*.43;
    wear=Math.max(0,wearMap+split*.31-(turned?1.12:1.19))*174;
    if(meshes[ids[q]].layer==='boots'){
     wear*=.36;gain+=.045;
    }else{
     // Long, broken lines where the dye has worn off the raised
     // grain. Keep small scuffs connected across adjacent panels.
     const bend=noise(x*.044,z*.048,y*.07);
     const mark=(i,j,k)=>Math.max(0,1-21*Math.abs(noise(i,j,k)-.5));
     const vein=mark(.043*x+.45*bend,.019*y+.135*creases,.045*z+.18*coarse);
     const cross=mark(.02*x-.21*coarse,.048*y+.22*bend,.027*z+.16*creases);
     wear=.23*wear+Math.max(vein,cross)*Math.max(0,grain+.8*coarse+.63*cracks-.84)*59;
     gain+=.21*(bend-.5)+.062;
    }
    gain+=.19*(grain-.5);
   }else{
    const twill=fabric===3;
    const weave=Math.sin((x+z)*3.8)*Math.sin(y*4.1);
    gain=.87+.17*coarse+.2*(grain-.5)+.042*weave;
    if(twill){
     const nap=noise((x+z)*.26,y*.41,(x-z)*.33);
     const rub=noise(x*.083,.19*y,z*.12);
     gain+=.25*(nap-.5)+.22*(rub-.5)+.17*(grain-.5);
     wear=84*Math.max(0,.56*nap+.65*grain+.41*rub+.35*coarse-1.26);
    }
   }
  }
  const shade=1-Math.min(.44,.068*shadow);
  for(let i=0;i<3;i++)pixels[q*4+i]=shade*(gain*pixels[q*4+i]+wear*(1-.23*i));
 }
}
