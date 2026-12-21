// The seated coat has to clear the jaw and the neck through the
// entire reach. Work on the local copy of the neutral study in mm.
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
export function dressCoat(model){
 for(const part of model){
  const {name,layer,vertices}=part;
  if(layer==='shirt')knit(part);
  if(name.endsWith('pauldron lining'))cushion(part);
  if(name.endsWith('shoulder yoke')){
   for(const p of vertices){
    const [x,y,z]=p,side=Math.sign(x);
    p[0]=side*(116+(Math.abs(x)-111)*1.12);
    p[1]+=ease((y-1390)/76)*(-6+9*ease((-z-12)/35));
    p[2]=(z+19)*.92-19;
   }
  }
  if(layer==='jacket'&&/collar|rolled facing|lapel/.test(name)){
   for(const p of vertices){
    const [x,y,z]=p;
    const side=ease((Math.abs(x)-22)/42)*ease((y-1412)/64);
    p[0]-=Math.sign(x)*side*11;
    p[2]+=side*16;
   }
  }
  if(name.endsWith('saddle return')){
   for(let i=0;i<vertices.length;i++){
    const v=Math.floor(i/5)/32;
    vertices[i][1]-=25*(i%5)/4*Math.sin(Math.PI*v);
   }
  }
  if(layer==='band'&&/chest |back |saddle |over shoulder/.test(name)){
   for(const p of vertices){
    const [x,y,z]=p,upper=ease((y-1320)/80);
    p[0]+=Math.sign(x)*upper*11;
    // Lay the front run over the padded shoulder. Preserve
    // continuity across the saddle as z passes through zero.
    const high=ease((y-1400)/45);
    p[2]+=upper*Math.tanh(z/22)*(7+14*high);
    p[1]+=upper*ease((y-1360)/102)*14;
   }
  }
 }
 for(const side of ['Right','Left']){
  const arch=model.find(m=>m.name===side+' over shoulder webbing');
  model.push(shoulderSupport(arch,side==='Right'?1:-1));
  model.push(shoulderRoll(side==='Right'?1:-1));
  const outer=model.find(m=>m.name===side+' thermal collar');
  const inner=model.find(m=>m.name===side+' thermal facing');
  // Bridge the two folded edges. Each row runs in the opposite
  // direction on the facing. Reuse the original packed positions.
  for(const row of [0,15]){
   const offset=outer.vertices.length;
   outer.vertices.push(...inner.vertices.slice((15-row)*49,(16-row)*49));
   for(let i=0;i<48;i++){
    const a=row*49+i,b=offset+i;
    const strip=[[a,b,b+1],[a,b+1,a+1]];
    if((side==='Right')!==(row===15))for(const f of strip)f.reverse();
    outer.triangles.push(...strip);
   }
  }
 }
}

// Join the torso and the raised edge with a shallow V. Surface
// parameters follow the original pattern, including the facing's
// reversed rows. Trace the piping on the same V as the panels.
function thermal(side,u,v,inset=0){
 const a=Math.PI*u,f=Math.cos(a),s=Math.sin(a);
 const high=1518-15*f-54*Math.max(f,0)**5;
 const low=1397-14*f;
 return [side*(59+23*v-inset)*s,high+(low-high)*v,-5+(71+2*v-inset)*f];
}
function knit(part){
 const {name,vertices}=part,side=name.startsWith('Right')?1:-1;
 const inside=name.endsWith('thermal facing');
 if(inside)for(const f of part.triangles)[f[1],f[2]]=[f[2],f[1]];
 if(inside||name.endsWith('thermal collar')){
  for(let i=0;i<vertices.length;i++){
   const t=Math.floor(i/49)/15;
   vertices[i]=thermal(side,i%49/48,inside?1-t:t,inside?3.1:0);
  }
  return;
 }
 const rib=name.match(/knit rib (\d+)$/),rim=name.endsWith('thermal binding');
 // Reflecting the trim on the opposite half also reverses its winding.
 if(side<0)for(const f of part.triangles)[f[1],f[2]]=[f[2],f[1]];
 for(let i=0;i<vertices.length;i++){
  const t=Math.floor(i/7),s=i%7/7*2*Math.PI;
  const u=rib?(Number(rib[1])+.5)/42:t/64;
  const v=rib?.048*t:rim?0:.075;
  const radius=rib?.56:rim?3.85:1.1;
  const q=thermal(side,u,v,rim?1.5:-.48);
  const a=Math.PI*u,angle=rib?a+Math.PI/2:a;
  q[0]+=side*radius*Math.sin(angle)*Math.cos(s);
  q[2]+=radius*Math.cos(angle)*Math.cos(s);
  if(rib){q[0]+=side*radius*Math.sin(a)*Math.sin(s);q[2]+=radius*Math.cos(a)*Math.sin(s)}
  else q[1]+=radius*Math.sin(s);
  vertices[i]=q;
 }
 if(rib){
  // Cap both ends of each knitted cord. The continuous binding and
  // topstitch already meet across the centre front and back.
  for(const start of [0,28]){
   const idx=vertices.length;
   const ring=vertices.slice(start,start+7);
   vertices.push([0,1,2].map(k=>ring.reduce((sum,v)=>sum+v[k],0)/7));
   for(let i=0;i<7;i++){
    const a=start+i,b=start+(i+1)%7;
    const forward=part.triangles.some(f=>f.some((n,j)=>n===a&&f[(j+1)%3]===b));
    part.triangles.push(forward?[b,a,idx]:[a,b,idx]);
   }
  }
 }
}

