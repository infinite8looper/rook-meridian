const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
const joint=(a,b)=>[0,4,8].map(k=>a[k]*b[0]+a[k+1]*b[1]+a[k+2]*b[2]+a[k+3]);

// This take folds the forearms much more tightly against the ribs
// than the motor-pool reach. Let the rolled leather slide down the
// exposed elbow, and redistribute the extra fold over the other arm.
export function cuffs(m,p,frames,hem){
 for(const [side,{e,s,w}] of m.bones.entries()){
  const frame=2+6*side,elbow=joint(frames[frame],e),shoulder=joint(frames[frame],s);
  const wrist=joint(frames[frame+2],w);
  const ray=shoulder.map((v,k)=>v-elbow[k]),length=Math.hypot(...ray);
  const n=ray.map(x=>x/length);
  for(const j of hem){
   if((m.xyz[j-1]>0)!==!!side)continue;
   const h=m.xyz[j],x=p[j-1]-elbow[0],y=p[j]-elbow[1],z=p[j+1]-elbow[2];
   if(side){
    const t=ease((1.196-h)/.106);
    const slide=t*(.184+.095*ease((.025-y)/.044));
    p[j-1]+=(wrist[0]-elbow[0])*slide+.013*t*ease((x+.016)/.044);
    p[j+1]+=(wrist[2]-elbow[2])*slide+.007*t;
    p[j]-=.014*t*ease((y+.057)/.041);
   }else{
    const u=x*n[0]+y*n[1]+z*n[2];
    const radial=[x-u*n[0],y-u*n[1],z-u*n[2]],r=Math.hypot(...radial);
    if(r<.035)continue;
    const t=ease((u-.025)/.060)*ease((.25-u)/.080)*ease((h-1.095)/.075);
    const f=t*.78*Math.max(0,r-.071)/r;
    for(let k=0;k<3;k++)p[j+k-1]-=f*radial[k];
   }
  }
 }
}

// Tilt the complete guard about its mount. Keep shell, ink, lining
// and rivets together, leaving the twill attached to the shirt.
export function turnGuards(p,groups){
 for(const [i,indices] of groups.entries()){
  const angle=i?.17:-.43,c=Math.cos(angle),s=Math.sin(angle);
  const cy=i?1.287:1.269,cz=i?.344:.405;
  for(const j of indices){
   const y=p[j+1]-cy,z=p[j+2]-cz;
   p[j+1]=cy+c*y-s*z+(i?-.004:.020);
   p[j+2]=cz+s*y+c*z+(i?.010:-.018);
  }
 }
}
