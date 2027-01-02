'use strict';

// Workshop locations are in metres. The seat is bolted into a portable jig
// on the bench. Its forward axis points across the room and slightly outwards.
const lanternBench={seat:[.06,.828,.055],tool:[-.54,1.033,.067],clamp:[.58,1.067,-.073],
 window:[-1.03,1.78,-2.46],lamp:[.08,1.98,.44],seatAxes:V.basis(-.51)};
const lanternDeskSeat=[-3.03,0,-1.767],lanternDeskYaw=1.151;
function buildLanternSeat({mesh,tube,box,quad,join,cap,panel}){
 const m=mesh(),steel='#7d837a',iron='#393b39',leather='#743d28',brass='#a19069';
 m.surfaceAtlas='art/lantern-seat-materials.webp';m.closedSolids=true;
 const rod=(a,b,r,color,n=12)=>tube(m,a,b,r,r,color,n);
 const plate=(p,size,color=steel,swatch=2)=>panel(m,p,size,color,swatch);
 const tau=2*Math.PI;
 // A pressed side cheek has a radiused turn at the top, a mounting flange
 // at the pan, and a separate rolled edge with actual fasteners.
 const outline=[[-.322,.063],[.367,.063],[.403,.090],[.403,.173],[.370,.203],[.106,.204],[-.045,.298],[-.164,.716],[-.201,.816],[-.234,.842],[-.295,.841],[-.317,.806],[-.246,.355]];
 for(const s of [-1,1]){
   const layer=z=>outline.map(([x,y])=>[x,y,s*z]);
   const a=layer(.244),b=layer(.256),first=m.p.length,inside=[-.16,.252,s*.250];
   for(let i=0;i<a.length;i++){
     const j=(i+1)%a.length,mid=V.mix(a[i],b[j],.5),dx=a[j][0]-a[i][0],dy=a[j][1]-a[i][1];
     // A shallow folded rim follows the concave stamping. Its inside lies
     // to the left of each edge when tracing the side cheek in the XY plane.
     quad(m,a[i],a[j],b[j],b[i],steel,0,V.add(mid,[-dy*.04,dx*.04,0]));
   }
   // Fill the concave face in separate strips at the bend.
   const polys=[[0,1,2,3,4,5,6,12],[12,6,7,8,9,10,11]];
   for(const indices of polys){
     const aa=indices.map(i=>a[i]),bb=indices.map(i=>b[i]);cap(m,aa,steel,0,inside);cap(m,bb,steel,0,inside);
   }
   mapSurfaceTriangles(m,first,m.p.length,(x,y)=>atlasQuarter(2,.46+.96*x,.90-y));
   for(let j=0;j<b.length;j++)rod(b[j],b[(j+1)%b.length],j<6?.0045:.006,steel,9);
   for(const [x,y] of [[.346,.105],[.33,.172],[.27,.113],[.16,.169],[.038,.146],[-.091,.225],[-.19,.359],[-.20,.477],[-.225,.631],[-.241,.744],[-.252,.805]]){
     tube(m,[x,y,s*.256],[x,y,s*.263],.0082,.0074,iron,12);
     rod([x-.003,y,s*.2636],[x+.003,y,s*.2636],.0009,steel,6);
   }
   // The guide channel, service cover and pivot all stand proud of the cheek.
   for(const [p,q] of [[[.37,.091],[.02,.091]],[[-.024,.195],[-.092,.287]],[[-.133,.384],[-.227,.703]]]){
     for(const dz of [.009,.021])rod([p[0],p[1],s*(.254+dz)],[q[0],q[1],s*(.254+dz)],.005,steel,10);
   }
   for(let i=0;i<4;i++){
     const x=.067+i*.061;
     const face=[[x,.128],[x+.025,.128],[x+.038,.151],[x+.013,.151]].map(([a,b])=>[a,b,s*.259]);
     quad(m,...face,i%2?'#575146':'#b7a15f',0,inside);
   }
   for(const [x,y,r] of [[-.092,.248,.034],[.315,.126,.016],[-.197,.515,.013]]){
     tube(m,[x,y,s*.255],[x,y,s*.270],r,r,iron,32);
     tube(m,[x,y,s*.270],[x,y,s*.276],r*.72,r*.72,steel,16);
     rod([x-r*.38,y,s*.277],[x+r*.38,y,s*.277],.0013,iron,7);
   }
   const l=[-.129,.275,s*.285],h=[-.242,.642,s*.285];
   tube(m,l,h,.010,.010,iron,18);
   let before;
   for(let j=0;j<=96;j++){
     const t=j/96,a=t*22*Math.PI,v=V.add(V.mix(l,h,t),[.011*Math.cos(a),.0034*Math.cos(a),.011*Math.sin(a)]);
     if(before)rod(before,v,.0019,steel,7);before=v;
   }
   for(const z of [.194,.224]){
     const low=[-.303,.065,s*z],mid=[-.240,.382,s*z],high=[-.286,.685,s*z];
     tube(m,low,mid,.018,.019,iron,16);tube(m,mid,high,.012,.012,steel,16);
     for(let j=0;j<6;j++)tube(m,V.mix(low,mid,.26+j*.1),V.mix(low,mid,.27+j*.1),.021,.021,brass,16);
   }
   plate([.018,.063,s*.236],[.76,.025,.035],iron,3);
 }
 for(const x of [-.25,.04,.31])rod([x,.087,-.247],[x,.087,.247],.019,iron,16);
 // The leather cover rolls round an upholstered pad. Seam piping follows
 // the same perimeter at the edge where the sewn top meets the side boxing.
 function pad(center,along,normal,length,width,thick,flutes){
   const side=[0,0,1],at=(u,v,d)=>V.add(center,V.add(V.mul(along,u),V.add(V.mul(side,v),V.mul(normal,d))));
   const rows=[],rings=40;
   for(const [height,radius] of [[-.45,.92],[-.35,.98],[.03,1],[.31,.985],[.47,.93],[.57,.77],[.60,.38]]){
     const ring=[];
     for(let i=0;i<rings;i++){
       const a=tau*i/rings,c=Math.cos(a),s=Math.sin(a);
       const u=.5*length*radius*Math.sign(c)*Math.abs(c)**.38,v=.5*width*radius*Math.sign(s)*Math.abs(s)**.40;
       const depression=flutes?.0036*(.5+.5*Math.cos(4*Math.PI*v/width))*(1-Math.abs(2*u/length))*Math.max(height,0):0;
       ring.push(at(u,v,height*thick-depression));
     }
     rows.push(ring);
   }
   const start=m.p.length;
   for(let i=1;i<rows.length;i++)join(m,rows[i-1],rows[i],leather);
   cap(m,rows[0],leather,0,center);cap(m,rows.at(-1),leather,0,center);
   mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>{const d=V.sub([x,y,z],center);return atlasQuarter(0,.5+.83*V.dot(d,along)/length,.5+.84*d[2]/width)});
   for(let i=0;i<rings;i++)rod(rows[4][i],rows[4][(i+1)%rings],.0025,'#714a3b',7);
 }
 const back=V.unit([-.23,.75,0]),front=[back[1],-back[0],0];
 pad([.104,.155,0],[1,0,0],[0,1,0],.53,.459,.097,true);
 pad([-.095,.423,0],back,front,.47,.441,.095,true);
 pad([-.200,.726,0],back,front,.171,.394,.091,false);
 // Lap and shoulder restraints sit on the contours of the cushions.
 for(const z of [-.112,.112]){
   const path=[[-.262,.809,z],[-.168,.826,z],[-.125,.694,z],[-.085,.566,z],[-.027,.386,z],[.016,.242,z],[.070,.222,z],[.123,.222,z]];
   const first=m.p.length;
   for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j],p=[V.add(a,[0,0,-.023]),V.add(b,[0,0,-.023]),V.add(b,[0,0,.023]),V.add(a,[0,0,.023])];
     const q=p.map(v=>V.add(v,[-.003,-.002,0]));
     join(m,p,q,iron);cap(m,p,brass,0,q[0]);cap(m,q,brass,0,p[0]);
   }
   mapSurfaceTriangles(m,first,m.p.length,(x,y,v)=>atlasQuarter(1,.5+4*(v-z),.08+.78*y));
   for(const k of [2,5]){
     const a=V.add(path[k],[.006,.006,0]),b=V.add(a,V.mul(back,.031));
     for(const t of [-1,1])rod(V.add(a,[0,0,t*.028]),V.add(b,[0,0,t*.028]),.0036,steel,8);
     for(const v of [a,b])rod(V.add(v,[0,0,-.028]),V.add(v,[0,0,.028]),.0036,steel,8);
   }
   rod([.265,.21,z],[.353,.164,Math.sign(z)*.23],.013,'#82715b',14);
 }
 return m;
}

