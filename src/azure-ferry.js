'use strict';

// Azure Coast commuter hydrofoil. Local metres, water at Y=0, bow to +X.
function buildAzureFerry({mesh,quad,tri,box,tube,cap,join}){
 const m=mesh(),foam='#f1f0dd',enamel='#d8e1dd',navy='#173652',belt='#21587a',
  shadow='#10273b',steel='#70899a',rail='#b8c8ca',orange='#ff7935',teak='#988778';
 const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 // The chine lifts clear of the surface ahead of the forward foil. The
 // sheer and the rubbing strip rise together to meet the stem.
 const frames=[[-20.29,3.37,.02],[-19.6,3.95,0],[-17,4.27,0],[-12,4.38,0],
  [3.5,4.38,0],[9.4,4.28,.04],[13,3.98,.16],[15.4,3.26,.36],[17.6,2.17,.61],
  [19.25,1.02,.96],[20.5,.045,1.41]];
 const section=([x,b,lift],side)=>[
  [0,-.69+lift],[.71,-.28+lift],[.9,.48+lift*.94],[.965,1.23+lift*.79],
  [.979,1.38+lift*.76],[.988,1.49+lift*.73],[.988,1.72+lift*.67],
  [1,1.76+lift*.66],[1,1.90+lift*.62],[.98,2.12+lift*.56],[.91,2.12+lift*.56]
 ].map(([width,y])=>[x,y,b*side*width]);
 const paints=[shadow,navy,navy,belt,orange,foam,steel,shadow,enamel,foam];
 const hull=frames.map(f=>[section(f,-1),section(f,1)]);
 for(let i=1;i<hull.length;i++){
  const a=hull[i-1],b=hull[i],inside=[(frames[i][0]+frames[i-1][0])/2,1.75,0];
  for(let s=0;s<2;s++)for(let j=0;j<paints.length;j++){
   quad(m,a[s][j],a[s][j+1],b[s][j+1],b[s][j],paints[j],0,inside);
  }
  quad(m,a[0].at(-1),b[0].at(-1),b[1].at(-1),a[1].at(-1),teak,0,inside);
 }
 for(const [a,b] of [hull[0],hull.at(-1)])cap(m,a.concat(b.slice(1).reverse()),navy,0,[0,1,0]);
 // The submerged wings span the two struts. Sweep the outer ends aft.
 for(const x of [-14,10]){
  for(const side of [-1,1]){
   const post=(y,z)=>[[.85,0],[-.64,.115],[-.98,0],[-.64,-.115]].map(([u,v])=>[x+u+y*.27,y,side*z+v]);
   join(m,post(.57,3.48),post(-1.4,3),steel);
   const wing=(z,s)=>[[1.1,0],[.5,.12],[-1,0],[.5,-.10]].map(([u,v])=>[x+s*u-.11*z,-1.4+s*v,side*z]);
   const tip=wing(4.45,.35);
   join(m,wing(0,1),tip,navy);cap(m,tip,navy,0,[x,-1.4,0]);
  }
 }
 // Recess each pane between the plane of the posts and the sill.
 // Shorter, angled panes wrap the corners and meet the sloped windscreen.
 function cabin(y,stern,bow,width,bridge){
  const ring=(h,w,front,back)=>{
   const a=stern+back,b=bow-front,r=width+w;
   return [[a,-r+.63],[a+.83,-r],[b-1.93,-r],[b,-r*.58],
    [b,r*.58],[b-1.93,r],[a+.83,r],[a,r-.63]].map(([x,z])=>[x,h+y,z]);
  };
  const base=ring(0,0,0,0),stripe=ring(.4,0,.17,0),lip=ring(.55,0,.24,0),
   sill=ring(.79,-.03,.42,0),lintel=ring(2.08,-.33,bridge?1.46:1.93,.38),
   overhang=ring(2.16,-.04,bridge ? .91:1.55,.1),roof=ring(2.31,-.17,bridge?1:1.63,.18);
  join(m,base,stripe,enamel);join(m,stripe,lip,bridge?orange:belt);join(m,lip,sill,foam);
  join(m,lintel,overhang,navy);join(m,overhang,roof,foam);
  cap(m,roof,enamel,0,[0,y,0]);
  for(let j=0;j<8;j++){
   const k=(j+1)%8,flank=j===1||j===5,n=flank?(bridge?8:12):j===3?4:j===7?3:1;
   const dx=sill[k][0]-sill[j][0],dz=sill[k][2]-sill[j][2],l=Math.hypot(dx,dz);
   const at=(t,u,d=0)=>{
    const p=mix(mix(sill[j],sill[k],t),mix(lintel[j],lintel[k],t),u);
    p[0]-=dz*d/l;p[2]+=dx*d/l;
    return p;
   };
   for(let i=0;i<n;i++){
    const left=i/n,right=(i+1)/n,post=(flank ? .096:.055)/l;
    const frame=(a,b)=>[at(a,0),at(b,0),at(b,1),at(a,1)];
    const outer=frame(left+post,right-post);
    const pane=(t,v)=>at(left+post+(right-left-2*post)*t,v,.105);
    const glass=[pane(0,0),pane(1,0),pane(1,1),pane(0,1)];
    const inside=[0,y+1.25,0];
    quad(m,...frame(left,left+post),foam,0,inside);
    quad(m,...frame(right-post,right),foam,0,inside);
    for(let q=0;q<4;q++){
     const adj=(q+1)%4;
     quad(m,outer[q],glass[q],glass[adj],outer[adj],q===0?rail:shadow);
    }
    const midL=pane(0,.62),midR=pane(1,.62);
    quad(m,glass[0],glass[1],midR,midL,(i+j)%4===1?'#205477':'#163951',0,inside);
    quad(m,midL,midR,glass[2],glass[3],bridge?'#578ba8':'#386a85',0,inside);
   }
  }
 }
 cabin(2.11,-16.8,14.45,3.8,false);
 cabin(4.41,-11.6,10.7,3.06,true);
 const pipe=(a,b,r,c=rail)=>tube(m,a,b,r,r,c,5);
 const island=(x,z,y,w,d,h,sweep,c)=>{
  const ring=(height,scale,dx)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+dx+u*w*scale/2,height,z+v*d*scale/2]);
  const low=ring(y,1,0),high=ring(y+h,.74,sweep);
  join(m,low,high,c);cap(m,high,c,0,[x,y,z]);
 };
 // Raked mast with a radar housing, side stays and twin whips.
 island(4,0,6.71,2.3,1.36,.58,-.42,rail);
 tube(m,[3.62,7.24,0],[2.91,9.8,0],.24,.11,enamel,8);
 box(m,[2.92,9.88,0],[.46,.24,3.24],foam);
 box(m,[3.31,8.38,0],[.32,.15,3.4],navy);
 tube(m,[2.9,10,0],[2.9,10.25,0],.17,.12,orange,8);
 island(-.2,0,6.71,2.6,2.3,.36,-.16,steel);
 tube(m,[-.25,7.04,0],[-.25,7.47,0],.76,.67,foam,12);
 tube(m,[-.25,7.47,0],[-.25,7.74,0],.67,.32,enamel,12);
 for(let i=0;i<6;i++)box(m,[-4.7+.41*i,6.79,0],[.28,.19,1.13],steel);
 for(const side of [-1,1]){
  const at=(x,y,z)=>[x,y,z*side];
  pipe(at(4.5,6.71,1.69),at(3.29,8.38,.12),.079);
  tube(m,at(3.3,8.41,1.45),at(2.95,10.94,1.45),.041,.019,steel,5);
  box(m,at(3.32,8.52,1.57),[.21,.18,.25],side>0?'#29b996':'#ee4933');
  // Ventilated funnel fairings. The uptake sits clear of both roof walks.
  island(-8.8,side*1.59,6.70,3.75,1.51,1.86,-1.25,navy);
  island(-10.05,side*1.59,8.56,2.77,1.12,.26,-.14,orange);
  for(const x of [-10.73,-9.64])tube(m,at(x,8.78,1.59),at(x-.11,9.06,1.59),.33,.35,shadow,8);
  for(let j=0;j<4;j++){
   const y=7+j*.31;
   box(m,at(-8.8-.67*(y-6.7),y,2.36-.11*(y-6.7)),[1.82,.099,.12],steel);
  }
  // Liferaft canisters strapped to cradles on the aft promenade.
  for(const x of [-15.02,-12.98]){
   box(m,at(x,4.62,2.52),[1.21,.43,.71],steel);
   pipe(at(x-.85,5.02,2.52),at(x+.85,5.02,2.52),.40,foam);
   for(const offset of [-.49,.49])pipe(at(x+offset-.06,5.02,2.52),at(x+offset+.06,5.02,2.52),.427,orange);
  }
  // Loading gates on the aft quarter and the projecting bridge lights.
  box(m,at(-15.14,3.23,3.60),[1.74,2.22,.61],enamel);
  for(const x of [-15.54,-14.74]){
   box(m,at(x,3.45,3.91),[.61,.85,.044],navy);
   box(m,at(x,2.64,3.91),[.78,.15,.049],orange);
  }
  box(m,at(7.94,5.06,3.11),[1.11,.19,.24],steel);
  box(m,at(8.1,5.23,3.1),[.62,.17,.23],foam);
  // Railings follow the sheer of the bow. Omit the side runs beside the
  // sealed passenger saloon, leaving the side gate clear for the gangway.
  const rim=i=>{const [x,y,z]=hull[i][1][10];return at(i===10?20.43:x,y,z)};
  for(const path of [[rim(0),rim(1),rim(2)], [rim(6),rim(7),rim(8),rim(9),rim(10)]]){
   const lift=([x,y,z])=>[x,y+.94,z];
   for(let j=0;j<path.length;j++){
    pipe(path[j],lift(path[j]),.05);
    if(j)pipe(lift(path[j-1]),lift(path[j]),.055);
   }
  }
  // Aft boarding step, fender strips and the paired waterjet nozzles.
  for(const x of [-18,-9,-3,4,9]){
   const z=x===-18?4.11:x===9?4.24:4.32;
   box(m,at(x,1.46,z),[.39,1.24,.36],shadow);
  }
  tube(m,at(-20.27,.33,2.21),at(-20.47,.33,2.21),.56,.50,steel,10);
  tube(m,at(-20.44,.33,2.21),at(-20.5,.33,2.21),.44,.44,shadow,10);
  for(const x of [-18.8,14.33]){
   const y=x<0?2.12:2.28,z=x<0?2.51:2.23;
   box(m,at(x,y+.055,z),[1.02,.14,.54],steel);
   for(const dx of [-.27,.27])tube(m,at(x+dx,y+.11,z),at(x+dx,y+.42,z),.121,.153,shadow,6);
  }
 }
 pipe([-20.29,3.07,-3.07],[-20.29,3.07,3.07],.055);
 box(m,[-18.9,2.23,0],[2.28,.24,3.74],rail);
 island(16.22,0,2.30,2.1,2,.44,-.21,enamel);
 box(m,[16.12,2.74,0],[1.37,.1,1.24],steel);
 return m;
}