// The compressible pad continues under the turned lip. Roll the
// perimeter towards the lining before reaching the sleeve.
function cushion(lining){
 const side=lining.name.startsWith('Right')?1:-1;
 lining.vertices=lining.vertices.map(([x,y,z],i)=>{
  const u=i%65/64,v=Math.floor(i/65)/36;
  const d=(side>0?17:39)*Math.sqrt(ease(5*Math.min(u,1-u,1-v)));
  return [x-(x-side*(125+10*v))*d/92,y-(y-1335)*d/142,z-(z+25)*d/107];
 });
}

// The harness is arched over the standing coat. Keep its own saddle
// curve but roll a padded gusset down to the lower, seated shoulder.
function shoulderSupport(arch,side){
 const vertices=[],triangles=[];
 const ring=28,rows=32;
 for(let j=0;j<=rows;j++){
  const a=arch.vertices[13*j],b=arch.vertices[13*j+12];
  const z=j/rows;
  for(let i=0;i<ring;i++){
   const t=i/ring*2*Math.PI,u=Math.cos(t),v=Math.sin(t);
   const top=1-Math.abs(u)**4;
   const edge=1.6*Math.sin(2*Math.PI*5*z);
   vertices.push([
    .5*(a[0]+b[0])+side*(32*u-2),
    .5*(a[1]+b[1])-28+(v>0?23*top**.36:25*v)+edge,
    .5*(a[2]+b[2])-Math.cos(Math.PI*z)*8
   ]);
   if(j){
    const k=j*ring+i,n=j*ring+(i+1)%ring;
    triangles.push([k-ring,n-ring,n],[k-ring,n,k]);
   }
  }
 }
 for(const j of [0,rows]){
  const end=vertices.slice(j*ring,j*ring+ring);
  const id=vertices.length;
  vertices.push([0,1,2].map(k=>end.reduce((s,p)=>s+p[k],0)/ring));
  for(let i=0;i<ring;i++){
   const a=j*ring+i,b=j*ring+(i+1)%ring;
   triangles.push(j?[a,b,id]:[b,a,id]);
  }
 }
 if(side>0)for(const f of triangles)f.reverse();
 return {name:arch.name+' pad',kind:'cloth',layer:'jacket',finish:'twill',vertices,triangles};
}

// A sewn shoulder roll underneath the cut-back plate. The lower edge
// turns in against the sleeve. Sample each hoop exactly once, then
// close the poles with fans so that there is no seam down the arm.
function shoulderRoll(side){
 // The working arm bears against the roll as the elbow comes up.
 const height=side>0?62:93,mid=1447-height;
 const vertices=[],triangles=[],ring=88,rows=48;
 for(let j=1;j<rows;j++){
  const b=Math.PI*j/rows,v=Math.cos(b),r=Math.sin(b);
  for(let i=0;i<ring;i++){
   const a=2*Math.PI*i/ring,u=Math.cos(a),w=Math.sin(a);
   const fold=2*Math.sin(17*b+2*w)-3*Math.cos(6*a)**16;
   const tuck=side>0?1-.28*ease(.58-v):1;
   const loft=r*(1+(fold-4*v)/65);
   vertices.push([
    side*(144+64*u*loft*tuck-6*v),
    mid+height*v-9*u*r,
    -21+71*w*loft*tuck
   ]);
   if(j>1){
    const k=(j-1)*ring+i,n=(j-1)*ring+(i+1)%ring;
    triangles.push([k-ring,n-ring,n],[k-ring,n,k]);
   }
  }
 }
 for(const top of [true,false]){
  const offset=top?0:ring*(rows-2),idx=vertices.length;
  vertices.push([side*(top?138:150),top?1447:mid-height,-21]);
  for(let i=0;i<ring;i++){
   const k=offset+i,n=offset+(i+1)%ring;
   triangles.push(top?[idx,n,k]:[idx,k,n]);
  }
 }
 if(side<0)for(const f of triangles)f.reverse();
 return {name:(side>0?'Right':'Left')+' pauldron roll',kind:'cloth',layer:'band',finish:'twill',vertices,triangles};
}
