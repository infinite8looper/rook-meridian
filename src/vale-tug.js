'use strict';

// Kojo Vale's Second Shift. The bow points along +Z. Structural coordinates
// are metres, so the tow frame and drive bells can also take ray hits.
function buildValeTug({mesh,tube,box,tri,quad,join,cap,shade,grow}){
 const m=mesh(),tau=2*Math.PI,rng=grow(4308),sides=[-1,1];
 const tyre='#171c22',joint='#25292c',iron='#41474c',steel='#72767a',rim='#a7a299',
  bone='#ccc0a4',cream='#e6dac1',fawn='#a49980',amber='#d68c23',mustard='#9c611b',
  rust='#854226',red='#bd3622',warm='#ffba63',cold='#a2e4ff';
 const block=(x,y,z,w,h,d,col,e=0)=>box(m,[x,y,z],[w,h,d],col,e);
 const bar=(a,b,r,col,n=6,e=0)=>tube(m,a,b,r,r,col,n,e);
 const loop=(z,x,w,lo,hi,f)=>[[w,hi-f],[w-f,hi],[-w+f,hi],[-w,hi-f],
  [-w,lo+f],[-w+f,lo],[w-f,lo],[w,lo+f]].map(([u,v])=>[x+u,v,z]);
 function frame(x,rows,back,front){
  const rings=rows.map(([z,w,lo,hi,f])=>loop(z,x,w,lo,hi,f));
  for(let j=1;j<rings.length;j++)join(m,rings[j-1],rings[j],rows[j][5]);
  const inside=[x,(rows[0][2]+rows[0][3])/2,(rows[0][0]+rows.at(-1)[0])/2];
  cap(m,rings[0],back,0,inside);cap(m,rings.at(-1),front,0,inside);
 }
 // Aged enamel, with the rust confined to the seams and bolt seats of
 // individual plates. All offsets follow the plate normal, including on
 // the sloping front of the wheelhouse.
 function plate(a,b,c,d,inside){
  let n=V.unit(V.cross(V.sub(b,a),V.sub(d,a)));
  if(V.dot(n,V.sub(a,inside))<0)n=V.mul(n,-1);
  const point=(u,v,h=0)=>V.add(V.mix(V.mix(a,b,u),V.mix(d,c,u),v),V.mul(n,h));
  function patch(u,v,U,W,h,col,e=0){
   quad(m,point(u,v,h),point(U,v,h),point(U,W,h),point(u,W,h),col,e,inside);
  }
  function wear(count){
   for(let i=0;i<count;i++){
    const u=.03+.88*rng(),v=rng()**4*.94,w=.003+.066*rng()**3,h=.007+.042*rng();
    tri(m,point(u,v,.006),point(u+w,v+.003,.006),point(u+.14*w,v+h,.006),
     rng()<.31?rust:rng()<.65?fawn:rim,0,inside);
   }
  }
  return {point,patch,wear};
 }
 // Lathed profiles go aft to fore on the outer surface and run in
 // reverse inside the nozzle. Keep hard shoulders on the inset steps.
 function spin(x,y,rows,n=20){
  const point=([z,r],i)=>[x+r*Math.cos(tau*i/n),y+r*Math.sin(tau*i/n),z];
  for(let j=1;j<rows.length;j++){
   const a=rows[j-1],b=rows[j],col=b[2];
   for(let i=0;i<n;i++){
    const start=m.n.length;
    quad(m,point(a,i),point(a,i+1),point(b,i+1),point(b,i),
     Array.isArray(col)?col[i%col.length]:col);
    if(!b[3])continue;
    const dz=b[0]-a[0],dr=a[1]-b[1],h=Math.hypot(dz,dr);
    for(const [k,v] of [0,1,1,0,1,0].entries()){
     const angle=tau*(i+v)/n;
     m.n[start+k*3]=Math.cos(angle)*dz/h;
     m.n[start+k*3+1]=Math.sin(angle)*dz/h;
     m.n[start+k*3+2]=dr/h;
    }
   }
  }
 }

 // Port and starboard names are painted *on* the inclined shoulders.
 // Continuous stencil strokes remain legible in both software and GPU views.
 const lettering={
  S:'0040 0003 0343 4346 0646',E:'0006 0040 0333 0646',
  C:'4000 0006 0646',O:'0040 4046 4606 0600',N:'0600 0046 4640',
  D:'0600 0030 3041 4145 4536 3606',H:'0006 4046 0343',
  I:'2026',F:'0006 0040 0333',T:'0040 2026'
 };
 function name(panel){
  const inside=[0,0,8];
  const mark=(x,y)=>panel.point(.11+.011*(x+1.1-.23*y),.24+.085*y,.013);
  for(let j=0;j<3;j++)quad(m,mark(j*3,0),mark(j*3+1.9,0),mark(j*3+1.9,6),mark(j*3,6),j===1?mustard:joint,0,inside);
  let offset=12;
  for(const letter of 'SECOND SHIFT'){
   if(letter===' '){offset+=3;continue}
   for(const stroke of lettering[letter].split(' ')){
    const [x,y,X,Y]=[...stroke].map(Number);
    const a=offset+Math.min(x,X)-.76,b=Math.min(y,Y)-.71,
     c=offset+Math.max(x,X)+.76,d=Math.max(y,Y)+.71;
    if(x===X||y===Y)quad(m,mark(a,b),mark(c,b),mark(c,d),mark(a,d),tyre,0,inside);
    else{
     quad(m,mark(offset+x-.61,y),mark(offset+x+.61,y),mark(offset+X+.61,Y),mark(offset+X-.61,Y),tyre,0,inside);
    }
   }
   offset+=6.6;
  }
 }

 // Welded underside and collision bulkhead.
 frame(0,[[-12.9,2.74,-2.1,1.6,.5],[-10,4,-3.1,1.72,.78,iron],
  [2.1,4,-3.18,.62,.76,joint],[4.8,4.35,-3.51,.53,.84,iron],
  [11.9,4.35,-3.51,.53,.84,iron],[13.5,3.27,-2.93,.92,.68,joint]],iron,iron);
 // Central longitudinal saddle. Bolted keel skids protect the service lines.
 for(const s of sides){
  for(let j=0;j<11;j++){
   const z=-9+j*2;
   block(2.19*s,z>4?-3.46:-3.13,z,.82,.38,1.93,j%3?iron:steel);
   block(.84*s,z>4?-3.51:-3.17,z,1.47,.09,1.95,shade(steel,.63+rng()*.31));
  }
  for(const x of [1.67,2.72])bar([x*s,-3.2,-9.9],[x*s,-3.2,4],.08,steel);
 }
 // The cream shoulders taper toward the two hydraulic pushing pads.
 frame(0,[[3.04,4.14,-1.73,.48,.22],[4.36,4.56,-1.73,.48,.22,bone],
  [11.93,4.56,-1.73,.48,.22,cream],[13.42,3.59,-1.73,.46,.22,bone]],fawn,bone);
 for(const s of sides){
  const edge=(x,y,z)=>[s*x,y,z],core=[0,-.5,8];
  const chine=(x,y,z)=>[edge(x,y,z),edge(x-.97,1.79,z)];
  const strips=[chine(4.15,.47,3),chine(4.59,.5,4.32),chine(4.59,.5,11.88),chine(3.61,.46,13.39)];
  for(let j=0;j<3;j++){
   const [a,b]=strips[j],[d,c]=strips[j+1];
   quad(m,a,b,c,d,j===1?bone:fawn,0,core);
   quad(m,b,c,[0,c[1],c[2]],[0,b[1],b[2]],fawn,0,core);
   const base=q=>[q[0],-1.67,q[2]];
   const belt=plate(a,d,base(d),base(a),core);
   belt.patch(0,0,1,1,0,iron);
   belt.patch(0,.015,1,.25,.008,fawn);
   belt.patch(0,.26,1,.96,.008,amber);
   belt.patch(0,.92,1,.945,.014,mustard);
   const panel=s>0?plate(b,c,d,a,core):plate(c,b,a,d,core);
   if(j===1)name(panel);
   panel.wear(j===1?116:25);
   for(let i=0;i<(j===1?6:1);i++){
    const u=i/6;
    belt.patch(u,0,u+.004,.99,.017,rust);
    for(const v of [.12,.31,.87])belt.patch(u+.012,v,u+.019,v+.023,.021,joint);
    panel.patch(u,0,u+.003,1,.009,fawn);
   }
   for(let i=0;i<(j===1?55:8);i++){
    const u=rng()*.94,v=.24+.68*rng()**4;
    belt.patch(u,v,u+.004+.013*rng(),v+.085*rng()**2,.019,rng()<.7?mustard:rim);
   }
  }
  for(const end of [0,3]){
   const [a,b]=strips[end];
   tri(m,a,b,[b[0],.29,b[2]],fawn,0,core);
   quad(m,b,[0,b[1],b[2]],[0,.29,b[2]],[b[0],.29,b[2]],bone,0,core);
  }
  for(let j=0;j<4;j++){
   const z=5.32+j*1.88;
   block(s*4.369,-2.06,z,.092,.79,1.81,j%2?steel:iron);
   for(const v of [-.73,.73]){
    bar(edge(4.37,-1.74,z+v),edge(4.37,-2.35,z+v),.096,joint);
    for(const k of [-2.24,-1.87])bar(edge(4.36,k,z+v),edge(4.49,k,z+v),.052,rim);
   }
   bar(edge(4.42,-2.39,z-.86),edge(4.42,-2.39,z+.86),.045,rim,5);
   if(j%2)continue;
   block(4.62*s,-1.56,z,.15,.21,.56,joint);
   for(const k of sides)bar(edge(4.64,-1.57,z+k*.18),edge(4.64,-1.94,z+k*.18),.052,steel);
   bar(edge(4.64,-1.94,z-.2),edge(4.64,-1.94,z+.2),.054,rim);
  }
  for(const [z,y] of [[4.98,-2.09],[10.89,-.82]]){
   const x=z>7?4.61:4.4;
   block(x*s,y,z,.17,.41,1.35,mustard);
   block((x+.11)*s,y,z,.14,.29,1.17,joint);
   for(let i=-2;i<=2;i++)block((x+.203)*s,y,z+i*.199,.059,.156,.17,warm,1.35);
  }
  // Laminated rubber cheek blocks with four replaceable shoes per ram.
  const x=s*1.84;
  frame(x,[[12.59,1.57,-2.86,.97,.36],[13.77,1.68,-2.9,1.18,.38,iron],
   [14,1.66,-2.88,1.16,.36,amber],[14.16,1.55,-2.78,1.06,.32,steel]],iron,joint);
  for(let j=0;j<4;j++){
   const y=-2.54+j*.84;
   frame(x,[[14,1.39,y,y+.803,.14],[14.75,1.39,y,y+.803,.14,tyre],
    [15,1.27,y+.05,y+.75,.12,joint]],joint,j%2?'#24272a':'#212328');
   for(const dx of [-.88,-.24,.68])block(x+dx,y+.4,14.992,.05,.58,.012,tyre);
  }
  for(const y of [-2.15,-.72,.43])bar([s*3.48,y,13.67],[s*3.58,y,13.67],.11,rim);
  for(const z of [4,8.82,12.57]){
   block(2.36*s,1.766,z,.78,.16,.73,iron);
   bar(edge(2.36,1.8,z),edge(2.36,2.13,z),.155,joint,10);
   bar(edge(2.36,2.13,z),edge(2.36,2.2,z),.25,rim,10);
  }
 }
 for(const s of sides){
  // Foredeck handrails and poll bitts sit directly on the shoulder.
  for(const x of [2.27,2.97]){
   for(const z of [9.27,10.91,12.18])bar([s*x,1.74,z],[s*x,2.06,z],.092,iron);
   bar([s*x,2.09,9.13],[s*x,2.09,12.36],.105,joint);
  }
  for(const z of [9.23,10.04,10.87,11.68])block(s*2.98,1.801,z,.93,.021,.759,z<10?steel:fawn);
  for(let j=0;j<3;j++){
   const y=-2.03+j*1.24;
   block(3.54*s,y,13.78,.114,.42,.328,iron);
   block(3.607*s,y,13.78,.068,.16,.23,joint);
  }
  // Hoses follow the inner edges of the hydraulic shoes.
  for(const y of [-2.19,-.75,.48]){
   bar([1.19*s,y,13.38],[.116*s,y,13.87],.08,joint);
   bar([.116*s,y,13.87],[.116*s,y+.39,13.87],.079,rim);
  }
 }
 for(let i=0;i<6;i++)block(0,1.79,9.19+.746*i,4.22,.03,.72,i%2?steel:rim);

 // Inclined wheelhouse glass, corner windows, narrow mullions, a warm
 // console bank and cool reflections of the horizon in each pane.
 const bridge=[0,3.6,6.61];
 function deck(y,w,d,f=.62){
  return [[w-f,d],[f-w,d],[-w,d-f],[-w,f-d],[f-w,-d],[w-f,-d],[w,f-d],[w,d-f]].map(([x,z])=>[x,y,bridge[2]+z]);
 }
 const levels=[[.56,3.44,3.68],[1.71,3.32,3.58,bone],[2.69,2.58,2.86,bone],
  [3.36,2.33,2.62,amber],[3.47,2.43,2.73,joint],[4.69,2.88,3.04,joint],
  [4.84,3,3.15,steel],[5.13,2.53,2.66,amber],[5.21,2.39,2.53,mustard],
  [5.31,1.91,1.98,bone],[5.75,1.62,1.67,amber],[5.87,1.58,1.64,mustard]];
 const rings=levels.map(([y,w,d])=>deck(y,w,d));
 for(let i=1;i<rings.length;i++)join(m,rings[i-1],rings[i],levels[i][3]);
 cap(m,rings.at(-1),iron,0,bridge);
 for(let i=0;i<8;i++){
  const wall=(j,k)=>plate(rings[j][i],rings[j][(i+1)%8],rings[k][(i+1)%8],rings[k][i],bridge);
  const side=i===2||i===6;
  const w=wall(4,5);
  const bays=i%2?1:3;
  for(let j=0;j<bays;j++){
   const u=j/bays,v=(j+1)/bays,h=.027/bays;
   w.patch(u+h,.055,v-h,.95,.013,steel);
   w.patch(u+2*h,.091,v-2*h,.921,.022,'#282524');
   w.patch(u+2*h,.39,v-2*h,.92,.027,i%3?'#40342a':'#44372a');
   w.patch(u+2*h,.73,v-2*h,.92,.032,'#514837');
   w.patch(u+2*h,.86,v-2*h,.92,.035,'#635843');
   w.patch(u+3*h,.35,v-3*h,.4,.031,'#c6752f',.46);
   w.patch(u+5*h,.43,u+8*h,.65,.035,'#6a3b22',.53);
   w.patch(v-7*h,.45,v-5*h,.69,.035,'#63381d',.35);
   for(let k=0;k<9;k++){
    const x=u+h*(3+3*k),y=.144+.22*rng();
    w.patch(x,y,x+h*(1+rng()),y+.036,.03,k%4?'#ec963e':cold,rng()*.88);
   }
   for(const k of [u+h,v-h]){
    w.patch(k,.07,k+h*.43,.93,.046,rim);
    const a=w.point(k,.036,.053),b=w.point(k,.964,.053);
    bar(a,b,.057,iron,5);
   }
  }
  if(i%2)continue;
  const low=wall(1,2),middle=wall(2,3),top=wall(9,10);
  low.wear(55);middle.wear(53);
  for(const [k,col] of [[0,rust],[.29,iron],[.71,iron],[.99,rust]])low.patch(k,0,k+.008,1,.013,col);
  if(side){
   low.patch(.37,.13,.63,.88,.031,iron);
   for(let j=0;j<7;j++)low.patch(.39,.18+j*.092,.61,.21+j*.092,.051,rim);
   low.patch(.08,.51,.21,.7,.031,joint);low.patch(.096,.54,.195,.67,.041,warm,.84);
  }else{
   middle.patch(.265,0,.735,.88,.035,joint);middle.patch(.296,.046,.704,.75,.052,steel);
   for(const k of [.08,.77]){
    middle.patch(k,.19,k+.143,.74,.047,mustard);
    middle.patch(k+.012,.23,k+.13,.68,.063,warm,.89);
   }
  }
  top.patch(.08,.11,.92,.95,.012,iron);
  for(let j=0;j<3;j++)top.patch(.11+j*.265,.21,.356+j*.265,.82,.02,tyre);
 }
 // Radar dome, mast, spare whip, navigation lights and roof rails.
 block(0,5.96,6.26,1.35,.37,1.25,joint);
 tube(m,[0,5.94,6.1],[0,8.41,6.1],.17,.061,steel,8);
 bar([0,6.06,6.76],[0,8.18,6.1],.075,iron);
 for(const [y,w] of [[6.73,.68],[7.45,1.17],[8.03,.36]]){
  bar([-w,y,6.1],[w,y,6.1],.052,rim);
  bar([w,y,6.1],[w,y+.24,6.1],.03,steel);
 }
 bar([0,8.38,6.1],[0,8.57,6.1],.095,'#ff8e23',8,1.34);
 bar([1.25,5.84,7.29],[1.25,6.16,7.29],.225,steel,10);
 tube(m,[1.25,6.16,7.29],[1.25,6.42,7.29],.37,.348,cream,12);
 tube(m,[1.25,6.42,7.29],[1.25,6.61,7.29],.352,.179,cream,12);
 bar([2.32,5.07,5.14],[2.32,7.16,5.14],.034,steel);
 for(const s of sides){
  const x=1.45*s;
  for(const z of [5.48,6.69,7.79])bar([x,5.76,z],[x,6.11,z],.036,iron);
  bar([x,6.11,5.46],[x,6.11,7.83],.031,amber);
  block(2.83*s,4.94,6.82,.11,.14,.41,s<0?'#ff7252':'#95ffd3',.95);
 }

 // Longitudinal winch bed with two deep cable drums per side, two
 // reinforced bearing yokes and the overhead truss bearing the pull.
 frame(0,[[-10.7,2.57,-.88,2.14,.36],[-7.32,2.72,-.93,2.06,.27,steel],
  [2.68,2.72,-.93,2.06,.27,iron],[3.56,2.72,-.93,1.66,.27,steel]],joint,iron);
 for(const s of sides){
  const x=2.45*s;
  for(const z of [-5.32,-.83]){
   bar([x,1.72,z-1.91],[x,1.72,z+1.91],1.023,joint,20);
   for(let j=-8;j<=8;j++){
    const a=z+j*.199;
    spin(x,1.72,[[a-.095,1.018],[a-.036,1.079,steel,1],[a+.027,1.074,rim,1],[a+.102,1.018,iron,1]],12);
   }
   for(const k of sides)bar([x,1.72,z+k*1.76],[x,1.72,z+k*1.96],1.318,iron,18);
  }
  for(const z of [-7.6,-3.1,1.44]){
   bar([x,1.72,z-.18],[x,1.72,z+.18],1.39,mustard,16);
   for(const k of sides){
    bar([3.81*s,.28,z+k*.71],[2.72*s,3.44,z],.126,steel);
    if(k>0)bar([3.87*s,.28,z+.71],[3.87*s,.28,z-.71],.086,iron);
   }
   block(3.72*s,1.86,z,.32,.22,.61,steel);
  }
  for(const y of [3.27,3.83])block(2.82*s,y,-3.15,.31,.19,10.37,y>3.4?steel:iron);
  for(let j=0;j<12;j++){
   const z=-8.26+.845*j;
   bar([2.83*s,3.27,z],[2.83*s,3.83,z+.42],.077,iron,5);
   bar([2.83*s,3.83,z+.42],[2.83*s,3.27,z+.845],.062,rim,5);
  }
  for(const z of [-8.06,1.79]){
   if(s>0)bar([x,3.55,z],[-x,3.55,z],.137,steel);
   bar([3.69*s,.01,z],[2.82*s,3.82,z],.26,iron);
   bar([3.84*s,.01,z],[3.04*s,3.82,z],.069,steel);
  }
  block(3.69*s,-.43,-3.12,1.32,2,10.21,iron);
  for(const k of [0,1,2,3,4]){
   const z=-7.08+1.96*k;
   block(4.43*s,-.47,z,.28,1.46,1.86,k%2?joint:steel);
   block(4.54*s,-.27,z,.12,.67,1.43,iron);
   for(let i=0;i<4;i++)block(4.603*s,-.21,z-.4+i*.24,.038,.18,.16,warm,.97);
   block(4.03*s,-2.25,z,.16,1.22,1.9,shade(iron,1.07+rng()*.42));
  }
  // Overhanging maintenance walk with narrow rails and four tool cases.
  block(4.55*s,-1.16,-3.64,1.68,.67,10.22,joint);
  for(let j=0;j<7;j++){
   const z=-8.02+1.47*j;
   block(5.36*s,-1.14,z,.174,.62,1.414,j%2?bone:fawn);
   for(const dy of [-.19,.19])block(5.45*s,-1.14+dy,z-.51,.035,.087,.086,rust);
   bar([s*5.31,-.89,z-.52],[s*5.31,-.19,z-.52],.041,steel);
  }
  bar([5.31*s,-.19,-8.62],[5.31*s,-.19,1.36],.038,amber);
  bar([5.31*s,-.19,1.35],[5.31*s,-.88,1.35],.041,steel);
  for(const z of [-7.92,-6.71,-4.29,.65]){
   block(4.78*s,-.39,z,.75,.91,.97,fawn);
   for(const k of sides)block(4.79*s,-.39,z+k*.32,.81,.96,.086,iron);
   block(5.17*s,-.29,z,.038,.21,.36,amber);
  }
  // Paired coolant lines curl under the walk and up into the forward hull.
  for(let j=0;j<2;j++){
   const x=s*(4.17+j*.34),z=1.93+j*.32;
   const path=[[-2.51,-6],[-2.51,z-.31],[-2.39,z-.08],[-2.21,z],[-.04,z],[.17,z+.16],[.22,z+.37],[.22,5.38]];
   for(let i=1;i<path.length;i++)bar([x,...path[i-1]],[x,...path[i]],.113,j?rust:steel,8);
   for(let i=0;i<3;i++)bar([x,-2.24+i*.77,z],[x,-2.11+i*.77,z],.151,rim,8);
   bar([x,-2.17,z],[s*3.54,-2.17,z],.074,joint);
   for(let k=0;k<7;k++){
    const dz=-5.7+k*.87;
    bar([x,-2.51,dz],[x,-2.51,dz+.086],.148,iron);
    if(j===1&&k%2===0)bar([x,-2.51,dz],[s*3.61,-2.51,dz],.061,steel);
   }
  }
 }
 // Red hydraulic crane parked on its pad. The rod slides *inside* its
 // cylinder. Both pivots sit between pairs of concentric bearing caps.
 bar([4.77,-.91,-1.84],[4.77,-.37,-1.84],.613,iron,12);
 bar([4.77,-.39,-1.84],[4.77,.51,-1.84],.478,red,12);
 bar([4.77,.52,-1.84],[4.77,1.49,-6.11],.54,red,4);
 bar([4.77,.33,-6.01],[4.77,1.53,-6.11],.24,rust);
 bar([4.77,-.83,-6.01],[4.77,.53,-6.01],.31,red);
 for(const [y,z] of [[.52,-1.84],[1.49,-6.11]]){
  bar([4.31,y,z],[5.28,y,z],.482,red,12);
  bar([5.28,y,z],[5.4,y,z],.33,iron,12);
  bar([5.4,y,z],[5.44,y,z],.184,steel,12);
 }
 for(const x of [4.43,5.08]){
  bar([x,.14,-2.13],[x,.95,-5.3],.074,steel);
  bar([x,.35,-2.19],[x,1.02,-4.53],.117,rust);
  bar([x,.81,-2.11],[x,1.71,-6.08],.045,joint);
 }
 for(let j=0;j<3;j++){
  const z=-5.22+j*.18,y=1.29-j*.042;
  bar([5.09,y-.101,z],[5.08,y+.1,z+.06],.056,amber,5);
 }

 // Four blue-flame bells hung in vertical pairs. The casing stripes
 // follow the narrowing thrust frame rather than ending at a flat wall.
 for(const s of sides){
  const x=3.12*s;
  for(const y of [-1.44,1.44]){
   frame(x,[[-12.83,1.35,y-1.31,y+1.31,.46],[-12.28,1.73,y-1.51,y+1.52,.43,steel],
    [-9.29,1.73,y-1.51,y+1.52,.43,bone],[-8.63,1.46,y-1.24,y+1.34,.37,fawn],
    [-7.91,1.43,y-1.16,y+1.23,.36,iron]],joint,iron);
   for(const z of [-11.93,-9.61,-8.71]){
    const k=z>-9?1.57:1.775;
    frame(x,[[z-.094,k,y-k+.21,y+k-.21,.49],[z+.094,k,y-k+.21,y+k-.21,.49,iron]],steel,joint);
   }
   const stripe=plate([s*4.851,y+1.06,-12.27],[s*4.851,y+1.06,-9.32],[s*4.851,y-1.06,-9.32],[s*4.851,y-1.06,-12.27],[x,y,-11]);
   stripe.wear(83);
   stripe.patch(0,.28,1,.76,.018,amber);
   stripe.patch(.089,.33,.91,.72,.026,joint);
   for(let i=0;i<9;i++)stripe.patch(.123+.088*i,.414,.185+.088*i,.537,.034,warm,1);
   for(let i=0;i<9;i++)stripe.patch(.123+.088*i,.571,.185+.088*i,.635,.034,rim);
   spin(x,y,[[-14.22,.46],[-15,1.03,joint,1],[-15,1.19,steel],[-14.87,1.27,rim],
    [-14.73,1.27,iron],[-14.61,1.19,steel],[-14.03,1.09,[iron,iron,steel,iron]],
    [-13.92,1.19,steel],[-13.79,1.19,fawn],[-13.68,1.07,iron],[-13.08,.92,joint,1],
    [-12.99,1.17,iron],[-12.79,1.26,steel]]);
   bar([x,y,-14.29],[x,y,-14.07],.57,cold,16,.41);
   for(let i=0;i<8;i++){
    const a=i*tau/8,h=Math.sin(a),w=Math.cos(a);
    bar([x+1.143*w,y+1.143*h,-14.44],[x+.98*w,y+.98*h,-12.94],.061,rim,5);
   }
  }
  block(2.99*s,3.06,-10.36,2.18,.21,2.18,iron);
  for(let j=0;j<6;j++)block(2.99*s,3.2,-11.25+j*.34,1.83,.116,.171,rim);
 }
 // Soot accumulates below the gunwale and on the machinery under
 // the truss. Leave the lamps and the raised name strokes crisp.
 for(let i=0;i<m.p.length;i+=3){
  const x=Math.abs(m.p[i]),y=m.p[i+1],z=m.p[i+2];
  if(m.e[i/3])continue;
  const well=z<2.3&&z>-8.7&&x<4.48&&y<3.5;
  const deck=y<-1.45?.69:y<.49?.82:.93;
  const factor=well?deck*.74:deck;
  for(let c=0;c<3;c++)m.c[i+c]*=factor;
 }
 m.surfaceTexture='art/material-hull.webp';m.materialScale=.25;m.canvasDepth=true;
 return m;
}

function drawValeTug(r,pos,basis,t,underway=true){
 // The Canvas painter sorts whole triangles. Send this opaque hull
 // through its depth buffer so an angled plate can't cover the lettering.
 r.mesh('vale-tug',Landmarks.valeTug,pos,1,basis,r.gl?0:8);
 const point=(x,y,z)=>mountToWorld([x,y,z],pos,basis,1);
 r.glow(point(0,8.57,6.1),'#ffaa32',t%1.7<.14?1.12:.31);
 const rear=V.mul(basis[2],-1);
 for(const s of [-1,1]){
  r.glow(point(4.82*s,-.82,10.89),'#ffb13b',.74);
  if(!underway)continue;
  for(const tier of [-1,1]){
   const slot=s+1+(tier+1)/2,origin=point(s*3.12,tier*1.44,-15),blue=[.14,.59,1];
   const power=.83+.075*Math.sin(22*t+slot)+.039*Math.cos(59*t+slot);
   if(r.jets)queueDriveJet(r,origin,rear,.87,power,blue,t*9+slot*5,1,null,slot,t,basis[0]);
   if(!r.cam||V.dot(V.sub(r.cam.eye,pos),rear)>0)r.glow(origin,blue,2.3*power);
  }
 }
}
