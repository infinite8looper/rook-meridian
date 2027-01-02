'use strict';
// The terraformers' canteen on Copper Reach. The table keeps the coordinates of
// the Hearth window booth, so the pilots' solved seats fit both rooms: x runs
// away from the camera toward the windows and z runs from right to left across
// the picture. Metres, with the deck at zero.
const canteenAtlas='copper-canteen/room/copper-canteen-materials';
const canteenPlate=0,canteenSteel=1,canteenRubber=2,canteenConcrete=3;
const canteenRoom={window:-7.4,solid:18.15,right:15.0,left:30.6,front:-20,roof:4.15,sill:.98,head:3.28};
const canteenTable={x0:-15.10,x1:-13.905,z0:19.27,z1:21.62,top:.780};
const canteenPiers=[18.15,20.95,23.75,26.55,29.35];
const canteenLamps=[[-7.98,2.42,20.95],[-7.98,2.42,18.15],[-7.98,2.42,23.75],[-7.98,2.42,26.55],[-13.55,2.30,15.42]];
const canteenScreen={at:[-15.62,2.02,15.30],w:1.34,h:.754};
const canteenDining=[[-9.90,20.66],[-10.35,23.35],[-10.6,26.1]];
// Papers and broadcasts drawn for this room.
const canteenSheets=new Map();
function canteenSheet(path){
 if(canteenSheets.has(path))return canteenSheets.get(path);
 const name=path.slice('copper-canteen/'.length);
 if(/^(room|dim|worn)\//.test(name)){
  // The same surfaces once the sun has left the windows, and steel that
  // years of sleeves and trays have dulled.
  const photo=Art.image('art/'+name.split('/')[1]+'.webp');if(!photo)return null;
  const tile=document.createElement('canvas');tile.width=photo.width;tile.height=photo.height;
  const g=tile.getContext('2d');g.drawImage(photo,0,0);
  // Trays and cloths have worn the brushing on the steel down to a dull sheen.
  const half=[tile.width/2,tile.height/2];
  g.globalAlpha=.55;g.fillStyle='#747a7d';g.fillRect(half[0],0,...half);g.globalAlpha=1;
  if(!name.startsWith('room/')){g.globalCompositeOperation='multiply';g.fillStyle=name.startsWith('dim/')?'#8e86a0':'#75777d';g.fillRect(0,0,tile.width,tile.height)}
  canteenSheets.set(path,tile);return tile;
 }
 const lonner=name==='wire',photo=Art.image(lonner?'art/lonner-file.webp':'art/copper-canteen-feed.webp');
 if(!photo)return null;
 const tile=document.createElement('canvas'),w=tile.width=1024,h=tile.height=576,g=tile.getContext('2d');
 g.imageSmoothingQuality='high';g.fillStyle='#172633';g.fillRect(0,0,w,h);
 const cover=(x,y,W,H,rise)=>{const k=Math.max(W/photo.width,H/photo.height),dw=photo.width*k,dh=photo.height*k;g.save();g.beginPath();g.rect(x,y,W,H);g.clip();g.drawImage(photo,x+(W-dw)/2,y+(H-dh)*rise,dw,dh);g.restore()};
 if(lonner){
  g.filter='saturate(.62)';cover(0,0,w,470,.10);g.filter='none';
  g.fillStyle='#842e27';g.fillRect(28,388,330,58);
  g.fillStyle='#f2efe6';g.textBaseline='middle';g.font='700 34px '+canteenType;g.fillText(DisplayNames.text('MERIDIAN WIRE'),46,419);
  const bar=g.createLinearGradient(0,0,w,0);bar.addColorStop(0,'#652d29');bar.addColorStop(.75,'#142a36');
  g.fillStyle=bar;g.fillRect(0,470,w,106);
  g.fillStyle='#eaf5f7';g.font='700 56px '+canteenType;g.fillText('Silas Lonner',34,525);
  g.font='28px '+canteenType;g.textAlign='right';g.fillText('Concord Security file',w-30,527);g.textAlign='left';
 }else cover(0,0,w,h,.4);
 g.fillStyle='rgba(5,18,25,.17)';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1.4);
 canteenSheets.set(path,tile);return tile;
}
const canteenType='"IBM Plex Mono",ui-monospace,Menlo,monospace';

