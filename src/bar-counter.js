'use strict';
// Olin Marr's end of the counter in the arrivals bar. One painting of the
// empty room is projected from the stool beside Rook's, and the oak, the mug
// and the change are solid. A mark is [along the counter, across it, height]:
// zero across is the drinkers' edge and the bartender's edge is at .72.
const barCounter=(()=>{
 const hall=arrivalHall,{root,blank,push,pipe,bend,backdrop,clothArt}=hall.kit,art='art/hearth-counter.webp',top=1.10,width=.72;
 const now=()=>hearthRain.plate(art);
 const c=.467,s=.884,off=-.347;
 hall.plates.counter={get art(){return now()},eye:[0,1.40,0],pitch:-.060,fov:.60,lamps:[[-1.05,2.05,-1.55,1.55],[-.25,2.15,-.10,.85],[.95,1.95,-2.6,1.05]]};
 const way=(along,across,up=0)=>[c*along-s*across,up,-(s*along+c*across)];
 const at=(along,across,up)=>{const q=way(along,across-off,up);return q};
 // Lathe-turned metal: outline points are [radius, height].
 function turned(m,p,profile,tone,n=40){
  const ring=profile.map(([r,y],i)=>{
   const a=profile[Math.max(0,i-1)],b=profile[Math.min(profile.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nr=(b[1]-a[1])/d,ny=-(b[0]-a[0])/d;
   return Array.from({length:n+1},(_,k)=>{const t=k*2*Math.PI/n,x=Math.cos(t),z=Math.sin(t);return {p:V.add(p,[r*x,y,r*z]),n:[nr*x,ny,nr*z]}});
  });
  for(let i=0;i+1<ring.length;i++)for(let k=0;k<n;k++)for(const q of [ring[i][k],ring[i+1][k+1],ring[i][k+1],ring[i][k],ring[i+1][k],ring[i+1][k+1]])push(m,q.p,q.n,tone,[-1,-1]);
 }
 const mugAt=at(1.79,.21,top),cloth=[1.25,.50];
 const coins=[[1.405,.400],[1.438,.417],[1.470,.402]],push_=.170;
 // The painted oak carries its own lamplight. Things on it shade it.
 const shades=[[mugAt[0],mugAt[2],.062,.62],[mugAt[0]+.03,mugAt[2]-.03,.12,.34]];
 function board(){
  const m=blank(now()),step=.03,rows=[],soft=([x,,z])=>{let k=1;for(const [a,b,r,w] of shades)k*=1-w*Math.exp(-1.6*((x-a)**2+(z-b)**2)/r**2);return Array(3).fill(.30*k)};
  for(let i=0;i<=62;i++)rows.push(Array.from({length:25},(_,j)=>{const along=i<44?.30+i*step:1.62+(i-44)*.25,p=at(along,width*j/24,top);return {p,uv:hall.spot('counter',p)}}));
  for(let i=0;i+1<rows.length;i++)for(let j=0;j<24;j++)for(const [a,b] of [[i,j],[i+1,j+1],[i,j+1],[i,j],[i+1,j],[i+1,j+1]]){const q=rows[a][b];push(m,q.p,[0,1,0],soft(q.p),q.uv)}
  return m;
 }
 function mug(){
  const m=blank(null,{closedSolids:true});delete m.surfaceAtlas;const steel=[.235,.25,.27],dark=[.07,.072,.076];
  turned(m,mugAt,[[.001,.001],[.037,.001],[.0405,.004],[.041,.012],[.041,.086],[.0425,.092],[.0415,.095],[.0385,.093],[.0378,.086]],steel,48);
  turned(m,mugAt,[[.0378,.086],[.0375,.062],[.001,.062]],dark,48);
  const d=V.unit(way(.55,-.85));
  pipe(m,bend([[.040,.078],[.074,.078],[.074,.022],[.040,.022]].map(([r,y])=>V.add(mugAt,[d[0]*r,y,d[2]*r])),.016,6),.0052,steel,12);
  return m;
 }
 function coin(){
  const m=blank(null,{closedSolids:true});delete m.surfaceAtlas;
  turned(m,[0,0,0],[[.0001,.0002],[.0128,.0002],[.0132,.0008],[.0132,.0020],[.0125,.0025],[.0113,.0025],[.0108,.0021],[.0001,.0021]],[.25,.19,.10],36);return m;
 }
 // A linen cloth folded twice, with the creases of a long shift.
 function towel(){
  const m=blank(clothArt),nx=34,nz=24,tone=[.40,.345,.275],a=.40;
  const p=(x,z,layer)=>{
   const edge=Math.min(1,Math.min(.5-Math.abs(x),.5-Math.abs(z))*9),h=.0035+.0065*layer+.0028*Math.sin(9*x+4*z+layer)*Math.sin(7*z-3*x)+.0045*Math.exp(-(((x-.2*z-.1)/.10)**2)),w=.205-.024*layer,d=.150-.020*layer;
   const X=x*w+.004*Math.sin(11*z+layer),Z=z*d+.005*Math.sin(9*x+2*layer);return [X*Math.cos(a)+Z*Math.sin(a),h*Math.sqrt(Math.max(0,edge)),Z*Math.cos(a)-X*Math.sin(a)];
  };
  for(let layer=0;layer<3;layer++)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)for(const [k,l] of [[i,j],[i+1,j+1],[i+1,j],[i,j],[i,j+1],[i+1,j+1]]){
   const x=k/nx-.5,z=l/nz-.5,q=p(x,z,layer),e=.01,n=V.unit(V.cross(V.sub(p(x,z+e,layer),p(x,z-e,layer)),V.sub(p(x+e,z,layer),p(x-e,z,layer))));push(m,q,n[1]<0?V.mul(n,-1):n,tone,[(x*1.6+8)%1,(z*1.2+8)%1]);
  }
  return m;
 }
 const meshes=new Map(),keep=(key,make)=>{if(!meshes.has(key))meshes.set(key,make());return meshes.get(key)};
 function draw({slide=0,wipe=[0,0]}={}){
  const r=renderer,put=(key,make,mode,p=[0,0,0])=>r.mesh('bar counter '+key,()=>keep(key,make),hall.toWorld(p),1,root,mode);
  put('painting '+now(),()=>backdrop('counter'),30);put('oak '+now(),board,30);put('mug',mug,17);put('towel',towel,11,at(cloth[0]+wipe[0],cloth[1]+wipe[1],top));
  for(const [i,[along,across]] of coins.entries())r.mesh('bar counter coin '+i,()=>keep('coin',coin),hall.toWorld(at(along,across-push_*slide,top)),1,root,17);
 }
 const preload=()=>[now(),clothArt].forEach(path=>Art.cache(path)),ready=()=>[now(),clothArt].every(path=>!!Art.image(path));
 return {get art(){return now()},at,way,top,width,cloth,coins,push:push_,mugAt,draw,mug,towel,preload,ready};
})();