function buildLanternRatchet({mesh,tube,join,cap}){
 const m=mesh(),steel='#a9aca1',dark='#4f5857';
 m.surfaceAtlas='art/lantern-seat-materials.webp';
 // Pear-shaped drop forging with a recessed cover. The working square
 // reaches down inside the socket while the change lever clears the cover.
 const center=[.019,.03,0];
 const perimeter=(y,size)=>Array.from({length:40},(_,i)=>{
   const a=2*Math.PI*i/40,c=Math.cos(a),s=Math.sin(a);
   return [.015+size*.050*c,y,size*.029*(1-.36*c)*s];
 });
 let prev;
 for(const [y,k] of [[.014,.86],[.017,.98],[.021,1],[.038,1],[.043,.91]]){
   const ring=perimeter(y,k);
   if(prev)join(m,prev,ring,steel);else cap(m,ring,dark,0,center);
   prev=ring;
 }
 cap(m,prev,steel,0,center);
 mapSurfaceTriangles(m,0,m.p.length,(x,y,z)=>atlasQuarter(2,.46+2*x,.34+4*z));
 for(const [a,b,r,R,n,c] of [[-.044,-.041,.022,.024,56,dark],[-.041,-.025,.024,.024,56,steel],
   [-.025,-.019,.024,.021,56,dark],[-.019,.004,.021,.019,56,steel],[.003,.014,.014,.014,4,dark],
   [.043,.045,.024,.024,32,dark],[.045,.047,.021,.021,32,steel],[.047,.049,.009,.009,20,dark]]){
   tube(m,[0,a,0],[0,b,0],r,R,c,n);
 }
 tube(m,[0,.049,0],[.013,.051,-.012],.005,.006,dark,12);
 for(const z of [-.012,.012])tube(m,[.031,.043,z],[.031,.045,z],.0035,.0034,dark,10);
 // Oval sections give the handle a forged web, a thumb groove and a flared stop.
 let last;
 const start=m.p.length;
 for(const [x,y,w,h] of [[.047,.028,.017,.010],[.065,.027,.013,.008],[.092,.025,.010,.006],[.143,.026,.009,.006],
   [.169,.030,.010,.007],[.181,.031,.013,.011],[.193,.031,.014,.013],[.263,.031,.015,.014],
   [.302,.031,.015,.014],[.310,.031,.013,.012],[.313,.031,.008,.008]]){
   const ring=Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return [x,y+h*Math.cos(a),w*Math.sin(a)]});
   if(last)join(m,last,ring,x<.181?steel:dark);else cap(m,ring,steel,0,[x+.01,y,0]);
   last=ring;
 }
 cap(m,last,dark,0,[.26,.031,0]);
 mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(x<.181?2:3,.1+2.6*x,.5+8*z));
 // Fine opposing diagonal cuts catch the light across the cylindrical grip.
 for(const winding of [-1,1])for(let j=0;j<6;j++){
   let old;
   for(let i=0;i<=16;i++){
     const t=i/16,a=j*Math.PI/3+winding*t*2*Math.PI,r=.0131+.0012*t;
     const q=[.196+.10*t,.031+r*Math.cos(a),(r+.0011)*Math.sin(a)];
     if(old)tube(m,old,q,.00065,.00065,'#777a70',5);old=q;
   }
 }
 return m;
}

function buildLanternRail({mesh,tube,panel}){
 // One span of the measured runner, oriented between successive gauge
 // readings. Its thickness and rounded hems survive every amount of bend.
 const m=mesh(),steel='#b4b7b0';m.surfaceAtlas='art/lantern-seat-materials.webp';
 panel(m,[.5,0,0],[1,.010,.094],steel,3);
 // The seat frame's yellow paint survives on the hems. A bolt slot in each
 // span marks the strip as the part under the press, not the bench edge.
 for(const z of [-.046,.046])tube(m,[0,-.003,z],[1,-.003,z],.005,.005,'#cf962c',10);
 for(const z of [-.028,.028])panel(m,[.5,.0054,z],[.34,.0008,.011],'#191817',1);
 return m;
}
function lanternRailHeight(t,compression){
 return .857+.018*(1-compression)*Math.sin(Math.PI*t)**1.2;
}
function buildLanternPressScrew({mesh,tube,quad}){
 const m=mesh(),steel='#a2a79b',iron='#4c5250';
 // Machine the full thread in spindle coordinates. The 8 mm pitch
 // advances 18 mm in 2.25 turns, keeping the flank locked in the nut.
 for(const [y,Y,r,R,c] of [[-153,-152,29,31,iron],[-152,-150,31,32,steel],[-150,-142,32,32,steel],
    [-142,-141,32,31,steel],[-141,-140,31,18,iron],[-140,-136,18,14,steel],[-136,-35,14,14,iron]])
   tube(m,[0,y*.001,0],[0,Y*.001,0],r*.001,R*.001,c,48);
 tube(m,[0,-.041,0],[0,-.029,0],.020,.020,iron,6);
 const flank=(t,r,h)=>[.001*r*Math.cos(t),-.132+.008*t/(2*Math.PI)+.001*h,.001*r*Math.sin(t)];
 const section=[[-3,13.85],[-1,17],[.8,17],[2.8,13.85]];
 for(let i=0;i<11*48;i++){
   const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
   for(let j=1;j<section.length;j++){
    const [h,r]=section[j-1],[H,R]=section[j];
    quad(m,flank(a,r,h),flank(b,r,h),flank(b,R,H),flank(a,R,H),j===1?iron:steel,0,flank((a+b)/2,12,0));
   }
 }
 return m;
}

function buildLanternWipingCloth({mesh,quad,tube}){
 const m=mesh();m.surfaceAtlas='art/lantern-seat-materials.webp';
 const rod=(a,b,r,c,n)=>tube(m,a,b,r,r,c,n);
 // The oily wiping cloth lies across the top and falls over the near lip.
 // Its folds run into the hanging half. Keep both the hem and the underside.
 const cloth=(u,v)=>{
   const fold=Math.sin(11*u+.7*Math.sin(4*v))+.51*Math.sin(20*u-3*v);
   const x=-.924+.29*u+.024*v+.014*Math.sin(5*v+u);
   if(v<.55)return [x,.824+.007*(1+fold)+.012*Math.sin(Math.PI*v/.60),.477+.335*v];
   const a=(v-.55)/.45;
   return [x,.828-.177*a+.007*fold,.660+.015*Math.sin(a*Math.PI)+.009*(1+fold)*Math.sin(Math.PI*a*.70)];
 };
 const fabric=m.p.length;
 for(let i=0;i<18;i++)for(let j=0;j<16;j++){
   const aa=cloth(i/18,j/16),bb=cloth((i+1)/18,j/16),cc=cloth((i+1)/18,(j+1)/16),dd=cloth(i/18,(j+1)/16);
   const outer=V.unit(V.cross(V.sub(dd,aa),V.sub(bb,aa))),offset=V.mul(outer,-.0016),inside=V.add(aa,offset);
   quad(m,aa,bb,cc,dd,'#967d5e',0,inside);
   const under=[aa,bb,cc,dd].map(v=>V.add(v,offset));quad(m,...under,'#6e6251',0,aa);
   if(!i||i===17||!j||j===15){
     for(const [edge,seal] of [[0,j===0],[1,i===17],[2,j===15],[3,i===0]]){
       if(!seal)continue;
       const v=[aa,bb,cc,dd],next=(edge+1)%4;
       quad(m,v[edge],v[next],under[next],under[edge],'#9a876a',0,V.mix(aa,cc,.5));
     }
   }
 }
 mapSurfaceTriangles(m,fabric,m.p.length,(x,y,z)=>atlasQuarter(1,.46+1.5*(x+.8),.52+1.6*(z-.55)-1.3*(y-.82)));
 for(let i=0;i<42;i++){
   const u=(i+.42)/42,a=cloth(u,1),length=.003+.007*(.5+.5*Math.sin(i*27.81));
   rod(a,V.add(a,[.003*Math.sin(i),-length,.002*Math.cos(i)]),.0009,'#94856e',5);
 }
 return m;
}

function buildLanternInstrumentFaces({mesh,tube,quad,cap}){
 const m=mesh();m.surfaceAtlas='art/lantern-instruments.webp';
 const dial=[-.52,.961,.3034],radius=.052;
 const rim=Array.from({length:72},(_,i)=>{
   const a=i*Math.PI/36;return V.add(dial,[radius*Math.cos(a),radius*Math.sin(a),0]);
 });
 cap(m,rim,'#d2c6a3',0,V.add(dial,[0,0,-.01]));
 mapSurfaceTriangles(m,0,m.p.length,(x,y)=>[(128-126*(x-dial[0])/radius)/512,(128-126*(y-dial[1])/radius)/512]);
 const back=rim.map(q=>V.add(q,[0,0,-.00065]));
 cap(m,back,'#766e5b',0,dial);
 for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length;quad(m,rim[i],rim[j],back[j],back[i],'#9d9584',0,dial);
 }
 // The brass bezels have physical depth and screws. Only their engraved
 // faces use the small color atlas; it can be reprinted in the bundled font.
 function plaque(x,y,z,w,h,rect){
   const front=[],back=[];
   for(const [u,v] of [[-.48,-.5],[.48,-.5],[.5,-.42],[.5,.42],[.48,.5],[-.48,.5],[-.5,.42],[-.5,-.42]]){
     front.push([x+u*w,y+v*h,z]);back.push([x+u*w,y+v*h,z-.002]);
   }
   const start=m.p.length;
   cap(m,front,'#af9c78',0,[x,y,z-.01]);
   const [l,t,r,b]=rect;
   mapSurfaceTriangles(m,start,m.p.length,(X,Y)=>[(l+1+(r-l-2)*(.5-(X-x)/w))/512,(t+1+(b-t-2)*(.5-(Y-y)/h))/512]);
   cap(m,back,'#675e4b',0,[x,y,z+.01]);
   for(let i=0;i<front.length;i++){
     const j=(i+1)%front.length;quad(m,front[i],front[j],back[j],back[i],'#948269',0,[x,y,z-.001]);
   }
   for(const dx of [-.473,.473]){
     const a=[x+w*dx,y,z];tube(m,a,V.add(a,[0,0,.0014]),Math.min(.0028,h*.08),Math.min(.0024,h*.07),'#b7aa8e',10);
   }
 }
 const wallZ=lanternBench.window[2]+.142;
 plaque(-2.40,1.810,wallZ,.437,.041,[0,256,512,313]);
 // Use the lettered centre of each strip. The full strips are nearly
 // nine times wider than tall and the desk is seen at a steep angle.
 for(let i=0;i<6;i++)plaque(-2.54+(i%3)*.14,1.659-Math.floor(i/3)*.16,wallZ,.119,.032,[322,i*30,446,(i+1)*30]);
 plaque(-2.37,.969,-2.145,.298,.024,[0,313,512,371]);
 plaque(.48,.782,.666,.305,.029,[0,371,512,426]);
 return m;
}