function buildCopperCanteen(tools){
 const {mesh,box,tube,quad,cap,join}=tools,room=canteenRoom;
 const iron='#2a2f33',steel='#6b7175',pale='#8a9193',yellow='#96742a',cream='#b7ad97';
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const start=()=>{const m=mesh();m.surfaceAtlas=canteenAtlas;m.uv=[];return m};
 // Anything without a print keeps its own colour. Canvas culls by winding, so
 // every triangle has to run the same way round as its shading normal.
 const seal=m=>{
  for(let i=0;i<m.p.length/3*2;i++)m.uv[i]??=-1;
  for(let i=0;i<m.p.length;i+=9){
   const at=k=>[m.p[i+k],m.p[i+k+1],m.p[i+k+2]],face=V.cross(V.sub(at(3),at(0)),V.sub(at(6),at(0)));
   if(face[0]*(m.n[i]+m.n[i+3]+m.n[i+6])+face[1]*(m.n[i+1]+m.n[i+4]+m.n[i+7])+face[2]*(m.n[i+2]+m.n[i+5]+m.n[i+8])>=0)continue;
   for(const [part,n] of [['p',3],['n',3],['c',3],['uv',2],['e',1]]){const j=i/9*3*n;for(let k=0;k<n;k++)[m[part][j+n+k],m[part][j+2*n+k]]=[m[part][j+2*n+k],m[part][j+n+k]]}
  }
  return m;
 };
 const skin=(m,tile,size,shift,draw)=>{const from=m.p.length;draw();goldenSkin(m,from,tile,size,shift)};
 // Flat plating, split wherever the print folds back on itself.
 const sheet=(m,place,u0,u1,v0,v1,back,tile,size=2.4,shift=0)=>{
  const cuts=(a,b,k)=>{const out=[a];for(let q=Math.floor(a/size+k+1e-6)+1;(q-k)*size<b-1e-6;q++)out.push((q-k)*size);out.push(b);return out};
  const us=cuts(u0,u1,shift),vs=cuts(v0,v1,.12),zero=place(0,0),axes=[place(1,0),place(0,1)].map(p=>p.findIndex((x,n)=>x!==zero[n]));
  for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
   const from=m.p.length,[a,b,c,d]=[us[i-1],us[i],vs[j-1],vs[j]],side=[(a+b)/2/size+shift,(c+d)/2/size+.12].map(Math.floor);
   quad(m,place(a,c),place(b,c),place(b,d),place(a,d),'#4a5054',0,back);
   for(let k=from;k<m.p.length;k+=3){
    const fold=[0,1].map(n=>{const q=m.p[k+axes[n]]/size+[shift,.12][n]-side[n];return clamp(side[n]%2?1-q:q,0,1)});
    [m.uv[k/3*2],m.uv[k/3*2+1]]=atlasQuarter(tile,fold[0],1-fold[1]);
   }
  }
 };
 const put=(m,p,n,col,e,uv)=>{m.p.push(...p);m.n.push(...n);m.c.push(...col);m.e.push(e);m.uv.push(...uv)};
 // Turned part with smooth shading. Rows are [radius, height].
 const turned=(m,[x,y,z],rows,color,{sides=32,tile=null,e=0}={})=>{
  const col=typeof color==='string'?rgb(color):color,slope=rows.map((_,i)=>{const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l]});
  const point=(i,j)=>{
   const [r,h]=rows[i],a=2*Math.PI*j/sides,c=Math.cos(a),s=Math.sin(a),[out,up]=slope[i];
   put(m,[x+r*c,y+h,z+r*s],[out*c,up,out*s],col,e,tile==null?[-1,-1]:Math.abs(up)>.7?atlasQuarter(tile,.5+.45*c*r/rows[0][0],.5+.45*s*r/rows[0][0]):atlasQuarter(tile,goldenFold(2*j/sides),goldenFold(h*1.4)));
  };
  for(let i=1;i<rows.length;i++)for(let j=0;j<sides;j++)for(const [a,b] of [[i-1,j],[i,j],[i,j+1],[i-1,j],[i,j+1],[i-1,j+1]])point(a,b);
 };
 // Bent steel tube.
 const pipe=(m,path,r,color,sides=10)=>{
  const col=rgb(color);let side;
  const rings=path.map((p,i)=>{
   const t=V.unit(V.sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
   side??=Math.abs(t[1])>.9?[1,0,0]:[0,1,0];side=V.unit(V.sub(side,V.mul(t,V.dot(side,t))));
   const up=V.cross(t,side);
   return Array.from({length:sides+1},(_,j)=>{const a=2*Math.PI*j/sides,n=V.add(V.mul(side,Math.cos(a)),V.mul(up,Math.sin(a)));return [V.add(p,V.mul(n,r)),n]});
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++)for(const [a,b] of [[i-1,j],[i,j+1],[i,j],[i-1,j],[i-1,j+1],[i,j+1]])put(m,...rings[a][b],col,0,[-1,-1]);
 };
 const bend=(points,r=.05,n=5)=>{
  const out=[points[0]];
  for(let i=1;i<points.length-1;i++){
   const [a,b,c]=[points[i-1],points[i],points[i+1]],cut=Math.min(r,dist(a,b)*.48,dist(b,c)*.48),from=V.add(b,V.mul(V.unit(V.sub(a,b)),cut)),to=V.add(b,V.mul(V.unit(V.sub(c,b)),cut));
   for(let j=0;j<=n;j++){const t=j/n;out.push(V.add(V.add(V.mul(from,(1-t)**2),V.mul(b,2*t*(1-t))),V.mul(to,t*t)))}
  }
  return [...out,points.at(-1)];
 };
 // Block with rounded plan corners and an eased edge, for anything near the lens.
 const block=(m,[x,y,z],[w,h,d],color,{r=.02,ease=.006,yaw=0,tile=null,size=1,shift=.3,top=true}={})=>{
  const col=rgb(color),c=Math.cos(yaw),s=Math.sin(yaw),turn=([a,b,g])=>[a*c+g*s,b,-a*s+g*c],plan=[];
  for(let k=0;k<4;k++){const sx=k===0||k===3?1:-1,sz=k<2?1:-1;for(let i=0;i<=5;i++){const a=k*Math.PI/2+i*Math.PI/10;plan.push([sx*(w/2-r),sz*(d/2-r),Math.cos(a),Math.sin(a)])}}
  const rows=[[-ease,0,.4,-1],[0,ease,1,0],[0,h-ease,1,0],[-.3*ease,h-.3*ease,.7,.7],[-ease,h,0,1]];
  const at=(i,j)=>{const [px,pz,nx,nz]=plan[j%plan.length],[g,v,out,up]=rows[i];return {p:[px+(r+g)*nx,v,pz+(r+g)*nz],n:V.unit([nx*out,up,nz*out])}};
  const emit=({p,n})=>{
   const u=Math.abs(n[1])>.6?[p[0],p[2]]:[p[0]+p[2],p[1]];
   put(m,V.add([x,y,z],turn(p)),turn(n),col,0,tile==null?[-1,-1]:atlasQuarter(tile,goldenFold(u[0]/size+shift),goldenFold(u[1]/size+shift*.7)));
  };
  for(let i=1;i<rows.length;i++)for(let j=0;j<plan.length;j++)for(const [a,b] of [[i-1,j],[i,j],[i,j+1],[i-1,j],[i,j+1],[i-1,j+1]])emit(at(a,b));
  if(top)for(let j=0;j<plan.length;j++)for(const q of [{p:[0,h,0],n:[0,1,0]},at(rows.length-1,j+1),at(rows.length-1,j)])emit({p:q.p,n:[0,1,0]});
 };

 // Tall sections in lengths of one print, so the plate never smears.
 const post=(m,[x,z],[w,d],shift)=>{const n=3,h=room.roof/n;for(let i=0;i<n;i++)skin(m,canteenPlate,1.5,shift+i*.37,()=>box(m,[x,h*(i+.5),z],[w,h,d],iron))};

 // The same section standing against the screen wall.
 const strip=(m,x,w,d,shift)=>{const z=room.right+d+.002;box(m,[x,room.roof/2,room.right+d/2],[w,room.roof,d],iron);sheet(m,(u,y)=>[u,y,z],x-w/2,x+w/2,0,room.roof,[x,2,-5],canteenPlate,1.5,shift)};
 // Studded rubber matting in 1.2 m squares.
 const floor=start();
 for(let i=0;i<11;i++)for(let j=0;j<13;j++){
  const x0=-20.4+i*1.2,z0=15+j*1.2,from=floor.p.length,turn=(i*7+j*5)%4;
  quad(floor,[x0,0,z0],[x0,0,z0+1.2],[x0+1.2,0,z0+1.2],[x0+1.2,0,z0],'#33373a',0,[x0,-1,z0]);
  for(let k=from;k<floor.p.length;k+=3){
   let u=(floor.p[k]-x0)/1.2,v=(floor.p[k+2]-z0)/1.2;for(let r=0;r<turn;r++)[u,v]=[v,1-u];
   [floor.uv[k/3*2],floor.uv[k/3*2+1]]=atlasQuarter(canteenRubber,u,v);
  }
 }
 const shell=start(),wx=room.window,out=[4,2,22];
 // Concrete sill, plated wall beside the windows and the screen wall.
 sheet(shell,(z,y)=>[wx,y,z],room.solid,room.left,0,room.sill,out,canteenConcrete,2.2);
 sheet(shell,(z,y)=>[wx,y,z],room.right,room.solid,0,room.roof,out,canteenPlate,2.6,.3);
 sheet(shell,(z,y)=>[wx,y,z],room.solid,room.left,room.head,room.roof,out,canteenPlate,2.6,.3);
 sheet(shell,(x,y)=>[x,y,room.right],room.front,wx,0,room.roof,[-14,2,8],canteenPlate,2.6,.1);
 sheet(shell,(x,y)=>[x,y,room.left],room.front,wx,0,room.roof,[-14,2,40],canteenPlate,2.6,.6);
 sheet(shell,(z,y)=>[room.front,y,z],room.right,room.left,0,room.roof,[-30,2,22],canteenPlate,2.6,.4);
 sheet(shell,(x,z)=>[x,room.roof,z],room.front,wx,room.right,room.left,[-14,9,22],canteenConcrete,3);
 skin(shell,canteenSteel,1.6,.2,()=>box(shell,[wx-.13,room.sill+.02,(room.solid+room.left)/2],[.34,.05,room.left-room.solid],steel));
 skin(shell,canteenPlate,1.6,.2,()=>box(shell,[wx-.05,room.head+.10,(room.solid+room.left)/2],[.16,.22,room.left-room.solid],iron));
 for(let i=0;i<5;i++)box(shell,[wx-.10-.018*i,room.head-.05-.085*i,(room.solid+room.left)/2],[.14,.022,room.left-room.solid],iron);
 // Steel piers with hazard paint low on the flange, and thin glazing bars.
 for(const [i,z] of canteenPiers.entries()){
  post(shell,[wx-.17,z],[.36,.24],i*.31);
  for(const s of [-1,1])post(shell,[wx-.35,z+s*.13],[.045,.12],i*.17);
  for(let k=0;k<5;k++)quad(shell,[wx-.375,1.22+k*.13,z-.19],[wx-.375,1.29+k*.13,z+.19],[wx-.375,1.355+k*.13,z+.19],[wx-.375,1.285+k*.13,z-.19],yellow,0,[0,1,z]);
  for(let y=.3;y<4;y+=.42)for(const s of [-1,1])tube(shell,[wx-.372,y,z+s*.16],[wx-.386,y,z+s*.16],.013,.010,pale,6);
  if(i+1<canteenPiers.length){
   const mid=z+1.4;
   box(shell,[wx-.03,(room.sill+room.head)/2,mid],[.075,room.head-room.sill,.052],iron);
   box(shell,[wx-.03,2.42,mid],[.07,.050,2.6],iron);
   box(shell,[wx-.03,room.sill+.07,mid],[.09,.07,2.6],iron);
  }
 }
 // Roof beams, ducts and the pipe runs above the windows.
 for(let x=-18.4;x<wx;x+=2.6)skin(shell,canteenPlate,1.8,x*.1,()=>{box(shell,[x,room.roof-.12,(room.right+room.left)/2],[.20,.24,room.left-room.right],iron);box(shell,[x,room.roof-.25,(room.right+room.left)/2],[.30,.03,room.left-room.right],iron)});
 for(const [x,y,r,c] of [[-8.25,3.62,.095,'#4c5357'],[-8.02,3.42,.05,'#6a543d'],[-8.42,3.40,.036,'#565d60']]){
  pipe(shell,[[x,y,room.right],[x,y,room.left]],r,c,14);
  for(let z=16.2;z<30;z+=2.8)tube(shell,[x,y,z-.05],[x,y,z+.05],r+.016,r+.016,iron,14);
 }
 for(const [z,r,c] of [[17.72,.048,'#5b6265'],[17.58,.030,'#6a543d'],[17.45,.026,'#5b6265']])pipe(shell,bend([[wx-.09,0,z],[wx-.09,3.42,z],[-8.02,3.42,z]],.16),r,c,12);
 for(const [y,r,c] of [[3.40,.07,'#4c5357'],[3.20,.036,'#6a543d']]){
  pipe(shell,[[room.front,y,room.right+.14],[wx,y,room.right+.14]],r,c,14);
  for(let x=-19;x<wx;x+=1.9)tube(shell,[x-.04,y,room.right+.14],[x+.04,y,room.right+.14],r+.014,r+.014,iron,14);
 }
 pipe(shell,bend([[-14.50,3.20,room.right+.14],[-14.50,2.9,room.right+.07],[-14.50,0,room.right+.07]],.10),.026,'#5b6265',10);
 for(let x=-19.2;x<wx;x+=2.6){strip(shell,x,.20,.11,x*.2);for(let y=.3;y<4;y+=.42)tube(shell,[x,y,room.right+.11],[x,y,room.right+.124],.013,.010,pale,6)}
 // Caged bulkhead lamps.
 for(const [x,y,z] of canteenLamps){
  const wall=z<16?[0,0,-1]:[1,0,0],back=V.add([x,y,z],V.mul(wall,.18));
  box(shell,back,wall[0]?[.06,.36,.16]:[.16,.36,.06],iron);
  tube(shell,V.add(back,[0,.15,0]),V.add([x,y,z],[0,.15,0]),.018,.018,iron,8);
  turned(shell,[x,y-.12,z],[[.012,0],[.052,.012],[.062,.05],[.062,.18],[.050,.215]],'#ffc674',{sides:18,e:.62});
  turned(shell,[x,y+.095,z],[[.074,0],[.082,.012],[.066,.05],[.02,.066]],iron,{sides:18});
  for(const h of [-.07,.0,.07])tube(shell,[x,y+h-.004,z],[x,y+h+.004,z],.078,.078,iron,18);
  for(let k=0;k<7;k++){const a=k*2*Math.PI/7;pipe(shell,bend([[x+.078*Math.cos(a),y+.10,z+.078*Math.sin(a)],[x+.078*Math.cos(a),y-.11,z+.078*Math.sin(a)],[x,y-.145,z]],.03,3),.0042,iron,5)}
 }
 // Serving counter along the plated wall: urns, cups and a warm cabinet.
 const cx=-8.12;
 skin(shell,canteenSteel,1.4,.1,()=>box(shell,[cx,.45,16.55],[.72,.90,3.0],steel));
 block(shell,[cx-.02,.90,16.55],[.84,.05,3.1],steel,{r:.03,tile:canteenSteel,size:1.5});
 for(let i=0;i<4;i++)box(shell,[cx-.365,.46,15.35+i*.75],[.012,.74,.012],iron);
 for(const [z,h,r] of [[17.78,.52,.135],[17.42,.44,.115]]){
  turned(shell,[cx+.06,.95,z],[[r*.9,0],[r,.03],[r,h],[r*.96,h+.02],[r*.5,h+.055],[.03,h+.065],[.028,h+.10],[.001,h+.105]],'#a4a9a9',{tile:canteenSteel});
  tube(shell,[cx-.05-r*.9,1.08,z],[cx-.12-r*.9,1.08,z],.016,.013,iron,10);box(shell,[cx-.11-r*.9,1.12,z],[.014,.07,.026],iron);
  for(const y of [1.02,.95+h-.05])tube(shell,[cx+.06,y,z],[cx+.06,y+.014,z],r+.006,r+.006,iron,28);
 }
 for(const [x,z,n] of [[-.18,17.12,5],[-.06,17.03,7],[-.20,16.98,4],[-.04,17.17,3]])for(let k=0;k<n;k++)turned(shell,[cx+x,.95+k*.043,z],[[.028,0],[.040,.052],[.037,.052]],cream,{sides:16});
 const bz=16.25;
 block(shell,[cx,.95,bz],[.58,.09,1.10],iron,{r:.02});
 for(const s of [-1,1])for(const x of [-.27,.25])box(shell,[cx+x,1.24,bz+s*.53],[.022,.42,.022],pale);
 block(shell,[cx,1.44,bz],[.60,.045,1.12],steel,{r:.02,tile:canteenSteel,size:1.1});
 box(shell,[cx,1.425,bz],[.10,.02,.94],'#ffd894',.85);
 box(shell,[cx+.26,1.24,bz],[.012,.36,1.02],'#6d5a3c',.10);
 for(let k=0;k<3;k++){
  const z=bz-.34+k*.34;block(shell,[cx-.04,1.04,z],[.40,.05,.30],pale,{r:.02});
  for(let i=0;i<9;i++)turned(shell,[cx-.17+.13*(i%3),1.075+.012*(i%2),z-.09+.09*Math.floor(i/3)],[[.045,0],[.050,.018],[.034,.040],[.001,.047]],['#8d5a2a','#6b4a2c','#97752f'][k],{sides:10,e:.10});
 }
 // A second counter runs under the screen, with the hot water and clean cups.
 const cz=room.right+.42;
 for(let i=0;i<3;i++)skin(shell,canteenSteel,1.4,.3+i*.3,()=>box(shell,[-16.62+i*1.16,.43,cz],[1.14,.86,.60],steel));
 block(shell,[-15.46,.86,cz],[3.56,.05,.72],steel,{r:.03,tile:canteenSteel,size:1.5});
 for(const [x,h,r] of [[-14.18,.46,.125],[-14.50,.40,.115],[-16.88,.34,.10]]){
  turned(shell,[x,.91,cz-.06],[[r*.9,0],[r,.03],[r,h],[r*.96,h+.02],[r*.5,h+.055],[.03,h+.065],[.028,h+.10],[.001,h+.105]],'#a4a9a9',{tile:canteenSteel});
  tube(shell,[x,1.03,cz-.06+r],[x,1.03,cz+.02+r],.016,.013,iron,10);
  for(const y of [.98,.91+h-.05])tube(shell,[x,y,cz-.06],[x,y+.014,cz-.06],r+.006,r+.006,iron,28);
 }
 for(const [x,z,n] of [[-14.92,-.02,6],[-15.04,.07,4],[-15.05,-.09,7],[-15.18,.0,3]])for(let k=0;k<n;k++)turned(shell,[x,.91+k*.043,cz+z],[[.028,0],[.040,.052],[.037,.052]],cream,{sides:16});
 block(shell,[-15.86,.91,cz],[.52,.05,.38],pale,{r:.03});
 for(let i=0;i<8;i++)turned(shell,[-16.04+.12*(i%4),.955,cz-.07+.14*(i>>2)],[[.045,0],[.050,.018],[.034,.040],[.001,.047]],'#8d5a2a',{sides:10});
 // Kitchen hatch lit from within, and a notice board.
 skin(shell,canteenSteel,1.3,.5,()=>{for(const [y,z,h,d] of [[2.62,16.5,.06,1.9],[1.72,16.5,.06,1.9],[2.17,15.56,.95,.06],[2.17,17.44,.95,.06]])box(shell,[wx-.05,y,z],[.12,h,d],steel)});
 quad(shell,[wx-.012,1.75,15.6],[wx-.012,1.75,17.4],[wx-.012,2.59,17.4],[wx-.012,2.59,15.6],'#5c4b33',.13,[4,2,16]);
 box(shell,[wx-.05,2.53,16.5],[.05,.025,1.5],'#ffdca0',.9);box(shell,[wx-.10,1.93,16.5],[.16,.014,1.76],steel);
 for(const [z,r,h] of [[15.86,.09,.15],[16.12,.07,.11],[16.62,.10,.13],[16.95,.075,.17],[17.18,.06,.10]])turned(shell,[wx-.11,1.937,z],[[r*.95,0],[r,.01],[r,h],[r*.9,h]],z<16.4?'#8a8d8c':'#7a5a3c',{sides:18});
 for(let k=0;k<5;k++){const z=15.85+k*.3;box(shell,[wx-.03,2.40-.02*(k%2),z],[.012,.22,.022],'#8b8d8b');turned(shell,[wx-.045,2.24-.02*(k%2),z],[[.012,0],[.040,.012],[.046,.045],[.042,.045]],'#8b8d8b',{sides:14})}
 // Round steel tables for the shift that is still eating.
 const seats=start();
 const stool=(m,x,z)=>{turned(m,[x,0,z],[[.17,0],[.165,.018],[.030,.045],[.024,.42]],iron,{sides:18});turned(m,[x,.42,z],[[.10,0],[.168,.012],[.175,.028],[.160,.042],[.001,.040]],steel,{sides:26,tile:canteenSteel})};
 for(const [i,[x,z]] of canteenDining.entries()){
  turned(seats,[x,0,z],[[.27,0],[.26,.02],[.05,.055],[.04,.70],[.09,.725]],iron,{sides:24});
  turned(seats,[x,.725,z],[[.44,0],[.478,.008],[.48,.026],[.470,.034],[.001,.034]],steel,{sides:44,tile:canteenSteel});
  for(const a of [.2,1.9,3.5,5.0])stool(seats,x+.80*Math.cos(a+i),z+.80*Math.sin(a+i));
  for(const [a,r] of [[.6,.26],[2.6,.30],[4.4,.24]]){const px=x+r*Math.cos(a+i),pz=z+r*Math.sin(a+i);turned(seats,[px,.759,pz],[[.033,0],[.036,.01],[.038,.085],[.034,.085],[.030,.07],[.001,.069]],i%2?cream:'#8c9294',{sides:18})}
  block(seats,[x+.12,.759,z-.02],[.26,.016,.19],pale,{r:.03,yaw:i});
 }
 // Tubular chairs at the near table. The empty one waits at the end.
 const chair=mesh();chair.surfaceAtlas=canteenAtlas;chair.uv=[];
 block(chair,[0,.455,.02],[.42,.028,.40],steel,{r:.07,ease:.010,tile:canteenSteel,size:.9});
 for(const s of [-1,1]){
  pipe(chair,bend([[s*.215,0,.20],[s*.205,.44,.17],[s*.205,.44,-.19],[s*.205,.90,-.27]],.05),.0125,pale);
  pipe(chair,[[s*.205,.43,-.16],[s*.215,0,-.24]],.0125,pale);
 }
 pipe(chair,Array.from({length:13},(_,i)=>{const a=Math.PI*i/12;return [.205*Math.cos(a),.90+.045*Math.sin(a),-.27-.03*Math.sin(a)]}),.0125,pale);
 for(let i=0;i<10;i++){
  const p=k=>-.195+.039*k,bow=k=>-.252-.040*Math.cos(p(k)/.195*Math.PI/2),from=chair.p.length;
  for(const [d,flip] of [[.006,1],[-.006,-1]]){
   const a=[p(i),.62,bow(i)+d+.03],b=[p(i+1),.62,bow(i+1)+d+.03],c=[p(i+1),.90,bow(i+1)+d-.018],e=[p(i),.90,bow(i)+d-.018];
   quad(chair,a,b,c,e,steel,0,[a[0],a[1],a[2]-flip]);
  }
  for(let k=from;k<chair.p.length;k+=3)[chair.uv[k/3*2],chair.uv[k/3*2+1]]=atlasQuarter(canteenSteel,.1+chair.p[k]+.3,chair.p[k+1]);
 }
 // The steel table the pilots share.
 const {x0,x1,z0,z1,top}=canteenTable,table=start(),mid=[(x0+x1)/2,(z0+z1)/2],w=x1-x0,d=z1-z0;
 table.surfaceAtlas='copper-canteen/worn/copper-canteen-materials';
 block(table,[mid[0],top-.034,mid[1]],[w,.034,d],steel,{r:.055,ease:.008,tile:canteenSteel,size:1.24,shift:.16});
 block(table,[mid[0],top-.10,mid[1]],[w-.14,.066,d-.14],iron,{r:.03,top:false});
 for(const s of [-1,1]){pipe(table,[[mid[0]+.05,.05,mid[1]+s*.72],[mid[0]+.05,.70,mid[1]+s*.72]],.045,iron,16);block(table,[mid[0]+.05,0,mid[1]+s*.72],[.62,.05,.12],iron,{r:.03})}
 // Things left on it: the kit case, a flask, the mug on its coaster and a pencil.
 const props=start(),kit=start(),kitAt=[-14.66,top,19.49];
 {
  const yaw=-.16,c=Math.cos(yaw),s=Math.sin(yaw),at=(a,b,g)=>[kitAt[0]+a*c+g*s,kitAt[1]+b,kitAt[2]-a*s+g*c],o={yaw,r:.022,tile:canteenPlate,size:.7};
  block(kit,at(0,.004,0),[.26,.070,.34],'#777c7c',{...o,shift:.4});block(kit,at(0,.078,0),[.264,.044,.344],'#777c7c',{...o,shift:.9});
  for(const h of [.066,.080])block(kit,at(0,h,0),[.270,.008,.350],iron,{yaw,r:.024,ease:.003,top:true});
  for(const g of [-.11,.11]){block(kit,at(-.136,.052,g),[.012,.050,.034],'#6b7072',{yaw,r:.004,ease:.003});block(kit,at(-.142,.064,g),[.008,.024,.020],iron,{yaw,r:.003,ease:.002})}
  pipe(kit,bend([at(-.132,.040,-.05),at(-.152,.034,-.05),at(-.152,.034,.05),at(-.132,.040,.05)],.010,4),.0052,iron,8);
  for(const a of [-1,1])for(const g of [-1,1])block(kit,at(a*.120,.002,g*.160),[.028,.122,.028],'#4d5254',{yaw,r:.012,ease:.004});
 }
 turned(props,[-14.90,top,21.36],[[.040,0],[.043,.006],[.043,.150],[.040,.158],[.036,.160],[.036,.196],[.030,.204],[.001,.205]],'#8d9292',{sides:36,tile:canteenSteel});
 const mug=[-14.66,top,21.02];
 turned(props,mug,[[.052,0],[.066,.002],[.066,.006],[.050,.008]],'#5a5f60',{sides:36});
 turned(props,V.add(mug,[0,.008,0]),[[.036,0],[.041,.004],[.0425,.012],[.0435,.088],[.0455,.094],[.0450,.0965],[.0425,.095],[.0410,.088],[.0405,.074]],cream,{sides:44});
 turned(props,V.add(mug,[0,.008,0]),[[.0405,.074],[.0001,.0741]],'#1d120b',{sides:44});
 pipe(props,Array.from({length:15},(_,i)=>{const a=-1.35+2.7*i/14,q=[.040+.031*Math.cos(a),.056+.031*Math.sin(a)],k=2.2;return V.add(mug,[-q[0]*Math.cos(k),q[1],q[0]*Math.sin(k)])}),.0058,cream,10);
 {
  const a=[-14.52,top+.0072,20.50],b=[-14.42,top+.0072,20.39],axis=V.unit(V.sub(b,a));
  tube(props,a,b,.0042,.0042,'#b0732a',6);tube(props,b,V.add(b,V.mul(axis,.016)),.0042,.0010,'#c9a274',6);tube(props,V.add(a,V.mul(axis,-.012)),a,.0040,.0040,'#8c8f90',10);tube(props,V.add(a,V.mul(axis,-.021)),V.add(a,V.mul(axis,-.012)),.0038,.0040,'#8a4a3c',10);
 }
 // Kade's rugged receiver, dark until she records somebody.
 const receiver=mesh();receiver.uv=[];
 block(receiver,[0,0,0],[.112,.024,.196],'#25282a',{r:.018,ease:.006});
 for(const x of [-1,1])for(const z of [-1,1])block(receiver,[x*.046,-.001,z*.087],[.030,.029,.032],'#16181a',{r:.010,ease:.005});
 block(receiver,[-.002,.022,.030],[.078,.0035,.104],'#0a0f12',{r:.006,ease:.0015});
 block(receiver,[.012,.022,-.040],[.026,.006,.020],'#a4551d',{r:.004,ease:.002});block(receiver,[-.020,.022,-.040],[.026,.006,.020],'#8f949a',{r:.004,ease:.002});
 for(let i=0;i<4;i++)turned(receiver,[-.024+.046*(i%2),.024,-.062-.016*Math.floor(i/2)],[[.0068,0],[.0066,.003],[.005,.0042],[.0001,.0042]],'#5a5f62',{sides:16});
 // Strider's commissioning pin: a brass boss between two swept wings.
 const pin=mesh();pin.uv=[];
 turned(pin,[0,0,0],[[.0085,0],[.0095,.0012],[.0080,.0034],[.0040,.0046],[.0001,.0048]],'#c08f3c',{sides:28});
 for(const s of [-1,1])for(const [i,[len,back]] of [[.030,-.004],[.024,.001],[.017,.005]].entries())block(pin,[s*(.007+len/2),0,back],[len,.0022,.0040],i===1?'#a87a2f':'#b98838',{r:.0018,ease:.0006,yaw:s*(.16+.10*i)});
 // A creased paper survey map, a little proud of the steel along each fold.
 const map=mesh();map.uv=[];map.surfaceAtlas='art/copper-canteen-map.webp';
 {
  const W=.74,D=.50,nx=30,nz=20,lift=(u,v)=>.0016+.0052*(Math.exp(-(((u-.34)/.035)**2))+Math.exp(-(((u-.67)/.035)**2)))+.0040*Math.exp(-(((v-.5)/.045)**2))+.0075*Math.max(0,1-Math.hypot(u-1,v)/.17)**2+.006*Math.max(0,1-Math.hypot(u,v-1)/.13)**2;
  const at=(u,v)=>[(u-.5)*W,lift(u,v),(v-.5)*D],e=1/200;
  const normal=(u,v)=>V.unit([-(lift(u+e,v)-lift(u-e,v))/(2*e*W),1,-(lift(u,v+e)-lift(u,v-e))/(2*e*D)]);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)for(const [a,b] of [[i,j],[i,j+1],[i+1,j+1],[i,j],[i+1,j+1],[i+1,j]]){const u=a/nx,v=b/nz;put(map,at(u,v),normal(u,v),[.72,.66,.54],0,[u,v])}
 }
 // The wall screen in its riveted armour.
 const screen=start(),{at:sc,w:sw,h:sh}=canteenScreen,z0s=room.right+.02;
 const ring=(g,z)=>{const a=sw/2+g,b=sh/2+g,c=.05+g*.8;return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([x,y])=>[sc[0]+x,sc[1]+y,z])};
 const rings=[ring(.17,z0s),ring(.17,sc[2]-.05),ring(.145,sc[2]+.02),ring(.075,sc[2]+.045),ring(.012,sc[2]+.045),ring(.0,sc[2]-.012)];
 skin(screen,canteenPlate,1.5,.4,()=>{for(let k=1;k<rings.length;k++)for(let q=0;q<8;q++){const n=(q+1)%8,p=rings[k][q],mid=V.mul(V.add(p,rings[k-1][n]),.5);quad(screen,rings[k-1][q],rings[k-1][n],rings[k][n],p,iron,0,k===5?V.add(mid,V.sub(mid,[sc[0],sc[1],mid[2]])):[sc[0],sc[1],k<3?mid[2]-.02*(k>1):sc[2]-1])}});
 for(let q=0;q<8;q++)for(const t of [.2,.8]){const g=ring(.112,sc[2]+.034),p=V.mix(g[q],g[(q+1)%8],t);tube(screen,p,V.add(p,[0,0,.012]),.013,.010,pale,8)}
 pipe(screen,bend([[sc[0]+.3,sc[1]+sh/2+.16,z0s+.06],[sc[0]+.3,3.20,z0s+.06]],.05),.022,'#5b6265');
 const face=mesh();face.uv=[];
 for(const [x,y] of [[1,-1],[-1,-1],[-1,1],[1,-1],[-1,1],[1,1]])put(face,[sc[0]+x*sw/2,sc[1]+y*sh/2,sc[2]-.004],[0,0,1],[1,1,1],0,[(1-x)/2,(1-y)/2]);
 // The desert and the towers beyond the glass.
 const view=mesh();view.uv=[];
 const far=20,W=54,H=W/3,zc=26.5,horizon=1.25;
 for(const [u,v] of [[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]])put(view,[far,horizon+(.665-v)*H,zc+(.5-u)*W],[-1,0,0],[1,1,1],0,[u,v]);
 for(const m of [floor,shell,seats,chair,table,props,kit,receiver,pin,map,screen,face,view])seal(m);
 return {floor,shell,seats,chair,table,props,kit,receiver,pin,map,screen,face,view};
}

