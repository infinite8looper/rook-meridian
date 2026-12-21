// Bind-space corrections for Kade's seated coat. All distances in
// metres. The surface IDs and skeleton stay fixed between poses.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

// Cut the two crowns once in guard space. Lower the inner front
// corner on the braced side while preserving clearance at the back.
// Include the lining, roll and fasteners before mounting the assembly.
export function shapeCrown(plate,working,part){
 for(let k=0;k<plate.length;k+=4){
  const crown=ease((plate[k+2]-1.37)/.10);
  const lip=ease((plate[k+3]+.030)/.069);
  plate[k+2]-=working?.005*crown:.017*crown+.004*lip;
  if(!working)plate[k+3]+=.003*crown;
  else if(part(plate[k]/3)!=='pauldron-twill'){
   // The working shell has a stepped cut above the pocket. Shorten
   // the hem and its trim together, leaving the cushion independent.
   const z=plate[k+3],front=ease((z+.025)/.048);
   const notch=ease((z+.004)/.005)*ease((.027-z)/.004);
   plate[k+2]+=ease((1.42-plate[k+2])/.08)*(.019+.005*notch-.003*front);
  }
 }
}

// Compress the bottom and back of the left shoulder roll against the
// braced arm. Keep the front edge under the lip of the rigid ceramic.
export function seatedRoll(x,y,z){
 if(x>=0){
  // Skive the visible front corner of the working roll. Leave the
  // saddle contact on its inside and the sewn overlap at the back.
  const front=ease((z+.023)/.051)*ease((x-.114)/.043)*ease((1.426-y)/.051);
  return [x-.012*front,y+.008*front,z-.018*front];
 }
 const rear=ease((.009-z)/.059),low=ease((1.407-y)/.084);
 return [x+(-x-.137)*.21*low*rear,
  y+.020*low*(.45+.55*rear),z-(z+.021)*.24*low*rear];
}

// Use the coat's high-frequency weave for the uncharted cloth and
// webbing. Keep the colours of the original leather and hardware.
function weave({uv,e},i,u,v,strength){
 uv[2*i]=u/2048;uv[2*i+1]=v/2048;e[i]=-strength;
}

export function fitYoke(m,part){
 const receivers=[];
 const {xyz,mesh,albedo,press,first,weight}=m,layers=[xyz,press.rest,press.end];
 for(let i=0;i<m.meta.vertices;i++){
  const j=3*i,x=xyz[j],y=xyz[j+1],z=xyz[j+2],a=Math.abs(x);
  if(y<1.15)continue;
  const label=part(i),ramp=ease((y-1.19)/.14);
  if(x>0&&y>1.20&&(label==='sleeve'||label==='pauldron-twill'||label==='jacket'))receivers.push(j);
  if(label==='pauldron'&&x>0){
   // Leave the abrasion under the glaze visible at grazing angles.
   albedo[j]=.7*albedo[j]+.24;
   albedo[j+1]=.7*albedo[j+1]+.204;
   albedo[j+2]=.7*albedo[j+2]+.168;
   mesh.e[i]*=.78;
   continue;
  }
  if(label==='pauldron-twill'){
   weave(mesh,i,596+1300*x+750*z,1470+(1.38-y)*1630+850*z,.86);
   continue;
  }
  if(label==='equipment'){
   // The load-bearing strap and its rigid adjusters attach to the
   // rib cage. None of the metal is blended across the arm joints.
   first[i]=m.second[i]=65;weight[i]=0;
   weave(mesh,i,538+1320*x+600*z,1365+(1.51-y)*1430,.75);
   const fade=albedo[j]>.51?1.21:1.24;
   for(let k=0;k<3;k++)albedo[j+k]*=fade;
   continue;
  }
  if(label!=='jacket'&&label!=='shirt')continue;
  // Lift the zip and both pocket flaps with the chest. Fit the knit
  // independently inside the raised collar, leaving room at the turn
  // of the neck on the right. Press the yoke down under the webbing.
  const knit=label==='shirt',front=ease((z-.018)/.033)*ramp;
  const lift=ease((z-.018)/.052)*ramp*(1-ease((a-.023)/.055))*(1-ease((y-1.40)/.084));
  const throat=ease((y-1.401)/.054)*ease((z+.035)/.061)*ease((.085-a)/.034);
  const lapel=ease((y-1.348)/.063)*ease((.098-a)/.038);
  const stiff=front*ease((a-.032)/.036)*ease((.118-a)/.034);
  const neck=ease((y-1.394)/.091)*ease((.099-a)/.041);
  const back=ease((.051-z)/.07)*neck;
  const tuck=knit?0:ease((a-.058)/.031)*ease((.147-a)/.028)*ease((y-1.427)/.058)*ease((z+.023)/.048);
  for(const p of layers){
   p[j+1]+=.012*lift;
   p[j]-=.014*lift+.06*x*throat;
   p[j+2]-=.002*lift+.005*throat;
   p[j]-=stiff*(x>0?.002:.005);
   p[j+1]+=front*.021*ease((.135-a)/.077);
   p[j+2]+=front*(.006+.0015*Math.sin(145*x+36*y))*(1-lapel);
   p[j]+=back*(.003-.085*x)-.003*stiff;
   p[j+1]-=neck*(knit?front*ease((.069-a)/.04)*.024:.002);
   p[j+2]+=back*.003;
   if(knit)p[j]+=.005*neck*ease(x/.029);
   else{
    p[j]+=neck*front*(.003-.074*x);
    p[j+2]-=.006*stiff*lapel;
    p[j+1]-=.017*tuck;
    p[j+2]-=.007*tuck;
   }
  }
  const metal=albedo[j]>.48&&z>.066&&a<.062;
  const fibre=.06*Math.sin(825*x+711*y)+.12*Math.cos(490*y-362*z+16*x);
  const light=knit?2.10:1+(.27+.12*lapel+fibre)*ramp;
  for(let k=0;k<3;k++)albedo[j+k]*=metal?[1.21,1.11,.79][k]:light;
  if(!knit&&z>0)mesh.e[i]*=1+ramp*.52;
 }
 if(m.guardVertices)m.guardShade=guardShade(m.guardVertices[1],receivers);
}

// The padded roll and woven sleeve sit underneath the rigid shell.
// Shade only the narrow contact region. Measure in the posed mesh
// so the shadow moves with the rim, including in the reverse view.
export function guardShade(shell,cloth){
 const width=.031;
 const bin=(x,y,z)=>x+128*(y+128*z);
 const cells=new Map(),cell=x=>Math.floor(x/width);
 return (p,c)=>{
  cells.clear();
  for(const j of shell){
   const key=bin(cell(p[j]),cell(p[j+1]),cell(p[j+2]));
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(j);
  }
  for(const j of cloth){
   const x=p[j],y=p[j+1],z=p[j+2],a=cell(x),b=cell(y),d=cell(z);
   let gap=width*width;
   for(let i=a-1;i<=a+1;i++)for(let h=b-1;h<=b+1;h++)for(let k=d-1;k<=d+1;k++){
    const list=cells.get(bin(i,h,k));
    if(list)for(const t of list){
     const dx=x-p[t],dy=y-p[t+1],dz=z-p[t+2];
     gap=Math.min(gap,dx*dx+dy*dy+dz*dz);
    }
   }
   const t=1-Math.sqrt(gap)/width;
   const shade=1-.56*t*t*(3-2*t);
   for(let k=0;k<3;k++)c[j+k]*=shade;
  }
 };
}