function buildLanternWorkshop({mesh,box,tube,quad,panel,inspection=false}){
 const m=mesh(),steel='#6c7878',iron='#374247',bronze='#92785a',paint='#59645c',cream='#d0c7b1';
 m.surfaceAtlas='art/hearth-motor-pool-metals.webp';m.closedSolids=true;
 const sheet=(p,size,tone=steel,swatch=1)=>panel(m,p,size,tone,swatch);
 const rod=(a,b,r,tone,n=12)=>tube(m,a,b,r,r,tone,n);
 const [cx,cy,cz]=lanternBench.window;
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
   sheet([-3.04+i*1.52,-.055,-1.71+j*1.51],[1.515,.11,1.505],iron,1);
   sheet([-3.04+i*1.52,3.24,-1.71+j*1.51],[1.515,.10,1.505],steel,0);
 }
 for(const x of [-3.75,3.75])for(let j=0;j<4;j++)sheet([x,1.60,-1.71+j*1.51],[.17,3.2,1.505],paint,2);
 // The mine's pressure window has a flattened top and radiused corners.
 // The flange is continuous with the wall, including the inner reveal.
 const opening=(a,depth,w=.94,h=.69)=>[cx+w*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.50,
   cy+h*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.50,cz+depth];
 // Include the exact four corners of the rectangular weld. A chord
 // across a missed corner used to leak a triangle of sky into the shop.
 const rays=Array.from({length:73},(_,i)=>i*Math.PI/36);
 for(const x of [-1.22,1.22])for(const y of [-.96,.96])rays.push((Math.atan2(y,x)+2*Math.PI)%(2*Math.PI));
 rays.sort((a,b)=>a-b);
 for(let i=0;i<rays.length-1;i++){
   const a=rays[i],b=rays[i+1];
   const frame=t=>{
     const x=Math.cos(t),y=Math.sin(t),r=Math.min(1.22/Math.max(.00001,Math.abs(x)),.96/Math.max(.00001,Math.abs(y)));
     return [cx+r*x,cy+r*y,cz];
   };
   const x=opening(a,0),y=opening(b,0),u=frame(a),v=frame(b),start=m.p.length;
   quad(m,x,y,v,u,paint,0,[cx,cy,cz-.08]);
   const rear=[x,y,v,u].map(q=>V.add(q,[0,0,-.13]));quad(m,...rear,iron,0,[cx,cy,cz-.065]);
   quad(m,x,y,rear[1],rear[0],iron,0,u);
   mapSurfaceTriangles(m,start,m.p.length,(x,y)=>atlasQuarter(0,.50+.33*(x-cx),.50-.42*(y-cy)));
   for(const [w,h,z,r,col] of [[.95,.70,.017,.028,iron],[1,.748,.036,.019,bronze],[1.075,.806,.018,.020,steel]])
     rod(opening(a,z,w,h),opening(b,z,w,h),r,col);
   if(i%3===0)tube(m,opening(a,.018,1.035,.776),opening(a,.038,1.035,.776),.015,.015,iron,6);
 }
 function wall(x0,x1,y0,y1){
   const cols=Math.ceil((x1-x0)/.97),rows=Math.ceil((y1-y0)/1.15),w=(x1-x0)/cols,h=(y1-y0)/rows;
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)sheet([x0+(i+.5)*w,y0+(j+.5)*h,cz-.063],[w,h,.126],paint,2);
 }
 wall(-3.75,cx-1.22,0,3.20);wall(cx+1.22,3.75,0,3.20);
 wall(cx-1.22,cx+1.22,0,cy-.96);wall(cx-1.22,cx+1.22,cy+.96,3.20);
 // Compressed-air manifolds and a tool crib line the working end of the bay.
 for(const x of [.56,.74,2.08,3.35,-2.83]){
   const z=cz+.15;
   rod([x,.31,z],[x,3.04,z],.049,bronze,20);
   for(const y of [.53,.95,1.75,2.41,2.92])tube(m,[x,y,z],[x,y+.043,z],.062,.062,iron,18);
   rod([x,3.04,z],[x,3.04,.60],.049,bronze,20);
 }
 for(const x of [.90,3.21])for(const z of [-2.21,-1.68])rod([x,0,z],[x,2.43,z],.029,steel);
 for(let j=0;j<4;j++){
   const h=.62+.45*j;sheet([2.04,h,-1.94],[2.47,.044,.59],steel,1);
   for(let i=0;i<7;i++){
     const x=1.02+i*.31,z=-1.93+Math.sin(3*j+i)*.075,y=h+.022;
     if((i+j)%3===0){
       const r=.079,top=y+.205;
       tube(m,[x,y,z],[x,top,z],r*.9,r,'#738178',24);
       tube(m,[x,top,z],[x,top+.026,z],r*1.02,r,bronze,24);
       for(const d of [.044,.133])tube(m,[x,y+d,z],[x,y+d+.013,z],r,r,cream,24);
     }else{
       sheet([x,y+.066,z],[.24,.13,.32],paint,2);
       box(m,[x,y+.066,z+.163],[.122,.046,.008],cream);
       rod([x-.045,y+.043,z+.179],[x+.045,y+.043,z+.179],.008,iron);
     }
   }
 }
 // The instrument-crib wall carries individual spanners on paired pegs.
 for(let j=0;j<7;j++){
   const x=.48+j*.111,z=-1.67,y=2.48+.026*(j%2),length=.158+.012*j;
   for(const d of [-.016,.016])rod([x+d,y,-1.87],[x+d,y,z],.006,bronze,8);
   rod([x,y-.021,z],[x,y-length,z],.010,steel,12);
   for(const end of [y-.015,y-length]){
     const facing=end===y-.015?1:-1;
     for(let k=0;k<9;k++){
       const a=(-.22+k*1.44/9)*Math.PI,b=a+1.44*Math.PI/9;
       const at=t=>[x+.022*Math.cos(t),end-facing*.023*Math.sin(t),z];
       rod(at(a),at(b),.0057,steel,8);
     }
   }
 }
 // Spare air hose on a wall-mounted mandrel. The loose brass coupling
 // hangs below the last turn, within reach of the pressure operator.
 const spool=[2.64,2.21,-1.60];
 rod([spool[0],spool[1],-1.96],spool,.047,iron,16);
 let hose;
 for(let j=0;j<=126;j++){
   const v=j/126,a=v*7*Math.PI,p=[spool[0]+.175*Math.cos(a),spool[1]+.185*Math.sin(a),spool[2]+v*.045];
   if(hose)rod(hose,p,.010,'#4d5142',8);hose=p;
 }
 const tip=V.add(hose,[-.025,-.25,0]);rod(hose,tip,.011,'#4d5142',9);
 tube(m,tip,V.add(tip,[0,-.04,0]),.017,.011,bronze,12);
 // Graduated pressure bottles on the shelf, each held by two collar clamps.
 for(let j=0;j<3;j++){
   const x=.73+j*.116,z=-2.01,r=.041,base=1.99;
   for(const [h,H,v,Vv,c] of [[0,.018,.85,1,iron],[.018,.198,1,1,'#6f637c'],[.198,.221,1,.43,steel],[.221,.249,.43,.43,bronze]])
     tube(m,[x,base+h,z],[x,base+H,z],r*v,r*Vv,c,22);
   for(const dy of [.052,.153])tube(m,[x,base+dy,z],[x,base+dy+.013,z],r*1.06,r*1.06,steel,20);
 }
 for(let j=0;j<3;j++)sheet([-.99+j*.99,.779,.22],[.988,.082,.88],steel,3);
 for(const x of [-1.41,1.41])for(const z of [-.16,.60]){
   sheet([x,.396,z],[.068,.792,.076],iron,1);
   sheet([x,.019,z],[.14,.038,.14],steel,0);
 }
 for(const x of [-1.15,1.15]){
   sheet([x,.554,.19],[.51,.35,.60],paint,2);
   for(let j=0;j<3;j++){
     const y=.445+j*.105;sheet([x,y,.513],[.481,.098,.04],iron,1);
     rod([x-.055,y,.55],[x+.055,y,.55],.0085,steel);
   }
 }
 // A two-ton bench jig bears on timber shims above the open lower shelf.
 for(const x of [-.94,-.14,.42]){
   sheet([x,.834,.016],[.127,.028,.24],bronze,3);
   for(const z of [-.095,.115])tube(m,[x,.846,z],[x,.859,z],.015,.014,steel,6);
 }
 for(const [x,z,top] of [[.47,-.073,1.034]]){
   sheet([x,.850,z],[.161,.055,.166],iron,1);
   tube(m,[x,.866,z],[x,top,z],.026,.026,steel,20);
   for(let j=0;j<13;j++)tube(m,[x,.889+j*.008,z],[x,.891+j*.008,z],.029,.027,bronze,14);
   tube(m,[x,top,z],[x,top+.014,z],.041,.04,iron,24);
 }
 // Portal uprights straddle the runner. Its screw passes through the
 // annular bronze bearing and the pressure pad meets the bowed centre.
 if(!inspection){
 for(const z of [-.031,.165]){
   sheet([-.54,.841,z],[.088,.042,.064],iron,1);
   for(const x of [-.571,-.509])rod([x,.86,z],[x,.939,z],.012,steel,12);
   sheet([-.54,.936,z],[.091,.034,.054],steel,0);
 }
 for(const x of [-.575,-.505])sheet([x,.94,.067],[.017,.027,.198],iron,1);
 const threaded=(r,h,t)=>[-.54+r*Math.cos(t),h,.067+r*Math.sin(t)];
 for(let j=0;j<40;j++){
   const a=j*Math.PI/20,b=(j+1)*Math.PI/20,inside=threaded(.028,.945,(a+b)/2);
   for(const [r,y,R,Y] of [[.018,.930,.040,.930],[.040,.930,.040,.958],[.040,.958,.018,.958],[.018,.958,.018,.930]])
     quad(m,threaded(r,y,a),threaded(r,y,b),threaded(R,Y,b),threaded(R,Y,a),bronze,0,inside);
 }
 }
 const [bx,by,bz]=lanternBench.clamp;
 // Run the crosspin through the hub and out past the spindle. Leave a
 // full hand's breadth of unobstructed grip between hub and end stop.
 tube(m,[.437,by-.04,bz],[.652,by-.04,bz],.014,.014,steel,22);
 tube(m,[bx-.056,by-.04,bz],[bx+.056,by-.04,bz],.015,.015,iron,24);
 for(const x of [.437,.641])tube(m,[x,by-.04,bz],[x+.011,by-.04,bz],.019,.019,bronze,24);
 // Bench dial has a sloping surround, an ivory face and physical graduations.
 if(!inspection){
 const dial=[-.52,.961,.301];
 tube(m,V.add(dial,[0,0,-.032]),dial,.058,.060,iron,40);
 tube(m,dial,V.add(dial,[0,0,.002]),.053,.053,cream,40);
 // The removable dial face sits inside this rolled bezel. Its scale is
 // graduated in millimetres to match the measured height of the runner.
 for(let i=0;i<54;i++){
   const a=i*Math.PI/27,b=(i+1)*Math.PI/27;
   const pt=t=>V.add(dial,[.054*Math.cos(t),.054*Math.sin(t),.003]);
   rod(pt(a),pt(b),.0026,steel,7);
 }
 }
 // Spare sockets, a binned clevis, punched spacers, washers and the work mug.
 for(let j=0;j<7;j++){
   const x=.76+j*.046,z=.402+(j%2)*.044,r=.014+j*.0014;
   tube(m,[x,.82,z],[x,.850+.003*j,z],r,r,steel,18);
   tube(m,[x,.850+.003*j,z],[x,.851+.003*j,z],r*.63,r*.63,iron,6);
 }
 sheet([.82,.832,.204],[.37,.024,.185],iron,1);
 for(const x of [.636,1.004])box(m,[x,.854,.204],[.009,.052,.193],steel);
 for(const z of [.111,.297])box(m,[.82,.854,z],[.376,.052,.009],steel);
 for(let i=0;i<5;i++)rod([.69+i*.052,.857,.15],[.71+i*.052,.857,.243],.009,bronze,8);
 tube(m,[-1.18,.82,.47],[-1.18,.944,.47],.052,.055,cream,24);
 tube(m,[-1.18,.944,.47],[-1.18,.945,.47],.050,.050,'#4a382b',24);
 for(let j=0;j<12;j++){
   const a=-Math.PI/2+j*Math.PI/12,pt=t=>[-1.23-.035*Math.cos(t),.882+.044*Math.sin(t),.47];
   rod(pt(a),pt(a+Math.PI/12),.006,cream,9);
 }
 // Suspended articulated task light. Split rods and hinge pins remain
 // visible above the seat instead of baking a highlight into its upholstery.
 rod([.94,3.08,-.28],[.78,2.33,-.26],.02,bronze);
 for(const z of [-.24,-.30])rod([.78,2.33,z],[.085,2.16,z],.014,bronze);
 rod([.085,2.16,-.27],lanternBench.lamp,.027,bronze);
 const [lx,ly,lz]=lanternBench.lamp;
 for(let j=0;j<40;j++){
   const a=j*Math.PI/20,b=(j+1)*Math.PI/20,pt=(r,h,t)=>[lx+r*Math.cos(t),ly+h,lz+r*Math.sin(t)];
   for(const [r,h,R,H,tone] of [[.035,.073,.105,.029,bronze],[.105,.029,.17,-.071,bronze],[.17,-.071,.173,-.081,iron],[.173,-.081,.040,.049,cream]]){
     quad(m,pt(r,h,a),pt(r,h,b),pt(R,H,b),pt(R,H,a),tone,0,r===.173?pt(.22,0,(a+b)/2):lanternBench.lamp);
   }
 }
 tube(m,[lx,ly+.023,lz],[lx,ly-.043,lz],.024,.036,'#ffe4ae',28,.85);
 // The lookout sits across the short side of her desk so she can see
 // both the flight board and the lift through the pressure window.
 sheet([-2.45,.766,-1.91],[.59,.057,1.04],steel,3);
 for(const x of [-2.68,-2.22])for(const z of [-2.35,-1.412]){
   rod([x,.018,z],[x,.738,z],.019,iron,14);
   tube(m,[x,0,z],[x,.026,z],.033,.025,steel,16);
 }
 sheet([-2.46,.619,-2.16],[.42,.216,.432],paint,2);
 for(let i=0;i<2;i++){
   const y=.571+i*.098;
   sheet([-2.685,y,-2.16],[.026,.084,.39],iron,1);
   rod([-2.707,y,-2.23],[-2.707,y,-2.09],.009,bronze);
 }
 // Seat, backrest and foot ring of the swivel chair, with splayed feet.
 const [sx,,sz]=lanternDeskSeat;
 tube(m,[sx,.08,sz],[sx,.425,sz],.028,.026,steel,24);
 for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5,foot=[sx+.263*Math.cos(a),.035,sz+.263*Math.sin(a)];
   rod([sx,.104,sz],foot,.015,steel);
   tube(m,[foot[0],.01,foot[2]],foot,.026,.023,iron,16);
 }
 for(let j=0;j<32;j++){
   const a=j*Math.PI/16,b=(j+1)*Math.PI/16,point=t=>[sx+.17*Math.cos(t),.181,sz+.17*Math.sin(t)];
   rod(point(a),point(b),.008,steel,7);if(j%8===0)rod([sx,.181,sz],point(a),.006,iron,7);
 }
 sheet([sx,.451,sz],[.37,.058,.38],paint,3);
 for(const z of [sz-.117,sz+.117])rod([sx-.142,.428,z],[sx-.206,.761,z],.010,steel,12);
 sheet([sx-.202,.740,sz],[.053,.15,.36],paint,3);
 // Handset has separate earpiece and microphone cups, a cradle, a hooked
 // cable and a three-row patch field with live leads plugged into it.
 const caseX=-2.37;
 sheet([caseX,.894,-2.25],[.39,.19,.20],paint,2);
 for(let i=0;i<9;i++)for(let j=0;j<3;j++){
   const x=caseX-.15+i*.037,z=-2.143,y=.84+j*.051;
   tube(m,[x,y,z-.010],[x,y,z],.012,.011,bronze,14);
   tube(m,[x,y,z],[x,y,z+.002],.007,.007,iron,12);
 }
 // Pair each live plug with a second jack. The flex loops forward and
 // below the ferrules without dropping through the desktop at 794.5 mm.
 for(let i=0;i<4;i++){
   const x=caseX-.15+i*.074,z=-2.111,y=.84+.051*(i%2),end=.891+.051*(i%2);
   for(const [px,py] of [[x,y],[x+.037,end]]){
     rod([px,py,-2.143],[px,py,z],.009,iron);
     tube(m,[px,py,z-.008],[px,py,z+.004],.0095,.005,bronze,10);
   }
   let previous;
   for(let j=0;j<=12;j++){
     const a=j*Math.PI/12,s=(1-Math.cos(a))/2;
     const point=[x+.037*s,y+(end-y)*s-(.043+.003*i)*Math.sin(a)**2,z+.003+.022*Math.sin(a)];
     if(previous)rod(previous,point,.0035,i%2?'#783932':'#48452e',7);
     previous=point;
   }
 }
 rod([caseX-.13,1.006,-2.25],[caseX+.13,1.006,-2.25],.018,'#534f46',16);
 for(const x of [caseX-.13,caseX+.13]){
   tube(m,[x,1.012,-2.25],[x,.991,-2.224],.025,.033,iron,20);
   tube(m,[x,.991,-2.224],[x,.986,-2.219],.035,.034,steel,20);
 }
 let cord=[-2.224,1.004,-2.25];
 for(let i=0;i<=92;i++){
   const t=i/92,a=t*16*Math.PI,q=[-2.152+.013*Math.cos(a)+.016*Math.sin(Math.PI*t),1.004-.152*t,-2.25+.013*Math.sin(a)];
   rod(cord,q,.0035,iron,6);cord=q;
 }
 rod(cord,[-2.174,.852,-2.25],.0035,iron,8);
 rod([-2.176,.852,-2.25],[-2.163,.852,-2.25],.012,bronze,12);
 // A clothbound traffic book with two curved paper stacks. The pencil
 // follows the registration rows and the moving hand holds the shaft.
 sheet([-2.52,.804,-1.802],[.318,.018,.335],iron,3);
 for(let j=0;j<2;j++){
   const x=-2.598+.15*j;
   for(let k=0;k<4;k++)sheet([x,.816+.0028*k,-1.802],[.145,.0028,.315],k%2?'#b6aa8f':'#cebea0',3);
   box(m,[x,.828,-1.802],[.142,.002,.311],cream);
   for(let i=0;i<11;i++)box(m,[x,.8296,-1.94+i*.024],[.119,.0007,.0010],'#938d7d');
   box(m,[x-.031,.8297,-1.802],[.0009,.0007,.297],'#96786b');
 }
 // The side wall holds shift books, the pneumatic message tube and the
 // reading lamp. Their backs face the bulkhead and their latches face the desk.
 for(const z of [-2.23,-1.55,-.87])for(const y of [1.43,1.82,2.21]){
   rod([-3.67,y-.17,z],[-3.37,y,z],.010,steel);
   sheet([-3.492,y,z+.16],[.329,.025,.65],paint,1);
   for(let j=0;j<6;j++){
     const h=.195+.064*(.5+.5*Math.sin(z*27+y*15+j*4.7)),tz=z-.102+j*.087;
     if(j===3&&y>1.5)continue;
     sheet([-3.49,y+.014+h/2,tz],[.235,h,.064],iron,3);
     for(const dz of [-.034,.034])sheet([-3.484,y+.015+h/2,tz+dz],[.251,h+.012,.004],j%2?paint:bronze,2);
     const tag=y+.020+h*.61;
     box(m,[-3.368,tag,tz],[.012,.078,.058],bronze);
     box(m,[-3.360,tag,tz],[.005,.066,.05],j%3?cream:'#c39b73');
     for(let k=0;k<3+(j%2);k++){
       const len=.010+.027*(.5+.5*Math.sin(tz*33+y*8+k*4));
       box(m,[-3.357,tag+.017-k*.011,tz+.019-len/2],[.002,k?.002:.005,len],k?iron:'#673d28');
     }
     rod([-3.375,y+.059,tz],[-3.357,y+.059,tz],.013,bronze,12);
     rod([-3.357,y+.059,tz],[-3.356,y+.059,tz],.009,'#191f22',12);
   }
 }
 const bend=[];
 for(let j=0;j<=14;j++){const t=j*Math.PI/28;bend.push([-3.14+.146*(1-Math.cos(t)),2.65+.146*Math.sin(t),-2.21])}
 for(const [a,b] of [[[ -3.14,1.13,-2.21],bend[0]],...bend.slice(1).map((b,i)=>[bend[i],b]),[bend.at(-1),[-2.46,2.796,-2.21]]])
   rod(a,b,.040,bronze,20);
 for(const h of [1.25,1.64,2.04,2.48]){
   rod([-3.14,h,cz],[-3.14,h,-2.21],.012,iron,10);
   rod([-3.14,h,cz],[-3.14,h,cz+.015],.039,bronze,12);
   tube(m,[-3.14,h-.012,-2.21],[-3.14,h+.012,-2.21],.048,.048,steel,20);
 }
 tube(m,[-3.14,1.01,-2.21],[-3.14,1.14,-2.21],.061,.045,steel,22);
 for(const h of [1.008,1.12,1.155])
   rod([-3.14,h,-2.21],[-3.14,h+.011,-2.21],h<1.1?.065:.051,iron,24);
 rod([-3.14,1.001,-2.21],[-3.14,1.01,-2.21],.052,bronze,24);
 rod([-3.14,1.048,-2.17],[-3.14,1.048,-2.10],.008,bronze);
 rod([-3.16,1.048,-2.10],[-3.12,1.048,-2.10],.008,iron);
 // The riveted reading light is the room's second practical light source.
 rod([-3.66,1.97,-1.91],[-3.22,2.07,-1.91],.015,bronze,16);
 rod([-3.22,2.07,-1.91],[-2.81,1.98,-1.91],.015,bronze,16);
 for(const x of [-3.22,-2.81])tube(m,[x,x===-3.22?2.07:1.98,-1.935],[x,x===-3.22?2.07:1.98,-1.885],.023,.023,iron,16);
 for(let i=0;i<30;i++){
   const a=i*Math.PI/15,b=(i+1)*Math.PI/15,pt=(t,r,y)=>[-2.81+r*Math.cos(t),y,-1.91+r*Math.sin(t)];
   for(const [r,y,R,Y,c] of [[.024,1.972,.104,1.914,paint],[.104,1.914,.103,1.907,bronze],[.103,1.907,.028,1.955,cream]])
     quad(m,pt(a,r,y),pt(b,r,y),pt(b,R,Y),pt(a,R,Y),c,0,pt((a+b)/2,r===.103?.12:0,1.933));
 }
 tube(m,[-2.81,1.951,-1.91],[-2.81,1.919,-1.91],.018,.024,'#f6e7c8',18,.76);
 // Homecoming board to starboard of the window, with separate lamp sockets.
 sheet([-2.40,1.64,cz+.078],[.47,.43,.121],iron,1);
 // Return lines run through the gland under the board to the switchbox.
 for(const x of [-2.54,-2.22])for(const dx of [-.015,0,.015]){
   rod([x+dx,.989,cz+.112],[x+dx,1.425,cz+.112],.006,iron,8);
   for(const y of [.99,1.391])rod([x+dx,y,cz+.112],[x+dx,y+.033,cz+.112],.007,bronze,8);
 }
 for(const x of [-2.54,-2.22]){
   sheet([x,1.194,cz+.056],[.057,.021,.112],iron,1);
   box(m,[x,1.194,cz+.122],[.069,.018,.008],bronze);
 }
 for(const x of [-2.616,-2.184])for(const y of [1.446,1.833])
   rod([x,y,cz+.138],[x,y,cz+.145],.007,bronze,6);
 for(let i=0;i<6;i++){
   const x=-2.54+(i%3)*.14,y=1.72-Math.floor(i/3)*.16;
   tube(m,[x,y,cz+.13],[x,y,cz+.165],.036,.033,bronze,22);
   rod([x,y,cz+.142],[x,y,cz+.15],.038,iron,24);
 }
 return m;
}

