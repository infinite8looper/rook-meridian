'use strict';

// Workshop locations are in metres. The seat is bolted into a portable jig
// on the bench. Its forward axis points across the room and slightly outwards.
const lanternBench={seat:[.06,.828,.055],tool:[-.54,1.033,.067],clamp:[.47,1.067,-.073],
 window:[-1.03,1.78,-2.46],lamp:[.08,1.98,.44],seatAxes:V.basis(-.51)};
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

function buildLanternRatchet({mesh,box,tube}){
 const m=mesh(),steel='#a9aca1',dark='#4f5857';
 for(const [a,b,r,s,c] of [[-.058,-.031,.024,.024,dark],[-.031,-.022,.023,.019,steel],[-.022,.014,.016,.016,steel],[.014,.041,.032,.032,dark],[.041,.047,.032,.027,steel]]){
   tube(m,[0,a,0],[0,b,0],r,s,c,32);
 }
 tube(m,[0,.029,0],[.211,.031,0],.011,.010,steel,16);
 tube(m,[.178,.031,0],[.285,.031,0],.014,.016,dark,20);
 for(let i=0;i<17;i++)tube(m,[.182+i*.006,.031,0],[.184+i*.006,.031,0],.016,.016,steel,16);
 box(m,[.012,.049,0],[.025,.007,.011],dark);
 return m;
}

function buildLanternRail({mesh,tube,panel}){
 // One span of the measured runner, oriented between successive gauge
 // readings. Its thickness and rounded hems survive every amount of bend.
 const m=mesh(),steel='#92938c';m.surfaceAtlas='art/lantern-seat-materials.webp';
 panel(m,[.5,0,0],[1,.010,.094],steel,3);
 for(const z of [-.046,.046])tube(m,[0,-.003,z],[1,-.003,z],.005,.005,steel,10);
 return m;
}
function lanternRailHeight(t,compression){
 return .857+.018*(1-compression)*Math.sin(Math.PI*t)**1.2;
}
function buildLanternPressScrew({mesh,tube}){
 const m=mesh(),steel='#a2a79b',iron='#4c5250';
 tube(m,[0,-.153,0],[0,-.145,0],.030,.033,iron,30);
 tube(m,[0,-.145,0],[0,-.137,0],.033,.014,steel,30);
 tube(m,[0,-.138,0],[0,-.035,0],.014,.014,steel,30);
 tube(m,[0,-.041,0],[0,-.029,0],.020,.020,iron,6);
 let prev;
 for(let i=0;i<=168;i++){
   const t=i/168,a=t*24*Math.PI,point=[.0152*Math.cos(a),-.134+.096*t,.0152*Math.sin(a)];
   if(prev)tube(m,prev,point,.0021,.0021,steel,7);prev=point;
 }
 return m;
}

