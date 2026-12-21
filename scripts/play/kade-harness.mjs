// The motor pool harness carries both shoulder guards. Cut it on the
// seated chest form in millimetres. The path runs from the lower ribs
// over the clavicle and down the back. Use the same cross section for
// the leather, its folded edges and both lines of stitching.
const add=(a,b,t=1)=>a.map((x,k)=>x+t*b[k]);
const unit=a=>a.map(v=>v/Math.hypot(...a));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const tau=2*Math.PI;

function frame(points,t){
 const at=i=>points[Math.min(points.length-1,Math.max(0,i))];
 const j=Math.floor(t),f=t-j;
 const a=at(j-1),b=at(j),c=at(j+1),d=at(j+2);
 const p=[],v=[];
 for(let k=0;k<3;k++){
  const u=.5*(c[k]-a[k]),w=.5*(d[k]-b[k]),s=c[k]-b[k];
  const m=3*s-2*u-w,n=u+w-2*s;
  p.push(b[k]+f*(u+f*(m+f*n)));
  v.push(u+f*(2*m+f*3*n));
 }
 const up=unit(v),out=unit(cross([1,0,0],up)),right=cross(up,out);
 return (x,y,z)=>add(add(add(p,right,x),up,y),out,z);
}

// Closed rings joined without a duplicate meridian. End caps use the
// actual ring centroids. For a loop close the last ring on the first.
function sweep(name,finish,length,sides,at,loop=false){
 const vertices=[],triangles=[];
 for(let i=0;i<(loop?length:length+1);i++){
  for(let j=0;j<sides;j++){
   vertices.push(at(i/length,j));
   if(i===length)continue;
   const a=i*sides,b=loop&&i===length-1?0:a+sides,n=(j+1)%sides;
   triangles.push([a+j,b+j,b+n],[a+j,b+n,a+n]);
  }
 }
 if(!loop)for(const first of [0,length*sides]){
  const ring=vertices.slice(first,first+sides);
  const centre=vertices.push([0,1,2].map(k=>ring.reduce((s,p)=>s+p[k],0)/sides))-1;
  for(let i=0;i<sides;i++){
   const a=first+i,b=first+(i+1)%sides;
   triangles.push(first?[a,centre,b]:[a,b,centre]);
  }
 }
 // Winding depends on the direction of travel and the mirrored cut.
 const volume=triangles.reduce((sum,[a,b,c])=>{
  const n=cross(vertices[b],vertices[c]);
  return sum+vertices[a].reduce((v,x,k)=>v+x*n[k],0);
 },0);
 if(volume<0)for(const face of triangles)face.reverse();
 return {name,finish,kind:'cloth',layer:'band',vertices,triangles};
}