function lanternTrafficReturns(){
 const four=!!(p.mission?.outlaw?.ice||p.lanternFour),missing=p.lanternMissing||[];
 return ['cutter0','cutter1','cutter2','cutter3','kade','rook'].map(role=>
   role==='cutter3'&&!four?'off':missing.includes(role)?'missing':'home');
}
// Measure each path from the middle of a ruled line, in millimetres.
// A missing cutter gets only a dash in the margin. Its line stays open.
const lanternLedgerCycle=10.6;
const lanternGraphiteY=.82915;
function lanternLedgerPencil(t,lamps=lanternTrafficReturns(),ink){
 const ease=u=>u*u*u*(10+u*(6*u-15));
 const index=Math.min(5,Math.floor(t/1.45)),phase=t/1.45-index;
 const kind=i=>i>=4?'visitor':lamps[i];
 const start=i=>kind(i)==='visitor'?[8,6]:kind(i)==='missing'?[-34,1]:[0,-2];
 const point=(i,[x,z])=>[-2.614+x*.001,lanternGraphiteY,-1.928+.024*i+z*.001];
 let tip;
 for(let i=0;i<=index;i++){
  const state=kind(i),write=i<index?1:Math.min(1,phase/.74);
  tip=point(i,start(i));
  if(state==='off'){tip[1]+=.012;continue}
  // The rendered line and the pencil use the very same endpoint. A
  // constant mesh per stroke type keeps scrubbing and redraws bounded.
  const stroke=(end,from,to,key)=>{
   if(write<=from)return;
   const a=tip;
   tip=V.mix(a,point(i,end),ease(Math.min(1,(write-from)/(to-from))));
   if(ink&&dist(a,tip)>1e-7)ink(key,a,tip);
  };
  if(state==='home'){
   stroke([10,6],0,.38,'Lantern register home');
   stroke([32,-7],.38,1,'Lantern check upstroke');
  }else if(state==='missing')stroke([-24,0],0,1,'Lantern register missing');
  else stroke([23,-6],0,1,'Lantern register visitor');
 }
 const reset=clamp((phase-.74)/.26,0,1);
 // Travel between rows above the paper. After the sixth, hold while
 // checking the board and return to hover above the first entry.
 const last=index===5,home=clamp((t-10.12)/.48,0,1);
 const lift=last?ease(Math.min(1,reset*1.6))*(1-ease(clamp((home-.52)/.48,0,1))):(4*reset*(1-reset))**3;
 const next=(index+1)%6,target=point(next,start(next));
 if(kind(next)==='off'||last)target[1]+=.012;
 const pos=V.mix(tip,target,ease(last?home:reset));
 if(last)pos[2]+=.016*ease(Math.min(1,reset*2))*(1-ease(home));
 pos[1]+=.024*lift;
 return pos;
}
// A flat, tapering graphite trace. A lit cylinder at this scale reads as a
// piece of wire sitting on the paper, especially under the task lamp.
function lanternGraphite(){
 const m={p:[],n:[],c:[],e:[]};
 const a=[0,0,-.00069],b=[0,0,.00086],c=[0,1,.00058],d=[0,1,-.00077];
 for(const v of [a,d,c,a,c,b]){
  m.p.push(...v);m.n.push(1,0,0);m.c.push(.15,.135,.12);m.e.push(0);
 }
 return m;
}
function drawLanternInk(r,key,a,b){
 const span=V.sub(b,a),y=V.unit(span),x=[0,1,0];
 r.mesh(key,lanternGraphite,a,[1,V.len(span),1],[x,y,V.cross(x,y)],27);
}
let lanternTableMap;
// At this palm pitch the lowest pad lies 26.67 mm below the
// support point. Keep 0.04 mm above the 820 mm bench for depth precision.
const lanternSupports=()=>[[-.361,-.103],[.244,-.143],[.844,-.097],[1.205,-.065]].map(([x,z],i)=>
 [x,.82004+.02667*(i===1?arrivalBuilds.kade.stature:1),z]);
