import {grid} from './tailor-coat.mjs';
import {crossings} from './cast-crossings.mjs';
import {strand} from './cast-strands.mjs';
import {pigmentAt} from './cast-islands.mjs';

const tau=Math.PI*2;
const blend=(a,b,t)=>a+(b-a)*t;
function arc(row,t){
 const k=Math.min(row.length-2,Math.floor(t)),w=t-k;
 const a=row[k-1]??row[k],b=row[k],c=row[k+1],d=row[k+2]??c;
 return b+.5*w*(c-a+w*(2*a-5*b+4*c-d+w*(3*b-3*c+d-a)));
}
export function rolledEdge(){
 // Drape an extra return over the existing silk. Each station is 15°
 // around the throat, from the front overlap to centre back.
 const bottom=[1397,1408,1445,1460,1476,1492,1497,1497,1497,1497,1497,1497,1497];
 const crown=[1420,1455,1492,1505,1514,1524,1531,1536,1539,1540,1540,1541,1542];
 const radius=[102,110,109,106,101,98,96,95,95,93,90,87,86];
 const inner=[78,81,78,74,71,68,66,62,60,58,58,57,57];
 const band=grid('Rolled silk return','silk','coat',216,40,(u,v)=>{
  const a=(u-.5)*tau,t=Math.abs(a)*12/Math.PI,c=Math.cos(a),s=Math.sin(a);
  const low=arc(bottom,t),top=arc(crown,t)+6.1*s+1.2*Math.sin(5*a);
  const r=arc(radius,t),small=arc(inner,t);
  const buckle=1.12*Math.sin(8*a+3*v)+.8*Math.sin(17*a-7*v);
  const k=v*8;
  const taper=Math.max(0,Math.min(1,t/5)),d=taper*7;

  const radial=arc([r-1,r+1.5,r+1-d*.38,r+.7-d*.72,r-d,blend(r-d,small,.34),blend(r-d,small,.73),small,small+.6],k);
  const h=arc([0,.16,.38,.56,.8,.96,1,.91,.72],k);
  const y=blend(low,top,h)+v*Math.sin(9*a+5*v);
  const l=radial+buckle+1.12*Math.sin(21*v+1.5*s+Math.sin(6*a));
  return [s*l,y,c*l];
 });
 const turned=grid('Inner silk facing','silk','coat',216,12,(u,v)=>{
  const [x,y,z]=band.vertices[Math.round(u*216)];
  const a=(u-.5)*tau,t=Math.abs(a)*12/Math.PI;
  const gap=arc([6,4,3,4,2,2,2,2,2,2,2,2,2],t);
  const inset=v*gap,dy=v*(t<2?2:1)-1.4*Math.sin(v*Math.PI);
  return [x-Math.sin(a)*inset,y+dy,z-Math.cos(a)*inset];
 });
 const collar=grid('Raised collar binding','facing','coat',160,28,(u,v)=>{
  const a=1.1+(tau-2.2)*u,s=Math.sin(a),c=Math.cos(a),t=Math.acos(c)*12/Math.PI;
  const k=Math.max(0,t-4),b=v*7;
  const low=arc([1465,1479,1492,1490,1487,1485,1485,1486,1487],k);
  const high=arc([1475,1491,1505,1507,1512,1515,1517,1519,1520],k);
  const rad=arc([113,109,107,108,108,105,101,99,98],k);
  const r=rad+arc([-3,1,2,1,0,-1,-3,-5],b)+.42*Math.cos(9*a+v);
  const h=arc([.08,0,.12,.31,.56,.85,1,.87],b);
  return [s*r,blend(low,high,h),c*r];
 });
 // Join the turned edge to the same row. Shared seam vertices are
 // one set of points for the crossing test and exported OBJ.
 const offset=band.vertices.length-217;
 band.vertices.push(...turned.vertices.slice(217));
 for(const tri of turned.triangles)band.triangles.push(tri.map(i=>i<217?i:i+offset));
 // Shadow strip inside the open collar, closing the space between
 // the raised binding and the lower turn above the shoulder.
 for(let i=0;i<160;i++){
  const j=28*161+i;
  collar.triangles.push([j,j+1,i+1],[j,i+1,i]);
 }
 // Fold the ends under the binding, beside the existing lapels.
 for(const edge of [0,160]){
  const index=collar.vertices.length;
  const ring=Array.from({length:29},(_,i)=>edge+i*161);
  const avg=[0,1,2].map(k=>ring.reduce((a,i)=>a+collar.vertices[i][k],0)/ring.length);
  collar.vertices.push(avg);
  for(const [i,v] of ring.entries())collar.triangles.push(edge?[index,v,ring[(i+1)%29]]:[index,ring[(i+1)%29],v]);
 }
 const parts=[band,collar];
 for(const side of [-1,1]){
  const leaf=grid('Raised shirt point','linen','coat',28,24,(u,v)=>{
   const x=side*(4+u*18+v*4);
   const y=1442+u*25+v*(20+4*u);
   const z=76.8+1.8*Math.sin(u*Math.PI)+1.2*Math.cos(5*v)-u*3;
   return [x,y,z];
  },side<0);
  parts.push(leaf);
 }
 for(const m of parts.slice()){
  parts.push({...m,name:m.name+' lining',kind:'lining',triangles:m.triangles.map(([a,b,c])=>[b,a,c])});
 }
 return parts.map(m=>({...m,addition:'08',control:'trim',parent:'coat'}));
}

