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
 const groomed=hair&&meshes.some(m=>m.layer==='hair');
 const shirt=meshes.some(m=>m.layer==='shirt');
 const dressed=shirt&&meshes.some(m=>m.layer==='trousers');
 const surfaces=meshes.map(m=>['coat','flap','pocket','trim','facing','boot','upper','bootTrim'].includes(m.kind)?1:
  ['cotton','lining','buttonhole'].includes(m.kind)?2:
  ['cloth','denim'].includes(m.kind)?3:m.layer==='boots'?4:0);
 const taps=[-1,1,-w,w,-4,4,-4*w,4*w,-7*w-7,7*w-7,-7*w+7,7*w+7];
 // Depth differences on opposite sides cancel on a flat panel.
 // In a folded valley both lips block light. Reject jumps to the
 // background and other pieces, which are handled by the contact taps.
 function valley(q,r,d){
  if(ids[q-r]!==ids[q]||ids[q+r]!==ids[q]||!depth[q-r]||!depth[q+r])return 0;
  const a=d-1/depth[q-r],b=d-1/depth[q+r];
  if(Math.max(Math.abs(a),Math.abs(b))>34)return 0;
  const i=3*(q-r),j=3*(q+r);
  const dx=xyz[j]-xyz[i],dy=xyz[j+1]-xyz[i+1],dz=xyz[j+2]-xyz[i+2];
  return Math.max(0,Math.min(1,(a+b)/Math.sqrt(4+dx*dx+dy*dy+dz*dz)));
 }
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
    if(groomed&&y>1622&&z>48){
     // Falloff from the parting on the exposed forehead. Follow the
     // root in the rest frame so it cannot slide during a turn.
     const edge=1686-.016*(x+15)**2;
     const root=Math.max(0,Math.min(1,(y-edge+16+3*noise(x*.6,y*.1,z*.2))/18));
     const shade=1-.39*root**2*Math.min(1,(y-1622)/22)*Math.min(1,(z-48)/28);
     for(let i=0;i<3;i++)swatch[i]*=shade;
    }
    for(let i=0;i<3;i++)pixels[q*4+i]=mix(pixels[q*4+i],swatch[i],weight);
   }
  }
  if(hair&&meshes[ids[q]].layer==='hair'){
   const x=xyz[3*q],y=xyz[3*q+1],z=xyz[3*q+2];
   hair(x,y,z,swatch,0);
   // The portrait stops at the helix. Run fine strokes down the
   // sideburns instead of stretching the last row across the ear.
   const clamp=t=>Math.max(0,Math.min(1,t));
   const temple=clamp((Math.abs(x+6)-54)/20)*clamp((1625-y)/25)*
    clamp((z+52)/32)*clamp((83-z)/24);
   const gain=.85+.00134*pixels[q*4]+.094*clamp((z-2)/90);
   if(temple){
    const wave=z+3*Math.sin(.096*y+.05*z)+.23*Math.abs(x+6)+.27*(1600-y);
    const streak=noise(.25*x,.042*y,1.12*wave);
    const grain=noise(x*.55,.087*y,wave*.28);
    const tint=46+75*streak**2+49*grain**2+10*clamp(-z/25);
    for(let i=0;i<3;i++)swatch[i]=mix(swatch[i],tint*[1,.71,.54][i],temple*.74);
   }
   // Carry the grain through the bend where the shorter side chart
   // meets the frontal wave. Fibres follow nested arcs about the curl.
   if(x>13&&x<94&&z>69&&y>1617&&y<1686){
    const h=(y-1668)*1.12;
    const arc=Math.hypot(x-65+.45*h,h)+.16*(z-106)+1.9*Math.sin(x*.22+.13*y);
    const weight=clamp((x-13)/27)*clamp((94-x)/17)*clamp((z-69)/27)*
     clamp((1678-y)/24)*clamp((y-1617)/15)*clamp((arc-13)/15);
    const tint=27+126*noise(.089*x,.82*arc,.064*z)**2+59*noise(.15*arc,.043*y,.04*z);
    for(let i=0;i<3;i++)swatch[i]=mix(swatch[i],tint*[1,.72,.52][i],weight*.56);
   }
   for(let i=0;i<3;i++)pixels[q*4+i]=swatch[i]*gain+.041*pixels[q*4+i];
  }
  let gain=1,wear=0;
  const fabric=surfaces[ids[q]];
  if(fabric){
   if(q>7*w+7&&q<depth.length-7*w-7&&q%w>=7&&q%w<w-7){
    shadow+=3.8*(valley(q,6,range)+valley(q,6*w,range))+
     1.9*(valley(q,4*w+4,range)+valley(q,4*w-4,range));
   }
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
     // Polish wears off at the toe, heel and bend of the vamp. Break
     // up the high spots with longer scratches across the grain.
     const bend=noise(x*.057,y*.051,z*.063);
     const toe=Math.min(1,Math.max(0,(z-90)/51));
     const heel=Math.min(1,Math.max(0,(-z-45)/49));
     const flex=Math.sin(.42*z+.18*y+2.8*bend+.085*x);
     const fold=Math.exp(-(((z-69)/43)**2+((y-61)/27)**2));
     const scored=noise(.034*x,.26*y+.39*bend+.08*x,.06*z);
     const edge=Math.max(0,1-22*Math.abs(scored-.5));
     const rub=(toe+heel)*(.32+.68*bend);
     wear=.19*wear+(11+rub*54)*Math.max(0,grain+.55*coarse-.59)+edge*(5+30*rub);
     gain+=.19*(bend-.5)+.09*fold*flex-.16*Math.max(0,Math.min(1,(y-68)/39));
    }else{
     // Worn grain follows connected dye breaks several cm long. Warp
     // the paths with the same low-frequency folds across all panels.
     const bend=noise(x*.044,z*.048,y*.07);
     const curl=noise(y*.064,x*.056,z*.066);
     const u=.048*x+.46*curl+.108*creases;
     const v=.043*y+.46*bend+.051*grain;
     const along=.048*z+.38*coarse+.082*cracks;
     const vein=Math.abs(noise(u,v*.76,along)-.5);
     const cross=Math.abs(noise(.84*u+7.5,v*1.31,along*.85-.28*v)-.5);
     const line=Math.max(0,1-28*Math.min(vein,cross));
     const shoulder=Math.max(0,Math.min(1,(y-1270)/149));
     const sleeve=meshes[ids[q]].name?.endsWith(' sleeve');
     const elbow=sleeve?Math.exp(-(((y-1120)/87)**2)):0;
     const abrasion=.48+.52*shoulder+.21*elbow+(turned?.29:0);
     const strand=Math.max(0,.65*grain+.68*coarse+.43*cracks-.39);
     wear=abrasion*(.11*wear+line*strand*79);
     gain+=.14*(bend-.5)+.036+.103*shoulder+(sleeve?.113:0);
    }
    gain+=.01*(grain-.5);
   }else if(fabric===4){
    const sole=kind==='sole';
    gain=(sole?1.08:.82)+.22*(grain-.5)+.19*(coarse-.5);
    if(sole){
     const dust=noise(x*.083,y*.14,z*.082);
     wear=Math.max(0,grain*.65+coarse*.7+dust*.61-.71)*47;
    }
   }else{
    const twill=fabric===3;
    const weave=Math.sin((x+z)*3.8)*Math.sin(y*4.1);
    gain=.87+.17*coarse+.2*(grain-.5)+.042*weave;
    if(twill){
     const nap=noise((x+z)*.26,y*.41,(x-z)*.33);
     const rub=noise(x*.083,.19*y,z*.12);
     // The legs in the standing sheets retain a little diffuse light
     // in the folds. Reserve the brightest abrasion for the knees.
     const knee=Math.exp(-(((y-483)/82)**2));
     const drag=noise(.106*x,.021*y+.13*nap,.103*z);
     gain+=.19*(nap-.5)+.16*(rub-.5)+.10*(grain-.5)+.105*(drag-.5);
     gain*=.84;
     wear=(49+25*knee)*Math.max(0,.56*nap+.65*grain+.41*rub+.35*coarse-1.26);
    }
   }
  }
  const shade=1-Math.min(.44,(meshes[ids[q]].layer==='hair'?.021:.068)*shadow);
  const fill=fabric===3?8:0;
  for(let i=0;i<3;i++)pixels[q*4+i]=shade*(gain*pixels[q*4+i]+fill+wear*(1-.23*i));
 }
}