let lanternDetailMap;
function lanternBenchShadows(detail=false){
 if(detail&&lanternDetailMap)return lanternDetailMap;
 if(!detail&&lanternTableMap)return lanternTableMap;
 const density=152,w=460,h=139,base=new Uint8Array(w*h).fill(255);
 const map={w,h,x0:-1.50,z0:-.23,density,pixels:base,revision:1};
 const shade=(...args)=>shadeDeckFootprint(map,base,...args);
 // Mark the actual contact planes below the seat frame, jig feet, tools,
 // mug, cloth and the four supporting palms. Dimensions are in bench metres.
 for(const z of [-.236,.236])for(let i=0;i<10;i++){
   const p=mountToWorld([-.31+i*.075,0,z],lanternBench.seat,lanternBench.seatAxes,1);
   shade(p[0],p[2],.088,.047,.60);
 }
 for(const x of [-.94,-.14,.42])shade(x,.016,.108,.151,.71);
 for(const z of [-.031,.165])shade(-.54,z,.072,.051,.59);
 shade(-.52,.293,.088,.042,.68);shade(.82,.204,.221,.122,.65);
 shade(-1.18,.47,.067,.071,.75);shade(-.783,.56,.18,.128,.57);
 for(let j=0;j<7;j++)shade(.76+j*.046,.402+(j%2)*.044,.029,.030,.60);
 for(const [x,,z] of lanternSupports())shade(x,z,.062,.081,.56);
 if(detail){
  for(const [x,z,w,d] of [[0,76,125,41],[0,-76,125,41],[-139,101,74,37],[-192,113,19,14],[-270,128,43,43],[124,138,55,32]]){
   const point=lanternMill(x,0,z);
   shade(point[0],point[2],w*.001,d*.001,.85);
  }
  return lanternDetailMap=map;
 }
 return lanternTableMap=map;
}
let lanternWorkshopVisit;
function beginLanternWorkshop(line,speaker,spoken){
 motorCast.preload(['lookout']);
 Art.cache('art/lantern-workshop.webp');
 const m=p.mission,press=m.seatPress??={};
 const age=press.line===line?press.age||0:0;
 // If the pilot listens at the bench, Mair carries on with the repair.
 // Taking the tool view lets the pilot cue each successive stroke instead.
 if(!press.inside)press.target=Math.max(press.target||0,Math.min(3,Math.max(0,line-2)));
 press.line=line;press.age=age;
 lanternWorkshopVisit={speaker,spoken};
 for(const art of ['lantern-instruments','lantern-lookout','lantern-seat-materials','hearth-motor-pool-metals'])Art.cache('art/'+art+'.webp');
 setBackdrop('');overlay.style.display='none';renderLanternWorkshop(0);
}
// The lookout writes on the back of the traffic tally. The inquiry records
// only what Rook could vouch for at the time, even if he later finds the log.
function lanternInquirySubject(){
 return p.wardLaunch?.sent?'Ada’s tug':p.resoluteBoatCrews?'the rescued crews':'Beckford';
}
function lanternInquiryReady(){
 return p.beckfordDestroyed&&p.mission.refugeLine>=2&&!p.lanternInquiry;
}
function relayLanternReply(atShop=false){
 const q=p.lanternInquiry;
 if(q?.route!=='wire'||q.relay&&!(atShop&&q.relay==='held'))return;
 q.relay=atShop?'counter':p.lanternGalleryBurned?'held':'hoist';
 if(q.relay!=='held')answerWardLaunch();
 log((atShop?'Greyhaven':'Lantern Anchor')+' · '+lanternInquiryNote());
}
function answerWardLaunch(){
 if(p.wardLaunch?.sent&&p.lanternInquiry?.crews)p.wardLaunch.answered=true;
}
function wardLaunchReply(){
 const w=p.wardLaunch;
 if(!w?.answered)return '';
 const details=[];
 if(w.patched&1)details.push('The cook has started asking for his pans.');
 if(w.patched&2)details.push('The doorman wants his boots back.');
 if(w.patched&4)details.push('I can hear the twins whistling again.');
 return 'Three taps. Then, in the mate’s hand, “Ada came across last. '+details.join(' ')+'”';
}
function lanternInquiryNote(){
 const q=p.lanternInquiry;
 if(!q)return '';
 if(q.relay==='held')return 'The gallery went dark halfway through a reply about Beckford. I can try the harbour wire at Tobin’s.';
 if(q.relay){
   const from=q.relay==='counter'?'Tobin found the rest on the harbour wire.':'The lookout slipped a reply down the hoist line.';
   if(p.wardLaunch?.answered)return from+' '+wardLaunchReply();
   const reply=q.crews?'“Our tug was behind the booms. Three taps on the infirmary channel, a pause, then three more. We never got a voice.”':'“I used to bring up the mail. The doctor left a chess move for me at the lock. Does anyone know where to send it?”';
   return from+' '+reply;
 }
 if(q.route==='wire')return 'She sent my question out on the harbour wire. The space for my name is still blank.';
 return q.delivered?'Tobin knows the woman who took the noon weather. He’s taking my slip to her.'+(p.wardLaunch?.answered?' She already had a message for me. '+wardLaunchReply():''):'I have a sealed slip for the last reader of Beckford’s weather sheet. Tobin knows everyone on the Greyhaven docks.';
}
function lanternDeskSlip(lost){
 const signal=p.lanternAcknowledged?'“Saw your flash. Thank you.”':'“I counted you in by your running lights.”';
 const missing=lost?' She’s left '+(lost===1?'one line open.':lost+' lines open.'):'';
 let note=lanternInquiryNote(),controls='';
 if(lanternInquiryReady()){
   const n=p.resoluteBoatCrews;
   const witness=p.wardLaunch?.sent?'I ask if anybody heard three taps from the tug behind Beckford’s booms. Ada was going to be the last one across.':
    n?'I write down where I left the '+(n===1?'lifeboat crew':n+' lifeboat crews')+' from the Resolute.':'I draw the pressure door where I last saw Van Esch.';
   note=witness+' She turns the sheet over. “I still ask after Dad. Shall I put this on the wire without names? Or take it to the woman in Greyhaven who used to get their noon weather.”';
   controls=button('Send an unsigned enquiry','refuge:wire','smallBtn')+button('Carry it sealed to Greyhaven','refuge:carry','smallBtn');
 }else if(!note)note='Two pencil marks for us. No names.';
 return '<aside class="lantern-slip">'+esc(signal+missing+' '+note)+'</aside>'+controls;
}
function lanternPressAction(key){
 const s=p.mission.seatPress;
 if(!s||outlawRoom()!=='lantern')return;
 if(key==='inspect'&&!s.atDesk)s.inside=!s.inside;
 else if(key==='desk'&&!s.inside){
  s.atDesk=!s.atDesk;
  if(s.atDesk)s.ledgerTime??=0;
 }
 else if((key==='wire'||key==='carry')&&s.atDesk&&lanternInquiryReady()){
   p.lanternInquiry={route:key,crews:p.resoluteBoatCrews||0,ledger:!!p.beckfordLedger};
   log('Lantern Anchor · '+lanternInquiryNote());
 }
 else if(key==='stroke'&&s.inside&&(s.travel||0)>=(s.target||0)-.001&&(s.target||0)<3)s.target=(s.target||0)+1;
 else return;
 lanternPressControls();renderLanternWorkshop(0);save();ensurePadFocus();
}
function lanternPressControls(){
 const s=p.mission.seatPress;
 ui.className='hearth-meeting motor-pool-visit'+(s.inside||s.atDesk?' hearth-inspecting':'');
 const actions=ui.querySelector('.hearth-dialogue .actions');
 if(!actions)return;
 actions.className='actions beckford-controls';
 if(s.atDesk){
   const lamps=lanternTrafficReturns(),lost=lamps.filter(l=>l==='missing').length;
   ui.querySelector('.hearth-inspection-readout').textContent='Traffic desk · '+lamps.filter(l=>l==='home').length+' home'+(lost?' · '+lost+' missing':'');
   actions.innerHTML=lanternDeskSlip(lost)+button('Return to Mair','refuge:desk','act primary');
 }else if(s.inside){
   actions.innerHTML=button('Take up slack','refuge:stroke','smallBtn')+button('Return to Mair','refuge:inspect','act primary');
   updateLanternReadout();
 }else actions.innerHTML=button(s.line===roomDialogue('lantern').length-1?'Stay and refit':'Continue','refuge:next','act primary')+
   button('Inspect seat press','refuge:inspect','smallBtn')+button(lanternInquiryReady()?'Traffic desk · Ask about '+lanternInquirySubject():'Visit traffic desk','refuge:desk','smallBtn');
}
function updateLanternReadout(){
 const s=p.mission.seatPress,stage=Math.min(3,Math.floor(s.travel||0)),done=stage===3;
 const read=ui.querySelector('.hearth-inspection-readout');
 const text=done?'Kade’s seat · Runner aligned at 0 mm':'Straighten Kade’s runner · '+Math.ceil(18*(1-lanternPressPose(s).compression)-1e-8)+' mm to go';
 if(read&&read.textContent!==text)read.textContent=text;
 const move=ui.querySelector('[data-action="refuge:stroke"]');
 if(move){move.hidden=done;move.disabled=done||(s.target||0)>(s.travel||0)+.001;
   const label=['Take up slack','Press the runner','Bring to gauge'][stage];
   if(label&&move.textContent!==label)move.textContent=label;
 }
}
// Come to rest with zero angular speed and acceleration at both
// reversals. The loaded pull gathers pace early, then eases into the
// resisting screw. The lighter return carries only the free handle.
function lanternStroke(travel){
 const cycles=5*(travel||0),strokes=Math.floor(cycles),phase=cycles-strokes;
 const motion=t=>t*t*t*(10+t*(6*t-15));
 const u=Math.min(1,phase/.62),load=motion(u)+2*(u*(1-u))**3;
 const reset=motion(Math.max(0,(phase-.62)/.38));
 return {strokes,load,reset,swing:load-reset};
}
function lanternPressPose(s){
 const {strokes,load,swing}=lanternStroke(s.travel);
 // Five loaded sweeps of 54 degrees turn the coarse screw three quarters
 // of a revolution. The return stroke resets the handle on its pawl.
 const compression=(strokes+load)/15,rotation=(strokes+load)*Math.PI*.30;
 const angle=2.16+Math.PI*.30*swing,axis=[Math.cos(angle),0,Math.sin(angle)],up=[0,1,0];
 const basis=[axis,up,V.cross(axis,up)],pivot=V.add(lanternBench.tool,[0,-.018*compression,0]);
 return {pivot,basis,hand:mountToWorld([.244,.031,0],pivot,basis,1),angle,compression,rotation,swing};

}
function advanceLanternPress(dt){
 const s=p.mission.seatPress,target=s.target||0,prior=s.travel||0;
 s.age=(s.age||0)+dt;s.clock=(s.clock||0)+dt;
 if(s.atDesk&&s.ledgerTime!=null){
  if(s.ledgerTime>=lanternLedgerCycle)s.ledgerIdle=(s.ledgerIdle||0)+dt;
  s.ledgerTime=Math.min(lanternLedgerCycle,s.ledgerTime+dt);
 }
 s.travel=Math.min(target,prior+dt/3.80);
 s.deskApproach=clamp((s.deskApproach||0)+(s.atDesk?1:-1)*dt/1.6,0,1);
 s.approach=clamp((s.approach||0)+(s.inside?1:-1)*dt/.82,0,1);
 // The pawl ticks on the free return, followed by a return to load.
 const clickIndex=v=>{
   const {strokes,reset}=lanternStroke(v);
   return strokes*4+Math.floor(4*reset);
 };
 if(clickIndex(s.travel)>clickIndex(prior))AudioDeck.cue('ratchet',-.23);
 if(s.inside&&prior!==s.travel)updateLanternReadout();
 // The action saves a pending pull. Commit each reached detent as well,
 // so loading the pilot cannot replay a completed press cycle.
 if(s.travel===target&&prior<target){
   if(target===3)recordObservation('consignment','lantern-ejector-seat','Lantern ejector seat','Lantern repair press');
   save();
 }
 return target;
}
function renderLanternWorkshop(dt){
 if(!lanternWorkshopVisit||outlawRoom()!=='lantern')return;
 const s=p.mission.seatPress,v=lanternWorkshopVisit,r=renderer,up=V.basis();
 const target=advanceLanternPress(dt);
 // Cut directly from the group painting to the operating mechanism or
 // the traffic desk. Do not pan through an empty group of workstations.
 if(r.presentingStory&&!s.atDesk&&!s.inside)return r.storyFrame('art/lantern-workshop.webp');
 const detail=r.presentingStory&&s.inside&&!s.atDesk;
 const travel=r.presentingStory?Number(s.inside):smoothStep(s.approach),pose=lanternPressPose(s);
 let eye=V.mix([.13,1.37,1.30],[-.76,1.28,.75],travel);
 let aim=V.mix([.015,1.265,-.18],[-.53,.998,.15],travel);
 const desk=r.presentingStory?Number(s.atDesk):smoothStep(s.deskApproach),turn=smoothStep(clamp(desk/.52,0,1));
 eye=V.mix(eye,[-1.77,1.52,.94],turn);
 eye=V.mix(eye,[-1.70,1.39,-1.03],smoothStep(clamp((desk-.52)/.48,0,1)));
 aim=V.mix(aim,[-2.66,1.235,-1.95],desk);
 let fov=1.04-.42*travel-.06*desk;
 if(r.presentingStory){
  if(s.atDesk){
   // Hold the book and lights in one frame even while lookout 08 loads.
   // On short screens the question fills the left two fifths.
   const aspect=typeof innerWidth==='number'?innerWidth/innerHeight:16/9;
   const short=typeof innerHeight==='number'&&innerHeight<=580;
   eye=[-1.04,1.55,-.655];
   const angle=short?.683:.8;
   aim=V.add(eye,[-Math.sin(angle),-.136,-Math.cos(angle)]);
   fov=.669+(short?.26*clamp(1.76-aspect,0,.65):0);
  }else{
   // Frame both the reading and the actual deformation, including on 4:3.
   eye=[-.464,1.013,1.06];aim=[-.470,.947,.125];fov=.312;
  }
 }
 const cam=lookAt(eye,aim,fov);
 if(r.presentingStory)cam.closeupDetail=true;
 cam.enclosedWorkroom=true;
 cam.workLamps=[[...lanternBench.lamp,.94],[-2.81,1.916,-1.91,.53]];
 if(detail)lightLanternFixture(cam,pose);
 // On the reverse angle the warm key is the shade above the book.
 // Lamp slot one is the blue spill from the pressure glass.
 if(r.presentingStory&&s.atDesk)cam.workLamps=[[...lanternBench.lamp,.58],[...lanternBench.window,.18],[-2.81,1.916,-1.91,.81]];
 r.fog=null;r.spaceDust=null;r.begin(cam,'art/sky-'+regionArt()+'.webp','#7c98ac',prefs.quality,null,{pos:[-1680,2100,-5200],directional:true});
 const window=lanternBench.window,basis=V.basis(-Math.PI/2),port=laneRoutePort('Mactan Base');
 // This workshop is in the mine's outward-facing gallery. Transform the
 // other bodies of the actual ice field into the pressure window's frame.
 const origin=V.sub(window,mountToWorld([24,32,-138],[0,0,0],basis,1));
 if(port){
   const portAxes=V.basis(port.yaw||0,port.pitch||0,port.roll||0);
   for(const e of world){
     if(e.dead||!e.fieldRock||!e.ice)continue;
     const d=V.sub(e.pos,port.pos),local=portAxes.map(axis=>V.dot(axis,d));
     const at=mountToWorld(local,origin,basis,1),ray=V.sub(at,eye),depth=V.dot(ray,cam.basis[2]);
     if(depth<0||Math.abs(V.dot(ray,cam.basis[0]))>depth*.74+(e.r||0)||Math.abs(V.dot(ray,cam.basis[1]))>depth*.52+(e.r||0))continue;
     const eb=asteroidBasis(e);
     const rockAxes=eb.map(a=>worldWeaponAxis(portAxes.map(b=>V.dot(a,b)),basis));
     const variant=asteroidVariant(e);
     r.mesh(r.gl||!variant?(isWayfarerIce(e)?wayfarerIceKey(e):'lantern window ice '+e.model):e,r.gl?()=>asteroidTemplate(e):()=>asteroidMesh(e),
       at,e.scale||e.r,rockAxes,10,'#ffffff','art/orbital-ice.webp',0,null,null,r.gl?variant:null);
   }
 }
 const cycle=s.clock%38,lift=cycle<4?0:cycle<18?smoothStep((cycle-4)/14):cycle<23?1:1-smoothStep((cycle-23)/15);
 // The press close-up sees only a corner of the glass. The lift would pass
 // there as an unexplained box, with its ropes and rails out of the picture.
 if(!detail)r.mesh('lantern-ore-lift',Landmarks.lanternOreLift,mountToWorld([-43,10+78*lift,-136],origin,basis,1),1,basis,17);
 const ledgerTime=s.ledgerTime??s.clock;
 r.mesh(detail?'Lantern inspection room':'Lantern repair press shop',detail?Landmarks.lanternPressShop:Landmarks.lanternWorkshop,[0,0,0],1,up,27,'#ffffff',null,r.presentingStory&&s.atDesk?lanternLedgerShadow(ledgerTime,motorCast.has('lookout')):lanternBenchShadows(detail));
 if(detail)r.mesh('Lantern press casting',Landmarks.lanternFixture,[0,0,0],1,up,27);
 else r.mesh('Lantern instrument faces',Landmarks.lanternInstrumentFaces,[0,0,0],1,up,27);
 r.mesh('Lantern wiping cloth',Landmarks.lanternWipingCloth,[0,0,0],1,up,27);
 r.mesh('Lantern portable crew seat',Landmarks.lanternSeat,lanternBench.seat,1,lanternBench.seatAxes,27);
 for(let i=0;i<12;i++){
   const at=t=>[-.965+.85*t,lanternRailHeight(t,pose.compression),.067],lo=at(i/12),hi=at((i+1)/12);
   const x=V.unit(V.sub(hi,lo)),z=[0,0,1],axes=[x,V.cross(z,x),z];
   r.mesh('Lantern press runner',Landmarks.lanternPressRail,lo,[dist(lo,hi),1,1],axes,27);
 }
 r.mesh('Lantern pressure screw',Landmarks.lanternPressScrew,pose.pivot,1,V.basis(pose.rotation),27);
 r.mesh('Lantern socket wrench',Landmarks.lanternRatchet,pose.pivot,1,pose.basis,27);
 const contact=[-.54,lanternRailHeight(.5,pose.compression)+.005,detail?.109:.113];
 const bearing=detail?V.add(contact,[0,.034,0]):[-.52,.903,.296],lever=V.sub(contact,bearing),leverY=V.unit(lever);
 const leverX=detail?[1,0,0]:V.unit(V.cross(leverY,[0,1,0]));
 r.mesh('Lantern gauge feeler',Landmarks.lanternGaugeFeeler,bearing,[1,V.len(lever),1],[leverX,leverY,V.cross(leverX,leverY)],27);
 const gauge=detail?lanternReadHead:[-.52,.961,.307],gaugeAngle=(-.75+pose.compression*1.50)*Math.PI;
 r.mesh('Lantern runner indicator',detail?Landmarks.lanternNeedle:Landmarks.lanternGauge,gauge,1,V.basis(0,0,-gaugeAngle),27);
 const lamps=lanternTrafficReturns();
 for(const [i,signal] of lamps.entries()){
   r.mesh('Lantern crew lamp '+signal,()=>Landmarks.lanternLamp(signal),[-2.54+(i%3)*.14,1.72-Math.floor(i/3)*.16,window[2]+.166],1,up,27);
 }
 if(r.presentingStory&&(!s.atDesk||!motorCast.has('lookout')))return r.finish(true);
 const pencil=lanternLedgerPencil(ledgerTime,lamps,(...args)=>drawLanternInk(r,...args));
 const pencilUp=worldWeaponAxis(V.unit([-.316,1,-.47]),V.basis(lanternDeskYaw));
 const pencilX=V.unit(V.cross(pencilUp,[0,0,1])),pencilAxes=[pencilX,pencilUp,V.cross(pencilX,pencilUp)];
 r.mesh('Lantern tally pencil',Landmarks.lanternPencil,pencil,1,pencilAxes,27);
 const supports=lanternSupports(),wrist=pose.hand,clampGrip=V.add(lanternBench.clamp,[0,-.04,0]),mair=[-.723,0,-.479];
 // Match the transverse knuckle axis to the actual handle. As the
 // wrench comes back, the elbow follows it and the forearm turns with it.
 const leverAxes=V.basis(Math.PI-pose.angle,-.099+.297*pose.swing);
 const clampAxes=V.basis(0,.171);
 const jaw=recordedJaw(hearthSpeech[VoiceBank.key(v.spoken,v.speaker)],s.age);
 const checkBoard=ledgerTime;
 const glance=(start,end,duration)=>smoothStep(clamp((checkBoard-start)/duration,0,1))*
    (1-smoothStep(clamp((checkBoard-end)/duration,0,1)));
 // Check the lamps between two entries. With the book filled in, keep
 // watching the board, and go back to the page between looks.
 const watch=(a,b,k)=>{const t=(s.ledgerIdle||0)%8.6;return smoothStep(clamp((t-a)/k,0,1))*(1-smoothStep(clamp((t-b)/k,0,1)))};
 const lookUp=.46*glance(2.42,2.98,.36)+glance(8.52,9.64,.47)+watch(1.9,4.7,.55)+.5*watch(6.5,7.3,.4);
 const eyesUp=glance(2.36,2.90,.17)+glance(8.44,9.54,.23)+watch(1.8,4.6,.2)+watch(6.42,7.2,.2);
 const cast=[
   {role:'lookout',pos:lanternDeskSeat,yaw:lanternDeskYaw,phase:.21,seated:1,seatLean:-.125,restHands:true,writingHand:1,ledgerGrip:true,
    grips:side=>side>0?V.add(pencil,V.mul(pencilUp,.044)):r.presentingStory?[-2.547,.86825,-1.700]:[-2.58,.86825,-1.68],
    palmYaw:()=>1.883,palmPitch:()=>-.26,
    elbowAt:side=>side>0?[-2.944,.806,pencil[2]+.044*pencilUp[2]-.191]:[-2.891,.837,-1.542],
    lookFrom:V.add(pencil,[0,0,.006]),look:[-2.40,1.64,-2.31],
    lookTravel:lookUp,eyeTravel:eyesUp,jaw:0},
   {role:'mair',pos:mair,yaw:.522,phase:.42,seatLean:-.624,stance:[.285,-.142],restHands:true,
    pressGrip:true,fixedToolRoll:true,palmPitch:()=>-.11,palmYaw:()=>.114,
    elbowAt:side=>side<0?V.mix([-1.077,1.163,-.211],[-.824,1.053,-.174],pose.swing):[-.373,1.036,-.428],
    grips:side=>side<0?wrist:supports[0],toolHands:side=>side<0?leverAxes:null,
    look:V.mix(lanternBench.tool,[.45,1.45,-.34],s.travel<target||!s.line?0:smoothStep(clamp((s.age+.35)/1.35,0,1))),jaw:v.speaker==='Mair Bell'?jaw:0},
   {role:'kade',pos:[.441,0,-.571],yaw:-.436,phase:.71,seatLean:-.39,stance:[.401,-.20],restHands:true,
    pressGrip:true,fixedToolRoll:true,palmPitch:()=>-.11,palmYaw:()=>.147,
    elbowAt:side=>side>0?[.633,.94,-.454]:[.179,.966,-.405],
    grips:side=>side>0?clampGrip:supports[1],toolHands:side=>side>0?clampAxes:null,
    look:s.line===1?V.add(mair,[0,1.47,0]):clampGrip,jaw:v.speaker==='Kade'?jaw:0},
   {role:'rook',pos:[1.046,0,-.633],yaw:-.256,phase:.31,seatLean:-.468,stance:[.42,-.21],restHands:true,
    palmPitch:()=>-.11,palmYaw:side=>side<0?.101:-.072,
    elbowAt:side=>side<0?[.80,1.038,-.39]:[1.225,1.007,-.35],
    grips:side=>supports[side<0?2:3],look:s.line===3?window:V.add(mair,[0,1.41,0]),jaw:v.speaker==='Elias Rook'?jaw:0}
 ];
 if(r.presentingStory)motorCast.draw(cast[0],s.clock,r);
 else for(const actor of cast)arrivalActor(actor,s.clock);
 r.finish(true);

}

