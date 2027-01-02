'use strict';
// The receiving hall behind the eastern apron at Hearth. Two paintings of the
// empty hall hang behind a solid trolley, counter and cast. Each painting is
// projected from the point it was painted from, so a camera that turns or
// zooms at that point always finds it in register.
// Marks use the service stair's frame: x right, y up and z toward the viewer.
const arrivalHall=(()=>{
 const {toWorld,facing,origin,yaw}=serviceStairs,root=V.basis(yaw),mirror=q=>[-q[0],q[1],q[2]],aspect=1672/941;
 const plates={
  bay:{art:'art/hearth-hall-bay.webp',eye:[0,1.65,3.55],pitch:-.116,fov:.84},
  desk:{art:'art/hearth-hall-desk.webp',eye:[0,1.60,1.80],pitch:-.107,fov:.55}
 };
 const clothArt='art/deck-twill.webp',woolArt='art/arrival-wool.webp';
 const lamps={bay:[[-2.0,2.35,1.9,2.05],[2.9,2.0,2.3,1.45],[.5,2.7,-1.9,1.05]],desk:[[-1.35,2.25,1.35,1.30],[1.7,1.9,1.5,.92],[.1,2.6,-1.9,.95]]};
 // The cast stands behind the counter's far edge.
 const counterTop=1.0,bed=.80,cart={bay:[0,0,0],desk:[.42,0,-3.1]};
 function lens(name){
  const {eye,pitch,fov}=plates[name],f=[0,Math.sin(pitch),-Math.cos(pitch)],r=[1,0,0],u=V.cross(r,f),k=Math.tan(fov/2);
  return {eye,f,r,u,k};
 }
 // Where a direction from the painter's eye falls on the painting, and back.
 function ray(name,u,v){const {f,r,u:up,k}=lens(name);return V.add(f,V.add(V.mul(r,(2*u-1)*k*aspect),V.mul(up,(1-2*v)*k)))}
 function spot(name,q){
  const {eye,f,r,u,k}=lens(name),d=V.sub(q,eye),n=V.dot(d,f);
  return [.5+V.dot(d,r)/n/k/aspect/2,.5-V.dot(d,u)/n/k/2];
 }
 const blank=(atlas,more)=>({p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:atlas,...more});
 function push(m,q,n,c,uv){m.p.push(...mirror(q));m.n.push(...mirror(n));m.c.push(...c);m.e.push(0);m.uv.push(...uv)}
 function patch(m,rows,normal,tone){
  for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<rows[j].length;i++)
   for(const [a,b] of [[j,i],[j+1,i+1],[j,i+1],[j,i],[j+1,i],[j+1,i+1]]){const {p,uv}=rows[a][b];push(m,p,normal,tone(p),uv)}
 }
 const paper=.30;
 function backdrop(name){
  const m=blank(plates[name].art),{eye,f}=lens(name),nx=32,ny=18,far=13;
  patch(m,Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>({p:V.add(eye,V.mul(ray(name,i/nx,j/ny),far)),uv:[i/nx,j/ny]}))),V.mul(f,-1),()=>[paper,paper,paper]);
  return m;
 }
 // The floor under the cast carries the painting too, darkened where feet
 // and wheels meet it.
 function floor(name,spots){
  const m=blank(plates[name].art),step=.05,[x0,x1,z0,z1]=name==='bay'?[-2.6,2.9,-1.6,1.5]:[-1.6,2.3,-4.3,-2.0],nx=Math.round((x1-x0)/step),nz=Math.round((z1-z0)/step);
  const shade=([x,,z])=>{
   let k=1;for(const [a,b,rx,rz,s] of spots){const d=((x-a)/rx)**2+((z-b)/rz)**2;k*=1-s*Math.exp(-1.7*d)}
   // Fade out before the edge of the patch.
   return Array(3).fill(paper*k);
  };
  patch(m,Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{const p=[x0+i*step,.002,z0+j*step];return {p,uv:spot(name,p)}})),[0,1,0],shade);
  return m;
 }
 // The painted counter stands in front of anybody behind it.
 function counter(){
  const m=blank(plates.desk.art),{eye}=lens('desk'),edge=u=>u<.150?.862+.02*u:u<.166?.865+(u-.150)*2.6:.905+.008*(u-.166),nx=60,ny=6;
  const at=(u,v)=>{const d=ray('desk',u,v),k=(counterTop-eye[1])/d[1];return {p:V.add(eye,V.mul(d,k)),uv:[u,v]}};
  patch(m,Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{const u=i/nx,e=edge(u);return at(u,e+(1-e)*j/ny)})),[0,1,0],()=>[paper,paper,paper]);
  return m;
 }
 // Bent steel tube with round shoulders, and the small solid parts.
 function pipe(m,path,r,tone,n=10){
  const rings=path.map((q,i)=>{
   const t=V.unit(V.sub(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)])),a=V.unit(V.cross(t,Math.abs(t[1])>.9?[1,0,0]:[0,1,0])),b=V.cross(t,a);
   return Array.from({length:n},(_,k)=>{const s=k*2*Math.PI/n,d=V.add(V.mul(a,Math.cos(s)),V.mul(b,Math.sin(s)));return {p:V.add(q,V.mul(d,r)),d}});
  });
  for(let i=0;i+1<rings.length;i++)for(let k=0;k<n;k++){
   const l=(k+1)%n;for(const q of [rings[i][k],rings[i+1][l],rings[i+1][k],rings[i][k],rings[i][l],rings[i+1][l]])push(m,q.p,q.d,tone,[-1,-1]);
  }
  for(const [ring,end,s] of [[rings[0],path[0],-1],[rings.at(-1),path.at(-1),1]]){
   const d=V.mul(V.unit(V.sub(path.at(-1),path[0])),s);
   for(let k=0;k<n;k++)for(const q of [end,ring[k].p,ring[(k+1)%n].p])push(m,q,d,tone,[-1,-1]);
  }
 }
 function bend(points,r,steps=6){
  const out=[points[0]];
  for(let i=1;i+1<points.length;i++){
   const [a,b,c]=points.slice(i-1,i+2),p=V.add(b,V.mul(V.unit(V.sub(a,b)),r)),q=V.add(b,V.mul(V.unit(V.sub(c,b)),r));
   for(let k=0;k<=steps;k++){const t=k/steps;out.push(V.add(V.mul(p,(1-t)**2),V.add(V.mul(b,2*t*(1-t)),V.mul(q,t*t))))}
  }
  return [...out,points.at(-1)];
 }
 // A solid with a soft shoulder: every side is a superellipse.
 function pillow(m,at,size,tone,round=.35,tile=null,nu=40,nv=20){
  const sg=(v,e)=>Math.sign(v)*Math.abs(v)**e,q=(i,j)=>{
   const a=i*2*Math.PI/nu,b=(j/nv-.5)*Math.PI,cb=sg(Math.cos(b),round),n=[sg(Math.cos(b),2-round)*sg(Math.cos(a),2-round)/size[0],sg(Math.sin(b),2-round)/size[1],sg(Math.cos(b),2-round)*sg(Math.sin(a),2-round)/size[2]];
   return {p:V.add(at,[size[0]*cb*sg(Math.cos(a),round),size[1]*sg(Math.sin(b),round),size[2]*cb*sg(Math.sin(a),round)]),n:V.unit(n)};
  };
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)for(const [a,b] of [[i,j],[i+1,j+1],[i+1,j],[i,j],[i,j+1],[i+1,j+1]]){
   const v=q(a,b);push(m,v.p,v.n,tone,tile?[(v.p[0]*tile+8)%1,(v.p[2]*tile+v.p[1]*tile+8)%1]:[-1,-1]);
  }
 }
 const steel=[.064,.068,.074],dark=[.028,.029,.031],bright=[.100,.106,.114],rubber=[.018,.018,.019];
 const sill=.70,half=.30,ends=[-1.02,1.04];
 // A scissor trolley: tray, two side rails, end grips and four castors.
 function frame(){
  const m=blank(null,{closedSolids:true}),[a,b]=ends;delete m.surfaceAtlas;
  pipe(m,bend([[0,sill,half],[b,sill,half],[b,sill,-half],[a,sill,-half],[a,sill,half],[.001,sill,half]],.07),.021,steel,12);
  pipe(m,bend([[0,.24,half-.03],[.78,.24,half-.03],[.78,.24,.03-half],[-.76,.24,.03-half],[-.76,.24,half-.03],[.001,.24,half-.03]],.05),.018,steel);
  for(const z of [half-.045,.045-half]){
   pipe(m,[[-.70,.25,z],[.70,sill-.02,z]],.015,bright);pipe(m,[[.72,.25,z*.92],[-.68,sill-.02,z*.92]],.015,steel);
   pipe(m,[[.01,.47,z-.02],[.01,.47,z+.02]],.022,bright,12);
  }
  for(const z of [half+.048,-half-.048]){
   // The near rail stays folded down on Rook's side of the patient.
   const up=z<0?.19:.13,from=-.30,to=.66;
   pipe(m,bend([[from,sill,z],[from,sill+up,z],[to,sill+up,z],[to,sill,z]],.055),.0125,bright,12);
   for(const x of [from,to])pipe(m,[[x,sill-.035,z],[x,sill+.02,z]],.021,steel);
  }
  // Footboard rail that catches his boot, and grips for the porters.
  pipe(m,bend([[b,sill,half-.03],[b+.04,sill+.25,half-.03],[b+.04,sill+.25,.03-half],[b,sill,.03-half]],.06),.0165,bright,12);
  pipe(m,bend([[a,sill,half-.03],[a-.05,sill+.20,half-.03],[a-.05,sill+.20,.03-half],[a,sill,.03-half]],.06),.0165,bright,12);
  for(const z of [-.13,.13])pipe(m,[[b+.04,sill+.25,z-.055],[b+.04,sill+.25,z+.055]],.021,rubber,14);
  for(const x of [-.70,.72])for(const z of [half-.03,.03-half]){
   pipe(m,[[x,.24,z],[x+.015,.15,z]],.016,dark);for(const s of [-1,1])pipe(m,[[x+.015,.17,z+s*.022],[x+.03,.075,z+s*.022]],.007,steel,6);
   pipe(m,[[x+.03,.075,z-.016],[x+.03,.075,z+.016]],.075,rubber,22);pipe(m,[[x+.03,.075,z-.018],[x+.03,.075,z+.018]],.040,bright,16);
  }
  return m;
 }
 const linen=[.43,.35,.245];
 function mattress(){
  const m=blank(clothArt);pillow(m,[.01,bed-.045,0],[1.01,.045,half-.006],linen,.16,2.6,72,18);
  pillow(m,[-.735,bed+.030,0],[.20,.045,.235],[.52,.43,.31],.52,3.1);return m;
 }
 // The rescue blanket follows the chest, legs and feet, then hangs over the
 // sides. Loose folds run across it from the belt.
 const strap=.44;
 // His measured height above the mattress in centimetres, every 5 cm from
 // the ribs to the toes and from the far side to the near one, bridged the
 // way slack cloth bridges the gap between two legs.
 const under=[[3,11,14,16,19,20,21,21,21,20,14,10,3],
  [3,11,14,16,19,20,21,21,21,20,14,10,3],
  [3,11,14,16,19,20,21,21,21,20,14,10,3],
  [3,11,14,16,19,20,21,21,21,20,14,10,3],
  [3,11,14,16,19,20,21,21,21,20,14,10,3],
  [6,14,14,17,19,20,21,19,17,15,12,9,3],
  [8,16,15,18,19,20,21,21,23,18,16,10,3],
  [6,14,15,18,18,20,21,21,23,22,15,11,3],
  [3,11,16,19,19,19,21,22,23,22,16,11,3],
  [3,11,16,19,20,20,22,23,20,18,15,11,3],
  [3,11,15,19,20,21,22,23,23,24,20,11,3],
  [3,10,15,19,19,21,22,26,27,26,21,11,3],
  [3,11,17,20,21,21,23,26,28,26,21,11,3],
  [3,9,12,17,18,18,21,26,27,26,21,11,3],
  [3,8,11,16,18,17,18,23,26,25,18,11,3],
  [3,7,10,16,16,14,15,18,21,21,17,11,3],
  [3,7,10,15,15,13,13,16,18,18,15,11,3],
  [3,7,9,14,15,13,12,14,17,17,13,10,3],
  [3,7,10,15,15,14,12,14,17,17,13,10,3],
  [3,8,11,15,16,14,12,13,17,16,13,10,3],
  [3,10,14,16,17,15,13,13,16,16,16,16,3],
  [3,11,24,26,23,18,15,16,20,26,26,24,3],
  [3,11,31,31,28,17,14,15,20,26,26,24,3],
  [3,10,15,16,15,12,11,11,12,14,20,17,3],
  [3,8,9,9,9,8,7,7,8,8,9,9,3]];
 // A cubic spline through that relief hangs like heavy cloth.
 function relief(x,z){
  const u=(x+.2)/.05,v=(z+.3)/.05,i=Math.floor(u),j=Math.floor(v),w=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6],a=w(u-i),b=w(v-j);
  let y=0;for(let m=0;m<4;m++)for(let n=0;n<4;n++)y+=a[m]*b[n]*(under[clamp(i+m-1,0,24)][clamp(j+n-1,0,12)]);
  return y*.01;
 }
 function lay(x,z){
  const fold=.0065*Math.sin(15*x+13*z+2.6*Math.sin(5*x))+.0045*Math.sin(23*x-29*z+1.9*Math.sin(9*z))+.0020*Math.sin(17*z+31*x);
  const near=Math.exp(-(((x-strap)/.05)**2));
  return bed+relief(x,z)+.017-.008*near+fold*(1-.7*near);
 }
 function drape(x,t){
  // t runs over the top between -1 and 1 and down the sides beyond that.
  const lip=half+.012,z=Math.min(Math.abs(t),1)*lip,down=Math.max(0,Math.abs(t)-1),s=Math.sign(t)||1;
  const hang=down*(lay(x,s*lip)-bed+.052+.014*Math.sin(11*x+s)+.008*Math.sin(29*x)),wave=down*.012*Math.sin(37*x+3*Math.sin(7*x)+s*1.4);
  return [x,lay(x,s*z)-hang-(down?.004:0),s*(z+.004*Math.min(1,down*4)+wave)];
 }
 let wool=null;
 function blanket(){
  if(wool)return wool;
  const m=blank(woolArt),nx=150,nt=72,x0=.085,x1=1.015,T=2,rows=[],rust=[.33,.165,.095];
  for(let j=0;j<=nt;j++)rows.push(Array.from({length:nx+1},(_,i)=>{
   const t=-T+2*T*j/nt,x=x0+(x1-x0)*i/nx+.010*Math.sin(9*t)*(i===0?1:0),e=.004,p=drape(x,t);
   p[1]+=.020*Math.exp(-(((i-5)/4)**2));
   const n=V.unit(V.cross(V.sub(drape(x,t+e),drape(x,t-e)),V.sub(drape(x+e,t),drape(x-e,t))));return {p,n:n,t,x};
  }));
  for(let j=0;j<nt;j++)for(let i=0;i<nx;i++)for(const [a,b] of [[j,i],[j+1,i+1],[j,i+1],[j,i],[j+1,i],[j+1,i+1]]){
   const q=rows[a][b],edge=Math.abs(q.t)>1.9?.72:1,pile=.86+.14*Math.sin(61*q.x+47*q.t)*Math.sin(83*q.x-29*q.t);
   push(m,q.p,q.n,rust.map(v=>v*edge*pile),[(q.x*3.1+8)%1,(q.t*1.05+8)%1]);
  }
  return wool=m;
 }
 // Rook's own belt, buckled over the splinted shin.
 function belt(){
  const m=blank(null,{});delete m.surfaceAtlas;
  const leather=[.085,.045,.028],w=.021,n=54;
  for(let i=0;i<n;i++){
   const at=(k,s)=>{const t=-1.75+3.5*k/n,q=drape(strap+s*w,t),up=Math.abs(t)<1?[0,.006,0]:[0,0,Math.sign(t)*.006];return V.add(q,up)};
   const a=at(i,-1),b=at(i,1),c=at(i+1,1),d=at(i+1,-1),nn=V.unit(V.cross(V.sub(d,a),V.sub(b,a)));
   for(const q of [a,c,b,a,d,c])push(m,q,nn,leather,[-1,-1]);
  }
  const y=lay(strap,.10)+.013,brass=[.55,.40,.19];
  pipe(m,bend([[strap,y,.065],[strap+.030,y,.065],[strap+.030,y-.012,.135],[strap-.030,y-.012,.135],[strap-.030,y,.065],[strap+.001,y,.065]],.008,3),.0042,brass,8);
  pipe(m,[[strap-.026,y-.004,.10],[strap+.026,y-.004,.10]],.003,brass,8);return m;
 }
 // Brass thumb reader on a short pedestal, high enough to clear a caption.
 const reader=[-.090,counterTop+.12,0.133];
 function box(m,lo,hi,tone,slope=0){
  const c=(x,y,z)=>[x?hi[0]-(y?slope:0):lo[0]+(y?slope:0),y?hi[1]:lo[1],z?hi[2]-(y?slope:0):lo[2]+(y?slope:0)];
  for(const [a,b,d,e] of [[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]].map(q=>q.map(v=>c(...v)))){
   const n=V.unit(V.cross(V.sub(b,a),V.sub(d,a)));for(const q of [a,d,b,a,e,d])push(m,q,n,tone,[-1,-1]);
  }
 }
 function readerBox(){
  const m=blank(null,{closedSolids:true});delete m.surfaceAtlas;const [x,y,z]=reader,brass=[.095,.062,.027],worn=[.16,.112,.052],iron=[.050,.034,.017];
  box(m,[x-.066,counterTop,z-.050],[x+.066,counterTop+.012,z+.050],iron,.003);box(m,[x-.036,counterTop+.012,z-.028],[x+.036,y,z+.028],brass,.004);
  box(m,[x-.075,y,z-.058],[x+.075,y+.010,z+.058],iron);box(m,[x-.070,y+.010,z-.053],[x+.070,y+.046,z+.053],brass,.007);
  pipe(m,bend([[x,y+.047,z-.034],[x+.044,y+.047,z-.034],[x+.044,y+.047,z+.034],[x-.044,y+.047,z+.034],[x-.044,y+.047,z-.034],[x+.001,y+.047,z-.034]],.006,3),.0042,worn,8);
  for(const s of [-1,1])for(const q of [-1,1])pipe(m,[[x+s*.057,y+.045,z+q*.041],[x+s*.057,y+.048,z+q*.041]],.0035,worn,8);
  return m;
 }
 // The admission form lies over the glass. It rises on the brass rim and
 // droops past the edges. The light comes through where the thumb presses.
 function form(level){
  const m=blank(null,{});delete m.surfaceAtlas;const [x,y,z]=reader,nx=20,nz=24,w=.116,d=.126;
  const at=(i,k)=>{
   const u=(i/nx-.5)*w,v=(k/nz-.47)*d,over=Math.max(Math.abs(u)-.040,Math.abs(v)-.030,0),past=Math.max(Math.abs(u)-.050,Math.abs(v)-.042,0);
   return [x+u,y+.0484+.0045*clamp(over/.005,0,1)-9*past*past-.10*past,z+v];
  };
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
   const u=((i+.5)/nx-.5)*w,v=((k+.5)/nz-.47)*d,lit=Math.exp(-((u/.030)**2+(v/.023)**2)*1.1)*Math.max(0,level-.25);
   const print=(k===2||k===3)&&i>2&&i<11||k>17&&k%2===0&&i>1&&i<(k===22?10:18),frame=(i===4||i===15)&&k>=5&&k<=15||(k===5||k===15)&&i>=4&&i<=15;
   const ink=print?.42:frame?.58:1,tone=[.60*ink+.9*lit,.50*ink+.34*lit,.35*ink+.02*lit];
   const q=[at(i,k),at(i+1,k),at(i+1,k+1),at(i,k+1)];for(const n of [0,2,1,0,3,2])push(m,q[n],[0,1,0],tone,[-1,-1]);
  }
  return m;
 }
 const meshes=new Map(),keep=(key,make)=>{if(!meshes.has(key))meshes.set(key,make());return meshes.get(key)};
 let ground=null;
 function draw(r,name,{spots=[],trolley=true,level=0}={}){
  const put=(key,build,mode,at=[0,0,0])=>r.mesh('receiving hall '+key,build,toWorld(at),1,root,mode);
  put(name+' painting',()=>keep(name,()=>backdrop(name)),30);
  const key=name+JSON.stringify(spots);if(ground?.key!==key)ground={key,mesh:floor(name,spots)};
  put('floor '+key,()=>ground.mesh,30);
  if(name==='desk'){
   put('counter',()=>keep('counter',counter),30);put('reader',()=>keep('reader',readerBox),17);
   const glow=Math.round(level*8)/8;put('admission form '+glow,()=>keep('form '+glow,()=>form(glow)),30);
  }
  if(trolley){
   const at=cart[name];
   put('trolley',()=>keep('frame',frame),17,at);put('mattress',()=>keep('mattress',mattress),11,at);
   put('blanket',blanket,11,at);put('belt',()=>keep('belt',belt),11,at);
  }
 }
 function camera(name,{at=[.5,.5],fov}){
  const {eye}=lens(name),aim=V.add(eye,ray(name,...at));
  return Object.assign(lookAt(toWorld(eye),toWorld(aim),fov),{enclosedWorkroom:true,closeupDetail:true,surfacePan:.5,surfaceTilt:.45,
   workLamps:(plates[name].lamps||lamps[name]).map(([x,y,z,power])=>[...toWorld([x,y,z]),power])});
 }
 function render(name,view,clock,things,dress){
  const r=renderer;r.fog=null;r.spaceDust=null;
  r.begin(view,plates[name].art,'#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,clock);
  roomShader.around(r,'hearth',()=>{draw(r,name,things);dress?.()});r.finish(true);
 }
 const wheels=at=>[-.67,.75].flatMap(x=>[-.27,.27].map(z=>[at[0]+x,at[2]+z,.12,.09,.75])).concat([[at[0],at[2],1.05,.42,.42]]);
 const pictures=name=>[plates[name].art,clothArt,woolArt];
 const preload=()=>{roomShader.prepare(renderer,'hearth');Object.keys(plates).forEach(name=>pictures(name).forEach(path=>Art.cache(path)))};
 const ready=name=>pictures(name).every(path=>!!Art.image(path));
 return {plates,toWorld,facing,camera,render,preload,ready,wheels,cart,bed,lay,reader,counterTop,ray,spot,ends,sill,kit:{root,blank,push,pipe,bend,backdrop,clothArt}};
})();
