// Each calf has its own depth and direction. In a profile the near
// trouser leg often hides the other, so a single row only supplies a
// bound. Oblique views separate them and constrain their cross-sections.
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const circle=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);

function spans(v,y){
 const row=v.mask.subarray(y*v.width,(y+1)*v.width);
 const parts=[];
 for(let start=row.indexOf(1);start>=0;){
  let end=row.indexOf(0,start);
  if(end<0)end=row.length;
  if(parts.length&&start-parts.at(-1)[1]<=3)parts.at(-1)[1]=end;
  else if(end-start>=5)parts.push([start,end]);
  start=row.indexOf(1,end);
 }
 return parts;
}

// Only match a visible contour. Never require a silhouette split where
// the two legs overlap, or let a tucked foot grow to fill a whole shoe.
export function legBoundary(v,row,right,edge,x){
 const parts=spans(v,row);
 if(!parts.length||parts.length>2)return;
 const profile=Math.abs(v.cos)<.01;
 const first=right===(v.cos>0);
 const i=parts.length===1||first?0:1;
 const value=parts[i][edge];
 const inside=edge===0?x>=value:x<=value;
 if(profile&&inside&&right!==(v.sin>0))return;
 if(parts.length===1&&!profile&&edge===Number(first))return;
 return value;
}

// Five unknowns per section. A horizontal ellipse has an X radius, a
// depth radius and an additional depth term along X for turned feet.
function solve(rows){
 const n=5;
 const g=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>
  rows.reduce((sum,[w,r])=>sum+w*r[i]*r[j],0)));
 for(let i=0;i<n;i++){
  const d=g[i][i];
  if(!(d>1e-8))throw Error('Unconstrained cross-section');
  for(let j=i;j<=n;j++)g[i][j]/=d;
  for(let k=0;k<n;k++)if(k!==i){
   const t=g[k][i];
   for(let j=i;j<=n;j++)g[k][j]-=t*g[i][j];
  }
 }
 return g.map(r=>r[n]);
}

export function fitRing(views,r,right,project,pick=legBoundary){
 const [x,y,z]=r.center;
 const base=[x,z,r.width/2,r.depth/2,0];
 let params=base;
 let observations=[];
 for(let pass=0;pass<6;pass++){
  observations=[];
  const [cx,cz,a,b,c]=params;
  const rows=[1.6,.75,1.9,.6,.36].map((w,i)=>{
   const row=Array(6).fill(0);row[i]=1;row[5]=base[i]-params[i];return [w,row];
  });
  for(const v of views){
   const ends=[null,null];
   for(const [u,t] of circle){
    const p=[cx+a*u,y,cz+b*t+c*u],q=project(v,p);
    for(const edge of [0,1])if(!ends[edge]||(edge?q[0]>ends[edge].q[0]:q[0]<ends[edge].q[0]))
     ends[edge]={u,t,p,q};
   }
   for(const [edge,{u,t,p,q}] of ends.entries()){
    const row=Math.floor(q[1]);
    if(row<0||row>=v.height)continue;
    const value=pick(v,row,right,edge,q[0]);
    if(value==null)continue;
    const dx=(project(v,[p[0]+1,y,p[2]])[0]-q[0])/v.scale;
    const dz=(project(v,[p[0],y,p[2]+1])[0]-q[0])/v.scale;
    const error=(value-q[0])/v.scale;
    if(Math.abs(error)>50)continue;
    // A one pixel front pick is the width datum. The oblique views
    // carry several pixels of pose uncertainty, especially at the knee.
    const w=(v.name==='body-1'?25:Math.abs(v.cos)<.01?2.5:1)/Math.hypot(1,error/14);
    rows.push([w,[dx,dz,u*dx,t*dz,u*dz,error]]);
    observations.push({view:v.name,row,edge,x:value});
   }
  }
  const delta=solve(rows);
  params=params.map((p,i)=>p+.8*delta[i]);
  params[2]=clamp(params[2],base[2]*.76,base[2]*1.16);
  params[3]=clamp(params[3],base[3]*.58,base[3]*1.1);
  params[4]=clamp(params[4],-base[3]*.7,base[3]*.7);
 }
 return {params,observations};
}

export function fitStance(pieces,views,project,footwear){
 const cameras=['body-1','body-2','body-3','body-4','body-5','body-6','rear-1'].map(name=>views[name]);
 for(const piece of pieces){
  if(!/^(Left|Right) leg$/.test(piece.name))continue;
  const right=piece.name.startsWith('Right');
  const fits=piece.rings.map(r=>fitRing(cameras,r,right,project));
  for(const [i,r] of piece.rings.entries()){
   const {params,observations}=fits[i];
   const taper=clamp((r.row-409)/44,0,1);
   if(!taper)continue;
   const base=[r.center[0],r.center[2],r.width/2,r.depth/2,0];
   const [x,z,a,b,c]=base.map((n,j)=>{
    const diff=k=>fits[clamp(k,0,fits.length-1)].params[j];
    const value=j===4?(diff(i-1)+4*params[j]+diff(i+1))/6:params[j];
    return n+taper*(value-n);
   });
   r.observations=observations;
   r.center=[x,r.center[1],z];
   r.width=2*a;
   r.depth=2*Math.hypot(b,c);
   r.shear=c/Math.hypot(b,c);
  }
 }
 for(const piece of pieces.filter(p=>p.kind==='boot')){
  const side=piece.name.split(' ')[0];
  const leg=pieces.find(p=>p.name===side+' leg');
  const {rows,...last}=bootLast(views,side,footwear,leg);
  piece.last=last;
  piece.rings=rows;
 }
}