function buildLanternWorkshop({mesh,box,tube,quad,panel}){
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
 for(let i=0;i<72;i++){
   const a=i*Math.PI/36,b=(i+1)*Math.PI/36;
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
 for(const x of [.56,.74,2.08,3.35,-2.65]){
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
 const [bx,by,bz]=lanternBench.clamp;
 tube(m,[bx,by-.04,bz-.079],[bx,by-.04,bz+.079],.014,.015,steel,22);
 // Bench dial has a sloping surround, an ivory face and physical graduations.
 const dial=[-.52,.961,.301];
 tube(m,V.add(dial,[0,0,-.032]),dial,.058,.060,iron,40);
 tube(m,dial,V.add(dial,[0,0,.002]),.053,.053,cream,40);
 for(let i=0;i<=26;i++){
   const a=(-.75+i*1.5/26)*Math.PI,point=r=>V.add(dial,[Math.sin(a)*r,Math.cos(a)*r,.003]);
   rod(point(i%2?.043:.037),point(.05),.0011,iron,5);
 }
 // A red witness mark and a small zero next to the aligned position.
 const zx=dial[0]+.045,zy=dial[1]-.042;
 for(let j=0;j<12;j++){
   const a=j*Math.PI/6,at=t=>[zx+.003*Math.cos(t),zy+.0045*Math.sin(t),dial[2]+.004];
   rod(at(a),at(a+Math.PI/6),.0008,iron,5);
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
 // Homecoming board to starboard of the window, with separate lamp sockets.
 sheet([-2.40,1.64,cz+.078],[.47,.43,.121],iron,1);
 for(let i=0;i<6;i++){
   const x=-2.54+(i%3)*.14,y=1.72-Math.floor(i/3)*.16;
   tube(m,[x,y,cz+.13],[x,y,cz+.165],.036,.033,bronze,22);
 }
 return m;
}

let lanternWorkshopVisit;
function beginLanternWorkshop(line,speaker,spoken){
 const m=p.mission,press=m.seatPress??={};
 const age=press.line===line?press.age||0:0;
 // If the pilot listens at the bench, Mair carries on with the repair.
 // Taking the tool view lets the pilot cue each successive stroke instead.
 if(!press.inside)press.target=Math.max(press.target||0,Math.min(3,Math.max(0,line-2)));
 press.line=line;press.age=age;
 lanternWorkshopVisit={speaker,spoken};
 for(const art of ['lantern-fitter','mair-skin','lantern-seat-materials','hearth-motor-pool-metals','arrival-workwear','arrival-faces','rook-skin','hearth-bar-cast','hearth-bar-workwear','kade-skin'])Art.cache('art/'+art+'.webp');
 setBackdrop('');overlay.style.display='none';renderLanternWorkshop(0);
}
function lanternPressAction(key){
 const s=p.mission.seatPress;
 if(!s||outlawRoom()!=='lantern')return;
 if(key==='inspect')s.inside=!s.inside;
 else if(key==='stroke'&&s.inside&&(s.travel||0)>=(s.target||0)-.001&&(s.target||0)<3)s.target=(s.target||0)+1;
 else return;
 lanternPressControls();renderLanternWorkshop(0);save();ensurePadFocus();
}
function lanternPressControls(){
 const s=p.mission.seatPress;
 ui.className='hearth-meeting motor-pool-visit'+(s.inside?' hearth-inspecting':'');
 const actions=ui.querySelector('.hearth-dialogue .actions');
 if(!actions)return;
 actions.className='actions beckford-controls';
 if(s.inside){
   actions.innerHTML=button('Take up slack','refuge:stroke','smallBtn')+button('Return to Mair','refuge:inspect','act primary');
   updateLanternReadout();
 }else actions.innerHTML=button(s.line===roomDialogue('lantern').length-1?'Stay and refit':'Continue','refuge:next','act primary')+
   button('Inspect seat press','refuge:inspect','smallBtn');
}
function updateLanternReadout(){
 const s=p.mission.seatPress,stage=Math.min(3,Math.floor(s.travel||0)),done=stage===3;
 const read=ui.querySelector('.hearth-inspection-readout');
 const text=done?'Seat runner · Both gauge marks aligned':'Seat runner · '+Math.round(18*(1-lanternPressPose(s).compression))+' mm off gauge';
 if(read&&read.textContent!==text)read.textContent=text;
 const move=ui.querySelector('[data-action="refuge:stroke"]');
 if(move){move.hidden=done;move.disabled=done||(s.target||0)>(s.travel||0)+.001;
   const label=['Take up slack','Press the runner','Bring to gauge'][stage];
   if(label&&move.textContent!==label)move.textContent=label;
 }
}
function lanternPressPose(s){
 const cycles=5*(s.travel||0),strokes=Math.floor(cycles),phase=cycles-strokes;
 const load=smoothStep(clamp(phase/.65,0,1));
 const swing=phase<.65?load:1-smoothStep((phase-.65)/.35);
 // Five loaded sweeps of 54 degrees turn the coarse screw three quarters
 // of a revolution. The return stroke resets the handle on its pawl.
 const compression=(strokes+load)/15,rotation=(strokes+load)*Math.PI*.30;
 const angle=3.32+Math.PI*.30*swing,axis=[Math.cos(angle),0,Math.sin(angle)],up=[0,1,0];
 const basis=[axis,up,V.cross(axis,up)],pivot=V.add(lanternBench.tool,[0,-.018*compression,0]);
 return {pivot,basis,hand:mountToWorld([.244,.031,0],pivot,basis,1),angle,compression,rotation,swing};

}
function advanceLanternPress(dt){
 const s=p.mission.seatPress,target=s.target||0,prior=s.travel||0;
 s.age=(s.age||0)+dt;s.clock=(s.clock||0)+dt;
 s.travel=Math.min(target,prior+dt/3.80);
 s.approach=clamp((s.approach||0)+(s.inside?1:-1)*dt/.82,0,1);
 // The pawl ticks on the free return, followed by a return to load.
 const clickIndex=v=>Math.floor(v*5)*4+Math.floor(4*clamp(((v*5)%1-.65)/.35,0,.9999));
 if(clickIndex(s.travel)>clickIndex(prior))AudioDeck.cue('ratchet',-.23);
 if(s.inside&&prior!==s.travel)updateLanternReadout();
 if(s.travel===3&&prior<3){
   recordObservation('consignment','lantern-ejector-seat','Lantern ejector seat','Lantern repair press');save();
 }
 return {target,prior};
}
function renderLanternWorkshop(dt){
 if(!lanternWorkshopVisit||outlawRoom()!=='lantern')return;
 const s=p.mission.seatPress,v=lanternWorkshopVisit,r=renderer,up=V.basis();
 const {target}=advanceLanternPress(dt);
 const travel=smoothStep(s.approach),pose=lanternPressPose(s);
 const eye=V.mix([.13,1.37,1.30],[-.76,1.28,.75],travel);
 const aim=V.mix([.015,1.265,-.18],[-.53,.998,.15],travel);
 const cam=lookAt(eye,aim,1.04-.42*travel);
 cam.enclosedWorkroom=true;
 cam.workLamps=[[...lanternBench.lamp,.94],[-1.52,2.23,-1.65,.51]];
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
     r.mesh(r.gl||!variant?'lantern window ice '+e.model:e,r.gl?()=>asteroidTemplate(e):()=>asteroidMesh(e),
       at,e.scale||e.r,rockAxes,10,'#ffffff','art/orbital-ice.webp',0,null,null,r.gl?variant:null);
   }
 }
 const cycle=s.clock%38,lift=cycle<4?0:cycle<18?smoothStep((cycle-4)/14):cycle<23?1:1-smoothStep((cycle-23)/15);
 r.mesh('lantern-ore-lift',Landmarks.lanternOreLift,mountToWorld([-43,10+78*lift,-136],origin,basis,1),1,basis,17);
 r.mesh('Lantern repair press shop',Landmarks.lanternWorkshop,[0,0,0],1,up,27);
 r.mesh('Lantern portable crew seat',Landmarks.lanternSeat,lanternBench.seat,1,lanternBench.seatAxes,27);
 for(let i=0;i<12;i++){
   const at=t=>[-.965+.85*t,lanternRailHeight(t,pose.compression),.067],lo=at(i/12),hi=at((i+1)/12);
   const x=V.unit(V.sub(hi,lo)),z=[0,0,1],axes=[x,V.cross(z,x),z];
   r.mesh('Lantern press runner',Landmarks.lanternPressRail,lo,[dist(lo,hi),1,1],axes,27);
 }
 r.mesh('Lantern pressure screw',Landmarks.lanternPressScrew,pose.pivot,1,V.basis(pose.rotation),27);
 r.mesh('Lantern socket wrench',Landmarks.lanternRatchet,pose.pivot,1,pose.basis,27);
 const contact=[-.54,lanternRailHeight(.5,pose.compression)+.005,.113];
 const bearing=[-.52,.903,.296],lever=V.sub(contact,bearing),leverY=V.unit(lever);
 const leverX=V.unit(V.cross(leverY,[0,1,0]));
 r.mesh('Lantern gauge feeler',Landmarks.lanternGaugeFeeler,bearing,[1,V.len(lever),1],[leverX,leverY,V.cross(leverX,leverY)],27);
 const gauge=[-.52,.961,.307],gaugeAngle=(-.75+pose.compression*1.50)*Math.PI;
 r.mesh('Lantern runner indicator',Landmarks.lanternGauge,gauge,1,V.basis(0,0,-gaugeAngle),27);
 const count=(p.mission.outlaw?.ice?6:5)-(p.lanternMissing?.length||0);
 for(let i=0;i<6;i++){
   const signal=i<count?'home':i<(p.mission.outlaw?.ice?6:5)?'missing':'off';
   r.mesh('Lantern crew lamp '+signal,()=>Landmarks.lanternLamp(signal),[-2.54+(i%3)*.14,1.72-Math.floor(i/3)*.16,window[2]+.166],1,up,27);
 }
 const wrist=pose.hand,clampGrip=V.add(lanternBench.clamp,[0,-.04,0]),mair=[-.81,0,-.40];
 const clampAxes=[[0,0,1],[0,1,0],[-1,0,0]];
 const jaw=recordedJaw(hearthSpeech[VoiceBank.key(v.spoken,v.speaker)],s.age);
 const cast=[
   {role:'mair',pos:mair,yaw:.47,phase:.42,seatLean:-.32,restHands:true,
    grips:side=>side<0?wrist:[-.51,.846,-.150],toolHands:side=>side<0?pose.basis:null,
    look:V.mix(lanternBench.tool,[.45,1.45,-.34],s.travel<target||!s.line?0:smoothStep(clamp((s.age+.35)/1.35,0,1))),jaw:v.speaker==='Mair Bell'?jaw:0},
   {role:'kade',pos:[.41,0,-.423],yaw:-.24,phase:.71,seatLean:-.27,restHands:true,
    grips:side=>side>0?clampGrip:[.226,.846,-.141],toolHands:side=>side>0?clampAxes:null,
    look:s.line===1?V.add(mair,[0,1.47,0]):clampGrip,jaw:v.speaker==='Kade'?jaw:0},
   {role:'rook',pos:[1.04,0,-.37],yaw:-.53,phase:.31,seatLean:-.29,restHands:true,
    grips:side=>[1.011+.14*side,.846,-.093+.021*side],look:s.line===3?window:V.add(mair,[0,1.41,0]),jaw:v.speaker==='Elias Rook'?jaw:0}
 ];
 for(const actor of cast)arrivalActor(actor,s.clock);
 r.finish(true);

}
