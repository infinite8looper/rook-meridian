'use strict';

// The western trench at field GA 4716. X runs right, Y up and Z along the cut
// toward the hoist. Metres throughout, with the walkway surface at zero.
const goldenAtlas='art/golden-trench-materials.webp';
const goldenRock=0,goldenBasalt=1,goldenGrate=2,goldenCase=3;
function goldenFold(t){return Math.abs(((t%2)+2)%2-1)}
// Project the material from the face normal. A block that fits its tile uses
// one unbroken piece of the print. Longer walls mirror it at each edge.
function goldenSkin(m,start,tile,size,shift=0){
 m.uv??=[];
 const axes=[],lo=[[1/0,1/0],[1/0,1/0],[1/0,1/0]],hi=[[-1/0,-1/0],[-1/0,-1/0],[-1/0,-1/0]];
 const pair=(axis,j)=>axis===0?[m.p[j+2],m.p[j+1]]:axis===1?[m.p[j],m.p[j+2]]:[m.p[j],m.p[j+1]];
 for(let i=start;i<m.p.length;i+=9){
  const nx=Math.abs(m.n[i]),ny=Math.abs(m.n[i+1]),nz=Math.abs(m.n[i+2]);
  const axis=ny>nx&&ny>nz?1:nx>nz?0:2;axes.push(axis);
  for(let k=0;k<3;k++)for(const [t,v] of pair(axis,i+3*k).entries()){
   lo[axis][t]=Math.min(lo[axis][t],v);hi[axis][t]=Math.max(hi[axis][t],v);
  }
 }
 for(let i=start,face=0;i<m.p.length;i+=9,face++)for(let k=0;k<3;k++){
  const j=i+3*k,axis=axes[face];
  const [u,v]=pair(axis,j).map((value,t)=>{
   const from=lo[axis][t],span=hi[axis][t]-from;
   if(span>size*1.02)return goldenFold(value/size+(t?.37:1)*shift);
   return clamp((value-from+(size-span)*((shift*(t?7.3:3.1)+.17)%1))/size,0,1);
  });
  const uv=atlasQuarter(tile,u,1-v);m.uv[j/3*2]=uv[0];m.uv[j/3*2+1]=uv[1];
 }
}
// Lay fractured courses over any wall or roof. at(u,v) gives the bedding
// surface and out(u,v) points into the open cut.
function goldenStrata(kit,m,{at,out,u0,u1,v0,v1,top,rand,size=1,depth=.5,tile=goldenRock,scale=3.4}){
 const {quad}=kit;
 let v=v0;
 while(v<v1){
  const height=size*(.34+.82*rand()*(1+.05*v)),hard=.30*rand();
  let u=u0-rand()*size;
  while(u<u1){
   const width=Math.min(3.1,size*(.62+2.1*rand()*rand()+.55*rand()));
   if(top&&v>top(u+width/2)){u+=width;continue}
   const push=depth*(hard+.66*rand()**1.7),lean=(rand()-.5)*.14,tip=(rand()-.5)*.12;
   const place=(s,t,d)=>{
    const a=u+width*s,b=v+height*t,p=at(a,b),n=out(a,b);
    return p.map((x,k)=>x+n[k]*(push+d+lean*(s-.5)+tip*(t-.5)));
   };
   const us=[.012,.07,.36+.2*rand(),.93,.988],vs=[.015,.10,.52+.2*rand(),.90,.985];
   const grid=us.map((s,i)=>vs.map((t,j)=>place(s,t,(i%4===0||j%4===0?-.07-.06*rand():(rand()-.5)*.045)*size)));
   const start=m.p.length,middle=place(.5,.5,-1.4),inside=middle;
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)quad(m,grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1],'#76554a',0,inside);
   const rim=[...grid.map(c=>c[0]),...grid[4].slice(1),...grid.slice(0,4).reverse().map(c=>c[4]),...grid[0].slice(1,4).reverse()];
   const back=[...us.map(s=>[s,0]),...vs.slice(1).map(t=>[1,t]),...us.slice(0,4).reverse().map(s=>[s,1]),...vs.slice(1,4).reverse().map(t=>[0,t])].map(([s,t])=>place(s,t,-.62-push));
   for(let i=0;i<rim.length;i++){const k=(i+1)%rim.length;quad(m,rim[i],rim[k],back[k],back[i],'#5c4139',0,inside)}
   goldenSkin(m,start,tile,scale,rand());
   u+=width;
  }
  v+=height;
 }
}
// A stencilled transit case with rolled corners, two latches and a carry bar.
function goldenFieldCase(kit,m,at,size,yaw=0,tile=goldenCase){
 const {box}=kit,[w,h,d]=size,c=Math.cos(yaw),s=Math.sin(yaw);
 const spot=(x,y,z)=>[at[0]+c*x+s*z,at[1]+y,at[2]-s*x+c*z];
 let start=m.p.length;
 box(m,spot(0,h/2,0),[w,h,d],'#6d6a4d',0,yaw);
 m.uv??=[];
 for(let i=start;i<m.p.length;i+=3){
  const x=m.p[i]-at[0],z=m.p[i+2]-at[2],lx=c*x-s*z,lz=s*x+c*z,y=m.p[i+1]-at[1];
  const nx=Math.abs(c*m.n[i]-s*m.n[i+2]),ny=Math.abs(m.n[i+1]);
  const pair=ny>.7?[lx/w+.5,lz/d+.5]:nx>.7?[lz/d+.5,1-y/h]:[lx/w+.5,1-y/h];
  const uv=atlasQuarter(tile,...pair);m.uv[i/3*2]=uv[0];m.uv[i/3*2+1]=uv[1];
 }
 const iron='#3b3d37',worn='#8d8568',e=.017;
 for(const y of [e,h*.66,h-e])for(const z of [-1,1])box(m,spot(0,y,z*(d/2+.004)),[w+.014,.027,.017],y===h*.66?worn:iron,0,yaw);
 for(const y of [e,h*.66,h-e])for(const x of [-1,1])box(m,spot(x*(w/2+.004),y,0),[.017,.027,d+.014],y===h*.66?worn:iron,0,yaw);
 for(const x of [-1,1])for(const z of [-1,1])box(m,spot(x*(w/2-.02),h/2,z*(d/2-.02)),[.055,h+.012,.055],iron,0,yaw);
 for(const z of [-1,1])for(const x of [-.27,.27]){
  box(m,spot(x*w,h*.66,z*(d/2+.017)),[.07,.105,.022],'#a08f68',0,yaw);
  box(m,spot(x*w,h*.69,z*(d/2+.031)),[.036,.04,.013],iron,0,yaw);
 }
 for(const x of [-1,1])box(m,spot(x*(w/2+.024),h*.47,0),[.03,.028,Math.min(.24,d*.5)],'#584837',0,yaw);
}
// A caged work lamp on three ash legs. The return value is its filament.
function goldenLampStand(kit,m,x,z,height,yaw=0){
 const {tube,box}=kit,ash='#a27d43',iron='#34352f';
 for(let i=0;i<3;i++){
  const a=yaw+i*2.094,foot=[x+.40*Math.sin(a),.012,z+.40*Math.cos(a)],head=[x+.05*Math.sin(a),height-.23,z+.05*Math.cos(a)];
  const mid=foot.map((v,k)=>v+(head[k]-v)*.46);
  for(const s of [-.021,.021])tube(m,[foot[0]+s*Math.cos(a),foot[1],foot[2]-s*Math.sin(a)],[mid[0]+s*Math.cos(a),mid[1],mid[2]-s*Math.sin(a)],.014,.015,ash,8);
  tube(m,mid,head,.017,.017,ash,9);
  tube(m,[mid[0],mid[1]-.045,mid[2]],[mid[0],mid[1]+.035,mid[2]],.034,.034,iron,10);
  tube(m,[foot[0],0,foot[2]],[foot[0],.07,foot[2]],.008,.023,iron,8);
 }
 tube(m,[x,height-.27,z],[x,height-.18,z],.075,.062,iron,14);
 tube(m,[x,height-.18,z],[x,height-.13,z],.092,.10,iron,18);
 tube(m,[x,height-.125,z],[x,height+.07,z],.061,.058,'#ffd79a',18,.95);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,dx=.094*Math.sin(a),dz=.094*Math.cos(a);
  tube(m,[x+dx,height-.13,z+dz],[x+dx,height+.085,z+dz],.0065,.0065,iron,6);
 }
 for(const y of [height-.02,height+.03])for(let i=0;i<16;i++){
  const p=t=>[x+.095*Math.sin(t*Math.PI/8),y,z+.095*Math.cos(t*Math.PI/8)];tube(m,p(i),p(i+1),.005,.005,iron,5);
 }
 tube(m,[x,height+.075,z],[x,height+.125,z],.108,.068,iron,18);
 tube(m,[x,height+.125,z],[x,height+.175,z],.02,.014,iron,8);
 return [x,height-.02,z];
}
const goldenTrenchLamps={near:[2.02,1.36,1.92],bench:[1.92,1.76,9.72]};
const goldenBench=[.62,0,8.75];
const goldenPanelWall={x:3.30,z0:3.5,z1:9.75,y0:.32,y1:3.18};
// Third sign on the lintel. A second hand cut the missing stroke at half the
// depth, which is the correction Senet reads in the dialogue.
const goldenWallArcs=[4.55,6.35,8.2].flatMap((cz,i)=>[2.62,2.02,1.42,.83].flatMap((cy,j)=>{
 if(i===2&&j===3)return [];
 const tilt=Math.PI-.42-.1*Math.sin(i*2+j);
 return [[cz+.09*Math.sin(3*i+j),cy,.31-.018*i,Math.cos(tilt),Math.sin(tilt)]];
}));
function goldenWallSign(z,y){
 let near=1;
 for(const [cz,cy,r,c,s] of goldenWallArcs){
  const dz=z-cz,dy=y-cy,reach=r+near;
  // An arc farther off than the nearest one so far cannot change the answer.
  if(dz*dz+dy*dy>reach*reach)continue;
  const a=c*dz+s*dy,b=-s*dz+c*dy;
  const inner=Math.hypot(a,b+r*.52)-r*1.02,outer=Math.hypot(a,b)-r;
  near=Math.min(near,Math.max(outer,-inner));
 }
 return near;
}
function goldenWallCut(z,y){
 let depth=smoothStep(clamp(-goldenWallSign(z,y)/.034,0,1));
 // Upright rules divide the columns of signs.
 for(const cz of [3.72,5.45,7.27,9.12])depth=Math.max(depth,.42*smoothStep(clamp((.022-Math.abs(z-cz-.012*Math.sin(5*y)))/.017,0,1)));
 return depth;
}
// Dress a wall face in squared stones. Each stone uses its own piece of the
// print, projected straight at the face, so no cut or chamfer smears it.
function goldenAshlar(m,start,{long,high,size=2.5,stagger=.5}){
 for(let i=start;i<m.p.length;i+=9){
  const z=(m.p[i+2]+m.p[i+5]+m.p[i+8])/3,y=(m.p[i+1]+m.p[i+4]+m.p[i+7])/3;
  const row=Math.floor(y/high),shift=(row&1)*stagger*long,column=Math.floor((z+shift)/long);
  const pick=n=>{const v=Math.sin(column*12.9898+row*78.233+n*37.719)*43758.5453;return v-Math.floor(v)};
  const z0=column*long-shift,y0=row*high,room=[size-long,size-high],turn=pick(3)<.5;
  for(let k=0;k<3;k++){
   let u=(m.p[i+3*k+2]-z0+room[0]*pick(1))/size,v=(m.p[i+3*k+1]-y0+room[1]*pick(2))/size;
   if(turn)u=1-u;
   const uv=atlasQuarter(goldenBasalt,clamp(u,.004,.996),clamp(1-v,.004,.996));
   m.uv[(i/3+k)*2]=uv[0];m.uv[(i/3+k)*2+1]=uv[1];
  }
 }
}
function buildGoldenTrench(kit){
 const {mesh,box,tube,quad,cap,join,grow}=kit,rand=grow(47161);
 const steel='#494b49',iron='#30332f';
 // Floor and its shadow map stay separate from the walls, so moving boots
 // update one small texture and never rebuild the rock.
 const floor=mesh();floor.surfaceAtlas=goldenAtlas;floor.uv=[];
 for(let i=0;i<5;i++)for(let j=0;j<15;j++){
  const x0=-4.15+i*1.18,z0=-3.2+j*1.18,x1=x0+1.18,z1=z0+1.18,flip=rand()<.5;
  // Four prints to a panel give a 55 mm diamond, small enough for a boot.
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){
   const X=k=>x0+(a+k)*.59,Z=k=>z0+(b+k)*.59,first=floor.p.length;
   quad(floor,[X(0),0,Z(0)],[X(0),0,Z(1)],[X(1),0,Z(1)],[X(1),0,Z(0)],'#514b46',0,[x0,-1,z0]);
   for(let k=first;k<floor.p.length;k+=3){
    let u=(floor.p[k]-X(0))/.59,v=(floor.p[k+2]-Z(0))/.59;if(flip!==(a===1))u=1-u;if(b)v=1-v;
    const uv=atlasQuarter(goldenGrate,u,v);floor.uv[k/3*2]=uv[0];floor.uv[k/3*2+1]=uv[1];
   }
  }
  for(const [a,b] of [[[x0-.014,.001,(z0+z1)/2],[.026,.006,1.18]],[[(x0+x1)/2,.001,z0-.014],[1.18,.006,.026]]])box(floor,a,b,'#625a50');
 }
 const m=mesh();m.surfaceAtlas=goldenAtlas;m.uv=[];
 const kerb=1.77;
 box(m,[kerb,-.13,5.4],[.09,.262,17.4],steel);
 // Left wall, the far narrows and the rough stone on either side of the panel.
 const reach=z=>3.6+.72*Math.max(0,z);
 goldenStrata(kit,m,{at:(z,y)=>[-4.1+.062*z+.30*Math.sin(z*.41)-.035*y,y,z],out:()=>[1,0,0],u0:-2,u1:37,v0:-.5,v1:22,top:reach,rand,size:1.18,depth:.72});
 goldenStrata(kit,m,{at:(z,y)=>[3.95-.075*(z-10)+.26*Math.sin(z*.52+1)-.012*y,y,z],out:()=>[-1,0,0],u0:10.9,u1:37,v0:-.8,v1:22,top:reach,rand,size:1.22,depth:.68});
 goldenStrata(kit,m,{at:(z,y)=>[3.85-.09*(y-4),y,z],out:()=>[-1,0,0],u0:-.4,u1:11.6,v0:4.12,v1:12,top:z=>4.6+.8*Math.max(0,z),rand,size:.95,depth:.62});
 goldenStrata(kit,m,{at:(z,y)=>[3.42+.10*Math.sin(3*y),y,z],out:()=>[-1,0,0],u0:-.6,u1:2.62,v0:-.7,v1:4.3,rand,size:.72,depth:.42});
 // Dark ground behind every joint. The sky must never show through a crack.
 for(const [a,b,c,d,from] of [[[-6.4,-1,-4],[-3.2,-1,38],[-3.2,24,38],[-6.4,6,-4],[-20,4,10]],[[4.75,-1,-4],[2.4,-1,38],[2.4,24,38],[5.2,6,-4],[20,4,10]],[[-7,-.95,-4],[-7,-.95,38],[6,-.95,38],[6,-.95,-4],[0,-9,10]]])quad(m,a,b,c,d,'#211815',0,from);
 // Beaten earth beyond the last walkway panel.
 for(let i=0;i<14;i++)for(let j=0;j<17;j++){
  const X=u=>-5+u*.74,Z=v=>14.4+v*1.5,h=(u,v)=>-.05+.07*Math.sin(u*2.3+v)*Math.sin(v*1.7),start=m.p.length;
  const p=(a,b)=>[X(a),h(a,b),Z(b)];
  quad(m,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),'#5e4439',0,[0,-9,20]);goldenSkin(m,start,goldenRock,3.1,.2);
 }
 // The excavated square in front of the panel, stepped in three lifts.
 for(let i=0;i<11;i++)for(let j=0;j<46;j++){
  const X=u=>1.79+u*.17,Z=v=>-1.8+v*.36;
  const h=(u,v)=>-.52+.16*Math.floor(u/4)+.055*Math.sin(v*1.9+u)+.035*Math.sin(v*4.1-u*2);
  const p=(a,b)=>[X(a),h(a,b),Z(b)],start=m.p.length;
  quad(m,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),'#5e4439',0,[2.5,-9,Z(j)]);goldenSkin(m,start,goldenRock,1.9,.55);
 }
 const boulder=(x,y,z,r,tile=goldenRock)=>{
  const start=m.p.length,ring=(h,s)=>Array.from({length:9},(_,i)=>{const a=i*Math.PI*2/9+h;const q=s*r*(.76+.36*rand());return [x+q*1.25*Math.cos(a),y+h*r,z+q*Math.sin(a)]});
  const rows=[ring(-.42,.72),ring(-.05,1.04),ring(.32,.92),ring(.52,.52)];
  for(let i=1;i<4;i++)join(m,rows[i-1],rows[i],'#694d42');cap(m,rows[3],'#694d42',0,[x,y,z]);
  goldenSkin(m,start,tile,1.1,rand());
 };
 for(const [x,y,z,r] of [[2.12,-.16,2.75,.36],[2.62,-.10,3.35,.30],[2.02,-.24,3.85,.25],[2.74,-.12,4.65,.42],[2.16,-.24,5.35,.30],[2.75,-.14,6.35,.33],[2.24,-.22,7.15,.27],[2.9,-.05,7.9,.36],[2.36,-.22,9.1,.33],[2.7,.02,.72,.56],[2.42,-.18,1.35,.36],[-3.42,.12,8.3,.34],[-3.12,.09,9.1,.22],[-3.55,.1,2.05,.26]])boulder(x,y,z,r);
 // Inscribed panel. The cuts are real recesses with a chipped lower lip.
 const wall=goldenPanelWall,nz=236,ny=106,surface=(z,y)=>{
  const cut=goldenWallCut(z,y),edge=Math.min(z-wall.z0,wall.z1-z,y-wall.y0+.1,wall.y1-y);
  const worn=.016*Math.sin(3.1*z+1.7*y)+.011*Math.sin(9.3*z-6*y)+.005*Math.sin(31*z+17*y);
  // Fine joints between the squared stones of the panel.
  const course=y/1.07,row=Math.floor(course),bond=(z+(row&1)*.5*1.83)/1.83;
  const joint=Math.min(Math.abs(course-Math.round(course))*1.07,Math.abs(bond-Math.round(bond))*1.83);
  const slab=.012*Math.max(0,1-joint/.018)+.010*Math.sin(9*Math.floor(bond)+5*row);
  return [wall.x+worn+slab+.074*cut+.04*Math.max(0,.09-edge)*8,cut];
 };
 const rows=Array.from({length:ny+1},(_,j)=>Array.from({length:nz+1},(_,i)=>{
  let z=wall.z0+(wall.z1-wall.z0)*i/nz,y=wall.y0+(wall.y1-wall.y0)*j/ny;
  if(i&&j&&i<nz&&j<ny)[z,y]=settleRelief(z,y,goldenWallSign,[0,-.034],.0268);
  const [x,cut]=surface(z,y);
  return Object.assign([x,y,z],{cut});
 }));
 let start=m.p.length;
 for(let j=0;j<ny;j++)for(let i=0;i<nz;i++)reliefQuad(quad,m,[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]],p=>goldenWallSign(p[2],p[1]),'#4b413b',0,[wall.x+4,rows[j][i][1],rows[j][i][2]]);
 goldenAshlar(m,start,{long:1.83,high:1.07});
 // Smooth the facets of the worn field but keep the cut rims crisp.
 // A deep cut sees less of the sky. Negative emission holds back the light.
 const dress=(height,depth)=>{
  for(let q=start;q<m.p.length;q+=3){
   const y=m.p[q+1],z=m.p[q+2],e=.011,dz=(height(z+e,y)-height(z-e,y))/(2*e),dy=(height(z,y+e)-height(z,y-e))/(2*e),l=Math.hypot(1,dy,dz);
   m.n[q]=-1/l;m.n[q+1]=dy/l;m.n[q+2]=dz/l;m.e[q/3]=-.62*depth(z,y);
  }
 };
 dress((z,y)=>surface(z,y)[0],goldenWallCut);
 // Plinth, pilasters and the projecting lintel with its row of ten signs.
 const block=(x0,x1,y0,y1,z0,z1,parts=6)=>{
  for(let i=0;i<parts;i++){
   const first=m.p.length;
   const long=z1-z0>y1-y0,a=i/parts,b=(i+1)/parts,g=.006;
   const lo=long?[z0+(z1-z0)*a+g,y0]:[z0,y0+(y1-y0)*a+g],hi=long?[z0+(z1-z0)*b-g,y1]:[z1,y0+(y1-y0)*b-g];
   const chip=.018*rand();
   box(m,[(x0+x1)/2+chip,(lo[1]+hi[1])/2,(lo[0]+hi[0])/2],[x1-x0,hi[1]-lo[1],hi[0]-lo[0]],'#5a4a40');
   // Each stone takes one unbroken piece of the print.
   goldenSkin(m,first,goldenBasalt,2.5,rand());
  }
 };
 block(3.0,3.9,-.5,.34,2.7,10.7,5);block(2.93,3.6,.34,.52,2.7,10.6,7);
 for(const z of [3.05,10.2]){
  block(3.0,3.8,.5,2.86,z-.40,z+.40,3);block(2.90,3.7,2.84,3.02,z-.50,z+.50,1);block(2.84,3.7,3.0,3.20,z-.56,z+.56,1);
  block(2.92,3.7,.46,.68,z-.48,z+.48,1);
  for(const s of [-.2,.2])block(2.955,3.1,.70,2.80,z+s-.095,z+s+.095,1);
 }
 // Lintel. Build its carved face as a fitted relief above the panel.
 const lz0=2.35,lz1=10.95,ly0=3.18,ly1=4.08,LN=300,LM=32;
 const signs=(z,y)=>{
  let near=1;
  for(let i=0;i<11;i++){
   const dz=z-3.0-.725*i,dy=y-3.63,reach=.265+near;
   if(dz*dz+dy*dy>reach*reach)continue;
   near=Math.min(near,Math.max(Math.hypot(dz,dy)-.265,.268-Math.hypot(dz+.135,dy)));
  }
  return near;
 };
 const sign=(z,y)=>{
  let depth=smoothStep(clamp(-signs(z,y)/.034,0,1));
  for(let i=0;i<11;i++){
   const dz=z-3.0-.725*i,dy=y-3.63;
   if(i===8){
    // The dropped stroke. Shallow, narrow and a little too straight.
    const t=clamp((dy+.19)/.38,0,1),e=Math.abs(dz-.02+.05*t)+Math.max(0,Math.abs(dy)-.19);
    depth=Math.max(depth,.45*smoothStep(clamp((.021-e)/.018,0,1)));
   }
  }
  return depth;
 };
 const lintel=(z,y)=>2.80+.026*Math.sin(2.7*z)+.012*Math.sin(8*z+5*y)+.080*sign(z,y)+.16*Math.max(0,(.07-Math.min(y-ly0,ly1-y)))+.012*Math.max(0,1-Math.abs((z/2.17)%1-.5)*2.17/.018);
 const beam=Array.from({length:LM+1},(_,j)=>Array.from({length:LN+1},(_,i)=>{let z=lz0+(lz1-lz0)*i/LN,y=ly0+(ly1-ly0)*j/LM;if(i&&j&&i<LN&&j<LM)[z,y]=settleRelief(z,y,signs,[0,-.034],.0284);return [lintel(z,y),y,z]}));
 start=m.p.length;
 for(let j=0;j<LM;j++)for(let i=0;i<LN;i++)reliefQuad(quad,m,[beam[j][i],beam[j][i+1],beam[j+1][i+1],beam[j+1][i]],p=>signs(p[2],p[1]),'#66523f',0,[9,3.6,beam[j][i][2]]);
 goldenAshlar(m,start,{long:2.17,high:1.36,stagger:0,size:2.9});
 dress(lintel,sign);
 block(2.83,4.2,3.14,3.2,lz0,lz1,9);block(2.86,4.4,4.06,4.16,lz0,lz1,8);
 for(const z of [lz0-.01,lz1+.01]){start=m.p.length;box(m,[3.5,3.63,z],[1.36,.92,.05],'#5a4a40');goldenSkin(m,start,goldenBasalt,1.2,.3)}
 // Survey string on brass pegs, a graduated staff and the shovel left there.
 const pegs=[[1.93,1.95],[1.93,3.35],[1.93,4.75],[1.93,6.15],[1.93,7.55],[2.82,7.75],[2.86,5.1],[2.80,3.1]];
 for(const [x,z] of pegs){tube(m,[x,-.45,z],[x,.36,z],.011,.011,'#b48545',8);tube(m,[x,.36,z],[x,.375,z],.017,.015,'#d6b16c',8)}
 const line=(a,b)=>{for(let i=0;i<8;i++){const p=t=>[a[0]+(b[0]-a[0])*t,.325-.10*t*(1-t),a[1]+(b[1]-a[1])*t];tube(m,p(i/8),p((i+1)/8),.0032,.0032,'#d9c79b',5)}};
 for(let i=0;i<4;i++)line(pegs[i],pegs[i+1]);line(pegs[4],pegs[5]);line(pegs[5],pegs[6]);line(pegs[6],pegs[7]);line(pegs[7],pegs[0]);line(pegs[2],pegs[6]);
 {
  const foot=[2.42,.02,3.05],head=[2.94,1.18,3.32];
  tube(m,foot.map((v,k)=>v+(head[k]-v)*.24),head,.017,.018,'#8e6941',12);
  tube(m,[head[0],head[1],head[2]-.085],[head[0],head[1],head[2]+.085],.015,.015,'#7e5938',10);
  for(const s of [-1,1])tube(m,foot.map((v,k)=>v+(head[k]-v)*.88),[head[0],head[1],head[2]+s*.08],.010,.010,'#5c5b55',8);
  const P=(t,w,b)=>{const p=foot.map((v,k)=>v+(head[k]-v)*t);return [p[0]-.02*b,p[1],p[2]+w]};
  for(const [a,b] of [[0,.13],[.13,.27]]){
   const wa=a===0?.07:.115,wb=.115;
   quad(m,P(a,-wa,0),P(b,-wb,0),P(b,0,1.7),P(a,0,1.2),'#86827a');quad(m,P(a,0,1.2),P(b,0,1.7),P(b,wb,0),P(a,wa,0),'#908b80');
  }
 }
 // Crates and the second work lamp. Four at the left lead the eye in.
 for(const [x,z,w,h,d,a] of [[-3.05,3.35,.92,.56,.66,.08],[-3.0,3.4,.70,.36,.5,-.10],[-3.15,5.6,1.02,.60,.72,-.05],[-3.0,1.35,.86,.70,.66,.05],[1.18,6.35,1.02,.56,.62,.04],[.98,11.5,.92,.62,.7,.2],[-2.9,10.9,1.1,.66,.76,.1]]){
  goldenFieldCase(kit,m,[x,z===3.4?.57:0,z],[w,h,d],a);
 }
 goldenLampStand(kit,m,goldenTrenchLamps.near[0],goldenTrenchLamps.near[2],1.38,.5);
 goldenLampStand(kit,m,goldenTrenchLamps.bench[0],goldenTrenchLamps.bench[2],1.78,.2);
 // Catwalk, ladder and hoist beyond the bench. Sam is on the hoist.
 for(const [y,z0,z1] of [[4.3,15,24],[7.6,19,30]]){
  const wallX=z=>-4.1+.062*z+.30*Math.sin(z*.41)-.035*y+.36;
  for(let z=z0;z<z1;z+=1.5){
   const x=wallX(z+.75);
   box(m,[x+.55,y,z+.75],[1.35,.07,1.46],'#51483e');
   for(const h of [.52,1.02])tube(m,[x+1.18,y+h,z],[x+1.18,y+h,z+1.5],.022,.022,'#9a7a43',7);
   tube(m,[x+1.18,y,z],[x+1.18,y+1.04,z],.024,.024,'#9a7a43',7);
   tube(m,[x+1.1,y-.03,z+.1],[x+.05,y-.95,z+.1],.034,.034,iron,7);
   if(Math.round((z-z0)/1.5)%3===1){box(m,[x+1.16,y+1.2,z],[.11,.17,.11],'#ffcc85',.95);tube(m,[x+1.16,y+1.28,z],[x+1.16,y+1.34,z],.09,.05,iron,8)}
  }
 }
 for(const s of [-1,1])tube(m,[-1.55+s*.21,0,16.2],[-1.75+s*.21,4.4,16.4],.026,.026,'#82715a',8);
 for(let i=0;i<14;i++)tube(m,[-1.76-.012*i,.3+i*.3,16.2],[-1.34-.012*i,.3+i*.3,16.2],.014,.014,'#82715a',6);
 for(const x of [-2.1,1.9]){for(const s of [-.16,.16])tube(m,[x+s,0,27],[x+s,8.6,27],.075,.075,'#54504a',8);for(let i=0;i<8;i++)tube(m,[x-.16,.4+i,27],[x+.16,1.4+i,27],.03,.03,'#54504a',6)}
 box(m,[-.1,8.7,27],[5.2,.42,.40],'#a87a38');box(m,[.35,8.35,27],[.62,.34,.52],iron);
 for(const s of [-.1,.1])tube(m,[.35+s,8.2,27],[.35+s,5.0,27],.016,.016,iron,5);
 box(m,[.35,4.55,27],[1.1,.8,.9],'#6d5a3f');for(const s of [-1,1])tube(m,[.35,5.4,27],[.35+s*.5,4.95,27],.02,.02,iron,5);
 return {floor,rock:m,bench:buildGoldenBench(kit),fly:buildGoldenFly(kit),plates:[-1,1].map(side=>buildGoldenPlate(kit,side)),stone:buildGoldenHavenStone(kit)};
}
// The illuminated plate table. Tools stay in the order Senet uses them.
function buildGoldenBench(kit){
 const {mesh,box,tube,quad,grow}=kit,m=mesh(),rand=grow(6417),iron='#3c3f3a',brass='#a98a52';
 m.surfaceAtlas=goldenAtlas;m.uv=[];
 const top=.90;
 for(const x of [-1.02,1.02])for(const s of [-1,1]){
  tube(m,[x,.03,s*.36],[x,top-.05,-s*.26],.025,.027,iron,10);
  box(m,[x,.016,s*.36],[.12,.032,.14],'#2f312d');
 }
 for(const s of [-1,1])tube(m,[-1.02,.36,s*.14],[1.02,.36,s*.14],.014,.014,iron,8);
 goldenFieldCase(kit,m,[0,top-.075,0],[2.46,.075,.98],0);
 // Lamp box, with its diffuser set below a scuffed lip.
 goldenFieldCase(kit,m,[.12,top,.03],[1.36,.115,.60],0);
 box(m,[.12,top+.120,.03],[1.24,.012,.49],'#ffd9a0',.58);
 for(const s of [-1,1]){box(m,[.12,top+.127,.03+s*.26],[1.32,.02,.035],'#6a5c45');box(m,[.12+s*.64,top+.127,.03],[.035,.02,.55],'#6a5c45')}
 // Core tray at the left, with two uneven samples bedded in sand.
 box(m,[-.92,top+.012,-.20],[.52,.024,.42],'#4c4438');
 for(const [p,z] of [[[-.92,top+.05,-.40],[.52,.085,.02]],[[-.92,top+.05,0],[.52,.085,.02]],[[-1.17,top+.05,-.2],[.02,.085,.42]],[[-.67,top+.05,-.2],[.02,.085,.42]]])box(m,p,z,'#5b5140');
 for(const [x,z,r] of [[-1.03,-.23,.12],[-.82,-.17,.095]]){
  const start=m.p.length,ring=(h,s)=>Array.from({length:8},(_,i)=>{const a=i*Math.PI/4+.2;return [x+r*s*(.86+.24*rand())*Math.cos(a),top+.02+h,z+r*.8*s*(.86+.24*rand())*Math.sin(a)]});
  const rows=[ring(0,.9),ring(.05,1.05),ring(.115,.75)];
  for(let i=1;i<3;i++)kit.join(m,rows[i-1],rows[i],'#6d4d3e');kit.cap(m,rows[2],'#7a5847',0,[x,top,z]);goldenSkin(m,start,goldenRock,.5,x);
 }
 // Sable brush, dividers, loupe, canvas roll and an enamel cup.
 tube(m,[-.43,top+.012,-.43],[-.17,top+.012,-.36],.011,.008,'#6e4b31',10);
 tube(m,[-.50,top+.016,-.449],[-.43,top+.012,-.43],.026,.014,brass,12);tube(m,[-.60,top+.018,-.476],[-.50,top+.016,-.449],.031,.026,'#b79770',14);
 for(const s of [-1,1])tube(m,[.18,top+.009,-.41],[.52,top+.007,-.42+s*.035],.006,.003,'#a9a79f',7);
 tube(m,[.18,top+.004,-.41],[.18,top+.018,-.41],.016,.016,brass,14);
 tube(m,[.72,top,-.40],[.72,top+.055,-.40],.044,.044,brass,24);tube(m,[.72,top+.055,-.40],[.72,top+.066,-.40],.047,.047,'#59564c',24);tube(m,[.72,top+.066,-.40],[.72,top+.068,-.40],.036,.036,'#9fb0b0',24);
 tube(m,[.90,top+.045,-.34],[1.16,top+.045,-.30],.045,.045,'#7d6b4b',16);for(const x of [.97,1.09])tube(m,[x-.01,top+.045,-.33+.15*(x-.97)],[x+.01,top+.045,-.33+.15*(x-.97)],.048,.048,'#4b3c2c',16);
 tube(m,[1.05,top,.20],[1.05,top+.085,.20],.036,.041,'#b9b3a1',20);tube(m,[1.05,top+.08,.20],[1.05,top+.086,.20],.034,.036,'#3b2a20',20);
 // Two sprung wire easels hold the glass clear of the light.
 for(const x of [-.14,.42])for(const s of [-.11,.11]){
  tube(m,[x+s,top+.128,-.015],[x+s,top+.128,.11],.004,.004,'#9c968a',6);tube(m,[x+s,top+.128,-.015],[x+s,top+.158,-.022],.004,.004,'#9c968a',6);
  tube(m,[x+s,top+.128,.11],[x+s,top+.33,.10],.004,.004,'#9c968a',6);
 }
 return m;
}
// Exposures from the wall behind her. Each plate is a thin print with a
// ground glass edge, leaning back on its easel.
function buildGoldenPlate({mesh,tube,quad},side){
 const m=mesh(),w=.46,h=.315,lean=.30;m.surfaceAtlas='art/golden-anchor-lintel.webp';m.uv=[];
 const p=(u,v,d=0)=>[(u-.5)*w,v*h*Math.cos(lean)+d*Math.sin(lean),v*h*Math.sin(lean)-d*Math.cos(lean)];
 const crop=side<0?[.545,.24,.80,.555]:[.46,.035,.715,.32];
 for(const d of [0,-.0045]){
  const start=m.p.length;
  quad(m,p(0,0,d),p(1,0,d),p(1,1,d),p(0,1,d),'#8f7758',d?.02:.02,p(.5,.5,d?1:-1));
  for(const [k,[u,v]] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].entries()){
   const i=(start/3+k)*2,a=d?u:1-u;m.uv[i]=crop[0]+(crop[2]-crop[0])*a;m.uv[i+1]=crop[3]-(crop[3]-crop[1])*v;
  }
  for(let i=start/3;i<m.p.length/3;i++)m.e[i]=.34;
 }
 const rail=(a,b)=>tube(m,a,b,.0042,.0042,'#d9cba8',6,.22);
 rail(p(0,0),p(1,0));rail(p(0,1),p(1,1));for(const u of [0,1])rail(p(u,0),p(u,1));
 return m;
}
// The broken stone Rook carried from Haven, chipped edge to Senet's left.
function buildGoldenHavenStone({mesh,join,cap}){
 const m=mesh();m.surfaceAtlas='art/golden-anchor-sample.webp';m.uv=[];
 const shape=[[-.095,-.05],[-.06,-.076],[.045,-.072],[.098,-.03],[.09,.052],[.02,.074],[-.03,.05],[-.058,.066],[-.10,.02]];
 const ring=(y,s)=>shape.map(([x,z])=>[x*s,y,z*s]);
 const rows=[ring(0,.96),ring(.012,1),ring(.034,1),ring(.043,.94)];
 for(let i=1;i<4;i++)join(m,rows[i-1],rows[i],'#7d6651');cap(m,rows[3],'#8b745c',0,[0,0,0]);
 mapSurfaceTriangles(m,0,m.p.length,(x,y,z)=>[.30+x*1.7,.40+z*1.7]);
 return m;
}
// A dusty fly pulled between the rock and two ash poles over the bench.
function buildGoldenFly({mesh,tube,quad}){
 const m=mesh(),rope='#a8926a';m.surfaceAtlas='art/golden-loading-materials.webp';
 // The high edge is pegged into the left wall. Its free corners clear the
 // aisle, so no pole or line crosses the people at the plate table.
 const at=(u,v)=>[-4.0+5.35*u,3.30-.30*u-.26*Math.sin(Math.PI*u)*(.55+.45*Math.sin(Math.PI*v))+.016*Math.sin(23*u+5*v)+.10*v,8.15+3.0*v];
 const normal=(u,v)=>{const e=.01;return V.unit(V.cross(V.sub(at(u,v+e),at(u,v-e)),V.sub(at(u+e,v),at(u-e,v))))};
 for(let i=0;i<26;i++)for(let j=0;j<16;j++){
  const p=(a,b)=>at(a/26,b/16),first=m.p.length;
  quad(m,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),'#6d5b40');
  for(let k=first;k<m.p.length;k+=3){
   const u=(m.p[k]+4)/5.35,v=clamp((m.p[k+2]-8.15)/3,0,1),n=normal(u,v),down=n[1]>0?-1:1;
   for(let q=0;q<3;q++)m.n[k+q]=n[q]*down;
  }
 }
 for(const k of [.33,.66])for(let i=0;i<26;i++){const a=at(i/26,k),b=at((i+1)/26,k);tube(m,[a[0],a[1]-.006,a[2]],[b[0],b[1]-.006,b[2]],.006,.006,'#54452f',5)}
 for(const v of [0,1])for(let i=0;i<20;i++)tube(m,at(i/20,v),at((i+1)/20,v),.010,.010,rope,6);
 for(let j=0;j<10;j++)tube(m,at(1,j/10),at(1,(j+1)/10),.010,.010,rope,6);
 const [bx,by,bz]=at(1,1);tube(m,[bx+.10,0,bz+.08],[bx-.01,by+.12,bz],.026,.022,'#6b5030',10);
 tube(m,[bx,by,bz],[bx+.9,.02,bz+.7],.005,.005,rope,5);
 const [fx,fy,fz]=at(1,0);tube(m,[fx,fy,fz],[3.6,4.45,7.0],.006,.006,rope,5);
 const [lx,ly,lz]=at(.13,0);tube(m,[lx-.05,0,lz-.06],[lx+.01,ly+.12,lz],.026,.022,'#6b5030',10);
 return m;
}
