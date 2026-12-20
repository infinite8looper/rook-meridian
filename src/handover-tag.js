'use strict';
// Hearth handover. Millimetres in the plate frame [along edge, height, towards apex].
// The factory emits the same metre-space triangle lists for Canvas and WebGL.
function buildHandoverTag({mesh},{swing=0}={}){
 if(!Number.isFinite(swing)||Math.abs(swing)>.18)throw RangeError('Handover loop swing exceeds its bench stop');
 const m=mesh(),shadow=mesh(),tau=Math.PI*2,k=Math.sqrt(3)/2;
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const scale=(p,t)=>p.map(v=>v*t),mix=(a,b,t)=>add(a,scale(sub(b,a),t));
 const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const unit=p=>scale(p,1/Math.hypot(...p));
 // Mount the two projected grip centres on the face and its right rail.
 const local=([u,h,v])=>[(-20-v)/1000,(h-1.5)/1000,(u-4.4)/1000];
 const rail=(a,h,b)=>[k*a+.5*b,h,.5*a-k*b];
 // Reproject the painted face and its enamel, and rectify the long front wall separately.
 const ink=([u,,v])=>[(853.4167+1.267045*u+.460349*v)/1672,(774.0833+.232955*u-.630930*v)/941];
 const edge=([u,h])=>{
  const x=418+4.64*u,y=332.2+.161*x-2.76*h;
  return [(733+x/4)/1672,(706+y/4)/941];
 };
 const colors=new Map(),web=new Map();
 function rgb(hex){
  if(Array.isArray(hex))return hex;
  if(!colors.has(hex))colors.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
  return colors.get(hex);
 }
 const tint=(c,t)=>rgb(c).map(v=>Math.min(1,v*t));
 m.surfaceAtlas='art/hearth-handover.webp';m.uv=[];m.layers={};m.closedSolids=true;
 function layer(id,draw){
  const start=m.e.length;
  draw();
  m.layers[id]={start,count:m.e.length-start};
 }
 // Generate normals in the prop frame first. The generic ship-scale
 // primitive cutoff would discard a number of the sub-mm chamfers.
 function tri(a,b,c,color,out,uv=false,target=m){
  let n=cross(sub(b,a),sub(c,a));
  if(dot(n,out)<0){[b,c]=[c,b];n=scale(n,-1)}
  if(dot(n,n)<1e-14)throw Error('Empty handover facet');
  n=unit(n);const normal=[-n[2],n[1],n[0]],tone=rgb(color);
  for(const p of [a,b,c]){
   target.p.push(...local(p));target.n.push(...normal);target.c.push(...tone);target.e.push(0);
   if(target.uv)target.uv.push(...(uv?uv(p):web.get(p)||[-1,0]));
  }
 }
 // A moving, upward-only contact tint. Leave the opening and the centre
 // of the tape clear so the static worktop remains visible through them.
 function shade(rings,tones){
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i];
   for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length;
    tri(a[j],a[k],b[k],tones[i-1],up,false,shadow);
    tri(a[j],b[k],b[j],tones[i-1],up,false,shadow);
   }
  }
 }
 function quad(a,b,c,d,col,out,uv=false){
  tri(a,b,c,col,out,uv);tri(a,c,d,col,out,uv);
 }
 const up=[0,1,0],down=[0,-1,0],bronze='#9b754e',nickel='#c8b699',dark='#473125';
 function band(A,B,color,out,uv=false){
  for(let i=0;i<A.length;i++){
   const j=(i+1)%A.length;
   quad(A[i],A[j],B[j],B[i],typeof color==='function'?color(i):color,out(i,j),uv&&uv(i,j));
  }
 }
 function cap(ring,tone,axis){
  for(let i=2;i<ring.length;i++)tri(ring[0],ring[i-1],ring[i],tone,axis);
 }
 // A convex extrusion, optionally mitred. Each section carries its
 // own outward direction, including the inside bends of the shackle.
 function stack(loops,shades,start,end){
  const axis=sub(loops.at(-1)[0],loops[0][0]);
  cap(loops[0],start,scale(axis,-1));cap(loops.at(-1),end,axis);
  for(let i=1;i<loops.length;i++){
   const A=loops[i-1],B=loops[i],mid=scale(A.reduce(add),1/A.length);
   band(A,B,shades[i-1],(u,v)=>sub(mix(A[u],A[v],.5),mid));
  }
 }
 function lathe(origin,x,y,z,profile,steps,colors,angle=0){
  const loops=profile.map(([h,r])=>Array.from({length:steps},(_,i)=>{
   const a=angle+tau*i/steps;
   return add(origin,add(scale(z,h),add(scale(x,r*Math.cos(a)),scale(y,r*Math.sin(a)))));
  }));
  stack(loops,colors,colors[0],colors.at(-1));
 }
 const X=[1,0,0],Z=[0,0,1];
 function block(origin,x,y,z,w,h,d,c,bevel=.12){
  const rings=[[-d/2,w/2,h/2],[d/2-bevel,w/2,h/2],[d/2,w/2-bevel,h/2-bevel]].map(([t,u,v])=>
   [[-u,-v],[u,-v],[u,v],[-u,v]].map(([a,b])=>add(origin,add(scale(z,t),add(scale(x,a),scale(y,b))))));
  stack(rings,[tint(c,.73),tint(c,1.37)],c,c);
 }
 // One continuous, rounded triangular frame, with a second, offset
 // triangle cut through it. Rail coordinate b is measured along the
 // right edge, so the relief under the ring stays aligned on both walls.
 const face=10.3,outer=132*Math.sqrt(3)/6;
 function perimeter(inner,d,h){
  const r=inner?3.2+d:4.4-d;
  const cx=inner?1.6:0,cz=inner?35.7:0,l=inner?10.3:outer-4.4;
  const loop=[],pt=(x,z,raise=0)=>loop.push([x,h+raise,z]);
  for(let corner=0;corner<3;corner++){
   const theta=tau*(corner-1)/3;
   const ox=cx+2*l*Math.sin(theta),oz=cz+2*l*Math.cos(theta);
   for(let i=0;i<=5;i++){
    const t=theta+(i/5-.5)*tau/3;
    pt(ox+r*Math.sin(t),oz+r*Math.cos(t));
   }
   if(corner===1){
    const a=k*cx+.5*cz+l+r;
    for(const b of [-31,-27,-16.8,-13.8]){
     const [x,,z]=rail(a,0,b);
     const pad=b===-27||b===-16.8?1:0;
     pt(x,z,h<2?7.37*pad:0);
    }
   }
  }
  return loop;
 }
 layer('plate',()=>{
  const ring=(inside,levels)=>levels.map(([d,h])=>perimeter(inside,d,h));
  const outside=ring(false,[[1.04,.64],[0,.92],[0,8.96],[.46,9.74],[1.42,10.52],[2.35,10.52],[2.94,face]]);
  const inside=ring(true,[[.83,.64],[0,.92],[0,8.96],[.74,10.05],[1.41,face]]);
  for(const [rows,sign,tones] of [[outside,1,['#665546','#746050','#a58b70','#e6d1ab','#cbb798','#8b765f']],
    [inside,-1,['#655649','#493729','#897057','#dfc69e']]]){
   for(let i=1;i<rows.length;i++){
    const A=rows[i-1];
    band(A,rows[i],j=>tint(tones[i-1],1+.108*Math.cos(1.47*j+i)),(a,b)=>
     i>=4?up:scale([A[a][2]-A[b][2],0,A[b][0]-A[a][0]],sign),j=>i===2&&sign===1&&j===A.length-1?edge:null);
   }
  }
  const outline=(inner,d)=>perimeter(inner,d,face).map(([u,,v])=>[u,.1,v]);
  shade([outline(false,-4.1),outline(false,-2.6),outline(false,-1.26),outline(false,0),
    outline(true,0),outline(true,-1.4),outline(true,-2.9)],
   ['#282329','#201b20','#181417','#121012','#181417','#252025']);
  band(outside[0],inside[0],'#716255',()=>down);
  band(outside.at(-1),inside.at(-1),i=>tint('#c5ac90',.97+.09*Math.cos(2.42*i)),()=>up,()=>ink);
 });
 layer('paint',()=>{
  // Two well-worn orange enamel stripes and their roll over the lip.
  for(const dx of [0,14.35]){
   const base=-11.45+dx;
   const corners=[[base,-35.1],[base+9.5,-35.1],[base+18.8,7.23],[base+9.52,4.1]];
   const rings=[face-.085,face+.095].map(y=>corners.map(([x,z])=>[x,y,z]));
   const [A,B]=rings;
   cap(A,'#93431f',down);
   band(A,B,'#99451f',(i,j)=>[A[j][2]-A[i][2],0,A[i][0]-A[j][0]]);
   quad(...B,'#c36728',up,ink);
   // Faint flecks remain where each stripe wore over the edge.
   for(const [x,y,w,h] of [[1.4,7.9,2.14,1.16],[4.16,8.62,2.45,1.04],[7.67,6.81,2.86,3.21]])
    block([base+x,y,-outer+.07],X,up,Z,w,h,.53,'#8d522a',.12);
  }
 });
 layer('sockets',()=>{
  for(const [x,z,r] of [[-47.4,-29.86,4.72],[-40.56,-17.45,3.21],[46.7,-27.15,4.82]]){
   const centre=[x,face,z];
   lathe(centre,X,Z,up,[[-.42,r+.58],[.23,r+.58],[.59,r],[.68,r*.79]],14,['#63452d',nickel,'#775536']);
   lathe(centre,X,Z,up,[[.55,r*.83],[.88,r*.78],[1.21,r*.59]],12,['#201b19','#302322']);
   lathe(centre,X,Z,up,[[1.18,r*.47],[1.36,r*.42],[1.44,r*.28]],6,['#986b43','#171210'],.33);
  }
 });
 // Hardware under the tag retains the electrical function without
 // obscuring the artwork. Recessed within the shallow bearing feet.
 layer('contacts',()=>{
  for(const [x,z] of [[-47.4,-29.86],[46.7,-27.15],[0,65.6]])
   lathe([x,0,z],X,Z,up,[[0,2.9],[.21,3.34],[.85,3.34]],10,[dark,'#665341']);
  block([0,.644,-19],X,Z,down,39,11,.59,'#211f1e',.11);
  for(let i=0;i<6;i++)block([-14.8+i*5.92,.357,-19],X,Z,down,3.6,8.2,.58,'#b18a51',.31);
 });
 // A swept closed section with shared endpoints. Flat and oval profiles
 // both work. Outward directions come from the path rather than the tag.
 function sweep(path,profile,tone,weave=false){
  const sections=path.map(({p,x,y},i)=>profile.map(([u,v])=>add(p,add(scale(x,u),scale(y,v)))));
  if(weave)sections.forEach((section,i)=>{
   // Fold a clean interior pick of the original tape along each repeat.
   const x=1124+98*Math.abs(i%12-6)/6;
   section.forEach((p,j)=>{
    const y=335+.108*(x-1124)-2.28*profile[j][1];
    web.set(p,[(733+x/4)/1672,(706+y/4)/941]);
   });
  });
  sections.forEach((A,i)=>{
   const j=(i+1)%sections.length;
   band(A,sections[j],k=>tone(i,k),(u,v)=>add(scale(path[i].x,profile[v][1]-profile[u][1]),scale(path[i].y,profile[u][0]-profile[v][0])));
  });
 }
 const circle=(r,n)=>Array.from({length:n},(_,i)=>[r*Math.cos(tau*i/n),r*Math.sin(tau*i/n)]);
 const ringR=15.7,wire=2.08,pivot=rail(42.3,ringR+wire,-21.9);
 layer('hinge',()=>{
  const axis=rail(0,0,1),path=Array.from({length:44},(_,i)=>{
   const t=i*tau/44,radial=rail(Math.cos(t),Math.sin(t),0);
   return {p:add(pivot,scale(radial,ringR)),x:radial,y:axis};
  });
  sweep(path,circle(wire,10),(i,k)=>tint(k===0||k===9?nickel:bronze,.91+.081*Math.sin(18.89*i+2.34*k)));
  const centre=add(pivot,scale(up,ringR));
  lathe(centre,up,axis,rail(1,0,0),[[-2.34,2.15],[-2.05,2.47],[2.05,2.47],[2.34,2.15]],10,['#9b754e','#705337',nickel]);
 });
 // The horizontal swivel eye passes through the opening of the vertical ring.
 const axle=rail(69.65,11.7,-15.8);
 const angle=.566+swing;
 const axis=rail(Math.cos(angle),0,Math.sin(angle)),toward=rail(-Math.sin(angle),0,Math.cos(angle));
 const clasp=add(add(axle,scale(axis,6)),scale(down,1.26));
 const place=(x,h,z)=>add(clasp,add(scale(axis,x),add(scale(up,h),scale(toward,z))));
 layer('swivel',()=>{
  const path=[];
  for(let corner=0;corner<4;corner++)for(let i=0;i<5;i++){
   const a=(corner+i/4)*tau/4,d=rail(Math.cos(a),0,Math.sin(a));
   const p=rail(corner===0||corner===3?66.26:52,11.7,corner<2?-13.1:-29.2);
   path.push({p:add(p,scale(d,3.39)),x:d,y:up});
  }
  sweep(path,circle(1.73,8),(i,k)=>tint('#946a41',k===1?1.47:i%5===1?1.08:.92));
  lathe(axle,X,Z,up,[[-8.3,2.31],[-7.2,3.01],[7.2,3.01],[8.26,2.56]],10,['#b39465',dark,bronze]);
 });
 layer('clasp',()=>{
  block(clasp,axis,up,toward,21.4,18.4,18.7,'#594434',1.25);
  for(const z of [-1,1]){
   const side=scale(toward,z);
   block(place(.14,.16,z*9.28),axis,up,side,19,16.6,1.84,'#937655',.62);
   block(place(.33,.17,z*10.14),axis,up,side,14.93,12.57,.8,'#635442',.27);
   lathe(place(2,0,z*10.41),axis,up,side,[[-.26,2.54],[.58,2.44],[.94,1.73]],10,['#302822','#b49365']);
   block(place(2,0,z*11.36),axis,up,side,2.49,.52,.16,'#33271d',.04);
  }
  block(place(.76,9.22,-.71),axis,toward,up,10.17,12.6,2.37,'#29282a',.95);
  for(const x of [-2.42,-.33,1.76,3.85])
   block(place(x,10.36,-.71),axis,toward,up,.82,9.94,.43,'#62544c',.16);
  lathe(axle,X,Z,up,[[7.25,2.83],[8.48,2.83],[9.24,1.86]],10,['#68513a','#b28454']);
 });
 // Narrow woven tape doubles back through the clamp. A raised selvage
 // and staggered pick highlights carry the weave at close range.
 layer('loop',()=>{
  const path=[];
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const push=(u,v,a)=>{
   const t=ease((u-8)/38),twist=.33*Math.sin((u-8)/21)*(1-t);
   const p=place(u,-3.91*t,v-2.55*ease((u-8)/35)+1.11*ease((u-38)/23)),radial=add(scale(axis,Math.cos(a)),scale(toward,Math.sin(a)));
   const pick=path.length%2?-.115:.115;
   const x=add(scale(radial,Math.cos(twist)),scale(up,Math.sin(twist)));
   const y=add(scale(up,Math.cos(twist)),scale(radial,-Math.sin(twist)));
   path.push({p:add(p,scale(x,pick)),x,y});
  };
  const run=(j,side)=>{
   const u=8+67*j/28;
   push(u,side*(4.5+8.34*ease((u-8)/38)),side*tau/4);
  };
  for(let j=0;j<28;j++)run(j,-1);
  for(let j=0;j<=18;j++){
   const a=-tau/4+j*tau/36;
   push(75+15.4*Math.cos(a),12.84*Math.sin(a),a);
  }
  for(let j=27;j>=0;j--)run(j,1);
  for(let j=1;j<10;j++){
   const a=tau/4+j*tau/20;
   push(8+4*Math.cos(a),4.5*Math.sin(a),a);
  }
  const silhouette=path.filter((_,i)=>i%2===0).map(({p,x})=>[p[0],p[2],x[0],x[2]]);
  const tape=d=>silhouette.map(([u,v,a,b])=>[u+a*d,.1,v+b*d]);
  shade([tape(-3.44),tape(-2.41),tape(1.94),tape(3.61),tape(5.5)],
   ['#211b20','#151213','#1d181b','#262227']);
  const clamp=(r)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,y])=>place(-5+(15+r)*x,.14-10.44,(10+r)*y));
  shade([clamp(4),clamp(2),clamp(0)],['#252025','#1a1618']);
  const [a,b,c,d]=clamp(0);
  tri(a,b,c,'#121012',up,false,shadow);
  tri(a,c,d,'#121012',up,false,shadow);
  const profile=[[-1.46,-4.85],[-1.08,-6.53],[1.23,-6.53],[1.8,-5.19],[1.57,4.99],[1.89,5.85],[1.21,6.49],[-1.17,6.49],[-1.51,5.38]];
  sweep(path,profile,(i,j)=>tint(['#382019','#391c14','#543023','#522d20','#613120','#a45f3f','#704334','#4d2c1f','#301d1a'][j],i%2?.89:1.05),true);
 });
 m.shadow=shadow;
 m.anchors={plate:local([0,face,0]),ring:local(pivot),swivel:local(axle),clasp:local(clasp),aperture:local([1.6,face,35.7])};
 return m;
}
