'use strict';
// The plan origin is the nose at (384,14). Distances aft and across are
// measured in plan pixels. The game flies along +Z. See docs/WAYLARK-FIT.md.
function buildWaylark({mesh,quad,cap,tube,box,wearQuad,maneuverNozzle,rgb},paint){
 const m=mesh(),unit=.0065,pt=([x,h,d])=>[x*unit,h*unit,1.99-d*unit];
 const ivory='#d6c8b4',alloy='#9e9991',dark='#383535',iron='#56514b',trim=paint||'#d67331';
 const layers={};
 m.surfaceAtlas='art/waylark-airframe.webp';m.uv=[];
 m.runningLights=[];m.hardpoints=[];m.layers=layers;
 function part(name,fn){
  const first=m.p.length/9;
  fn();
  (layers[name]??=[]).push([first,m.p.length/9]);
 }
 const plan=([x,h,d])=>[384+x,14+d],belly=([x,h,d])=>[1151+x,14+d];
 const profile=([x,h,d])=>[60+d*1.171,845-h*1.171];
 const middle=(a,b)=>a.map((x,i)=>(x+b[i])/2);
 const line=(a,b,r,c,n=7,e=0)=>tube(m,pt(a),pt(b),r*unit,r*unit,c,n,e);
 const block=(o,size,c,e=0)=>box(m,pt(o),size.map(v=>v*unit),c,e);
 const ink=(at,uv)=>{
  for(let i=at;i<m.p.length;i+=3){
   const [u,v]=uv([m.p[i]/unit,m.p[i+1]/unit,(1.99-m.p[i+2])/unit]);
   m.uv[i/3*2]=u/1536;m.uv[i/3*2+1]=v/1024;
  }
 };
 function face(a,b,c,d,color,inside,map,em=0){
  const at=m.p.length;
  quad(m,pt(a),pt(b),pt(c),pt(d),color,em,pt(inside));
  if(map)ink(at,map);
 }
 function lid(row,inside,c){
  cap(m,row.map(pt),c,0,pt(inside));
 }
 function loft(rings,color,finish){
  for(let j=0;j<rings.length-1;j++){
   const [a,b]=[rings[j],rings[j+1]];
   const center=middle(middle(a[0],a[a.length/2]),middle(b[0],b[b.length/2]));
   for(let i=0;i<a.length;i++){
    const k=(i+1)%a.length,info=finish(i,j);
    face(a[i],a[k],b[k],b[i],info[0],center,info[1],info[2]);
   }
   if(!j)lid(a,center,color);
   if(j===rings.length-2)lid(b,center,color);
  }
 }
 // Measured half breadth, crown, chine and keel at each longitudinal frame.
 const frames=[[0,2,0,-2,-5],[13,6,4,-1,-6],[38,13,9,0,-9],[61,19,14,0,-10],
  [89,27,20,2,-13],[125,38,26,4,-17],[165,49,35,4,-21],[204,58,43,5,-26],
  [224,64,54,6,-29],[255,66,59,6,-33],[289,64,64,7,-36],[352,57,70,8,-39],
  [395,54,73,10,-39],[451,51,74,11,-38],[492,42,69,11,-36],[510,39,62,10,-35],
  [526,33,53,10,-33],[541,19,25,8,-29],[549,12,10,0,-21]];
 function frameAt(d){
  let j=1;
  while(j<frames.length-1&&frames[j][0]<d)j++;
  const a=frames[j-1],b=frames[j],t=(d-a[0])/(b[0]-a[0]);
  return a.map((v,k)=>v+(b[k]-v)*t);
 }
 part('Pressure hull',()=>{
  const shape=frames.map(([d,w,h,y,b])=>{
   const half=[[.38,h],[.78,h-(h-y)*.14],[.96,h-(h-y)*.52],[1,y],[.94,(y+b)/2],[.66,b+3],[.4,b]];
   const side=half.map(([f,alt])=>[f*w,alt,d]);
   return [...side,...side.slice().reverse().map(([x,h,d])=>[-x,h,d])];
  });
  loft(shape,iron,(i,j)=>{
   const k=i===13?-1:Math.min(i,12-i);
   if(k<=1)return [j===1?trim:ivory,([x,h,d])=>plan([x*.962,h,Math.min(545,Math.max(4,d))])];
   if(k>=4||i===6)return [alloy,([x,h,d])=>belly([x*.93,h,Math.min(d,545)])];
   return [alloy,([x,h,d])=>profile([x,h*.78,d])];
  });
 });
 part('Canopy',()=>{
  const glass=[[69,8,24],[78,14,29],[123,20,45],[168,30,55],[185,28,57],[211,20,59],[217,18,55]];
  const ribs=glass.map(([d,w,h])=>{
   const y=frameAt(d)[2]-3;
   return [[-1,y],[-.9,h-(h-y)*.42],[-.53,h-1],[0,h],[.53,h-1],[.9,h-(h-y)*.42],[1,y],[0,y-2]].map(([x,a])=>[x*w,a,d]);
  });
  loft(ribs,dark,i=>['#214048',i<6?([x,h,d])=>plan([x*.9,h,d]):null,-1]);
  for(const i of [0,2,4,6])for(let j=0;j<ribs.length-1;j++)line(ribs[j][i],ribs[j+1][i],i===0||i===6?1.8:.96,iron);
  for(const j of [0,2,5])for(let i=0;i<6;i++)line(ribs[j][i],ribs[j][i+1],1.3,alloy);
  m.boardingSill=pt([53,32,151]);
 });
 // Separate metal lids retain the per-pilot wear tags. Keep abrasion off glass.
 part('Spine',()=>{
  for(const [a,b,w] of [[283,328,29],[331,366,15],[369,419,16],[422,458,16],[461,501,15]]){
   const y=frameAt(a)[2]+1.4,h=frameAt(b)[2]+1.4;
   // Keep the leading scuff on a narrow wrapped lip, clear of the mapped lid.
   const lip=2,edge=y+(h-y)*lip/(b-a);
   wearQuad(m,pt([-w,y,a]),pt([w,y,a]),pt([w,edge,a+lip]),pt([-w,edge,a+lip]),iron,pt([0,0,a]));
   face([-w,edge,a+lip],[w,edge,a+lip],[w,h,b],[-w,h,b],alloy,[0,0,a],plan);
   for(const s of [-1,1]){
    line([s*w,y,a],[s*w,h,b],.95,iron,5);
    for(const [d,k] of [[a+3,y],[b-3,h]])line([s*(w-2),k-1,d],[s*(w-2),k+1.5,d],.94,dark,6);
   }
  }
  // Transverse armoured shutter on the rear bulkhead, below the cooling manifold.
  for(let i=0;i<6;i++){
   const y=-18+i*5;
   wearQuad(m,pt([-32,y,535]),pt([32,y,535]),pt([32,y+4,536]),pt([-32,y+4,536]),iron,pt([0,0,510]));
  }
  const radiator=m.p.length;
  block([0,26,542],[40,26,14],dark);
  for(let i=-3;i<=3;i++)block([i*5,26,550],[1.9,21,4],alloy);
  ink(radiator,([x,h])=>[1152+x*1.12,876-(h-26)*1.3]);
  const latch=m.p.length;
  block([0,0,550],[24,24,8],iron);
  for(let i=-1;i<=1;i++)block([0,1+4*i,554],[17,2,1.5],dark);
  ink(latch,([x,h])=>[1152+x*1.12,908-h*1.1]);
 });
 const circle=(x,y,d,rx,ry,n=36)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n;return [x+rx*Math.cos(a),y+ry*Math.sin(a),d];
 });
 // A bevel follows the top plate all the way around the gun foot.
 function pad(x,d,h){
  const chamfer=[[16,-19],[20,-15],[20,15],[16,19],[-16,19],[-20,15],[-20,-15],[-16,-19]];
  const stages=[[-7,1.04],[-2,1],[0,.92]].map(([rise,k])=>chamfer.map(([a,b])=>[x+a*k,h+rise,d+b*k]));
  loft(stages,iron,()=>[iron]);
  const at=m.p.length-(chamfer.length-2)*9;
  ink(at,plan);
  for(const a of [-16,16])for(const b of [-14,14])line([x+a,h-.8,d+b],[x+a,h+.5,d+b],1.3,dark,7);
 }
 for(const s of [-1,1]){
  const X=s*88;
  part('Wing and rail',()=>{
   // Closed airfoil sections. Leading and trailing bevels return under the skin.
   const spans=[[42,209,462,4,15],[72,226,463,3,14],[103,258,458,1,12],[140,297,454,0,10],
    [181,336,453,-2,8],[220,379,452,-4,6],[250,398,454,-6,4],[264,433,459,-6,3]];
   const wing=spans.map(([x,a,b,h,t])=>[[a,h],[a+6,h+t*.81],[a+13,h+t],[b-24,h+t*.84],[b-5,h+t*.41],[b,h],[b-7,h-t*.46],[b-27,h-t*.68],[a+16,h-t*.82],[a+6,h-t*.63]].map(([d,y])=>[x*s,y,d]));
   loft(wing,alloy,(i,j)=>[i===0||i===4?iron:ivory,([x,h,d])=>(i<5?plan:belly)([x*.976,h,d+4-7*Math.max(0,(d-423)/30)])]);
   const rim=spans.map(([x,a,b,h,t])=>[x*s,h,a]);
   for(let i=1;i<rim.length-1;i++)line(rim[i],rim[i+1],1.45,alloy);
   const beam=([x,h,d])=>[s*x,h,d];
   const rail=[[235,24,363],[241,19,383],[253,10,410],[265,-3,454],[264,-4,462]];
   loft(rail.map(([x,h,d])=>circle(s*x,h,d,d<370?1:3.2,d<370?1.5:5.5,10)),alloy,(i,j)=>[i%5===2?iron:alloy]);
   // A thin vane fills the gap between each rail and the wing.
   const vane=[[235,24,363],[241,19,383],[253,10,410],[265,-3,454],[244,-4,421],[235,-1,395]];
   const sides=[-1,1].map(k=>vane.map(([x,y,d])=>[x*s+1.4*k,y,d]));
   const root=beam([246,7,403]);
   for(let i=0;i<vane.length;i++){
    const j=(i+1)%vane.length;
    face(sides[0][i],sides[1][i],sides[1][j],sides[0][j],iron,root);
   }
   for(const r of sides){
    const begin=m.p.length;lid(r,root,ivory);
    ink(begin,([x,y,d])=>[384+s*(185+(d-363)*.42),422-y*.76]);
   }
   const tip=beam([265,-3,449]),color=s>0?'#74ff9c':'#ff4a29';
   line(tip,beam([265,-3,465]),3.2,color,9,1.6);
   m.runningLights.push({pos:pt(beam([265,-3,465])),side:s,color});
   for(let i=0;i<3;i++){
    const a=147+31*i,b=a+29;
    const height=x=>8-(x-135)*.073;
    face(beam([a,height(a),430]),beam([b,height(b),430]),beam([b,height(b)-4,448]),beam([a,height(a)-4,448]),alloy,[s*a,-10,433],plan);
    wearQuad(m,pt(beam([a,height(a)-4,448])),pt(beam([b,height(b)-4,448])),
      pt(beam([b,height(b)-5,450])),pt(beam([a,height(a)-5,450])),iron,pt([s*a,-10,433]));
   }
   // Two load-bearing wing sockets. The gun itself belongs to the loadout.
   pad(s*165,391,8);
   m.hardpoints.push(pt(beam([165,8,391])));
  });
  part('Intakes',()=>{
   // The additional bow study shows paired recessed mouths with a
   // second bank of guide vanes along each leading edge.
   const rim=[[1,.67],[.84,1],[-.82,1],[-1,.63],[-1,-.62],[-.76,-1],[.81,-1],[1,-.66]];
   function duct(x,y,d,w,h,sweep,count){
    const point=(a,b,depth)=>[s*(x+a*w),y+b*h,d+a*w*sweep+depth];
    const inside=point(0,0,5);
    const lip=(size,z)=>rim.map(([u,v])=>point(u*size,v*size,z));
    const shell=[lip(.92,19),lip(1,2),lip(.94,0),lip(.78,1),lip(.72,5)];
    for(let j=0;j<shell.length-1;j++){
     const a=shell[j],b=shell[j+1];
     for(let i=0;i<8;i++){
      const k=(i+1)%8;
      const center=j===3?point(rim[i][0]+rim[k][0],rim[i][1]+rim[k][1],3):inside;
      face(a[i],a[k],b[k],b[i],[alloy,ivory,alloy,iron][j],center,
       j<3?([x,y,d])=>plan([x*.9,y,d+27]):null);
     }
    }
    lid(shell[4],point(0,0,20),'black');
    for(let i=1;i<=count;i++){
     const a=1.45*(i/(count+1)-.5);
     line(point(a,-.78,3),point(a,.78,2.5),.75,i%2?iron:alloy,5);
    }
   }
   duct(75,2,222,20,14,.85,6);
   duct(131,1,281,28,7.8,1,11);
   for(let i=0;i<7;i++){
    const d=262+i*5.5,u=75+i*1.4,h=38+i*1.45;
    line([s*(u-7),h,d],[s*(u+7),h,d],2.8,'black',6);
    line([s*(u-7),h+1.9,d-1.7],[s*(u+7),h+1.9,d-1.7],1.08,alloy,5);
   }
  });
  part('Drives',()=>{
   const housing=[[229,6,10,7],[263,24,28,11],[305,36,37,11],[342,41,43,10],
    [375,44,48,9],[421,47,51,8],[471,48,53,7],[490,47,52,7],[536,43,48,6],[549,41,45,6]];
   const rings=housing.map(([d,rx,ry,h])=>circle(s*(88-Math.max(0,305-d)*.23),h,d,rx,ry));
   loft(rings,iron,(i,j)=>{
    const side=i<5||i>30||i>=13&&i<=22;
    if(j<2)return [ivory,([x,y,d])=>(i<18?plan:belly)([x*.92,y,d+13])];
    return [j===5?'#aba49c':alloy,([x,y,d])=>side?profile([x,5+(y-6)*.85,d]):
      (i<18?plan:belly)([X+(x-X)*.92,y,d])];
   });
   // Mechanically bridge the engine to the dorsal service spine.
   for(const k of [0,1,2,3]){
    const d=305+k*59;
    block([s*47,7,d],[30,53,61],iron);
    for(let i=0;i<4;i++)block([s*50,33,d-19+i*10],[18,3,6],alloy);
   }
   // Raised split rings, segmented cooling fins and service band.
   for(const j of [3,5,7,9]){
    const [d,rx,ry,h]=housing[j];
    const bands=[[-2,0],[-1,1.2],[1,1.2],[2,0]].map(([v,r])=>circle(X,h,d+v,rx+r,ry+r));
    for(let k=0;k<3;k++)for(let i=0;i<36;i++){
     const l=(i+1)%36,a=bands[k],b=bands[k+1];
     face(a[i],a[l],b[l],b[i],k===1?(i%6===0?dark:alloy):iron,[X,h,d]);
    }
   }
   for(let i=0;i<6;i++){
    const a=(i*60+30)*Math.PI/180;
    line([X+46*Math.cos(a),7+51*Math.sin(a),497],[X+43*Math.cos(a),6+48*Math.sin(a),530],1.6,i===1?trim:iron);
   }
   // Annular running surface and recessed luminous throat, open from behind.
   // The fourth sheet cell shows the aft bells. Project radially onto each
   // returned annulus, preserving the hole and stepped metal around the core.
   const rearUV=([x,h])=>[1151.5+100.5*s+(x-X)*1.08,914-(h-6)*1.02];
   const sections=[[547,41,iron],[555,40,alloy],[558,37,dark],[573,36,alloy],
    [577,35,iron],[581,34,alloy],[582,32,'#b79c76'],[582,30,dark],[578,29,'#715336'],
    [566,24,'#bf823d'],[562,22,'#774328'],[557,15,'#ffb43b']];
   for(let j=0;j<sections.length-1;j++){
    const [d,r,c]=sections[j],[dd,rr]=sections[j+1],a=circle(X,6,d,r,r),b=circle(X,6,dd,rr,rr);
    for(let i=0;i<36;i++){
     const k=(i+1)%36,mid=middle(a[i],b[k]),inward=j>=6;
     const inside=inward?[2*mid[0]-X,2*mid[1]-6,mid[2]-5]:[X,6,d-5];
     face(a[i],a[k],b[k],b[i],i%3===0&&j>7?'#af692b':c,inside,
      j<5?([x,h,d])=>profile([x,h*.87,d*.985]):rearUV,j>9?.39:j>=8?.12:0);
    }
   }
   for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    line([X+24*Math.cos(a),6+24*Math.sin(a),565],[X+29*Math.cos(a),6+29*Math.sin(a),578],.34,'#bc823e',5,.08);
    line([X+38*Math.cos(a),6+38*Math.sin(a),555],[X+36*Math.cos(a),6+36*Math.sin(a),572],1,iron,5);
   }
   const start=m.p.length;
   line([X,6,549],[X,6,557],16,'#dc772f',32,.24);
   line([X,6,556],[X,6,558],12,'#ffb744',32,.34);
   ink(start,([x,h])=>[1151.5+100.5*s+(x-X),905-(h-6)]);
   line([X,6,557],[X,6,559],5,'#ffe195',24,.68);
   const [x,y,z]=pt([X,6,579]);
   m.exhaust.push({x,y,z,r:19*unit,fuel:rgb('#ffac50')});
   maneuverNozzle(m,pt([s*131,6,536]),s,false,alloy);
   maneuverNozzle(m,pt([s*26,1,91]),s,true,alloy);
  });
  part('Tail planes',()=>{
   const fin=[[48,393,482,5.8],[60,414,489,5],[115,471,509,3.8],[131,487,514,3],[134,495,511,2]];
   const sections=fin.map(([h,a,b,t])=>{
    const x=s*(88+(h-48)*.31);
    return [[-t*.4,a],[t*.4,a],[t,a+5],[t*.55,b-3],[t*.25,b],[-t*.25,b],[-t*.55,b-3],[-t,a+5]].map(([u,d])=>[x+u,h,d]);
   });
   loft(sections,iron,i=>[ivory,i===2||i===6?([x,h,d])=>profile([x,Math.min(h,128),d+1]):null]);
   for(let i=0;i<sections.length-1;i++){
    line(sections[i][0],sections[i+1][0],1.28,alloy);
    line(sections[i][4],sections[i+1][4],1.2,iron);
   }
   line([s*114,131,511],[s*114,131,515],2.4,'#ffab36',8,1.12);
  });
  part('Cooling system',()=>{
   for(const i of [0,1]){
    const x=s*(37+i*7),h=42-i*4;
    const path=[[x,h,451],[x,h+2,485],[x,h-3,495],[x,h-16,501],[x,h-22,518],[x,h-21,538]];
    for(let j=1;j<path.length;j++)line(path[j-1],path[j],3.2,i?'#9f8771':'#b39f87',9);
    for(const j of [1,4])line(path[j],middle(path[j],path[j+1]),3.9,iron);
   }
   const vent=m.p.length;
   block([s*42,36,531],[20,21,21],dark);
   for(let i=0;i<5;i++)block([s*42,28+4*i,542],[18,1.35,4],alloy);
   ink(vent,([x,h])=>[1152+x,881-(h-36)]);
   // Top return vents fitted to the sloping facet beside the access covers.
   for(let i=0;i<6;i++){
    const d=403+i*8,h=frameAt(d)[2];
    line([s*32,h-3,d],[s*47,h-14,d],2.6,dark,6);
    line([s*32,h-1.7,d-2],[s*47,h-12.7,d-2],1,alloy,5);
   }
  });
 }
 part('Utility sockets',()=>{
  for(const s of [-1,1]){
   const row=(h,w,d)=>[[-w+4,-d],[w-4,-d],[w,3-d],[w,d-3],[w-4,d],[4-w,d],[-w,d-3],[-w,3-d]]
    .map(([x,b])=>[s*88+x,h,270+b]);
   loft([row(-10,19,28),row(-29,18,24),row(-36,15,19)],iron,()=>[alloy,([x,h,d])=>belly([x*.9,h,d+22])]);
   for(let i=0;i<4;i++)block([s*88,-18-i*3,242+i*1.2],[22,1.9,3],dark);
  }
  m.launcherPads={port:[-88*unit,.235],starboard:[88*unit,.235]};
  pad(0,359,73);
  m.hardpoints.push(pt([0,72,359]));
 });
 for(let i=0;i<m.p.length/3;i++){
  if(m.uv[2*i]===undefined){m.uv[2*i]=-1;m.uv[2*i+1]=-1;}
 }
 return m;
}
