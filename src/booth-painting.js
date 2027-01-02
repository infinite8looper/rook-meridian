'use strict';
// Kade's window booth is one painting, seen from the painter's eye. Every
// shot at the table zooms inside it, so the bar keeps its lamps, its leather
// and its port from the doorway to the last table.
const boothPainting=(()=>{
 const W=1672,H=941,shape=W/H,fov=.62,k=Math.tan(fov/2),table=.780,far=-12.6;
 const eye=[-16.62,1.27,20.0],lens=lookAt(eye,[-14,1,19.9],fov),[right,up,ahead]=lens.basis;
 const wet='art/hearth-booth.webp',dry='art/hearth-booth-dry.webp',art=()=>hearthRain.evening()?wet:dry;
 const ray=(x,y)=>V.add(ahead,V.add(V.mul(right,(2*x/W-1)*k*shape),V.mul(up,(1-2*y/H)*k)));
 const spot=q=>{const d=V.sub(q,eye),n=V.dot(d,ahead);return [.5+V.dot(d,right)/n/k/shape/2,.5-V.dot(d,up)/n/k/2]};
 const onTable=(x,y)=>{const d=ray(x,y);return V.add(eye,V.mul(d,(table-eye[1])/d[1]))};
 const upright=(x,y,depth)=>{const d=ray(x,y);return V.add(eye,V.mul(d,(depth-eye[0])/d[0]))};
 const paper=.30,fill=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
 const sheet=(m,rows,normal,shade=()=>paper)=>{
  for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<rows[j].length;i++)for(const [a,b] of [[j,i],[j+1,i+1],[j,i+1],[j,i],[j+1,i],[j+1,i+1]]){
   // The live renderer takes the shade from the tag, the Canvas one from the color.
   // Reprojecting the left edge can give -6e-16. Canvas treats a negative
   // first U as an untextured triangle, leaving a grey seam in close shots.
   const q=rows[a][b],tone=shade(q),[u,v]=spot(q);
   m.p.push(...q);m.n.push(...normal);m.c.push(tone,tone,tone);m.e.push(tone/paper-1);m.uv.push(clamp(u,0,1),clamp(v,0,1));
  }
 };
 const blank=path=>({p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:path});
 const meshes=new Map(),keep=(key,make)=>{if(!meshes.has(key))meshes.set(key,make());return meshes.get(key)};
 function room(path){
  const m=blank(path);sheet(m,Array.from({length:19},(_,j)=>fill([0,j*H/18],[W,j*H/18],32).map(([x,y])=>upright(x,y,far))),[-1,0,0]);return m;
 }
 // The painted top lies at the height of the real one. Sleeves rest on it and
 // laps go under it. Each hand and cup leaves a soft shadow in the varnish.
 const rim=[[0,640],[70,614],[139,588],[168,586],[1066,586],[1092,590],[1112,602],[1212,694],[1226,712],[1228,728],[1218,742],[1194,749],[1000,752],[0,752]];
 const rests=[[-13.96,20.55,.07],[-14.22,20.56,.08],[-14.237,20.438,.065],[-14.31,19.72,.06],[-14.42,19.70,.06],[-14.53,19.68,.07],[-14.34,19.84,.07],[-14.24,20.0,.08]];
 function top(path){
  const m=blank(path),middle=[560,668],edge=[];
  for(let i=0;i<rim.length;i++)edge.push(...fill(rim[i],rim[(i+1)%rim.length],10).slice(0,-1));
  edge.push(edge[0]);
  const shade=([x,,z])=>rests.reduce((v,[a,b,r])=>v*(1-.55*Math.exp(-((x-a)**2+(z-b)**2)/r**2)),paper);
  sheet(m,Array.from({length:31},(_,j)=>edge.map(q=>onTable(middle[0]+(q[0]-middle[0])*j/30,middle[1]+(q[1]-middle[1])*j/30))),[0,1,0],shade);
  // The brass lip hangs below the near edge.
  const lip=[...fill([0,752],[1000,752],20),...fill([1000,752],[1194,749],5).slice(1),[1218,742],[1228,728]],drop=[...Array(21).fill(29),29,29,29,29,29,25,14];
  sheet(m,[0,1].map(t=>lip.map(([x,y],i)=>upright(x,y+t*drop[i],onTable(x,y)[0]))),[-1,0,0]);
  return m;
 }
 // Rook's cup is the pressed one from the modelled booth, handle and all.
 function cup(){
  const from=Landmarks.hearthBarRoom(),[{x,z}]=hearthBoothCups,o=hearthBarOrigin,m={p:[],n:[],c:[],e:[],closedSolids:true};
  for(let i=0;i<from.p.length;i+=9){
   let inside=true;
   for(let j=i;j<i+9;j+=3)inside&&=Math.hypot(from.p[j]+o[0]-x,from.p[j+2]+o[2]-z)<.125&&from.p[j+1]+o[1]>table-.002&&from.p[j+1]+o[1]<table+.16;
   if(inside)for(let j=i;j<i+9;j++){m.p.push(from.p[j]);m.n.push(from.n[j]);m.c.push(from.c[j]*(renderer.gl?[.62,.56,.50]:[.20,.19,.18])[j%3])}
   if(inside)m.e.push(...from.e.slice(i/3,i/3+3));
  }
  return m;
 }
 // A shot is a point at the table and an angle, kept inside the painting.
 const lamps=[[-15.55,2.05,21.25,1.10],[-15.35,2.20,18.75,.72],[-13.25,1.42,20.25,.50]];
 // Where in a painting a view may look before its side shows. The view that
 // turns and tilts at once shows most in its corners, so all four must land on
 // the painting. It gives up the turn first, and the tilt only if it must.
 function within([u,v],axes,edge,half,wide){
  const shows=(x,y)=>{
   const [r,h,n]=axes,look=V.add(n,V.add(V.mul(r,(2*x-1)*edge*shape),V.mul(h,(1-2*y)*edge))),view=lookAt([0,0,0],look,1).basis;
   return [[-1,-1],[1,-1],[-1,1],[1,1]].every(([a,b])=>{const d=V.add(view[2],V.add(V.mul(view[0],a*half*wide),V.mul(view[1],b*half))),z=V.dot(d,n);return Math.abs(V.dot(d,r)/z)<edge*shape*.994&&Math.abs(V.dot(d,h)/z)<edge*.994});
  };
  const most=(from,ok)=>{if(ok(from))return from;let a=.5,b=from;for(let i=0;i<14;i++){const m=(a+b)/2;if(ok(m))a=m;else b=m}return a};
  const y=most(v,y=>shows(.5,y));return [most(u,x=>shows(x,y)),y];
 }
 function camera(aim,angle){
  const surface=renderer.canvas,wide=surface?.clientWidth/Math.max(1,surface?.clientHeight)||shape,framing=Math.max(1,Math.min(1.46,1.6/wide));
  const zoom=Math.min(.985,.985*shape/wide,Math.tan(angle/2)*framing/k),[x,y]=within(spot(aim),lens.basis,k,k*zoom,wide);
  return Object.assign(lookAt(eye,V.add(eye,ray(x*W,y*H)),2*Math.atan(k*zoom)),{enclosedWorkroom:true,closeupDetail:true,surfacePan:.5,surfaceTilt:.45,workLamps:lamps});
 }
 function render(camera,clock,dress){
  const r=renderer,path=art(),put=(name,make,mode,at=[0,0,0])=>r.mesh('Hearth booth '+name,make,at,1,V.basis(),mode);
  r.fog=null;r.spaceDust=null;
  r.begin(camera,path,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,clock);
  roomShader.around(r,'hearth',()=>{
   put('room '+path,()=>keep('room'+path,()=>room(path)),30);put('table '+path,()=>keep('top'+path,()=>top(path)),30);
   mug();dress();
  });
  r.finish(true);
 }
 // His hand keeps the same grip at every table, so the cup goes with him.
 const mug=(lift=0)=>{const r=renderer;r.mesh('Hearth booth cup',()=>keep(r.gl?'cup':'cup canvas',cup),V.add(hearthBarOrigin,[0,lift,0]),1,V.basis(),r.gl?26:17)};
 const preload=()=>{Art.cache(art());roomShader.prepare(renderer,'hearth')},ready=()=>!!Art.image(art());
 return {eye,lens,camera,within,render,mug,preload,ready,art,spot,onTable};
})();