const copperCanteen=(()=>{
 const art=['copper-canteen-materials','copper-canteen-day','copper-canteen-map','copper-canteen-feed','lonner-file'];
 const kit=[-14.66,.78,19.49],receiver={at:[-14.43,.7825,20.21],yaw:1.72},paper={at:[-14.69,.7806,20.30],yaw:1.36};
 const chairs={rook:{pos:[-13.86,0,20.80],yaw:-1.86},kade:{pos:[-13.80,0,19.70],yaw:-1.26},guest:{pos:[-14.40,0,18.86],yaw:-.10}};
 const maps={};
 function shade(name,{x0,z0,w,h,density,planeY},spots){
  const key=JSON.stringify(spots);let map=maps[name];
  if(!map)map=maps[name]={w,h,x0,z0,density,planeY,layer:'copper canteen '+name,pixels:new Uint8Array(w*h),revision:0};
  if(map.key!==key){
   map.key=key;map.pixels.fill(255);for(const s of spots)shadeDeckFootprint(map,map.pixels,...s);map.revision++;
  }
  return map;
 }
 // Soft dark under each hand and bare forearm, read from the posed arm, so the
 // shadow is under the skin and fades as a hand lifts.
 const touching=new WeakMap();
 // Drawing the shadow takes a few milliseconds, and resting hands barely move,
 // so the spots are read again about seven times a second.
 let handled={clock:-1,cast:'',spots:[]};
 function handSpots(cast,clock,level=canteenTable.top){
  const who=cast.map(a=>a.role).join();
  if(handled.cast===who&&clock>=handled.clock&&clock-handled.clock<.14)return handled.spots;
  const spots=[];
  for(const a of cast){
   const d=a.fitted,f=d?.frames,rest=d?.support?.rest||d?.xyz;if(!f||!a.marks)continue;
   let points=touching.get(d);
   if(!points){
    points=[];for(let i=0;i<d.finish.length;i++)if(rest[3*i+1]<1.04&&d.finish[i]===2&&Math.abs(rest[3*i])>.15)points.push(i);
    const every=Math.max(1,Math.floor(points.length/260));points=points.filter((_,k)=>k%every===0);touching.set(d,points);
   }
   const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
   for(const i of points){
    const q=[rest[3*i],rest[3*i+1],rest[3*i+2]],A=f[d.first[i]],B=f[d.second[i]],u=d.weight[i];if(!A||!B)continue;
    const [x,y,z]=[0,4,8].map(k=>(A[k]*q[0]+A[k+1]*q[1]+A[k+2]*q[2]+A[k+3])*(1-u)+(B[k]*q[0]+B[k+1]*q[1]+B[k+2]*q[2]+B[k+3])*u);
    const high=y+a.pos[1]-level;if(high<-.02||high>.11)continue;
    const wide=.016+.35*Math.max(0,high),near=v=>Math.round(v*250)/250;
    spots.push([near(a.pos[0]+c*x+s*z),near(a.pos[2]+c*z-s*x),near(wide),near(wide),Math.round(1000*.20*(.016/wide)**2.6)/1000]);
   }
  }
  handled={clock,cast:who,spots};
  return spots;
 }
 const settled=[];
 for(const [x,z] of canteenDining){settled.push([x,z,.62,.62,.55]);for(let k=0;k<4;k++)settled.push([x+.8*Math.cos([.2,1.9,3.5,5][k]),z+.8*Math.sin([.2,1.9,3.5,5][k]),.24,.24,.35])}
 for(let z=15;z<30;z+=1.1)settled.push([canteenRoom.window,z,.8,1,.5]);
 for(let x=-20;x<-7;x+=1.1)settled.push([x,canteenRoom.right,1,.7,.5]);
 settled.push([-8.1,16.5,.9,1.8,.6],[-14.5,20.45,.95,1.5,.62]);
 function render(camera,clock,{dusk=false,seated=['rook','kade'],empty=[],tableSpots=[],bulletin=false,cleared=false,dress}){
  const r=renderer,set=Landmarks.copperCanteen(),flicker=1+.010*Math.sin(clock*7.3)+.007*Math.sin(clock*11.9);
  r.fog=null;r.spaceDust=null;camera.enclosedWorkroom=true;
  // A soft key from the open side of the room, daylight from the windows and
  // the caged lamps. The second lamp is always the cool one.
  camera.workLamps=dusk?[[-16.2,2.5,21.5,2.3*flicker],[-11.7,2.6,21.8,3.0],[-13.5,2.55,17.0,2.5*flicker]]:
   [[-16.3,2.6,21.8,1.75],[-11.9,2.9,21.4,3.6],[-13.5,2.55,17.0,2.1*flicker]];
  r.begin(camera,'art/sky-liberty.webp',dusk?'#6d6580':'#a9b4bd',prefs.quality,null,{pos:[600,520,300],directional:true},1,null,clock);
  roomShader.enter(r);
  // People first, so the room behind them is not lit for nothing.
  dress?.();
  const light=shade('floor',{x0:-20.4,z0:15,w:212,h:250,density:16,planeY:0},[...settled,...[...seated,...empty].map(role=>{const {pos}=chairs[role];return [pos[0],pos[2],.42,.42,.55]})]);
  const top=shade('table',{x0:-15.2,z0:19.2,w:132,h:248,density:100,planeY:canteenTable.top},[...(cleared?[]:[[kit[0],kit[2],.21,.25,.75],[receiver.at[0],receiver.at[2],.10,.14,.5]]),[-14.90,21.36,.085,.085,.8],[-14.66,21.02,.095,.095,.8],[paper.at[0],paper.at[2],.36,.48,.16],...(typeof tableSpots==='function'?tableSpots():tableSpots)]);
  const mesh=(name,part,light=null,pos=[0,0,0],basis=null)=>r.mesh('copper canteen '+name,()=>set[part],pos,1,basis,27,'#ffffff',null,light);
  r.mesh('copper canteen view '+dusk,()=>({...set.view,surfaceAtlas:'art/copper-canteen-'+(dusk?'dusk':'day')+'.webp'}),[0,0,0],1,null,30);
  mesh('shell','shell');mesh('floor','floor',light);mesh('seats','seats');mesh('table','table',top);mesh('props','props');mesh('screen','screen');if(!cleared)mesh('kit','kit');
  for(const role of [...seated,...empty])mesh('chair','chair',null,chairs[role].pos,V.basis(chairs[role].yaw));
  mesh('map','map',null,paper.at,V.basis(paper.yaw));if(!cleared)mesh('receiver','receiver',null,receiver.at,V.basis(receiver.yaw));
  r.mesh('copper canteen broadcast '+bulletin,()=>({...set.face,surfaceAtlas:'copper-canteen/'+(bulletin?'wire':'feed')}),[0,0,0],1,null,30);
  roomShader.leave(r);
  for(const lamp of canteenLamps)r.glow(lamp,'#ffb458',.20*flicker);
  r.finish(true);
 }
 const preload=(dusk=false)=>{roomShader.prepare(renderer);for(const name of art)Art.cache('art/'+name+'.webp');if(dusk)Art.cache('art/copper-canteen-dusk.webp')};
 const ready=(dusk=false)=>art.every(name=>Art.image('art/'+name+'.webp'))&&(!dusk||!!Art.image('art/copper-canteen-dusk.webp'));
 return {render,handSpots,preload,ready,chairs,screen:canteenScreen};
})();