export function chestHarness(side){
 const s=side==='Right'?1:-1,working=s===1;
 const route=[
  [107,1166,3],[107,1216,74],[106,1280,126],[98,1342,119],
  [93,1402,110],[96,1452,working?113:105],[working?96:91,1491,working?107:93],
  [working?86:84,1519,working?71:59],[working?83:81,1523,5],
  [82,1506,-54],[84,1453,-87],[85,1380,-93],[93,1307,-101],
  [106,1235,-76],[107,1166,3]
 ].map(([x,y,z])=>[s*x,y,z]);
 const pieces=[];
 const band=(name,finish,n,k,at,loop)=>pieces.push(sweep(side+' '+name,finish,n,k,at,loop));
 const path=t=>frame(route,t*(route.length-1));
 const section=[[-17,-4],[-17,1],[-16,2.5],[-14,3],[-9,3.4],[0,3.8],
  [9,3.4],[14,3],[16,2.5],[17,1],[17,-4],[15,-5],[-15,-5]];
 band('seat belt','leather',112,section.length,(t,j)=>{
  const [x,z]=section[j];
  return path(t)(x,0,z);
 });
 // A bevelled backing bears on the coat instead of leaving a light
 // gap between the straight strap and the curved chest panel.
 band('felt backing','lining',96,8,(t,j)=>{
  const [x,z]=[[-16,-12],[-16,-5],[-14,-3],[14,-3],[16,-5],[16,-12],[11,-22],[-11,-22]][j];
  return path(t)(x,0,z);
 });
 for(const dir of [-1,1]){
  band('binding','piping',112,6,(t,j)=>path(t)(dir*15.7+Math.cos(j*tau/6),0,2.4+Math.sin(j*tau/6)));
  for(let i=0;i<43;i++){
   const t=1.85+i*.121;
   band('stitch','piping',1,4,(v,j)=>frame(route,t+.072*v)(dir*12.4+.45*Math.cos(j*tau/4),0,3.2+.45*Math.sin(j*tau/4)));
  }
 }
 // The shoulder saddle laps under the moving sleeve roll. Its raised
 // inner edge bears against the strap and the outer lip tucks under
 // the guard. Leave the outside free to slide as the arm reaches.
 band('shoulder saddle','leather',40,32,(t,j)=>{
  const a=tau*j/32,square=x=>Math.sign(x)*Math.abs(x)**.62;
  const u=square(Math.cos(a)),v=square(Math.sin(a));
  const r=Math.sin(t*Math.PI)**.5;
  const x=106+u*(17+16*r),z=-69+t*(working?164:145);
  const y=(working?1456:1473)+v*(15+17*r)-u*(working?13:6)-17*(2*t-1)**2;
  // Relieve the back of the working shoulder as it rolls forward.
  // The opposite saddle sits lower under its shallow ceramic cap.
  const uBack=Math.max(0,Math.min(1,(-z-10)/55));
  return [s*x,working?y:y-19,working?z+17*uBack*uBack*(3-2*uBack):z];
 });
 // Each rectangular adjuster is one planar rigid fixture. Never map
 // its four corners separately onto the curvature of the strap.
 for(const t of [3.55,4.92,6.72,7.73,10.8]){
  const mount=frame(route,t),w=16.5,h=t===3.55?11:8;
  const contour=[];
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
   const a=(i+j/5)*Math.PI/2;
   contour.push([(i===0||i===3?w:-w)+3.4*Math.cos(a),(i<2?h:-h)+3.4*Math.sin(a),a]);
  }
  band('adjuster','brass',contour.length,10,(u,j)=>{
   const [x,y,a]=contour[Math.round(u*contour.length)],b=tau*j/10;
   return mount(x+1.8*Math.cos(a)*Math.cos(b),y+1.8*Math.sin(a)*Math.cos(b),6+1.8*Math.sin(b));
  },true);
  band('roller','rivet',8,16,(v,j)=>{
   const r=v<.12||v>.88?2.4:3.05;
   return mount((v-.5)*39,r*Math.cos(tau*j/16),6.5+r*Math.sin(tau*j/16));
  });
 }
 return pieces;
}

// Project the seat onto the real underside of each unmounted plate.
// This is the same leather as the turned rim. Carry it with the plate,
// never with the chest strap or the sleeve underneath.
export function guardSocket(side,shell){
 const s=side==='Right'?1:-1;
 const faces=shell.triangles.map(f=>f.map(i=>shell.vertices[i]));
 function underside(x,z){
  for(const [a,b,c] of faces){
   const u=add(b,a,-1),v=add(c,a,-1),d=u[0]*v[2]-u[2]*v[0];
   if(Math.abs(d)<1e-8)continue;
   const i=((x-a[0])*v[2]-(z-a[2])*v[0])/d;
   const j=(u[0]*(z-a[2])-u[2]*(x-a[0]))/d;
   if(i>=0&&j>=0&&i+j<=1)return a[1]+u[1]*i+v[1]*j;
  }
  throw Error('Socket outside '+shell.name);
 }
 return sweep(side+' pauldron socket','leather',16,32,(t,j)=>{
  const a=tau*j/32,r=1-.45*t+.04*Math.cos(tau*t*3);
  const x=s*(150+20*r*Math.cos(a)),z=-22+24*r*Math.sin(a);
  return [x,1410+(underside(x,z)-1410.8)*t,z];
 });
}