// One rigid grasp per operator. Cache separately from the wrench used
// at Tobin's door, which has a different handle and palm orientation.
const lanternPressureHands=new Map();
function lanternPressureHand(side,writing=false,page=false){
 const index=page?3:writing?2:side>0?1:0;
 if(lanternPressureHands.has(index))return lanternPressureHands.get(index);
 const data=pressGripVertices[index],base=Landmarks.restingCrewHand(side);
 const m={p:[],c:[],n:[],uv:base.uv,e:base.e};
 const point=i=>[side*data[i*3],data[i*3+1],data[i*3+2]].map(c=>c*.00001);
 const normals=Array.from({length:data.length/3},()=>[0,0,0]);
 const ids=crewHandFaces.map((_,i)=>crewHandFaces[side<0&&i%3?i+(i%3===1?1:-1):i]);
 for(let i=0;i<ids.length;i+=3){
  const a=point(ids[i]),b=point(ids[i+1]),c=point(ids[i+2]);
  const n=V.cross(V.sub(b,a),V.sub(c,a));
  for(let j=i;j<i+3;j++)normals[ids[j]]=V.add(normals[ids[j]],n);
 }
 for(const i of ids){
  m.p.push(...point(i));m.n.push(...V.unit(normals[i]));
  const nail=crewNails[i*2]/255,edge=crewNails[i*2+1]/255;
  const tone=V.mix([.73,.54,.43],[.91,.72,.62],nail);
  m.c.push(...V.mul(tone,1-.18*edge));
 }
 lanternPressureHands.set(index,m);
 return m;
}