// At the overlap the outside contour is the trouser fabric. Give the
// boot shaft the trouser inset minus 3 mm for the leather outside the leg.
function shaft(leg,y){
 const rows=leg.rings;
 const j=rows.findIndex(r=>r.center[1]<=y);
 if(j<=0)return null;
 const a=rows[j-1],b=rows[j];
 const t=(y-a.center[1])/(b.center[1]-a.center[1]);
 const blend=(u,v)=>u+(v-u)*t;
 const x=blend(a.center[0],b.center[0]),z=blend(a.center[2],b.center[2]);
 const shear=blend(a.shear,b.shear);
 const width=blend(a.width,b.width)/2-leg.ease+3;
 const depth=blend(a.depth,b.depth)/2-leg.ease+3;
 return circle.map(([u,v])=>[x+width*u,y,z+depth*(shear*u+Math.sqrt(1-shear*shear)*v)]);
}

// Fit toe and heel separately. A shared flat contact plane is estimated
// in world space, since the front and rear edges project to different rows.
function footAxis(views,side,{profile,toe,heel}){
 const direction=side==='Right'?1:-1;
 const sideView=views[direction===1?'body-3':'body-5'];
 const front=views['body-1'],back=views['body-4'];
 const toWorld=(v,p,k)=>v.width/2*k-v.center+(1-k)*p;
 if(profile.length<5||profile.some(([row,a,b],i)=>!(a<b&&a>=0&&b<=sideView.width&&
  row>=0&&row<sideView.height&&(!i||row>profile[i-1][0]))))throw Error('Bad boot profile');
 function end(view,[a,b,row],z,sign){
  const k=sign*z/8000;
  const x=-sign*toWorld(view,(a+b)/2,k)/view.scale;
  const radius=(b-a)*(1-k)/(2*view.scale);
  const y=view.level-(row-view.height/2)*(1-k)/view.scale;
  return {x,y,z,radius};
 }
 let near=0,edges,tip,backEdge;
 for(let pass=0;pass<5;pass++){
  const depth=p=>direction*toWorld(sideView,p,near/8000)/sideView.scale;
  edges=profile.map(([,a,b])=>[depth(a),depth(b)].sort((u,v)=>u-v));
  tip=end(front,toe,Math.max(...edges.map(p=>p[1])),1);
  backEdge=end(back,heel,Math.min(...edges.map(p=>p[0])),-1);
  near=direction*(tip.x+backEdge.x)/2;
 }
 return {toe:tip,heel:backEdge,edges,sideView};
}

function bootLast(views,side,footwear,leg){
 const feet=Object.entries(footwear).filter(([k])=>k==='Left'||k==='Right')
  .map(([name,source])=>[name,footAxis(views,name,source)]);
 const {toe,heel,edges,sideView}=new Map(feet).get(side);
 const levels=feet.flatMap(([,f])=>[f.toe.y,f.heel.y]).sort((a,b)=>a-b);
 const ground=(levels[1]+levels[2])/2;
 const pow=(v,p)=>Math.sign(v)*Math.abs(v)**p;
 const path=footwear[side].profile;
 const rows=path.map(([row],i)=>{
  const [lo,hi]=edges[i];
  const factor=1-Math.abs(heel.x)/8000;
  const y=ground+(path.at(-1)[0]-row)*factor/sideView.scale;
  const trim=clamp((y-ground-17)/55,0,1);
  const welt=i===path.length-4||i===path.length-3;
  const hidden=shaft(leg,y);
  const outline=hidden??circle.map(([u,v])=>{
   // The sole is wider at the ball than at the heel and narrows at
   // the instep. Hold the shaft over the heel as the toe box recedes.
   const exponent=.64+.36*trim;
   const z=(lo+hi)/2+(hi-lo)/2*pow(v,exponent);
   const t=clamp((z-heel.z-52)/(toe.z-heel.z-100),0,1);
   const x=heel.x+(toe.x-heel.x)*t;
   const width=heel.radius+(toe.radius-heel.radius)*t;
   const waist=Math.exp(-(((z+15)/42)**2));
   const radius=width*(1-.09*trim-.075*waist)+(welt?1.5:0);
   const lift=clamp(1-(y-ground)/20,0,1)*(6*waist+3*clamp((z-toe.z+30)/30,0,1));
   return [x+radius*pow(u,exponent),y+lift,z];
  });
  const xs=outline.map(p=>p[0]),xmin=Math.min(...xs),xmax=Math.max(...xs);
  const zs=outline.map(p=>p[2]),minZ=Math.min(...zs),maxZ=Math.max(...zs);
  return {row,center:[(xmin+xmax)/2,y,(minZ+maxZ)/2],outline,width:xmax-xmin,depth:maxZ-minZ,
   profile:sideView.name,side:{edges:path[i].slice(1),basis:Array(2).fill(hidden?'estimated':'picked')},
   strip:welt?'welt':i>path.length-3?'sole':'boot'};
 });
 return {heel,toe,ground,rows};
}