// The close camera sees the return of the working guard. Fit the
// reinforcement to the archived ceramic grid, in mm before mounting.
// Each rail and fastener is a solid in the same frame as the shell.
export function guardTrim(shell){
 const parts=[],grid=shell.vertices;
 if(grid.length!==69*37)throw Error('Re-register Kade’s guard against the new panel grid');
 function point(u,v){
  const x=68*u,y=36*v,i=Math.min(67,Math.floor(x)),j=Math.min(35,Math.floor(y));
  const a=j*69+i,blend=k=>add(grid[k],add(grid[k+1],grid[k],-1),x-i);
  const lo=blend(a);
  return add(lo,add(blend(a+69),lo,-1),y-j);
 }
 function surface(u,v){
  const p=point(u,v),du=add(point(u+.0002,v),p,-1),dv=add(point(u,v+.0002),p,-1);
  const along=unit(du),n=unit(cross(du,dv)),down=cross(n,along);
  return (a,b,h)=>add(add(add(p,along,a),down,b),n,h);
 }
 function solid(name,tone,rows,steps,at){
  const part=sweep('Right pauldron '+name,'rivet',rows,steps,at);
  part.tone=tone;
  parts.push(part);
 }
 // The lower ledge changes width at the two stamped steps. Its dark
 // gasket sits under the bevel, with the return sunk into the ceramic.
 const dark=[57,43,39],edge=[139,108,85],enamel=[184,150,118];
 // Bevel the two outer corners. Flatten the ends of each run where
 // the fastener housings nest against the channel.
 function rail(name,tone,start,end,rows,curve,radius,height,vertical=false){
  const profile=[[-1,-.45],[-1,.32],[-.74,1],[.74,1],[1,.32],[1,-.45]];
  solid(name,tone,rows,profile.length,(t,j)=>{
   const [u,v]=curve(start+(end-start)*t),q=surface(u,v);
   const [side,h]=profile[j],r=radius*(.68+.32*Math.min(1,t*rows,(1-t)*rows));
   return q(vertical?side*r:0,vertical?0:side*r,height+h*.48*r);
  });
 }
 const rim=u=>[u,.958-.017*Math.cos((u-.69)*16)];
 rail('rim seal',dark,.435,.978,84,rim,4.6,.04);
 rail('enamel lip',edge,.436,.977,84,rim,2.8,1.24);
 const spine=v=>[.667-.033*v,v];
 rail('channel',dark,.135,.953,48,spine,4.3,.31,true);
 for(const [a,b] of [[.141,.296],[.325,.562],[.625,.936]]){
  rail('rib',enamel,a,b,18,spine,3.25,1.56,true);
 }
 function stud(u,v,size){
  const q=surface(u,v);
  // A dished flange, a shadowed bore and a six-sided captive nut.
  function disk(name,tone,profile,sides){
   solid(name,tone,profile.length-1,sides,(t,j)=>{
    const [r,h]=profile[Math.round(t*(profile.length-1))],a=tau*j/sides;
    return q(size*r*Math.cos(a),size*r*Math.sin(a),h);
   });
  }
  disk('socket flange',edge,[[1.05,-1],[1.05,1.7],[.92,3.6]],24);
  disk('recess',dark,[[.76,3],[.76,3.95],[.65,4.2]],24);
  disk('hex retainer',[151,141,126],[[.5,3.8],[.5,5],[.4,5.55]],6);
  disk('drive',[48,41,39],[[.21,5.3],[.21,5.8]],6);
 }
 stud(.649,.928,5.4);
 stud(.819,.921,7.4);
 for(const v of [.313,.594])stud(...spine(v),2.6);
 // The service pennant lives on the curved front panel, clear of
 // the original unit bands on the side and the fittings below.
 const flag=surface(.769,.609);
 solid('pennant',[28,39,59],6,4,(t,j)=>{
  const h=j<2?-.8:.82,w=(j===0||j===3?-1:1)*(3.5-2.9*t);
  return flag(16*t-8,w-4*t,h);
 });
 // Short dark registration tabs between the fasteners.
 for(const u of [.681,.705,.743,.773,.912]){
  rail('edge index',dark,u,u+.016,5,t=>[t,.902],1.5,.55);
 }
 return parts;
}
