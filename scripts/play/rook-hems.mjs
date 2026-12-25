// Fold a continuous band around each ankle in the neutral study.
// The first rows of hearthTrousers are two matched 64-panel rings.
// Re-use the same vertices along both sides of the seam.
function ease(a,b,t){t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t;
const profile=[[-14,5],[-12,1],[-6,0],[0,1],[.7,2],[1,4],[1,15],[.5,16],[1,18],[-1,19],[-1.7,22],[.3,25],[1,29],[2,34],[3,39],[4,45],[3,51],[2,57],[0,63],[0,69],[0,75]];
export function hems(draws){
 for(const d of draws.filter(d=>d.key.includes('arrival boot ')))boots(d);
 const d=draws.find(d=>d.key.includes('trouser seat'));
 const m=d.obj.m,p=m.p.slice(),n=m.n.slice(),panelUV=m.panelUV.slice();
 const count=m.e.findIndex(v=>v!==-1)/12;
 const slices=64;
 if(count%slices||count<profile.length*slices)throw Error('Invalid trouser grid');
 for(const side of [-1,1]){
  const start=side>0?count:0;
  const pattern=side>0?[0,2,3,0,3,1]:[0,3,2,0,1,3];
  const rows=profile.map(([offset,h],r)=>Array.from({length:slices},(_,i)=>{
   const j=(start+r*slices+i)*18;
   const a=2*Math.PI*(i/slices-.5),c=Math.cos(a),s=Math.sin(a);
   const lower=ease(12,5,r);
   const t=2.2*Math.cos(a*3+side)+1.6*Math.sin(5*a+.8)+1.1*Math.sin(7*a+.32*r);
   const dr=offset+t*(.55+.45*ease(7,14,r))+2*Math.cos(3*a+.65*r)*ease(10,14,r);
   const x=side*(139+(.04*s*73)+(51+dr)*c);
   const y=100+h+4*s+1.4*c+3*Math.cos(3*a-.92*side);
   const z=-44+(71+dr)*s;
   // Carry the existing asymmetry of the leg into the folded edge.
   const edge=(start+i)*18;
   const v=[x*.001,y*.001-d.pos[1],z*.001].map((q,k)=>{
    const delta=k===1?0:p[edge+k]-(k===0?side*(139+.04*s*73+51*c):-44+71*s)*.001;
    return mix(p[j+k],q+.85*delta,lower);
   });
   return {v,n:[0,0,0]};
  }));
  const patches=[];
  for(let r=0;r<rows.length-1;r++)for(let i=0;i<slices;i++){
   const next=(i+1)%slices;
   const quad=[rows[r][i],rows[r][next],rows[r+1][i],rows[r+1][next]];
   for(let f=0;f<6;f+=3){
    const j=(start+r*slices+i)*18+3*f;
    const tri=pattern.slice(f,f+3).map(k=>quad[k]);
    const [a,b,c]=tri.map(t=>t.v);
    for(let k=0;k<3;k++){
     const u=(k+1)%3,v=(k+2)%3;
     const q=(b[u]-a[u])*(c[v]-a[v])-(b[v]-a[v])*(c[u]-a[u]);
     for(const t of tri)t.n[k]+=q;
    }
    patches.push({tri,j,r});
   }
  }
  for(const {tri,j,r} of patches)for(let k=0;k<3;k++){
   const t=tri[k],len=Math.hypot(...t.n),at=j+3*k;
   if(len<1e-14)throw Error('Collapsed hem');
   p.set(t.v,at);
   if(r<19)n.set(t.n.map(v=>v/len),at);
   if(r<3||r===7||r===9)panelUV[at+2]=.53;
  }
 }
 d.obj.m={...m,p,n,panelUV,openCloth:true};
}
// The last is cut on the fitted toe, instep and heel. Bind the eyelets
// and laces to those same triangles, including between the section rings.
const add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]);
const sub=(a,b)=>add(a,b,-1);
function unit(v){const l=Math.hypot(...v);if(!(l>1e-12))throw Error('Degenerate boot detail');return v.map(x=>x/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function boots(d){
 const m=d.obj.m,side=Math.sign(d.pos[0]);
 const end=13*42*6+2*40*3;
 if(m.e.length!==4668)throw Error('Unexpected boot topology');
 const p=Array.from(m.p.slice(0,3*end)),n=Array.from(m.n.slice(0,3*end)),e=m.e.slice(0,end);
 const c=m.c.slice(0,3*end),uv=Array.from({length:2*end},(_,i)=>m.uv[i]??-1);
 const panelUV=new Array(p.length).fill(0);
 // Taper the ankle into the inside of the turned hem. The bottom
 // tread stays on the original floor and the curved toe stays free.
 for(let i=0;i<p.length;i+=3){
  const xyz=d.pos.map((v,k)=>1000*(v+p[i]*d.basis[0][k]+p[i+1]*d.basis[1][k]+p[i+2]*d.basis[2][k]));
  const [x,y,z]=xyz;
  const alpha=ease(70,102,y);
  const u=side*x-138,b=z+44;
  const r=Math.hypot(u/47,b/67);
  const delta=(Math.min(1,1/Math.max(.001,r))-1)*alpha;
  xyz[1]+=ease(15,3,y)*ease(-16,10,z)*ease(68,29,z)*6;
  xyz[0]=x+side*u*delta;
  xyz[2]=z+b*delta;
  for(let j=0;j<3;j++)p[i+j]=d.basis[j].reduce((s,c,k)=>s+c*(xyz[k]*.001-d.pos[k]),0);
 }
 function leather(v,amount){
  const [x,y,z]=v.map(x=>1000*x);
  return [(374+27*Math.sin(z*.033+side*x*.015))/1086,(1320+11*Math.sin(y*.047+z*.014))/1448,amount];
 }
 for(let i=0;i<3*end;i+=3){
  if(i>=5*42*18&&i<13*42*18){
   const tint=leather(p.slice(i,i+3),.71);
   for(let j=0;j<3;j++)panelUV[i+j]=tint[j];
  }
 }
 finishBoot(d,{p,n,c,e,uv,panelUV});
}

// Fit accessories to the finished surface. Rebuild them after a sole
// change so the laces and eyelets follow the new leather.
export function finishBoot(d,{p,n,c,e,uv,panelUV},detailed=false){
 const m=d.obj.m,side=Math.sign(d.pos[0]);
 function point(k,r){
  const at=(r*42+(42+k)%42)*18;
  return p.slice(at,at+3);
 }
 function sample(u,v,h){
  const k=Math.floor(u),r=Math.floor(v),x=u-k,y=v-r;
  const a=point(k,r),b=point(k+1,r),f=point(k,r+1),g=point(k+1,r+1);
  const du=x>=y?sub(b,a):sub(g,f),dv=x>=y?sub(g,b):sub(f,a);
  const up=unit(cross(du,dv)).map(q=>q*side);
  const at=add(add(a,du,x),dv,y);
  return {p:add(at,up,h*.001),n:up};
 }
 function emit(a,b,c0,color){
  for(const v of [a,b,c0]){
   p.push(...v.p);n.push(...v.n);e.push(0);uv.push(-1,-1);
   c.push(...color);panelUV.push(0,0,0);
  }
 }
 function quad(a,b,f,g,color){
  emit(a,b,f,color);emit(a,f,g,color);
 }
 function cord(line,radius,color,steps=8){
  let prev;
  for(let i=0;i<line.length;i++){
   const v=line[i],tangent=unit(sub(line[Math.min(i+1,line.length-1)].p,line[Math.max(0,i-1)].p));
   const a=unit(cross(v.n,tangent)),b=cross(tangent,a);
   const ring=Array.from({length:steps},(_,j)=>{
    const theta=2*Math.PI*j/steps;
    const n=a.map((x,k)=>x*Math.cos(theta)+b[k]*Math.sin(theta));
    return {p:add(v.p,n,radius*.001),n};
   });
   if(prev)for(let k=0;k<steps;k++){
    const j=(k+1)%steps;
    quad(prev[k],prev[j],ring[j],ring[k],color);
   }
   prev=ring;
  }
 }
 const brass=[.53,.40,.285],thread=[.39,.32,.245],lace=[.24,.19,.15];
 const rows=detailed?[7.96,8.3,8.68,9.06,9.46,9.86,10.23]:[7.64,8.02,8.46,8.91,9.36,9.78,10.13];
 for(const s of [-1,1]){
  const path=(a,b,steps,fn)=>Array.from({length:steps+1},(_,i)=>fn(mix(a,b,i/steps),i/steps));
  if(detailed){
   // Rolled tongue edges, two rows of contrast thread on the toe
   // overlay, piping round the heel and segmented rubber edging.
   const dark=[.18,.122,.10],wax=[.54,.42,.32];
   cord(path(7.31,11.05,50,r=>sample(s*1.99,r,.58)),1.1,dark);
   cord(path(7.18,11.1,50,r=>sample(s*3.98,r,.46)),.78,dark);
   cord(path(0,5.8,36,u=>sample(u*s,6.78+.025*u,.52)),.74,dark);
   for(let j=0;j<16;j++){
    cord(path(j/2.78,(j+.66)/2.78,3,u=>sample(u*s,6.69+.025*u,.60)),.44,wax,5);
    cord(path(j*.224,j*.224+.14,3,u=>sample(s*2.13,7.38+u,.72)),.4,wax,5);
   }
   cord(path(5.3,11.3,42,r=>sample(s*19.8,r,.52)),.8,dark);
   cord(path(0,21,100,u=>sample(s*u,2.8,.26)),.55,[.16,.125,.095]);
   for(let j=0;j<32;j++){
    const col=21*(j+.5)/32;
    cord(path(.18,1.52,5,r=>sample(s*(col+.05*r),r,.24)),.67,[.09,.076,.069],5);
   }
  }
  // Twin rows over the quarter and a reinforced heel counter.
  // Each strip starts and ends on the leather as it turns under the hem.
  for(const inlay of [0,.19]){
   cord(path(0,1,26,t=>sample((4.2+6.6*t+inlay)*s,7.63-1.9*Math.sin(1.2*t),.32)),.51,thread);
   cord(path(0,1,30,t=>sample((13.25+1.75*t+inlay)*s,5.1+5.4*t,.35)),.49,thread);
  }
  cord(path(0,1,32,t=>sample((10.8+10.2*t)*s,5.91+.43*Math.sin(Math.PI*t),.3)),.6,lace);
  // Welt and recessed stitches follow the curved outsole.
  cord(path(0,21,84,t=>sample(t*s,4.36,.3)),.84,lace);
  for(let j=0;j<42;j++)cord(path(.07,.38,3,t=>sample((j*.5+t)*s,4.82,.27)),.42,thread,5);
  cord(path(7.55,10.4,44,r=>sample(3.72*s,r,.5)),.76,thread);
  for(const [i,v] of rows.entries()){
   const u=s*2.67;
   const eye=sample(u,v,1);
   if(detailed)cord(path(0,2*Math.PI,14,t=>sample(u+.24*Math.cos(t),v+.105*Math.sin(t),.53)),1.42,[.115,.089,.069],6);
   const axis=unit(sub(sample(u+.1,v,1).p,sample(u-.1,v,1).p)),across=unit(cross(axis,eye.n));
   cord(path(0,2*Math.PI,14,t=>({p:add(add(eye.p,axis,.003*Math.cos(t)),across,.003*Math.sin(t)),n:eye.n})),.83,brass);
   if(i===0)cord(path(0,1,12,t=>sample(u*(1-t),v,.9)),1.55,lace);
   if(i===rows.length-1)continue;
   cord(path(0,1,22,t=>{
    const bow=Math.sin(t*Math.PI);
    return sample(mix(u,-u,t),mix(v,rows[i+1],t),.9+bow*(s>0?3.9:1.1));
   }),1.5,lace);
  }
 }
 d.obj.m={...m,p:Float64Array.from(p),n:Float64Array.from(n),c,e,uv,panelUV:Float32Array.from(panelUV),swatch:'rear',openCloth:true};
}
