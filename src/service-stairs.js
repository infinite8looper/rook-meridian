'use strict';
// The spaceport service stair at the edge of the Hearth landing apron.
// Scene coordinates are metres: x to the right of somebody facing the stair,
// y up, z out over the deck toward them. The engine's own axes run the other
// way across the screen, so x is mirrored once, on the way into the world.
const serviceStairs=(()=>{
 const origin=[54,0,44],yaw=1.05,art='art/service-stairs-materials.webp',apronArt='art/service-stairs-apron.webp';
 const root=V.basis(yaw),mirror=q=>[-q[0],q[1],q[2]];
 const toWorld=q=>mountToWorld(mirror(q),origin,root,1);
 // A figure facing the local direction [x,z].
 const facing=(x,z)=>normAngle(yaw+Math.atan2(-x,z));
 const steps=10,rise=.19,going=.29,half=1.2,pitch=rise/going,sheet=2048;
 const railX=1.25,railR=.022,railUp=.92,railEnd=.10,landing=-3.9,backWall=-9,sideWall=-1.2,flank=1.42;
 const railY=z=>rise-z*pitch+railUp,topZ=-going*(steps-1);
 const shots={
  witness:{eye:[-.47,1.15,3.4],aim:[-.47,.80,0],fov:.568},
  lonner:{eye:[-1.10,1.52,1.62],aim:[1.22,1.36,.22],fov:.54}
 };
 // Practical lamps first, then the weak bulkhead lights that only glow.
 const bulbs=[[.27,2.315,-3.62],[1.33,2.02,-1.62],[2.72,2.02,-1.04],[5.35,2.02,-1.04]];
 // The faces are keyed by the lamp over the deck at the +x side. Dusk from
 // the open bay fills the other cheek and the lamp on the chest rims both.
 const work=[[2.05,2.15,1.75,1.63],[-2.6,1.95,2.5,1.47],[.27,2.38,-2.95,.88]];
 // On the apron people turn their backs to that lamp, so another stands out
 // past the officer and the dusk comes in lower from the open side.
 const apronWork=[[2.05,2.15,1.75,1.05],[3.95,2.25,3.55,1.62],[-1.30,1.95,4.30,1.05]];
 const hung=rows=>rows.map(([x,y,z,power])=>[...toWorld([x,y,z]),power]);
 const lamps=hung(work),apronLamps=hung(apronWork);

 // Every surface owns a rectangle of the light sheet, measured in metres.
 function builder(){
  const charts=[],faces=[];
  const chart=(w,h,density,material,at)=>{
   const c={w,h,density,material,at:at||[0,0],id:charts.length};charts.push(c);return c;
  };
  const face=(part,c,points,uv,normals)=>faces.push({part,c,points,uv,normals});
  // Corners run around the edge: a to b is u, b to c is v.
  function quad(a,b,c,d,material,density=150,part='set',at){
   const w=dist(a,b),h=dist(b,c),n=V.unit(V.cross(V.sub(b,a),V.sub(d,a))),k=chart(w,h,density,material,at);
   face(part,k,[a,b,c],[[0,0],[1,0],[1,1]],[n,n,n]);face(part,k,[a,c,d],[[0,0],[1,1],[0,1]],[n,n,n]);
  }
  // Solid block. Name the hidden sides to leave them out: l r b t k f.
  function box(lo,hi,material,density=150,skip='',part='set'){
   const [x0,y0,z0]=lo,[x1,y1,z1]=hi,on=s=>!skip.includes(s);
   if(on('f'))quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],material,density,part);
   if(on('k'))quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],material,density,part);
   if(on('l'))quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],material,density,part);
   if(on('r'))quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],material,density,part);
   if(on('t'))quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],material,density,part);
   if(on('b'))quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],material,density,part);
  }
  // A pipe follows its path with one seam and no twist between rings.
  function pipe(path,r,material,{sides=12,density=150,ends=''}={}){
   const along=[0];for(let i=1;i<path.length;i++)along[i]=along[i-1]+dist(path[i-1],path[i]);
   const total=along.at(-1),k=chart(total,2*Math.PI*r,density,material),rings=[];
   let side;
   for(let i=0;i<path.length;i++){
    const t=V.unit(V.sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
    side??=Math.abs(t[1])>.9?[1,0,0]:[0,1,0];
    side=V.unit(V.sub(side,V.mul(t,V.dot(side,t))));
    const up=V.cross(t,side);
    rings.push(Array.from({length:sides+1},(_,j)=>{
     const a=2*Math.PI*j/sides,n=V.add(V.mul(side,Math.cos(a)),V.mul(up,Math.sin(a)));
     return {n,p:V.add(path[i],V.mul(n,r))};
    }));
   }
   for(let i=1;i<path.length;i++)for(let j=0;j<sides;j++){
    const q=[[i-1,j],[i,j],[i,j+1],[i-1,j+1]],at=q.map(([a,b])=>rings[a][b]),uv=q.map(([a,b])=>[along[a]/total,b/sides]);
    for(const [a,b,c] of [[0,2,1],[0,3,2]])face('set',k,[at[a].p,at[b].p,at[c].p],[uv[a],uv[b],uv[c]],[at[a].n,at[b].n,at[c].n]);
   }
   for(const [end,i,sign] of [['a',0,-1],['b',path.length-1,1]])if(ends.includes(end)){
    const c=chart(2*r,2*r,density,material),n=V.mul(V.unit(V.sub(path[i],path[i-sign])),1);
    for(let j=0;j<sides;j++){
     const uv=a=>[.5+.5*Math.cos(2*Math.PI*a/sides),.5+.5*Math.sin(2*Math.PI*a/sides)];
     face('set',c,[path[i],rings[i][sign>0?j:j+1].p,rings[i][sign>0?j+1:j].p],[[.5,.5],uv(sign>0?j:j+1),uv(sign>0?j+1:j)],[n,n,n]);
    }
   }
  }
  const disc=(at,axis,r,depth,material,density=110,sides=14)=>pipe([at,V.add(at,V.mul(axis,depth))],r,material,{sides,density,ends:'ab'});
  return {charts,faces,chart,quad,box,pipe,disc};
 }
 // A bend of radius r between two straight runs of a pipe.
 function bend(points,r=.09,n=6){
  const out=[points[0]];
  for(let i=1;i<points.length-1;i++){
   const a=V.unit(V.sub(points[i-1],points[i])),b=V.unit(V.sub(points[i+1],points[i]));
   const cut=Math.min(r,dist(points[i-1],points[i])*.48,dist(points[i+1],points[i])*.48);
   const from=V.add(points[i],V.mul(a,cut)),to=V.add(points[i],V.mul(b,cut));
   for(let j=0;j<=n;j++){const t=j/n;out.push(V.add(V.add(V.mul(from,(1-t)**2),V.mul(points[i],2*t*(1-t))),V.mul(to,t*t)))}
  }
  out.push(points.at(-1));return out;
 }
 // Straight along the nosings, then rounded over into the newel.
 function handrail(x){
  const a=Math.atan(pitch),r=.10,start=[x,railY(railEnd),railEnd];
  const path=[[x,railY(topZ),landing+.02],[x,railY(topZ),topZ-.10],[x,railY(topZ)-.012,topZ-.04]];
  for(let i=0;i<=6;i++){const z=topZ+(railEnd-topZ)*i/6;path.push([x,railY(z),z])}
  const cz=start[2]-r*Math.sin(a),cy=start[1]-r*Math.cos(a);
  for(let i=1;i<=7;i++){const q=a+(Math.PI/2-a)*i/7;path.push([x,cy+r*Math.cos(q),cz+r*Math.sin(q)])}
  path.push([x,.55,cz+r],[x,.012,cz+r]);return path;
 }
 const newelZ=railEnd+.10*(1-Math.sin(Math.atan(pitch)));

 function build(){
  const b=builder(),{quad,box,pipe,disc}=b,lip=.045,set=.025;
  // Folded chequer plate treads over recessed risers.
  for(let k=1;k<=steps;k++){
   const y=rise*k,z=-going*(k-1),part=k<5?'steps':'set',d=k<3?330:k<6?300:k<9?230:200,back=k===steps?landing:z-going-set;
   quad([-half,y,z],[half,y,z],[half,y,z-lip],[-half,y,z-lip],'nose',d,part);
   quad([-half,y-lip,z],[half,y-lip,z],[half,y,z],[-half,y,z],'nose',d,part);
   quad([-half,y,z-lip],[half,y,z-lip],[half,y,back],[-half,y,back],'tread',k===steps?120:d,part);
   quad([half,y-lip,z],[-half,y-lip,z],[-half,y-lip,z-set],[half,y-lip,z-set],'riser',60,part);
   quad([-half,y-rise,z-set],[half,y-rise,z-set],[half,y-lip,z-set],[-half,y-lip,z-set],'riser',d,part);
   for(const s of [-1,1]){
    const X=s*half,ring=s<0?[[z-going-set],[z-set]]:[[z-set],[z-going-set]];
    if(k<steps){
     quad([X,0,ring[0][0]],[X,0,ring[1][0]],[X,y-lip,ring[1][0]],[X,y-lip,ring[0][0]],'skirt',170);
     quad([X,y-lip,s<0?z-going:z],[X,y-lip,s<0?z:z-going],[X,y,s<0?z:z-going],[X,y,s<0?z-going:z],'nose',170);
    }
   }
  }
  // Heavy channel under the front corners, with its fixings.
  for(const s of [-1,1]){
   for(const y of [.05,.125])disc([s*1.12,y,-set],[0,0,1],.013,.012,'steel',260,8);
   const X=s*(half+.004);
   box([Math.min(X,X+s*.012),.02,topZ-.02],[Math.max(X,X+s*.012),.10,-.06],'steel',110,'');
  }
  // Landing slab and the machine room behind it.
  quad([-1.3,0,landing],[-1.3,0,topZ-set],[-1.3,1.855,topZ-set],[-1.3,1.855,landing],'skirt',90);
  box([-1.3,1.855,landing],[-half,1.9,topZ],'nose',120,'krb');
  box([half,1.855,landing],[flank,1.9,topZ],'nose',120,'krlb');
  quad([half,0,topZ-set],[flank,0,topZ-set],[flank,1.855,topZ-set],[half,1.855,topZ-set],'skirt',110);
  for(let i=0;i<2;i++)quad([-1.3+1.36*i,1.9,landing],[.06+1.36*i,1.9,landing],[.06+1.36*i,4.9,landing],[-1.3+1.36*i,4.9,landing],'wall',130);
  box([.02,1.9,landing],[.10,4.9,landing+.05],'steel',110,'kb');
  quad([-1.3,0,backWall],[-1.3,0,landing],[-1.3,4.9,landing],[-1.3,4.9,backWall],'wall',50);
  // Return beside the stair, then the long service wall facing the apron.
  quad([flank,0,landing],[flank,0,sideWall],[flank,4.9,sideWall],[flank,4.9,landing],'wall',150);
  for(let i=0;i<3;i++){
   const x=flank+1.6*i;
   quad([x,0,sideWall],[x+1.6,0,sideWall],[x+1.6,4.9,sideWall],[x,4.9,sideWall],'wall',i<2?150:120);
   box([x+1.53,0,sideWall],[x+1.67,4.9,sideWall+.10],'steel',i<2?130:90,'kb');
   box([x+.02,.02,sideWall],[x+1.53,.16,sideWall+.035],'steel',90,'kblr');
  }
  const far=flank+4.8;
  quad([far,0,sideWall+.0],[far,0,backWall],[far,4.9,backWall],[far,4.9,sideWall],'wall',25);
  box([flank-.055,0,sideWall-.055],[flank+.055,4.9,sideWall+.055],'nose',150,'b');
  // Ducts and pipes along the top, with their brackets.
  for(const [y,z,r] of [[3.18,.17,.10],[2.92,.13,.062],[2.74,.12,.045]]){
   pipe([[flank+.10,y,sideWall+z],[far-.1,y,sideWall+z]],r,'pipe',{density:120,ends:'ab'});
   for(let i=0;i<3;i++)pipe([[flank+.72+1.6*i,y,sideWall+z],[flank+.78+1.6*i,y,sideWall+z]],r+.012,'steel',{density:110,ends:'ab'});
  }
  const drop=(x,top,out,r,foot=.03)=>pipe(bend([[x,top,sideWall+.12],[x,top-.2,sideWall+out],[x,foot,sideWall+out]],.08),r,'pipe',{density:120});
  drop(3.42,2.74,.08,.030);drop(3.54,2.92,.08,.030);drop(5.72,2.92,.10,.045);drop(5.88,2.74,.08,.028);
  for(const y of [.55,1.35,2.15])box([3.34,y,sideWall],[3.62,y+.035,sideWall+.12],'steel',120,'k');
  // Fuse box with its conduit, and a small isolator.
  box([3.86,1.18,sideWall],[4.28,1.80,sideWall+.17],'box',220,'k');
  box([3.89,1.21,sideWall+.17],[4.25,1.77,sideWall+.185],'box',220,'k');
  disc([4.20,1.50,sideWall+.185],[0,0,1],.016,.03,'steel',200,8);
  pipe(bend([[4.07,1.80,sideWall+.08],[4.07,2.74,sideWall+.08],[4.07,2.74,sideWall+.12]],.05),.022,'pipe',{density:120});
  pipe([[4.07,1.18,sideWall+.08],[4.07,.03,sideWall+.08]],.022,'pipe',{density:120});
  box([1.86,1.24,sideWall],[2.10,1.56,sideWall+.11],'box',220,'k');
  pipe([[1.98,1.56,sideWall+.06],[1.98,2.74,sideWall+.06]],.018,'pipe',{density:120});
  // Conduit climbing the return, clear of the handrail.
  pipe([[flank-.045,0.02,-1.36],[flank-.045,4.8,-1.36]],.026,'pipe',{density:150});
  pipe(bend([[flank-.045,2.62,-3.75],[flank-.045,2.62,-1.62],[flank-.045,2.17,-1.62]],.07),.016,'pipe',{density:150});
  // Caged bulkhead lamps.
  const lantern=(at,out,arm=true)=>{
   const down=[0,-1,0],r=.052,[x,y,z]=at;
   pipe([[x,y+.085,z],[x,y+.135,z]],.062,'steel',{density:240,ends:'ab',sides:16});
   pipe([[x,y+.135,z],[x,y+.165,z]],.036,'steel',{density:200,ends:'b',sides:12});
   pipe([[x,y-.075,z],[x,y+.085,z]],r*.80,'glass',{density:260,ends:'a',sides:16});
   for(const h of [-.082,-.02,.045])pipe(Array.from({length:17},(_,j)=>[x+r*1.2*Math.cos(j*Math.PI/8),y+h,z+r*1.2*Math.sin(j*Math.PI/8)]),.0045,'steel',{density:200,sides:6});
   for(let j=0;j<8;j++){
    const c=Math.cos(j*Math.PI/4),s=Math.sin(j*Math.PI/4),q=r*1.2;
    pipe([[x+q*c,y+.088,z+q*s],[x+q*c,y-.082,z+q*s],[x+q*.45*c,y-.104,z+q*.45*s]],.0045,'steel',{density:200,sides:6});
   }
   if(arm)pipe(bend([[x,y+.16,z],[x,y+.215,z],V.add([x,y+.215,z],out)],.05),.014,'steel',{density:200});
  };
  lantern(bulbs[1],[.085,0,0]);lantern(bulbs[2],[0,0,-.16]);lantern(bulbs[3],[0,0,-.16]);
  // Tool chest against the landing wall with a hand lamp standing on it.
  const chest={x0:-.09,x1:.63,z0:landing+.03,z1:landing+.40,y0:1.915,y1:2.175};
  box([chest.x0,chest.y0,chest.z0],[chest.x1,chest.y1,chest.z1],'red',300,'kb');
  box([chest.x0-.012,chest.y1,chest.z0],[chest.x1+.012,chest.y1+.016,chest.z1+.012],'red',300,'kb');
  for(let i=0;i<3;i++){
   const y=chest.y0+.018+i*.079;
   box([chest.x0+.022,y,chest.z1],[chest.x1-.022,y+.068,chest.z1+.012],'red',330,'k');
   for(const s of [-1,1])box([.27+s*.17-.055,y+.040,chest.z1+.012],[.27+s*.17+.055,y+.050,chest.z1+.026],'steel',220,'k');
  }
  lantern([bulbs[0][0],bulbs[0][1],bulbs[0][2]],[0,0,0],false);
  pipe([[.27,2.191,bulbs[0][2]],[.27,2.214,bulbs[0][2]]],.066,'steel',{density:240,ends:'b',sides:16});
  pipe(Array.from({length:13},(_,j)=>[.27+.052*Math.cos(j*Math.PI/12),2.47+.075*Math.sin(j*Math.PI/12),bulbs[0][2]]),.0055,'steel',{density:200,sides:6});
  for(const [x,h,r] of [[.48,.085,.034],[.555,.060,.030]])pipe([[x,2.191,landing+.20],[x,2.191+h,landing+.20]],r,'steel',{density:260,ends:'b',sides:16});
  // Coiled hose over its hook on the same wall.
  for(let turn=0;turn<4;turn++){
   const R=.215+.018*turn,cx=1.03,cy=2.50-.006*turn;
   pipe(Array.from({length:33},(_,j)=>{const a=j*Math.PI/16+.4*turn;return [cx+R*Math.cos(a),cy+R*1.08*Math.sin(a),landing+.045+.022*(turn%2)+.008*Math.sin(3*a+turn)]}),.0145,'hose',{density:190,sides:8});
  }
  pipe([[1.03,2.70,landing],[1.03,2.70,landing+.13],[1.03,2.75,landing+.15]],.012,'steel',{density:180,sides:8});
  // Service lift at the far end of the bay: the same doors as its close-up.
  // Picture scale .75, so the leaves stand 2.4 m wide between the jambs.
  const px=1/267,left=-4.7,X=u=>left+(u-300)*px,Y=v=>(785-v)*px,picture=(x0,y0,x1,y1,z=backWall,d=150)=>
   quad([X(x0),Y(y1),z],[X(x1),Y(y1),z],[X(x1),Y(y0),z],[X(x0),Y(y0),z],'lift',d,'set',[x0*px,(941-y1)*px]);
  picture(300,0,520,785);picture(520,0,1155,152);picture(1155,0,1275,785);picture(520,152,1155,785,backWall-.10);
  for(const [u,s] of [[520,1],[1155,-1]]){
   const x=X(u),a=[x,0,backWall],c=[x,0,backWall-.10],up=[0,Y(152),0];
   s>0?quad(c,a,V.add(a,up),V.add(c,up),'steel',60):quad(a,c,V.add(c,up),V.add(a,up),'steel',60);
  }
  quad([X(520),Y(152),backWall],[X(1155),Y(152),backWall],[X(1155),Y(152),backWall-.1],[X(520),Y(152),backWall-.1],'steel',40);
  quad([left,Y(0),backWall],[-1.3,Y(0),backWall],[-1.3,4.9,backWall],[left,4.9,backWall],'wall',70);
  quad([left,0,backWall-4],[left,0,backWall],[left,4.9,backWall],[left,4.9,backWall-4],'wall',35);
  box([left+.10,Y(0)-.05,backWall-.02],[-1.3,Y(0)+.06,backWall+.08],'steel',90,'b');
  box([left-.10,0,backWall-.12],[left+.10,4.9,backWall+.14],'steel',100,'b');
  // Portal truss and canopy over the mouth of the bay.
  for(const [y,h] of [[3.02,.10],[3.52,.10]])box([-15,y,backWall-.10],[left,y+h,backWall+.02],'steel',70,'lr');
  for(let i=0;i<12;i++){
   const x=left-.05-i*.80;
   pipe([[x,3.12,backWall-.04],[x-.40,3.52,backWall-.04]],.028,'steel',{density:60,sides:6});
   pipe([[x-.40,3.52,backWall-.04],[x-.80,3.12,backWall-.04]],.028,'steel',{density:60,sides:6});
  }
  quad([-15,3.62,backWall],[left,3.62,backWall],[left,4.3,backWall+7],[-15,4.3,backWall+7],'steel',30);
  box([-11.2,0,backWall-.16],[-10.9,3.02,backWall+.10],'steel',60,'bt');
  // Canvas laundry cart just outside.
  const cart=[-5.75,0,-9.9];
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const at=[cart[0]+sx*.41,0,cart[2]+sz*.27];
   pipe([[at[0],.13,at[2]],[at[0],.98,at[2]]],.014,'steel',{density:90,sides:6,ends:'b'});
   pipe([[at[0]-.018,.062,at[2]],[at[0]+.018,.062,at[2]]],.062,'rubber',{density:90,sides:12,ends:'ab'});
  }
  for(const y of [.20,.95]){
   for(const sz of [-1,1])pipe([[cart[0]-.41,y,cart[2]+sz*.27],[cart[0]+.41,y,cart[2]+sz*.27]],.013,'steel',{density:90,sides:6});
   for(const sx of [-1,1])pipe([[cart[0]+sx*.41,y,cart[2]-.27],[cart[0]+sx*.41,y,cart[2]+.27]],.013,'steel',{density:90,sides:6});
  }
  box([cart[0]-.37,.26,cart[2]-.23],[cart[0]+.37,.90,cart[2]+.23],'canvas',130,'b');
  // Power cart parked against the service wall.
  const [gx,gz]=[4.80,-.70];
  box([gx-.42,.20,gz-.24],[gx+.42,.27,gz+.24],'steel',170,'');
  box([gx-.36,.27,gz-.20],[gx+.30,.74,gz+.20],'yellow',240,'b');
  box([gx-.32,.32,gz+.20],[gx+.06,.69,gz+.212],'box',240,'k');
  for(let i=0;i<5;i++)box([gx+.10,.34+.07*i,gz+.20],[gx+.27,.375+.07*i,gz+.222],'steel',160,'k');
  for(const sx of [-1,1])for(const sz of [-1,1])pipe([[gx+sx*.30,.10,gz+sz*.22],[gx+sx*.30,.10,gz+sz*.275]],.10,'rubber',{density:170,sides:18,ends:'ab'});
  for(const sz of [-1,1])pipe(bend([[gx-.40,.25,gz+sz*.22],[gx-.40,.98,gz+sz*.22],[gx+.36,.98,gz+sz*.22],[gx+.36,.25,gz+sz*.22]],.10),.017,'yellow',{density:200,sides:10});
  for(const sx of [-.40,.36])pipe([[gx+sx,.80,gz-.22],[gx+sx,.80,gz+.22]],.015,'yellow',{density:200,sides:10});
  for(let turn=0;turn<3;turn++)pipe(Array.from({length:25},(_,j)=>{const a=j*Math.PI/12;return [gx-.455-.02*turn,.70+(.17+.012*turn)*Math.sin(a),gz+(.15+.012*turn)*Math.cos(a)]}),.013,'rubber',{density:150,sides:8});
  // Handrails, their stanchions and floor flanges.
  for(const s of [-1,1]){
   const x=s*railX;
   pipe(handrail(x),railR,'rail',{density:420,sides:16,ends:'a'});
   disc([x,.0,newelZ],[0,1,0],.055,.012,'steel',240,18);
   for(const k of [4,7,10]){
    const z=-going*(k-1)-.10,y=rise*k-.16;
    pipe([[x,y,z],[x,railY(Math.max(z,topZ))-(z<topZ?.0:.012),z]],.017,'rail',{density:300,sides:12});
    box([Math.min(s*half,s*(railX+.02)),y,z-.03],[Math.max(s*half,s*(railX+.02)),y+.05,z+.03],'steel',200,'');
   }
  }
  // Plain deck outside the two views: its own patches around the stair, then
  // one open swatch, the first tile laid, repeated and mirrored beyond them.
  const swatch=b.chart(3,3,90,'deck'),turnAt=i=>i%2?1:0;
  const tiles=[[3,0]];for(let i=0;i<8;i++)for(let j=0;j<6;j++)if(i!==3||j)tiles.push([i,j]);
  for(const [i,j] of tiles){
   const x=-13+3*i,z=6.5-3*j,uv=(a,c)=>[turnAt(i+a),turnAt(j+c)],up=[0,1,0],y=-.007;
   if(x>flank&&x+3<=flank+4.8&&z<sideWall||x>=left&&x+3<=-1.3&&z<=backWall)continue;
   const own=i>1&&i<6&&j>0&&j<4,c=own?b.chart(3,3,62,'deck'):swatch;
   const q=[[x,y,z],[x+3,y,z],[x+3,y,z-3],[x,y,z-3]],st=own?[[0,0],[1,0],[1,1],[0,1]]:[uv(0,0),uv(1,0),uv(1,1),uv(0,1)];
   for(const k of [[0,1,2],[0,2,3]])b.faces.push({part:'deck',c,points:k.map(n=>q[n]),uv:k.map(n=>st[n]),normals:[up,up,up]});
  }
  return b;
 }

 // Fixed views of the wet deck. Each cell keeps the picture coordinates of
 // the camera that measured its reflections, over the actual ground plane.
 // The two scene views come first; two wider ones serve cameras that turn
 // along the stair toward the port and out toward the apron.
 const wetViews={...shots,west:{eye:[.66,1.25,1.55],aim:[-.74,1.11,.20],fov:1.05},east:{eye:[1.4,1.4,2.4],aim:[2.96,1.27,1.68],fov:.95}};
 // A caption covers the bottom fifth of a phone. The low framing keeps a man
 // on the deck above it, and its picture of the deck serves both.
 // The officer's scene turns through the whole apron, so each of its cameras
 // has a picture of the deck, on a sheet that only loads for that scene.
 const apronViews={entrance:{eye:[1.72,1.30,2.62],aim:[3.28,1.42,1.90],fov:.56},officer:{eye:[2.38,1.60,2.72],aim:[3.46,1.47,1.74],fov:.48},kade:{eye:[3.62,1.60,2.72],aim:[2.30,1.44,1.86],fov:.46},
  standoff:{eye:[2.36,1.34,4.55],aim:[2.90,1.32,1.80],fov:.50},care:{eye:[1.60,1.38,6.20],aim:[1.94,.74,2.60],fov:.58,low:{aim:[1.94,.565,2.60],fov:.66}},kneel:{eye:[1.56,1.12,4.90],aim:[.98,.60,2.90],fov:.71,low:{aim:[.98,.48,2.90],fov:.735}},
  turned:{eye:[1.36,1.36,3.62],aim:[2.18,1.49,2.06],fov:.44},across:{eye:[1.06,1.20,5.55],aim:[1.56,.64,2.60],fov:.69,low:{aim:[1.56,.525,2.60],fov:.79}},crouch:{eye:[1.42,1.06,5.00],aim:[1.40,.56,2.60],fov:.68,low:{aim:[1.40,.365,2.60],fov:.845}},stone:{eye:[1.40,1.24,3.94],aim:[1.88,1.06,2.48],fov:.42},
  meeting:{eye:[1.55,1.44,5.05],aim:[1.50,1.20,2.60],fov:.50},kez:{eye:[.72,1.63,3.30],aim:[1.96,1.47,2.74],fov:.44},rook:{eye:[2.15,1.60,3.62],aim:[1.02,1.46,2.46],fov:.44},coat:{eye:[.94,1.54,3.74],aim:[1.86,1.36,2.76],fov:.55}};
 const allViews={...wetViews,...apronViews},apronSheet=[2048,420*Math.ceil(Object.keys(apronViews).length/2)];
 const wet={tall:660,span:[1.86,1.08],reach:62,at:{witness:[0,0,1024,420],lonner:[1024,0,1024,420],west:[0,420,1024,240],east:[1024,420,1024,240],...Object.fromEntries(Object.keys(apronViews).map((name,i)=>[name,[i%2*1024,(i>>1)*420,1024,420]]))}};
 function frame(name){
  const {eye}=allViews[name],{aim,fov}=allViews[name].low||allViews[name],f=V.unit(V.sub(aim,eye)),r=V.unit([-f[2],0,f[0]]),k=Math.tan(fov/2);
  return {eye,f,r,u:V.cross(r,f),k};
 }
 // Columns span the picture; rows run from the horizon down to its lower edge.
 function deckView(name){
  const {eye,f,r,u,k}=frame(name),[sx,sy]=wet.span,level=-f[1]/Math.hypot(u[1],0)/k,nx=56,ny=64,cells=[];
  const top=Math.min(sy,level-.012);
  const at=(i,j)=>{
   const s=2*i/nx-1,t=(j/ny)**1.7,v=top+(-sy-top)*t,ray=V.add(f,V.add(V.mul(r,s*sx*k),V.mul(u,v*k)));
   const d=-eye[1]/ray[1];
   return {p:[eye[0]+ray[0]*d,0,eye[2]+ray[2]*d],uv:[i/nx,(top-v)/(top+sy)],d};
  };
  // Deck behind the flight or the service wall was never seen from here, so
  // another camera looks through to the plain deck there.
  const hidden=p=>{
   for(let k=1;k<60;k++){
    const [x,y,z]=V.add(eye,V.mul(V.sub(p,eye),k/60));
    if(x>flank&&x<flank+4.8&&z<sideWall||Math.abs(x)<half&&z<0&&z>landing&&y<Math.min(-z*rise/going,rise*(steps-1)))return true;
   }
   return false;
  };
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];
   // Only the port's own slab carries the deck, never the water.
   if(q.some(({p,d})=>{const [x,,z]=toWorld(p);return d<0||d>wet.reach||x<21||x>69||z< -40||z>73}))continue;
   if(q.every(({p})=>hidden(p)))continue;
   cells.push(q);
  }
  return {cells,top};
 }

 // Shelves of charts below the two deck views. Shrink evenly if they overflow.
 // The ladder to Rook's own hatch, which is above every one of these shots.
 // A survivor told Kez to look for the bent rung.
 let rungs;
 function ladder(){
  if(rungs)return rungs;
  const {charts}=assemble(),of=kind=>charts.filter(c=>c.material===kind).reduce((a,b)=>b.pw*b.ph>a.pw*a.ph?b:a),b=builder();
  const foot=[.12,0],top=[-.62,3.7],at=(t,z)=>[foot[0]+(top[0]-foot[0])*t,3.7*t,z],zs=[2.66,3.12];
  for(const z of zs){b.pipe([at(0,z),at(1,z)],.024,'steel',{sides:12,ends:'a'});b.box([foot[0]-.05,0,z-.035],[foot[0]+.05,.022,z+.035],'rubber')}
  for(let i=1;i<13;i++){
   const t=i*.285/3.7,sag=i===3?.052:0,path=[];
   for(let k=0;k<=12;k++){const u=k/12,q=at(t,zs[0]+(zs[1]-zs[0])*u);q[1]-=sag*Math.sin(Math.PI*u)**1.5;q[0]+=.5*sag*Math.sin(Math.PI*u);path.push(q)}
   b.pipe(path,.016,'rail',{sides:10});
  }
  const m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:art,closedSolids:true};
  for(const {c,points,uv,normals} of b.faces){
   const k=of(c.material),tone=c.material==='steel'?.62:c.material==='rubber'?.5:.3;
   points.forEach((q,i)=>{
    // Unroll along the metal's own grain at the scale it was lit.
    let s=clamp(uv[i][0]*Math.min(1,c.w*150/k.pw),0,1)*.9+.05,t=.2+.6*uv[i][1];if(k.turn)[s,t]=[t,1-s];
    m.p.push(...mirror(q));m.n.push(...mirror(normals[i]));m.c.push(tone,tone,tone);m.e.push(0);m.uv.push((k.px+.5+s*(k.pw-1))/sheet,(k.py+.5+(1-t)*(k.ph-1))/sheet);
   });
  }
  return rungs=m;
 }
 let model;
 function assemble(){
  if(model)return model;
  const b=build(),pad=2,y0=wet.tall;
  const pack=scale=>{
   for(const c of b.charts){
    const a=Math.max(2,Math.ceil(c.w*c.density*scale)),d=Math.max(2,Math.ceil(c.h*c.density*scale));
    c.turn=d>a;c.pw=Math.min(sheet-2*pad,Math.max(a,d));c.ph=Math.min(a,d);
   }
   const order=[...b.charts].sort((p,q)=>q.ph-p.ph||q.pw-p.pw||p.id-q.id),shelves=[];let top=y0;
   for(const c of order){
    const w=c.pw+2*pad,h=c.ph+2*pad;
    let shelf=shelves.find(s=>s.h>=h&&s.x+w<=sheet);
    if(!shelf){shelf={x:0,y:top,h};shelves.push(shelf);top+=h;if(top>sheet)return false}
    c.px=shelf.x+pad;c.py=shelf.y+pad;shelf.x+=w;
   }
   return true;
  };
  let scale=1;while(!pack(scale))scale*=.98;
  const uv=(c,[s,t])=>{if(c.turn)[s,t]=[t,1-s];return [(c.px+.5+s*(c.pw-1))/sheet,(c.py+.5+(1-t)*(c.ph-1))/sheet]};
  const empty=()=>({p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:art}),parts={set:Object.assign(empty(),{closedSolids:true}),steps:empty(),deck:empty()};
  const survey=[];
  for(const {part,c,points,uv:st,normals} of b.faces){
   const m=parts[part];
   points.forEach((q,i)=>{m.p.push(...mirror(q));m.n.push(...mirror(normals[i]));m.c.push(.3,.3,.3);m.e.push(0);m.uv.push(...uv(c,st[i]))});
   survey.push({part,material:c.material,chart:c.id,points,normals,uv:st.map(q=>uv(c,q)),at:st.map(([s,t])=>[c.at[0]+s*c.w,c.at[1]+t*c.h])});
  }
  for(const [name,[left,top,wide,tall]] of Object.entries(wet.at)){
   const m=parts[name]=empty(),own=!!apronViews[name],[across,down]=own?apronSheet:[sheet,sheet];if(own)m.surfaceAtlas=apronArt;
   for(const q of deckView(name).cells)for(const j of [0,2,1,0,3,2]){
    m.p.push(...mirror(q[j].p));m.n.push(0,1,0);m.c.push(.3,.3,.3);m.e.push(0);
    m.uv.push((left+1.5+q[j].uv[0]*(wide-3))/across,(top+1.5+q[j].uv[1]*(tall-3))/down);
   }
  }
  return model={parts,survey,scale,charts:b.charts};
 }
 const mesh=name=>assemble().parts[name];
 // The deck and the lower treads take soft contacts from the cast. Their
 // meshes are stored at a small scale around one lighting sample of the
 // apron material, which keeps its daylight term the same across the set.
 const small=1/200,sample=[2.39,0,-2],density=26,room={x0:-3.4,z0:-3.0,w:176,h:128};
 function settled(name,soft){
  const m=mesh(name),out={...m,p:m.p.map((v,i)=>v*small+sample[i%3])};
  // The software rasterizer lights a face pointing away from every lamp at
  // one constant level, so the measured colours come through unchanged.
  if(soft){out.n=m.n.map((_,i)=>i%3===1?-1:0);out.c=m.c.map(()=>0);out.e=m.e.map(()=>.926)}
  return out;
 }
 let contacts,berth,moored;
 // Software shading leaves an unplated hull flat and far below the harbour's
 // light. Give the boat across the apron its plates and its painted white.
 function mooredBoat(boat){
  if(moored?.of!==boat)moored={of:boat,mesh:{...boat,c:boat.c.map(v=>v*1.75),surfaceAtlas:'art/material-hull.webp',canvasTileScale:.15}};
  return moored.mesh;
 }
 function shade(spots){
  contacts??={density:density/small,w:room.w,h:room.h,x0:0,z0:0,pixels:new Uint8Array(room.w*room.h),revision:0,layer:'service stairs'};
  const key=JSON.stringify(spots);if(contacts.key===key)return contacts;
  contacts.key=key;contacts.pixels.fill(255);contacts.revision++;
  // The map covers five metres of deck; slide it out to people on the apron.
  const z0=room.z0+Math.max(0,Math.max(0,...spots.map(s=>s[1]+s[3]))-(room.z0+room.h/density-.2));
  // Work in metres in the mirrored mesh frame, then hand over its small scale.
  const map={w:room.w,h:room.h,density,x0:room.x0,z0};
  for(const [x,z,rx,rz,strength] of spots)shadeDeckFootprint(map,contacts.pixels,-x,z,rx,rz,strength);
  contacts.x0=room.x0*small+sample[0];contacts.z0=z0*small+sample[2];
  return contacts;
 }
 // The deck view taken nearest this camera, by heading and then by distance.
 const near=(camera,views)=>{
  const miss=name=>{
   const {eye,f}=frame(name),ahead=V.sub(toWorld(f),toWorld([0,0,0]));
   return Math.acos(clamp(V.dot(camera.basis[2],ahead),-1,1))+.2*V.len(V.sub(camera.eye,toWorld(eye)));
  };
  return Object.keys(views).reduce((a,b)=>miss(b)<miss(a)?b:a);
 };
 function draw(r,clock=0,spots=[],place=''){
  const floor=near(r.cam,place==='officer'?apronViews:wetViews),light=shade(spots),soft=!r.gl,at=V.sub(origin,mountToWorld(sample,[0,0,0],root,1/small));
  for(const part of [floor,'steps','deck'])r.mesh('service stairs '+part+(soft?' soft':''),()=>settled(part,soft),at,1/small,root,5,'#ffffff',null,light);
  r.mesh('service stairs set',()=>mesh('set'),origin,1,root,30);
  if(place==='officer')r.mesh('Rook boarding ladder',ladder,origin,1,root,30);
  // A visiting hull stands out on the apron, beyond the end of the wall.
  const hull=shipMesh(9);
  if(hull){
   const axes=V.basis(facing(-.75,1)),spot=toWorld([27,0,-.95]);berth??=parkedGearSockets(hull);
   r.mesh('service stairs berth gear',()=>Landmarks.parkedUndercarriage(berth,1.45),spot,1,axes);
   drawShip(9,V.add(spot,[0,1.45,0]),pilotHullScale,axes,'#7c8086',0,r);
  }
  for(const [i,q] of bulbs.entries()){
   const flicker=1+.035*Math.sin(clock*7.3+i*2.1)*Math.sin(clock*3.1+i);
   r.glow(toWorld(q),'#ffb45c',(i?.21:.25)*flicker);
  }
 }
 function camera(name){
  const {eye,aim,fov}=shots[name];
  return Object.assign(lookAt(toWorld(eye),toWorld(aim),fov),{enclosedWorkroom:true,closeupDetail:true});
 }
 const pictures=place=>[art,'art/horizon-capital.webp','art/hearth-apron-materials.webp',...place==='officer'?[apronArt]:[]];
 const preload=place=>{for(const path of pictures(place))Art.cache(path)};
 const ready=place=>pictures(place).every(path=>!!Art.image(path));
 function render(view,clock,dress,spots=[],place=''){
  renderHearthArrival(hearthArrivalEnd,{cast:[],place:'stairs',age:clock,lamps:place==='officer'?apronLamps:lamps,camera:view,dress(){draw(renderer,clock,spots,place);dress?.()}});
 }
 return {mooredBoat,origin,yaw,toWorld,facing,preload,ready,draw,render,camera,lamps,apronLamps,shots,bulbs,mesh,assemble,frame,deckView,wetViews,apronViews,apronArt,apronSheet,ladder,handrail,railY,art,wet,
  size:{steps,rise,going,half,railX,railR,railUp,railEnd,landing,backWall,sideWall,flank}};
})();