export function wrapCheck(model){
 const vertices=[],triangles=[],owner=[];
 const scarf=model.filter(m=>m.addition&&m.layer==='coat');
 const yMin=Math.min(...scarf.flatMap(m=>m.vertices.map(p=>p[1])));
 const yMax=Math.max(...scarf.flatMap(m=>m.vertices.map(p=>p[1])));
 for(const m of [model[0],...model.filter(m=>m.layer==='coat'&&!m.name.endsWith(' lining'))]){
  const offset=vertices.length;
  for(const p of m.vertices){vertices.push(p);owner.push(m)}
  for(const t of m.triangles){
   if(t.every(i=>m.vertices[i][1]<yMin)||t.every(i=>m.vertices[i][1]>yMax))continue;
   triangles.push(t.map(i=>offset+i));
  }
 }
 const target=t=>!!owner[t.t[0]].addition;
 const cuts={skin:0,cloth:0,self:0},involved={};
 const {count}=crossings({vertices,triangles},()=>true,(a,b)=>target(a)||target(b),(a,b,p)=>{
  const m=owner[(target(a)?b:a).t[0]];
  cuts[m.addition?'self':m===model[0]?'skin':'cloth']++;
  (involved[m.name]??=[]).push(p.map(Math.round));
 });
 return {cuts,count,yMm:[+yMin.toFixed(2),+yMax.toFixed(2)],involved};
}

// Follow the painted sweep from behind the helix into the shaded curls.
export function vanWisps(){
 const fibres=[];
 for(const side of [-1,1])for(let lock=0;lock<4;lock++)for(let n=0;n<46;n++){
  const jitter=Math.sin(n*72.14+lock*11+side),phase=6.284*n/46;
  const points=Array.from({length:22},(_,i)=>{
   const t=i/21,sway=Math.sin(t*8+phase*.26+lock);
   const twist=phase+t*3.3;
   const X=arc([79,85,83,77,74,67,59],6*t)-7*lock;
   const Y=arc([1611,1594,1578,1565,1554,1551,1560],6*t)+lock*3;
   const Z=arc([-7,-13,-25,-26,-33,-49,-54],6*t)-lock*10;
   return [side*(X+4*Math.sin(twist)+3*sway+2*jitter),Y+4*Math.cos(twist)+2*jitter,Z+6*Math.cos(phase+t)+3*sway];
  });
  const m=strand('Loose nape curl','hair',points,.29+.09*jitter,.87+.39*Math.sin(phase)+.22*jitter);
  fibres.push({...m,control:'hair',addition:'08'});
 }
 return fibres;
}

export function clothDetail(meshes,pixels,ids,xyz,depth,w,h,maps){
 const rgb=[];
 const mirror=t=>1-2*Math.abs(t-Math.floor(t)-.5);
 for(let i=0;i<w*h;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=4*i;
  if(m.layer!=='coat')continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  const k=m.kind;
  if(k==='lining'&&m.name==='Raised collar binding lining'){
   for(let c=0;c<3;c++)pixels[j+c]*=2.1;
  }
  if(k==='silk'){
   const a=Math.atan2(x,z);
   const delta=y-1535+112*((1+Math.cos(a))*.5)**5.5;
   const s=mirror(2.5*a/Math.PI+.003*delta+.015*Math.sin(5*a+.12*y));
   const t=mirror(.027*delta+.11*Math.cos(a*3));
   const u=201+124*s;
   const v=324+.82*(u-201)+.0015*(u-262)**2+26*t;
   pigmentAt(maps.silk,u,v,rgb);
   const shade=.48+.55*Math.min(1.24,pixels[j]/78);
   for(let c=0;c<3;c++)pixels[j+c]=(.22*pixels[j+c]+.93*rgb[c])*shade;
  }else if(k==='canvas'||k==='thread'||k==='facing'||k==='pocket'||k==='linen'){
   let light=k==='thread'?1.26:k==='linen'?1.32:1.056;
   if(m.name==='Raised collar binding'){
    const a=Math.atan2(x,z);
    const seam=y-(1519+24*(Math.cos(a)+1)*-1);
    light*=1.02-.36*Math.exp(-((seam+12)**2)/3.4)+.32*Math.exp(-((seam+10)**2)/1.7)*Math.sin(a*148);
   }
   if(k==='linen'){
    const rim=Math.exp(-(((y-1456-.84*Math.abs(x))/4)**2));
    light*=1.25-.45*rim;
    if(m.name==='Raised shirt point')light*=1.14;
    pixels[j]+=8;
   }
   if(k==='canvas'){
    const u=.036*y+.024*z+Math.sin(.024*x+.004*y);
    const fold=Math.sin(u+Math.sin(u*1.5-.08*x+.056*z));
    const l=Math.abs(x)>206?1:Math.min(.76,Math.max(0,(125-z)/220));
    light*=1+.135*l*fold;
   }
   const lift=(pixels[j]-115)*.036;
   for(let c=0;c<3;c++)pixels[j+c]=Math.max(0,pixels[j+c]*light+lift);
  }
 }
}
