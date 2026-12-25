import {grid} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {bell,ramp} from './daughter-knit.mjs';

export const hoodLow=u=>1217+120*Math.abs(u)**2.5+3*Math.sin(5*u);
export const hoodTop=u=>1389-26*u*u+2*Math.cos(6*u);
const hoodWidth=181;
function hoodFit(m){
 const back=depthField({...m,vertices:m.vertices.map(([x,y,z])=>[x,y,-z])});
 const point=(f,v)=>{
  const u=2*f-1,a=Math.abs(u),x=u*hoodWidth;
  const y=hoodLow(u)+(hoodTop(u)-hoodLow(u))*v;
  const d=back(x,y);
  const base=Math.max(83-17*ramp((y-1350)/18),Number.isFinite(d)?d:0);
  const top=hoodTop(u)-y;
  const r=Math.sin(Math.PI*v);
  const ripple=(5*Math.sin(y*.16+x*.024+Math.sin(.05*x))+3*Math.cos(.19*y-.068*x))*bell((top-60)/30);
  const crown=9*bell((top-34)/9)+9*bell((top-66)/13)-2*bell((top-49)/8);
  const sweep=2.7*Math.cos(.108*x+.03*y)+4*Math.cos(.066*x-.031*y);
  const gather=174-48*u*u-10*u**4-32*ramp((v-.66)/.4)+13*r+.66*sweep+.63*ripple-.65*crown;
  const bulge=ramp(v/.23)*ramp((1-a)/.09);
  const z=base+.8+Math.max(0,gather-base)*bulge;
  return [x,y,-z];
 };
 const bag=grid('Stowed hood','hood','hood',112,68,point,true);
 // Turn the bound rim forward into the standing collar.
 const inside=grid('Hood lining','lining','hood',112,18,(f,t)=>{
  const [x,h,z]=point(f,1),a=Math.abs(2*f-1);
  const across=1-ramp((a-.53)/.32);
  const y=h+t*(11+8*across)+2*Math.sin(Math.PI*t);
  return [x*(1-.042*t*t*a**4),y,z+t*((-107*across-31*(1-across))-z)];
 },true);
 const shift=bag.vertices.length-113;
 bag.vertices.push(...inside.vertices.slice(113));
 bag.triangles.push(...inside.triangles.map(t=>t.map(i=>i+shift)));
 // Carry the upper edge over the shoulders. Sweep the shell in the
 // lateral direction to stop the folded ends just outside the coat.
 const end=bag.vertices.length-113;
 const side=[-1,1].map(s=>depthField({...m,vertices:m.vertices.map(([x,y,z])=>[z,y,x*s])}));
 const fit=([x,y,z])=>{
  const s=x<0?-1:1;
  const hit=side[x<0?0:1](z,y);
  return [s*Math.max(Math.abs(x),hit+1.1),y,z];
 };
 const corner=grid('Inner rim','lining','hood',112,26,(f,t)=>{
  const [x,h,z]=inside.vertices[113*18+Math.round(112*f)];
  const a=Math.abs(x),b=ramp((a-70)/105);
  const dz=8+86*b;
  return fit([x*(1-.035*t*b),h+t*(1403-50*b-h)+5*Math.sin(Math.PI*t),z+t*dz]);
 },true);
 bag.vertices.push(...corner.vertices.slice(113));
 bag.triangles.push(...corner.triangles.map(t=>t.map(i=>i+end)));
 for(const s of [-1,1]){
  const seam=Array.from({length:113},(_,i)=>113*i+(s===1?112:0));
  let line=seam;
  for(let j=1;j<=15;j++){
   const w=j/15,next=[];
   for(const [i,k] of seam.entries()){
    const t=i/112,[x,h,z]=bag.vertices[k];
    const u=ramp((t-.06)/.95);
    const p=fit([x-s*w*6,h+w*(1341+1*t-h),z+w*(76*u-42-z)]);
    next.push(bag.vertices.push(p)-1);
    if(!i)continue;
    const faces=[[line[i-1],next[i-1],next[i]],[line[i-1],next[i],line[i]]];
    for(const tri of faces)bag.triangles.push(s===-1?tri:tri.reverse());
   }
   line=next;
  }
 }
 const near=bag.vertices.map(()=>[]);
 for(const [a,b,c] of bag.triangles){near[a].push(b,c);near[b].push(a,c);near[c].push(a,b)}
 // Ease the rolled corners without drawing the lower seam through
 // the shoulders. Preserve the measured lower line of the hood.
 for(let pass=0;pass<14;pass++){
  const before=bag.vertices;
  bag.vertices=before.map((p,i)=>{
   const t=.52*ramp((p[1]-1320)/26)*ramp((Math.abs(p[0])-85)/65);
   if(!t)return p;
   const q=p.map((x,j)=>x+t*(near[i].reduce((v,k)=>v+before[k][j],0)/near[i].length-x));
   return fit(q);
  });
 }
 return [bag];
}
export const slotAxis=y=>136+.21*(1050-y);
function pocket(s,front){
 const slot=(u,v)=>{
  const y=915+147*v+31*u*(1-v)-18*u*v;
  const x=s*(slotAxis(y)-33+37*u);
  const edge=Math.min(1,v*18,(1-v)*18);
  const height=(.53+9.3*Math.sin(Math.PI*u)**.63)*edge;
  return [x,y,front(x,y)+.84+height];
 };
 return grid('Slash welt '+s,'welt','pocket',15,54,slot,s<0);
}
function lapel(s,front){
 const locate=(u,v)=>{
  const x=81+71*u-4*v;
  const y=1285+29*v+37*Math.sin(u*1.56)+13*v*(1-u);
  const ridge=9*Math.sin(.97*Math.PI*v)*Math.sin(.95*Math.PI*u);
  return [s*x,y,front(s*x,y)+1+ridge];
 };
 return grid('Folded collar '+s,'lapel','lapel',38,18,locate,s<0);
}
function stud(name,radius,locate,reverse){
 // Raised outer ring with a dished centre and return to the fabric.
 const rows=[[.99,.32],[1,1.4],[.81,2.2],[.59,2.16],[.44,.75],[.12,.72]];
 const n=22,vertices=[],triangles=[],tau=2*Math.PI;
 for(const [r,d] of rows)for(let i=0;i<n;i++){
  const k=vertices.length,a=tau*i/n;
  vertices.push(locate(radius*r*Math.cos(a),radius*r*Math.sin(a),d));
  if(k<n)continue;
  const j=i===n-1?k+1-n:k+1;
  triangles.push([k-n,j-n,j],[k-n,j,k]);
 }
 const centre=vertices.push(locate(0,0,.71))-1;
 for(let i=0;i<n;i++)triangles.push([centre-n+i,centre-n+(i+1)%n,centre]);
 if(reverse)for(const t of triangles)t.reverse();
 return {kind:'stud',layer:'hardware',name,vertices,triangles};
}
export const snaps=[843,965,1081,1157,1246];
// The hanging pull on the image-right side is visible below the
// hem. A through opening exposes the blue silhouette behind it.
function zip(){
 const n=24;
 const tab=grid('Pull ring','zip','hardware',n,8,(t,v)=>{
  const a=t*2*Math.PI,r=v*.51+.49;
  const x=Math.sin(a)*5*r,y=Math.cos(a)*18*(.65+.35*v);
  return [-34+x+.12*y,813.5+y,201.5-.09*y+1.4*Math.sin(Math.PI*v)];
 });
 // Weld the first and last radial columns.
 const ids=[],points=[];
 for(const [i,p] of tab.vertices.entries())ids.push(i%(n+1)===n?ids[i-n]:points.push(p)-1);
 tab.vertices=points;
 tab.triangles=tab.triangles.map(t=>t.map(i=>ids[i]));
 const slider=grid('Zip slider','zip','hardware',12,14,(u,v)=>{
  const x=-38+10*u,y=832+11*v;
  return [x,y,200-4*v+1.7*Math.sin(Math.PI*u)];
 });
 const stop=grid('Slider base','zip','hardware',12,15,(u,v)=>{
  const x=-38+10*u;
  return [x,832-3*v,200-6*v];
 });
 const top=slider.vertices.length-13;
 slider.vertices.push(...stop.vertices.slice(13));
 const map=i=>i<13?i:top+i;
 slider.triangles.push(...stop.triangles.map(t=>t.map(map).reverse()));
 return [tab,slider];
}
export function coatDetails(m,frontGap){
 const front=depthField(m);
 const parts=[...hoodFit(m),...zip()];
 for(const s of [1,-1]){
  const welt=pocket(s,front),welts=depthField(welt);
  const flap=lapel(s,front),flaps=depthField(flap);
  parts.push(welt,flap);
  const left=s===1?'Right':'Left';
  const on=(x,y,f=front)=>{
   const slope=(f(x+2,y)-f(x-2,y))*.25;
   const scale=1/Math.hypot(1,slope);
   return (a,b,z)=>{
    const dx=s*a*scale;
    return [x+dx,y+b,f(x+dx,y+b)+z/scale];
   };
  };
  for(const [j,y] of snaps.entries()){
   const x=frontGap(y,s)+(s>0?[19,20,18,16,7]:[16,17,16,13,7])[j];
   parts.push(stud(left+' snap '+(j+1),j===4?5:6.7,on(s*x,y),s<0));
  }
  const y=981;
  parts.push(stud(left+' welt snap',7.7,on(s*(slotAxis(y)-8),y,welts),s<0));
  parts.push(stud(left+' collar snap',6.6,on(s*128,1339,flaps),s<0));
 }
 for(const m of parts){const bad=m.vertices.find(p=>!p.every(Number.isFinite));if(bad)throw Error(m.name+' lost contact at '+bad)}
 return parts;
}
