'use strict';

// The tool tin, lid, removable tray and stamped receipt share one hinge frame.
// The front of the tin faces the pilot. Dimensions below are in metres.
const tobinCounterHeight=.872;
function buildApprenticeTin(part,{mesh,box,tube,quad,join,cap}){
 const m=mesh(),steel='#969486',oxide='#57564b',brass='#af8350',dark='#392e23';
 m.tinPart=part;
 const copper='#975329',aged='#694328',polish='#ddb479',edge='#ada89d';
 // Turn each hollow collar with an actual bore. A dark disk on the end
 // of a tube would hide the felt between the teeth and inside the washers.
 function collar(x,y,z,r,h,bore,paint,n=24){
   const ring=(R,H)=>Array.from({length:n},(_,i)=>[x+R*Math.cos(i*2*Math.PI/n),y+H,z+R*Math.sin(i*2*Math.PI/n)]);
   const a=ring(r,0),b=ring(r,h*.81),c=ring(r*.94,h),d=ring(bore,h),e=ring(bore,0);
   join(m,a,b,paint);join(m,b,c,edge);
   for(let i=0;i<n;i++){
    const j=(i+1)%n;
    quad(m,c[i],c[j],d[j],d[i],paint,0,[x,y,z]);
    quad(m,d[i],d[j],e[j],e[i],dark,0,a[i]);
    quad(m,a[i],a[j],e[j],e[i],oxide,0,[x,y+h,z]);
   }
 }
 function stud(x,y,z,r,s=1){
   tube(m,[x,y,z],[x,y+s*.001,z],r*1.22,r*1.2,aged,10);
   tube(m,[x,y+s*.001,z],[x,y+s*.0026,z],r,r*.71,polish,10);
 }
 function patina(start,slot=1){
   mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(slot,
    .52+1.65*x+.3*y,.49+1.68*(z-.04)+1.4*y));
 }

 m.surfaceAtlas='art/greyhaven-counter-materials.webp';
 const rod=(a,b,r,c,n=12)=>tube(m,a,b,r,r,c,n);
 const cornerRing=(w,d,r,y,z=0)=>{
   const ring=[];
   for(const [k,x,s] of [[0,1,1],[1,-1,1],[2,-1,-1],[3,1,-1]]){
     for(let j=0;j<=7;j++){
       const a=(k+j/7)*Math.PI/2;
       ring.push([x*(w/2-r)+r*Math.cos(a),y,z+s*(d/2-r)+r*Math.sin(a)]);
     }
   }
   return ring;
 };
 function shell(profiles,slot=1){
   const rings=profiles.map(([w,d,r,y,z])=>cornerRing(w,d,r,y,z)),start=m.p.length;
   for(let j=1;j<rings.length;j++){
     const prev=profiles[j-1],next=profiles[j];
     if(next[3]<prev[3]&&next[0]<prev[0])lip(rings[j-1],rings[j]);
     else join(m,rings[j-1],rings[j],steel);
   }
   mapSurfaceTriangles(m,start,m.p.length,(x,y,z,c)=>{
     const fore=Math.abs(c[2])/.13>Math.abs(c[0])/.217;
     return atlasQuarter(slot,.5+(fore?x*1.77:z*2.9),.70-.99*y+.2*z);
   });
   return rings;
 }
 function lip(A,B){
   for(let i=0;i<A.length;i++){
     const k=(i+1)%A.length;
     quad(m,A[i],A[k],B[k],B[i],steel,0,[A[i][0],A[i][1]-.02,A[i][2]]);
   }
 }
 function seam(ring,color,r){
   for(let i=0;i<ring.length;i++)rod(ring[i],ring[(i+1)%ring.length],r,color,7);
 }
 if(part==='bench'){
   const y=tobinCounterHeight,top=y+.005;
   // The close-up lens sees the counter and its rear shelf together.
   // Keep the props on the far side of the lid's full sweep.
   for(let i=-4;i<=4;i++){
    for(const left of [-1.18,.04,1.26]){
     const a=m.p.length;
     box(m,[left,y-.035,.12+i*.241],[1.22,.070,.240],oxide);
     mapSurfaceTriangles(m,a,m.p.length,(x,Y,z)=>atlasQuarter(0,.50+(x-left)*.814,.5+.076*i+(z-.12-i*.241)*.78));
    }
   }
   box(m,[.235,y+.002,.031],[1.42,.004,.614],dark);
   const a=m.p.length;
   quad(m,[-.475,top,-.276],[.945,top,-.276],[.945,top,.338],[-.475,top,.338],dark,0,[0,y,0]);
   mapSurfaceTriangles(m,a,m.p.length,(x,Y,z)=>atlasQuarter(2,.5+(x-.235)*.684,.5+(z-.031)*1.53));
   for(const z of [-.274,.336]){
    rod([-.475,top,z],[.945,top,z],.0026,aged);
    for(let j=0;j<176;j++){
     const X=-.474+j*.008,Z=z+(z<0?.007:-.007);
     rod([X,top,Z],[X+.006,top,Z+.0003],.00088,polish,4);
    }
   }
   for(const x of [-.473,.943])rod([x,top,-.274],[x,top,.336],.0026,aged);
   // Oil can, rolled handle and bent spout.
   const x=.675,z=-.346;
   for(const [lo,hi,r,R,c] of [[0,5,53,54,aged],[5,10,54,52,polish],[10,43,52,51,copper],
     [43,49,51,49,copper],[49,65,49,24,copper],[65,71,24,14,copper],[71,80,14,14,brass],[80,84,16,16,aged],[84,93,13,12,brass],[93,119,7,5,copper]])
    tube(m,[x,y+lo*.001,z],[x,y+hi*.001,z],r*.001,R*.001,c,36);
   const spout=t=>[x-.010-.094*t,y+.075+.070*t-.054*t*t,z];
   const handle=t=>[x+.042+.032*Math.sin(t*Math.PI),y+.039+.029*Math.cos(t*Math.PI),z];
   for(let i=0;i<16;i++)for(const curve of [spout,handle])rod(curve(i/16),curve((i+1)/16),.0035,brass,10);
   for(const [X,Z,R,N] of [[.537,-.388,.048,28],[.579,-.317,.023,15]]){
    collar(X,y,Z,R,.009,R*.76,brass,40);collar(X,y,Z,R*.32,.015,R*.18,aged);
    for(let j=0;j<N;j++){
     const angle=j*Math.PI*2/N;
     box(m,[X+R*Math.cos(angle),y+.004,Z-R*Math.sin(angle)],[.009,.008,.0055],brass,0,angle);
    }
    for(let j=0;j<6;j++){
     const a=j*Math.PI/3;
     rod([X+R*.29*Math.cos(a),y+.004,Z+R*.29*Math.sin(a)],[X+R*.79*Math.cos(a),y+.004,Z+R*.79*Math.sin(a)],.0036,brass);
    }
   }
   const driver=t=>[-.155+.22*t,y+.014,-.296-.97*t];
   for(const [s,t,r,R,c] of [[0,.014,.007,.014,aged],[.014,.081,.014,.014,aged],[.081,.094,.014,.010,copper],[.094,.108,.011,.011,brass],[.108,.175,.004,.004,steel],[.175,.19,.004,.001,edge]])
    tube(m,driver(s),driver(t),r,R,c,18);
 }
 if(part==='box'){
   const [floor,,,,rim]=shell([[.421,.259,.018,.005],[.434,.267,.023,.014],[.434,.267,.023,.141],
     [.431,.265,.021,.145],[.425,.259,.020,.142]]);
   cap(m,floor,dark,0,[0,.04,0]);
   seam(cornerRing(.434,.267,.022,.014),oxide,.0027);
   seam(cornerRing(.434,.267,.022,.136),steel,.0024);
   const inside=cornerRing(.422,.256,.019,.141),bottom=cornerRing(.402,.242,.018,.018);
   const wall=m.p.length;
   // Rolled sheet metal shows its tinned inside once the lid is up.
   for(let j=0;j<inside.length;j++){
     const k=(j+1)%inside.length,mid=V.mix(inside[j],bottom[k],.5);
     quad(m,inside[j],inside[k],bottom[k],bottom[j],oxide,0,V.add(mid,[mid[0]*.13,0,mid[2]*.13]));
   }
   lip(rim,inside);cap(m,bottom,oxide,0,[0,.010,0]);
   patina(wall);seam(rim,edge,.0021);
   for(const x of [-.181,.181])for(const z of [-.103,.103])
    tube(m,[x,0,z],[x,.006,z],.012,.014,oxide,12);
   for(const s of [-1,1]){
     for(const z of [-.072,.076]){
       box(m,[s*.211,.104,z],[.006,.012,.026],oxide);
       tube(m,[s*.213,.104,z],[s*.219,.104,z],.0038,.0036,brass,12);
     }
     // The raised lands hold the shallow tray above the receipt.
     box(m,[s*.195,.079,0],[.018,.010,.211],brass);
     for(const z of [-.091,.091])stud(s*.199,.084,z,.0027);
   }
   rod([-.184,.144,-.133],[.184,.144,-.133],.003,oxide);
   for(const x of [-.165,-.109,.109,.165])rod([x-.012,.144,-.133],[x+.012,.144,-.133],.0056,brass,16);
   // The catch is on the apprentice's short end. The seated pilot can
   // reach its lip while keeping his wrist outside the closed lid.
   box(m,[.237,.110,.084],[.044,.029,.047],brass);
   for(const y of [.097,.122])box(m,[.239,y,.084],[.044,.003,.048],polish);
   for(const z of [.068,.100])rod([.259,.110,z],[.270,.124,z],.0056,steel);
   rod([.270,.124,.062],[.270,.124,.106],.0031,brass);
 }
 if(part==='lid'){
   // Pivot at the rear piano hinge. The lid first lifts clear of the front hasp.
   const rings=shell([[.440,.272,.022,0,.134],[.442,.274,.022,.008,.134],[.432,.264,.021,.034,.134],[.415,.248,.020,.041,.134]]);
   // The bail rises above the rim. The lid is a stamped hollow shell
   // with 34 mm headroom, including clearance for the turned grip.
   const well=cornerRing(.425,.255,.018,.034,.134),inside=cornerRing(.431,.265,.020,0,.134);
   const start=m.p.length;
   cap(m,rings.at(-1),steel,0,[0,.012,.133]);cap(m,well,oxide,0,[0,.040,.133]);
   for(let i=0;i<well.length;i++){
     const j=(i+1)%well.length;
     quad(m,inside[i],inside[j],well[j],well[i],oxide,0,rings[1][i]);
   }
   lip(rings[0],inside);
   mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(1,.48+1.87*x,.43+2.84*(z-.13)));
   seam(rings[0],edge,.0021);seam(rings.at(-1),edge,.0022);
   for(const side of [-1,1]){
    const y=side===1?.041:.034;
    for(const x of [-.14,.14]){
     box(m,[x,y+side*.0014,.134],[.024,.003,.246],brass);
     for(const z of [.029,.099,.170,.239])stud(x,y+side*.0029,z,.0039,side);
     if(side===1)for(const k of [-1,1]){
      box(m,[x,.018,.134+k*.137],[.024,.021,.003],brass);
      for(let j=0;j<5;j++){
       const t=(j+.5)/5;
       box(m,[x,.028+.014*t,.134+k*(.137-.014*t)],[.024,.004,.005],brass);
      }
     }
    }
    for(const z of (side>0?[.168,.198,.228]:[.094,.134,.174])){
     rod([-.114,y,z],[.114,y,z],.004,steel,16);
     for(const k of [-1,1])tube(m,[k*.114,y,z],[k*.119,y,z],.004,.0003,steel,12);
    }
   }
   for(const x of [-.057,.057]){
     box(m,[x,.044,.129],[.025,.007,.032],brass);
     for(const d of [-1,1])for(const k of [-1,1])stud(x+d*.009,.0475,.129+k*.012,.0017);
     rod([x,.049,.13],[x,.078,.13],.0058,brass);
   }
   rod([-.057,.078,.13],[.057,.078,.13],.006,brass,20);
   for(const x of [-.057,.057])rod([x,.047,.13],[x,.052,.13],.007,aged,16);
   // An outboard lifting bow lets the pilot swing the cover from its
   // short end. The rigid bow and its two brazed shoes move with the lid.
   for(const z of [.128,.211]){
     box(m,[.214,.020,z],[.018,.019,.018],oxide);
     rod([.216,.020,z],[.274,.026,z],.0053,brass);
   }
   rod([.274,.026,.128],[.274,.026,.211],.0057,brass,16);
   rod([.214,.016,.204],[.270,.012,.204],.0027,brass);
   rod([.214,.016,.231],[.270,.012,.231],.0027,brass);
   rod([.270,.012,.204],[.270,.012,.231],.0027,brass);
   for(const x of [-.134,.134])tube(m,[x-.009,0,0],[x+.009,0,0],.0058,.0058,brass,16);
 }
 if(part==='latch'){
   for(const x of [-.014,.014])rod([x,0,0],[x,.028,.005],.0025,brass,10);
   rod([-.014,.028,.005],[.014,.028,.005],.0032,brass);
   box(m,[0,.009,.003],[.023,.014,.006],oxide);
 }
 if(part==='tray'){
   const rings=shell([[.384,.227,.015,.003],[.407,.247,.017,.044],[.405,.245,.017,.048]]);
   cap(m,rings[0],oxide,0,[0,.012,0]);
   const inside=cornerRing(.402,.242,.015,.048),floor=cornerRing(.378,.221,.013,.006);
   lip(rings[2],inside);
   for(let j=0;j<inside.length;j++){
     const k=(j+1)%inside.length,mid=V.mix(inside[j],floor[k],.5);
     quad(m,inside[j],inside[k],floor[k],floor[j],oxide,0,[2*mid[0],mid[1],2*mid[2]]);
   }
   const lining=m.p.length;
   cap(m,floor,oxide,0,[0,0,0]);patina(lining,2);seam(rings[1],brass,.0023);
   for(const x of [-.16,.16])for(const z of [-.088,.088])
    tube(m,[x,0,z],[x,.003,z],.009,.010,aged,12);
   // Pins and ears support the bail down to the liner, clear of the plugs.
   for(const z of [.015,.090]){
     box(m,[.117,.009,z],[.024,.006,.022],aged);
     rod([.117,.012,z],[.117,.083,z],.0042,brass);
     for(const k of [-1,1])stud(.117+k*.008,.012,z,.002);
   }
   rod([.117,.083,.015],[.117,.083,.090],.0056,brass,16);
   for(const z of [.015,.084])rod([.117,.083,z],[.117,.083,z+.006],.0066,polish);
   for(const x of [-.086,.043]){
    const a=m.p.length;
    box(m,[x,.026,0],[.004,.040,.220],oxide);patina(a,2);
    rod([x,.046,-.110],[x,.046,.110],.0016,aged,8);
   }
   // Axial stations on a lathe. Numbers below are in millimetres.
   const turned=(x,y,z,angle,profile)=>{
    const at=t=>[(x+t*Math.sin(angle))*.001,y*.001,(z+t*Math.cos(angle))*.001];
    for(const [a,b,r,R,color,facets=12] of profile)
     tube(m,at(a),at(b),r*.001,R*.001,color,facets);
   };
   const thread=(start,n,r,step)=>Array.from({length:n},(_,i)=>{
     const t=start+i*step;return [t,t+.55*step,r,r-.56,steel,10];
   });
   for(const z of [-63,-11,42])turned(-160,16,z,1.52,[
    [-18,-3,8,8,brass,6],[-3,2,5,5,oxide],[2,23,9,9,steel,6],
    [23,26,8,4,oxide,6],[26,39,4,3,edge,6],[39,43,3,1,dark,5]]);
   for(let i=0;i<4;i++)turned(-63+24*i,15,-80+(i%2)*5,.018*i,[
    [-6,2,9,9,steel,6],[2,5,7,7,aged],[5,108,5.25,5.25,steel],
    [108,146,5,5,dark],...thread(109,11,5.8,3.3),[146,148,5,4,steel]]);
   for(const [x,z] of [[-63,85],[-37,89],[-11,82],[15,88]])collar(x*.001,.006,z*.001,.012,.004,.006,steel,18);
   const plug=[[0,6,4,4,brass],[6,11,4,5,oxide],[11,32,8,8,'#d2ba93'],
    ...Array.from({length:5},(_,j)=>[12+j*4,15+j*4,9,8,'#f6e5c0']),
    [32,36,10,11,brass],[36,46,13,13,steel,6],[46,51,12,12,aged],
    [51,54,13,13,edge],[54,78,7,7,dark],...thread(55,8,7.9,2.8),[78,83,3,3,brass]];
   for(const [x,z,a] of [[70,-88,.25],[131,-97,-.25],[169,-82,-.13]])turned(x,19,z,a,plug);
   for(let i=0;i<36;i++){
     const pt=a=>[.117+.024*Math.cos(a),.009,.0525+.037*Math.sin(a)];
     rod(pt(i*Math.PI/18),pt((i+1)*Math.PI/18),.003,brass,8);
   }
 }
 if(part==='receipt'||part==='nameplate'){
   m.surfaceAtlas='art/tobin-receipt.webp';
   function print(start,rect,horizontal,center,w,h){
     const [l,t,r,b]=rect;
     mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>[
       (l+1+(r-l-2)*(.5-(x-center[0])/w))/768,
       (t+1+(b-t-2)*(.5+(horizontal?z-center[2]:center[1]-y)/h))/768]);
   }
   if(part==='receipt'){
     for(let j=0;j<3;j++)box(m,[-.029+j*.001,.019+j*.0013,-.004],[.240,.0014,.158],'#bdad8e');
     const x=-.027,z=-.004,w=.240,d=.158,y=.023;
     const start=m.p.length;
     quad(m,[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],'#d5c7a6',0,[x,y-.01,z]);
     print(start,[0,0,768,460],true,[x,y,z],w,d);
     for(let j=0;j<2;j++){
       const at=[.141,.022,-.044+j*.091],w=.092,d=.057;
       box(m,at,[w,.004,d],brass);
       const first=m.p.length,[X,Y,Z]=at;
       quad(m,[X-w/2,Y+.0021,Z-d/2],[X+w/2,Y+.0021,Z-d/2],[X+w/2,Y+.0021,Z+d/2],[X-w/2,Y+.0021,Z+d/2],steel,0,at);
       print(first,[384*j,470,384*j+384,642],true,at,w,d);
     }
   }else{
     const at=[-.107,.081,.135],w=.156,h=.026;
     box(m,at,[w+.006,h+.005,.003],brass);
     const [x,y,z]=at,start=m.p.length,Z=z+.0017;
     quad(m,[x-w/2,y-h/2,Z],[x+w/2,y-h/2,Z],[x+w/2,y+h/2,Z],[x-w/2,y+h/2,Z],brass,0,at);
     print(start,[0,650,768,768],false,at,w,h);
     for(const dx of [-.075,.075])rod([x+dx,y,Z],[x+dx,y,Z+.001],.0021,steel,8);
   }
 }
 return m;
}

function buildTobinShop({mesh,box,tube,quad,cap,panel},receiving=false){
 const m=mesh(),wood='#775c42',iron='#363b38',brass='#a68c60',steel='#828984',amber='#d8ad69';
 m.surfaceAtlas='art/greyhaven-counter-materials.webp';m.closedSolids=true;
 const timber=(p,size)=>panel(m,p,size,wood,0),metal=(p,size)=>panel(m,p,size,steel,1);
 const rod=(a,b,r,c,n=12)=>tube(m,a,b,r,r,c,n);
 // The yard glass is a real opening in a brick and iron wall. It is wide
 // enough for both people to be silhouetted against the working quay.
 const back=-2.42,base=.70,spring=1.41,rx=2.05,ry=1.53,roof=3.09;
 for(let i=0;i<5;i++)for(let j=0;j<6;j++)timber([-3.20+i*1.60,-.042,-2.12+j*1.03],[1.594,.084,1.026]);
 for(let k=0;k<7;k++){
   timber([0,3.18,-2.39+k*.97],[8.08,.09,.972]);
   timber([0,3.09,-2.39+k*.97],[8.08,.15,.083]);
 }
 for(const side of [-1,1]){
   for(let j=0;j<6;j++){
     if(j===2){
       metal([side*3.97,2.66,-2.12+j*1.03],[.12,.78,1.025]);
     }else if(side<0&&j===1){
       // The service door sidelight is open to the yard behind its sash.
       // The earlier full-height steel panel blocked both glass and daylight.
       const z=-1.09,x=-3.97;
       metal([x,.36,z],[.12,.72,1.025]);metal([x,2.64,z],[.12,.85,1.025]);
       for(const Z of [z-.48,z+.48])timber([x,1.46,Z],[.14,1.50,.060]);
       for(const y of [.75,1.40,2.18])timber([x,y,z],[.15,.046,.96]);
       for(const Z of [z-.163,z+.163])rod([x,.75,Z],[x,2.18,Z],.014,iron);
       const drips=seeded('service door sidelight');
       for(let n=0;n<165;n++){
         const Z=z+(drips()-.50)*.89,Y=.79+drips()*1.34,length=.004+.034*drips()**3;
         rod([x+.017,Y,Z],[x+.017,Y+length,Z+.001],.0008,'#a5b6bd',5);
       }
     }else{
       const trim=receiving&&side<0&&j===3?.22:0;
       metal([side*3.97,1.52,-2.12+j*1.03+trim/2],[.12,3.10,1.025-trim]);
     }
   }
   timber([side*2.97,1.56,back],[1.83,3.12,.18]);
   rod([side*rx,base,back],[side*rx,spring,back],.053,iron,18);
 }
 timber([0,base*.5,back],[2*rx,base,.18]);
 const arc=(t,d=0,z=back)=>[(rx+d)*Math.cos(t),spring+(ry+d)*Math.sin(t),z];
 for(let i=0;i<64;i++){
   const a=i*Math.PI/64,b=(i+1)*Math.PI/64,A=arc(a),B=arc(b),U=[A[0],roof,back],W=[B[0],roof,back];
   const shift=[0,0,-.17],mid=V.mix(V.mix(A,W,.5),V.add(A,shift),.09);
   quad(m,A,B,W,U,'#655e50',0,mid);
   const rear=[A,B,W,U].map(q=>V.add(q,shift));
   quad(m,...rear,iron,0,mid);quad(m,A,B,rear[1],rear[0],iron,0,U);
   rod(A,B,.058,iron,18);rod(arc(a,.10,back+.018),arc(b,.10,back+.018),.025,brass,12);
   if(i%4===1)tube(m,arc(a,.105,back+.018),arc(a,.105,back+.042),.013,.012,iron,6);
 }
 for(const x of [-1.47,-.97,-.49,0,.49,.97,1.47]){
   const top=spring+ry*Math.sqrt(1-(x/rx)**2);
   rod([x,base,back],[x,top,back],.014,iron);
 }
 for(const y of [.96,1.49,2.01,2.48]){
   const span=rx*Math.sqrt(1-(Math.max(0,y-spring)/ry)**2);
   rod([-span,y,back+.009],[span,y,back+.009],.015,iron);
 }
 timber([0,base+.021,back+.09],[4.36,.073,.26]);
 // The front and back counter edges have bullnose nosings. The pilaster and
 // stringer support the near edge even when the tray is lifted from the tin.
 const y=tobinCounterHeight;
 for(let j=0;j<4;j++)timber([0,y-.041,-.313+j*.216],[2.18,.082,.215]);
 for(const z of [-.423,.446])rod([-1.094,y-.026,z],[1.094,y-.026,z],.021,'#66503d',20);
 for(const x of [-.864,.864])for(const z of [-.253,.31]){
   timber([x,.384,z],[.095,.766,.105]);timber([x,.048,z],[.132,.096,.148]);
   timber([x,.739,z],[.128,.078,.134]);
 }
 for(const z of [-.252,.309])timber([0,.257,z],[1.73,.088,.056]);
 timber([0,.726,.311],[1.81,.167,.064]);
 // The secondary bench and its drawers remain visible below the cast.
 for(let j=0;j<3;j++)timber([-.014,.583,.74+j*.104],[2.96,.057,.102]);
 for(const x of [-1.425,1.397])for(const z of [.726,.958])timber([x,.292,z],[.074,.584,.074]);
 for(let j=0;j<6;j++){
   const x=-1.19+j*.465;timber([x,.497,.890],[.449,.128,.208]);
   box(m,[x,.507,1.001],[.112,.041,.008],brass);
   rod([x-.048,.483,1.017],[x+.048,.483,1.017],.005,iron,8);
 }
 // At the near bench the pilot can see inside the boiler fittings, gaskets
 // and locknuts. Nothing on the front lip hangs over the work surface.
 function collar(x,Y,z,outer,inner,h,col,n=20){
   const at=(r,y,j)=>[x+r*Math.cos(j*2*Math.PI/n),y,z+r*Math.sin(j*2*Math.PI/n)];
   for(let j=0;j<n;j++){
     for(const [r,R,dy,DY,mid] of [[outer,outer,0,h,[x,Y+h/2,z]],[inner,inner,h,0,at(outer,Y+h/2,j+.5)],
       [inner,outer,h,h,[x,Y,z]],[outer,inner,0,0,[x,Y+h,z]]])
       quad(m,at(r,Y+dy,j),at(r,Y+dy,j+1),at(R,Y+DY,j+1),at(R,Y+DY,j),col,0,mid);
   }
 }
 for(let k=0;k<8;k++){
   const x=.56+.083*(k%3),z=.787+.071*Math.floor(k/3),h=.612;
   collar(x,h,z,.032+.004*(k%2),.019,.011+(k%3)*.004,k%3?brass:iron,k%3?24:6);
 }
 // Oil can with flanged base, gooseneck, trigger hinge and wire handle.
 const oil=[-1.03,.614,.865],at=(x,y,z)=>V.add(oil,[x,y,z]);
 for(const [lo,hi,a,b] of [[0,.014,.069,.075],[.014,.12,.070,.063],[.12,.148,.063,.029],[.148,.169,.027,.025]])
   tube(m,at(0,lo,0),at(0,hi,0),a,b,brass,28);
 for(const [a,b,r,R] of [[[0,.161,0],[-.066,.207,0],.016,.009],[[-.066,.207,0],[-.113,.292,0],.009,.005],[[-.113,.292,0],[-.142,.31,0],.005,.004]])
   tube(m,at(...a),at(...b),r,R,steel,14);
 for(const [a,b] of [[ [.053,.056,0],[.099,.068,0]],[[.099,.068,0],[.092,.132,0]],[[.092,.132,0],[.05,.127,0]]])
   rod(at(...a),at(...b),.005,iron);
 for(let i=0;i<4;i++){
   const x=-.80+i*.066,z=.872,y=.615;
   tube(m,[x,y+.005,z],[x+.054,y+.005,z-.117],.004,.004,steel,10);
   tube(m,[x+.054,y+.012,z-.117],[x+.074,y+.012,z-.17],.008,.012,wood,14);
 }
 // The visitor-side bench light casts the fill across faces. It clears the
 // counter edge on articulated arms attached to the right wall.
 rod([2.61,1.61,.89],[2.36,2.23,.89],.016,iron);
 rod([2.36,2.23,.89],[.49,2.14,.89],.011,brass);
 // Near-side vise: bolted shoe, screw boss, fixed and sliding jaw and
 // an actual sliding tommy bar with a ball stop at each end.
 metal([.94,.624,.90],[.209,.026,.161]);metal([.94,.691,.90],[.12,.116,.112]);
 for(const x of [.862,1.018])for(const z of [.845,.955])
   tube(m,[x,.635,z],[x,.645,z],.011,.010,iron,6);
 for(const z of [.813,.897]){
   metal([.94,.736,z],[.132,.069,.060]);
   box(m,[.94,.759,z],[.148,.026,.061],iron);
   for(let j=0;j<12;j++)rod([.875+.011*j,.773,z-.022],[.883+.011*j,.773,z+.022],.0012,steel,5);
 }
 tube(m,[.94,.693,.90],[.94,.693,1.025],.017,.017,iron,16);
 rod([.845,.669,1.008],[1.014,.71,1.008],.005,brass,12);
 for(const [x,h] of [[.845,.669],[1.014,.71]])tube(m,[x-.004,h,1.008],[x+.004,h,1.008],.009,.009,steel,12);
 // The adjustable lamp and each of its cage guards are independent forms.
 // A spun enamel shade has a white inside lip and a wired lampholder.
 const lamp=[0,1.934,-.89];
 rod([0,3.15,-.89],[0,2.132,-.89],.007,iron,10);
 function lampShade(center,radius,height){
   const [x,y,z]=center,point=(r,h,t)=>[x+r*radius*Math.cos(t),y+h*height,z+r*radius*Math.sin(t)];
   for(let j=0;j<48;j++){
     const a=j*Math.PI/24,b=(j+1)*Math.PI/24;
     for(const [r,h,R,H,swatch] of [[.16,1,.34,.86,3],[.34,.86,.60,.64,3],[.60,.64,.83,.36,3],
       [.83,.36,1,0,3],[1,0,1,-.033,1],[1,-.033,.97,-.048,1],[.97,-.048,.70,.34,-1],[.70,.34,.18,.79,-1]]){
       const start=m.p.length,mid=(a+b)/2;
       quad(m,point(r,h,a),point(r,h,b),point(R,H,b),point(R,H,a),swatch<0?'#d6bf91':steel,0,
         swatch<0?point(1.35,.5,mid):[x,y+height*.35,z]);
       if(swatch>=0)mapSurfaceTriangles(m,start,m.p.length,(X,Y,Z)=>atlasQuarter(swatch,.48+.32*(X-x)/radius,.48+.35*(Z-z)/radius));
     }
   }
   tube(m,[x,y+.11*height,z],[x,y+.68*height,z],radius*.14,radius*.081,'#ffdda2',24,.90);
   tube(m,[x,y+height,z],[x,y+height*1.19,z],radius*.155,radius*.107,brass,24);
 }
 lampShade(lamp,.241,.173);lampShade([.49,1.96,.89],.15,.15);lampShade([-1.95,1.65,-1.03],.121,.117);
 rod([-2.40,1.36,-1.03],[-2.24,1.89,-1.03],.013,brass,12);
 rod([-2.24,1.89,-1.03],[-1.95,1.789,-1.03],.011,brass,12);
 // Drawer banks, spools of magnet wire, specimen jars, rolled plans, chisel
 // racks, cut pipe and machine oiler occupy both sides of the front window.
 for(const side of [-1,1]){
   const x=side*2.61,z=-1.61;
   timber([x,.395,z],[.96,.79,1.02]);
   for(const X of [-.485,.485])for(const Z of [-.415,.455])rod([x+X,.772,z+Z],[x+X,2.89,z+Z],.019,iron,12);
   for(let j=0;j<4;j++){
     const h=.815+j*.525;timber([x,h,z],[1.05,.044,.92]);
     for(let i=0;i<5;i++){
       const X=x-.403+i*.199,Z=z+.20-.138*((i+j)%2),floor=h+.022,kind=(i+2*j+(side>0?2:0))%5;
       if(kind===0){
         for(let k=0;k<2;k++){
           const base=floor+k*.072;metal([X,base+.036,Z],[.17,.068,.198]);
           box(m,[X,base+.043,Z+.102],[.078,.027,.006],brass);
           rod([X-.032,base+.024,Z+.112],[X+.032,base+.024,Z+.112],.004,iron,8);
         }
       }else if(kind===1){
         for(const dy of [.009,.175])tube(m,[X,floor+dy,Z],[X,floor+dy+.009,Z],.077,.077,wood,22);
         tube(m,[X,floor+.017,Z],[X,floor+.176,Z],.059,.060,'#8a6243',24);
         for(let k=0;k<19;k++)tube(m,[X,floor+.020+k*.008,Z],[X,floor+.023+k*.008,Z],.061,.061,k%4?'#925d3f':'#aa7955',18);
       }else if(kind===2){
         for(let k=0;k<4;k++){
           const X0=X-.046+.031*k,Y=floor+.044+.031*(k%2);
           tube(m,[X0,Y,Z-.145],[X0+.015,Y,Z+.123],.027,.025,'#bbab86',16);
           rod([X0+.011,Y,Z+.123],[X0+.012,Y,Z+.124],.018,wood,14);
         }
       }else if(kind===3){
         for(const [h,H,r,R,col] of [[0,.012,.053,.062,iron],[.012,.156,.062,.062,'#796449'],[.156,.185,.062,.037,'#806d50'],[.185,.20,.034,.034,brass],[.20,.220,.040,.040,steel]])
           tube(m,[X,floor+h,Z],[X,floor+H,Z],r,R,col,24);
         box(m,[X,floor+.097,Z+.060],[.078,.052,.007],'#c0b18b');
       }else{
         tube(m,[X,floor,Z],[X,floor+.076,Z],.048,.052,brass,18);
         for(let k=0;k<6;k++){
           const a=k*Math.PI/3,tip=[X+.054*Math.cos(a),floor+.197+.016*(k%3),Z+.054*Math.sin(a)];
           rod([X+.022*Math.cos(a),floor+.043,Z+.022*Math.sin(a)],tip,.0045,steel,8);
           rod(tip,V.add(tip,[.004,.026,.002]),.006,wood,10);
         }
       }
     }
   }
 }
 // The instrument fronts occupy only the part of the cabinet seen
 // from the doorway. Give it a complete carcass down to the floor and
 // a service chase behind the exposed brass on the walk to the counter.
 if(receiving){
   timber([-3.363,.55,-.806],[.432,1.018,.300]);
   timber([-3.396,1.39,-.871],[.511,.71,.116]);
   for(const x of [-3.552,-3.174]){
     for(const z of [-.927,-.66]){
       metal([x,.043,z],[.06,.086,.065]);
       metal([x,.538,z],[.029,.99,.027]);
     }
   }
   for(const x of [-3.64,-3.166]){
     rod([x,1.04,-.824],[x,1.824,-.824],.015,brass);
     for(const y of [1.12,1.47,1.70])metal([x,y,-.831],[.044,.025,.062]);
   }
   for(let j=0;j<6;j++){
     const y=.151+j*.157;
     for(const x of [-3.461,-3.265]){
       timber([x,y,-.644],[.185,.146,.028]);
       metal([x,y+.018,-.626],[.106,.045,.008]);
       for(const side of [-1,1])rod([x+.044*side,y,-.625],[x+.044*side,y,-.612],.005,brass);
       rod([x-.044,y,-.612],[x+.044,y,-.612],.006,brass);
     }
   }
   timber([-3.396,1.763,-.868],[.524,.042,.151]);
   // The photographed sash ends just beyond the shoulder camera. Finish
   // the return into the masonry for the view from the other counter.
   timber([-3.862,.377,-.799],[.049,.754,1.186]);
   for(const z of [-1.318,-.938,-.56,-.215]){
     timber([-3.815,.342,z],[.052,.684,.054]);
     metal([-3.793,.058,z],[.029,.106,.059]);
   }
   timber([-3.824,.435,-.822],[.051,.052,1.265]);
   timber([-3.808,.086,-.822],[.065,.137,1.265]);
   timber([-3.831,1.159,-.206],[.067,2.27,.046]);
   rod([-3.792,.103,-.201],[-3.792,2.19,-.201],.008,brass);
   for(const y of [1.844,2.198])timber([-3.846,y,-.756],[.096,.065,1.136]);
   for(const z of [-1.02,-.763,-.502,-.265]){
    timber([-3.83,2.02,z],[.058,.318,.027]);
    rod([-3.80,1.865,z],[-3.80,2.17,z],.005,brass);
   }
   for(const y of [1.83,2.18])rod([-3.79,y,-1.22],[-3.79,y,-.189],.007,brass);
   // Raised weather sill, tread plate and drainage slots.
   metal([-4.115,-.044,-.033],[.374,.078,1.16]);
   for(let j=0;j<16;j++)metal([-4.14,-.006,-.54+j*.068],[.216,.006,.038]);
 }
 // The yard door has its own opening, jambs, latch, hinges and glazed top.
 timber([-3.94,2.24,-.061],[.19,.087,1.10]);
 const hingeZ=receiving?.573:.395;
 for(const h of [.25,1.05,1.88])tube(m,[-3.922,h,hingeZ],[-3.922,h+.084,hingeZ],.014,.014,brass,16);
 // The pressure lines and the caged lamp are on the dry side of the jamb.
 for(let j=0;j<3;j++){
   const x=-3.81+.055*j,z=(receiving?.84:.60)+.058*j;
   rod([x,.06,z],[x,2.78,z],.024,brass);
   for(const y of [.34,.85,1.48,2.03,2.55])tube(m,[x,y,z],[x,y+.037,z],.033,.033,iron,16);
 }
 for(const z of [.88,1.22]){
   const x=-3.68,y=1.46+(z-1)*.9;
   tube(m,[x-.062,y,z],[x,y,z],.104,.10,brass,36);
   tube(m,[x+.001,y,z],[x+.005,y,z],.083,.084,'#bead84',40);
   for(let i=0;i<25;i++){
     const a=(-.74+1.48*i/24)*Math.PI;
     rod([x+.007,y+.069*Math.cos(a),z+.069*Math.sin(a)],[x+.007,y+.077*Math.cos(a),z+.077*Math.sin(a)],.0016,iron,5);
   }
   rod([x+.012,y,z],[x+.012,y+.053,z-.037],.0027,iron,6);
   rod([x-.042,y-.22,z],[x-.042,y-.10,z],.015,brass);
 }
 const cage=[-3.69,1.85,.65];
 for(const [lo,hi,r,R,c,glow] of [[-.10,-.084,.05,.074,brass,0],[-.084,.09,.057,.057,'#ffcb7a',.8],[.09,.12,.080,.055,brass,0],[.12,.15,.055,.036,iron,0]])
   tube(m,V.add(cage,[0,lo,0]),V.add(cage,[0,hi,0]),r,R,c,24,glow);
 for(let j=0;j<8;j++){
   const a=j*Math.PI/4,X=.068*Math.cos(a),Z=.068*Math.sin(a);
   rod(V.add(cage,[X,-.085,Z]),V.add(cage,[X,.101,Z]),.0037,iron);
 }
 for(const z of [-.575,.455])timber([3.95,1.135,z],[.18,2.27,.083]);
 timber([3.95,2.25,-.06],[.18,.084,1.12]);
 for(const h of [.25,1.05,1.88])tube(m,[3.925,h,.404],[3.925,h+.084,.404],.016,.016,brass,16);
 // Rook's stool and the worn brass foot hoop underneath the seat.
 const seat=[.73,.652,-.49];
 tube(m,seat,V.add(seat,[0,.041,0]),.224,.225,wood,40);
 tube(m,V.add(seat,[0,.042,0]),V.add(seat,[0,.054,0]),.226,.213,'#614a38',40);
 for(let i=0;i<4;i++){
   const a=(i+.5)*Math.PI/2;
   rod([seat[0]+.206*Math.cos(a),.014,seat[2]+.206*Math.sin(a)],
       [seat[0]+.15*Math.cos(a),seat[1]+.002,seat[2]+.15*Math.sin(a)],.021,iron);
 }
 for(let i=0;i<32;i++){
   const pt=j=>[seat[0]+.19*Math.cos(j*Math.PI/16),.19,seat[2]+.19*Math.sin(j*Math.PI/16)];
   rod(pt(i),pt(i+1),.009,brass,8);
 }
 // Mat on the public counter. The hand-ground bevel and actual wrinkles
 // catch grazing light around the raised cloth edge.
 const matAt=(u,v,h)=>[(u-.5)*1.42,y+.003+h+.0016*Math.sin(u*38+v*6)*Math.cos(v*12),-.30+v*.62];
 const first=m.p.length;
 for(let i=0;i<12;i++)for(let j=0;j<8;j++){
   const p=[matAt(i/12,j/8,0),matAt((i+1)/12,j/8,0),matAt((i+1)/12,(j+1)/8,0),matAt(i/12,(j+1)/8,0)];
   quad(m,...p,wood,0,[0,y-.03,0]);
 }
 mapSurfaceTriangles(m,first,m.p.length,(x,Y,z)=>atlasQuarter(2,.5+x*.66,.52+z*1.46));
 return m;
}

function buildTobinDoor({mesh,box,tube,panel}){
 const m=mesh();m.surfaceAtlas='art/greyhaven-counter-materials.webp';m.closedSolids=true;
 // Hinge axis at the back of the leaf. The lower two panels are fielded,
 // while the upper panes open the view onto the shopfront passage.
 for(const z of [-.908,0])panel(m,[0,1.10,z],[.055,2.17,.082],'#775741',0);
 for(const [y,h] of [[.09,.155],[.99,.099],[1.29,.075],[2.145,.079]])
   panel(m,[0,y,-.451],[.056,h,.84],'#775741',0);
 for(const z of [-.653,-.25]){
   panel(m,[0,.535,z],[.034,.77,.365],'#826a4b',0);
   panel(m,[-.018,.535,z],[.012,.67,.302],'#826a4b',0);
 }
 for(const z of [-.606,-.317])tube(m,[0,1.335,z],[0,2.106,z],.011,.011,'#494942',10);
 box(m,[-.033,1.018,-.864],[.012,.15,.067],'#907b51');
 tube(m,[-.045,1.034,-.864],[-.095,1.034,-.864],.011,.011,'#b0986b',14);
 tube(m,[-.095,1.034,-.864],[-.095,1.028,-.761],.011,.009,'#ad9668',14);
 return m;
}
function buildTobinQuay({mesh,box,tube,panel},westWall=false){
 const m=mesh();m.surfaceAtlas='art/greyhaven-counter-materials.webp';m.closedSolids=true;
 const steel='#66757a',iron='#43515a',rust='#706657',light='#eab876';
 const rod=(a,b,r,c,n=8)=>tube(m,a,b,r,r,c,n);
 // The ship pad is one level below the shop. Raised strips, curbs and
 // rain channels divide it from the running rails of the overhead crane.
 for(let x=westWall?0:-3;x<=3;x++)for(let k=0;k<8;k++)
   panel(m,[x*7.2,-1.72,-5.7-k*5.6],[7.18,.40,5.58],steel,1);
 for(const x of westWall?[16.5]:[-16.5,16.5]){
   for(const h of [-1.41,-1.32])box(m,[x,h,-23],[h<-1.4?.23:.13,.11,40],iron);
   for(let i=0;i<19;i++)box(m,[x,-1.46,-4-i*2.1],[.65,.10,.22],rust);
 }
 for(let i=westWall?6:0;i<14;i++){
   const x=-15+i*2.2;rod([x,-1.50,-7.6],[x,-.37,-7.6],.044,iron);
   if(i<13)for(const h of [-.76,-.39])rod([x,h,-7.6],[x+2.2,h,-7.6],.027,steel);
 }
 // A travelling bridge carries the hoist trolley and floods. The far
 // buildings have clerestories, buttresses, steam mains and glazed bays.
 for(const x of [-14,14]){
   for(const z of [-28,-32]){
     box(m,[x,4.15,z],[.36,11.34,.42],iron);
     box(m,[x,-1.34,z],[.92,.35,.95],rust);
     rod([x,-.3,z],[x+(x<0?2:-2),7.85,z],.13,iron);
   }
   for(let k=0;k<5;k++){
     const y=-.5+k*1.84;
     rod([x,y,-28],[x,y+1.84,-32],.095,rust);
     rod([x,y,-32],[x,y+1.84,-28],.095,rust);
   }
 }
 for(const z of [-28,-32]){
   for(const h of [7.9,10.1])box(m,[0,h,z],[29.0,.31,.27],iron);
   for(let i=0;i<14;i++){
     const x=-14+i*2;
     rod([x,7.9,z],[x+2,10.1,z],.102,rust);
     rod([x,10.1,z],[x+2,7.9,z],.102,steel);
   }
 }
 box(m,[0,7.96,-30],[28.5,.22,4.1],steel);
 box(m,[-4.8,7.41,-30],[2.7,1.03,2.1],rust);
 for(const x of [-5.28,-4.32])rod([x,7.22,-30],[x,4.37,-30],.031,iron);
 box(m,[-4.8,4.31,-30],[1.38,.28,.52],steel);
 for(let i=0;i<9;i++){
   const x=(i-4)*9,z=-54-(i%3)*6,h=5.8+(i*7%5)*1.9;
   box(m,[x,h/2-1.52,z],[8.86,h,5.6],i%2?iron:rust);
   box(m,[x,h-1.47,z],[9.04,.22,5.88],steel);
   for(let k=0;k<4;k++){
     const X=x-3.25+k*2.14;box(m,[X,h*.52-1.45,z+2.84],[.16,h*.97,.18],iron);
     for(let j=0;j<2;j++){
       box(m,[X+.89,h*.48+j*1.82-1.36,z+2.83],[1.44,.82,.08],(i+k+j)%4?'#827e6d':light,(i+k+j)%4?.14:.55);
       box(m,[X+.89,h*.48+j*1.82-1.36,z+2.89],[.055,.82,.05],iron);
     }
   }
   if(i%2===0){
     const top=h+4+(i%3)*2;
     tube(m,[x+1.95,h-1.54,z],[x+1.95,top,z],.64,.42,'#716e65',20);
     for(let j=0;j<3;j++)tube(m,[x+1.95,top-j*.69,z],[x+1.95,top+.098-j*.69,z],.47,.47,iron,20);
   }
 }
 return m;
}

// Sliding the tin, releasing its hasp, opening its lid and lifting the tray
// are separate movements. The tray clears the box vertically before crossing
// the rim and is supported on the counter after it is set down.
function buildTobinRain({mesh,tube}){
 const m=mesh(),random=seeded('Greyhaven rain curtain');
 // Drops form a physical curtain beyond the window. The depth buffer
 // clips them against the mullions, cranes, ship and warehouse roofs.
 for(let j=0;j<225;j++){
   const x=(random()-.5)*15,y=random()*3.6,z=-2.72-random()*15;
   const h=.031+.092*random(),r=.0008+.0028*random();
   tube(m,[x,y,z],[x-.19*h,y+h,z+.03*h],r,r*.43,'#829498',4,.23);
 }
 return m;
}
function tobinTinPose(slide,travel){
 const ease=(v,a,b)=>smoothStep(clamp((v-a)/(b-a),0,1));
 const at=[-.27+.47*smoothStep(slide),tobinCounterHeight+.005,-.068];
 const lift=ease(travel,1.12,1.36),across=ease(travel,1.36,1.67),lower=ease(travel,1.67,1.85);
 // Rook lifts the hasp clear and lets go. It drops and hangs on its pin.
 const drop=clamp((travel-.25)/.06,0,1);
 return {at,latch:1.22*ease(travel,.10,.24)+1.56*drop*drop,lid:1.91*ease(travel,.39,.85),
   // Drop outside the open hasp, then slide the low tray home on the mat.
   tray:V.add(at,[.530*across-.062*ease(travel,1.85,1.99),.081+.152*lift-.233*lower,0]),lift,across,lower};
}

function tobinCatchPose(pose){
 const axes=V.basis(Math.PI/2,-pose.latch);
 const at=V.add(pose.at,[.270,.124,.084]),held=V.basis(Math.PI/2,-Math.min(pose.latch,1.22));
 return {at,axes,grasp:mountToWorld([0,.028,.005],at,held,1)};
}
let tobinTableLight;
function tobinShadowMap(){
 if(!tobinTableLight){
   const density=112,w=264,h=104,pixels=new Uint8Array(w*h),base=new Uint8Array(w*h).fill(255);
   tobinTableLight={w,h,density,x0:-1.17,z0:-.445,base,pixels,revision:0,planeY:tobinCounterHeight+.002,layer:'Greyhaven counter'};
 }
 return tobinTableLight;
}
function tobinCounterShadows(pose){
 const map=tobinShadowMap(),move=[pose.at[0],...pose.tray].map(x=>Math.round(x*140)).join('/');
 if(map.state!==move){
   map.state=move;map.pixels.set(map.base);map.revision++;
   const shade=(...args)=>shadeDeckFootprint(map,map.pixels,...args);
   for(let j=0;j<5;j++){
     shade(pose.at[0]-.164+j*.082,pose.at[2]+.007,.105,.165,.36);
     if(pose.across>.55){
       const h=pose.tray[1]-tobinCounterHeight;
       shade(pose.tray[0]-.151+j*.075,pose.tray[2]+.14*h,.094+h*.28,.139+h*.30,.36/(1+9*h));
     }
   }
 }
 return map;
}
function tobinReceivingShadows(rack,heading,coat,copy){
 const map=tobinShadowMap(),state='receiving/'+[...rack,heading,...coat,copy?.angle??-1].map(x=>Math.round(x*100)).join('/');
 if(map.state!==state){
   map.state=state;map.pixels.set(map.base);map.revision++;
   for(let i=-3;i<=3;i++){
     const dx=i*.084;
     shadeDeckFootprint(map,map.pixels,rack[0]+dx*Math.cos(heading),rack[2]-dx*Math.sin(heading),.08,.098,.33);
   }
   const lift=coat[1]-tobinCounterHeight;
   shadeDeckFootprint(map,map.pixels,coat[0],coat[2],.218+.18*lift,.15+.18*lift,.52/(1+8*lift));
   shadeDeckFootprint(map,map.pixels,rackDocketAt[0],rackDocketAt[2],.113,.079,.17);
   if(copy)shadeDeckFootprint(map,map.pixels,copy.at[0],copy.at[2],.13-.06*Math.sin(copy.angle),.084,.25);
 }
 return map;
}
let tobinVisit;
function prepareTobinRoom(){
 const m=p.mission;
 const port=world.find(e=>e.name===p.port&&e.kind==='planet')||{name:p.port,kind:'planet',texture:'greyhaven'};
 if(tobinVisit?.mission!==m){
   const direction=V.basis(-1.08),envelope=parkedEnvelope(direction);
   tobinVisit={mission:m,direction,envelope,plan:portVistaPlan(sys(),port)};
 }
 for(const art of ['tobin-workshop','tobin-introduction','tobin-visitors','tobin-back-door','greyhaven-service-yard','greyhaven-counter-materials','greyhaven-door-materials','greyhaven-jamb-enamel','greyhaven-wet-stone','greyhaven-shipwright','tobin-receipt','horizon-industrial'])Art.cache('art/'+art+'.webp');
 return tobinVisit;
}
function beginTobinWorkshop(line,speaker,spoken){
 Art.cache('art/tobin-workshop.webp');
 const m=p.mission,s=m.tobinBench??={},key=roomDialogue('tobin')[line];
 if(s.line!==line)s.age=0;
 s.entry??=line>1?5.1:0;
 s.line=line;
 if(key==='box'||key==='loan'||key==='gift')s.offered=true;
 if(key==='loan'||key==='gift')s.target=2;
 prepareTobinRoom();
 Object.assign(tobinVisit,{speaker,spoken,key});
 setBackdrop('');overlay.style.display='none';renderTobinWorkshop(0);
}
function tobinTinControls(){
 const s=p.mission.tobinBench,actions=ui.querySelector('.hearth-dialogue .actions');
 if(!actions)return;
 ui.className='hearth-meeting motor-pool-visit'+(s.inside?' hearth-inspecting':'');
 if(!s.offered)return;
 if(!s.inside){actions.innerHTML+=button('Examine the tool tin','refuge:tin','smallBtn');return}
 actions.className='actions beckford-controls';
 actions.innerHTML=button('Release the hasp','refuge:lift','smallBtn')+button('Back to Tobin','refuge:tin','act primary');
 updateTobinTinReadout();
}
function updateTobinTinReadout(){
 const s=p.mission.tobinBench,move=ui.querySelector('[data-action="refuge:lift"]'),read=ui.querySelector('.hearth-inspection-readout');
 const v=s.travel||0;
 if(move){move.hidden=v>=2;move.disabled=(s.target||0)>v+.0001;move.textContent=v<1?'Release the hasp':'Lift the parts tray'}
 if(read)read.textContent=v>=2?'First engine rebuild · Rook’s share · 25,000 credits':v>=1?'Apprentice tool tin · removable parts tray':'Apprentice tool tin · hinged brass hasp';
}
function tobinTinAction(key){
 const s=p.mission.tobinBench;if(!s?.offered)return;
 if(key==='tin'){s.inside=!s.inside;showOutlawRoomControls()}
 else if(key==='lift'&&s.inside&&(s.travel||0)>=(s.target||0)-.0001&&(s.target||0)<2)s.target=(s.target||0)+1;
 else return;
 renderTobinWorkshop(0);save();ensurePadFocus();
}
function tobinEntrance(t){
 const lift=arrivalEase(t,0,.36)*(1-arrivalEase(t,.9,1.5));
 const door=1.31*arrivalEase(t,.08,.78)*(1-arrivalEase(t,1.15,2.34));
 const route=[[3.98,0,-.04],[3.40,0,-.70],[1.0,0,-.70]];
 const first=dist(route[0],route[1]),length=first+dist(route[1],route[2]),along=length*arrivalEase(t,.59,3.56);
 const move=along<first?V.mix(route[0],route[1],along/first):V.mix(route[1],route[2],(along-first)/(length-first));
 const sit=arrivalEase(t,3.58,4.60),settle=arrivalEase(t,4.03,4.96);
 const pos=V.mix(V.mix(move,[.92,0,-.66],sit),[.73,0,-.49],settle);
 const yaw=-1.57-.69*(1-arrivalEase(t,1.11,1.64))+.43*arrivalEase(t,3.30,4.09);
 return {pos,yaw,sit,along,length,door,lift,ready:arrivalEase(t,4.28,5.1)};
}
function advanceTobinBench(dt){
 const s=p.mission.tobinBench;
 const prior=s.travel||0;
 s.entry=Math.min(5.1,s.entry+dt*(s.offered?2:1));
 s.age=(s.age||0)+dt;s.clock=(s.clock||0)+dt;
 s.slide=clamp((s.slide||0)+(s.offered?dt/1.5:0),0,1);
 s.travel=Math.min(s.target||0,prior+dt/1.72);
 s.approach=clamp((s.approach||0)+(s.inside?1:-1)*dt/.93,0,1);
 if(prior<.19&&s.travel>=.19)AudioDeck.cue('ratchet',0);
 if(prior<2&&s.travel>=2)recordObservation('consignment','greyhaven-tool-tin','Apprentice tool tin','Tobin’s equipment shop');
 if(prior<s.travel&&s.travel===s.target)save();
 if(s.inside&&prior!==s.travel)updateTobinTinReadout();
}
function tobinHorizon(cam,visit,clock,backDoor){
 // The rain yard has its own geometry. Never project harbour water
 // or a distant tug onto the other side of the workshop.
 cam.atmosphere=null;
 if(backDoor)return 'art/greyhaven-rain-sky.webp';
 const path=visit.plan.horizon,image=Art.image(path);
 if(image&&path==='art/horizon-industrial.webp'){
   if(visit.harbourSource!==image){
     visit.harbour=prepareAtmosphere(image,portAtmospheres.industrial,'Leeds/Leeds');
     visit.harbourSource=image;
   }
   cam.atmosphere=visit.harbour;
   visit.harbour.surfaceFlight=harborFlightPose(visit.plan,clock);
 }
 return path;
}
function drawTobinRoom(cam,clock,entry,backDoor,shadow,receiving=false){
 const r=renderer,v=tobinVisit,up=V.basis();
 cam.enclosedWorkroom=true;cam.wetYardTime=backDoor?clock:null;
 cam.surfacePan=v.plan.pan;cam.surfaceZoom=v.plan.zoom;
 cam.workLamps=[[0,1.947,-.89,1.00],backDoor?[-5.55,2.25,-.92,1.55]:[.49,1.96,.89,1.02],[-3.546,1.578,-.610,backDoor*.79]];
 const horizon=tobinHorizon(cam,v,clock,backDoor);
 r.spaceDust=null;r.fog=null;r.begin(cam,horizon,'#8a999f',prefs.quality,null,{pos:[-510,850,-1050],directional:true},1,null,clock);
 r.mesh(receiving?'Greyhaven east apron':'Greyhaven quay and travelling bridge',receiving?Landmarks.tobinEastQuay:Landmarks.tobinQuay,[0,0,0],1,up,27);
 if(cam.atmosphere?.surfaceFlight&&r.surfacePlateRect)drawSurfaceTraffic(r,{plan:v.plan,camera:cam,elapsed:clock});
 const floor=[1.2,-1.52,-21.4],pos=V.add(floor,[0,v.envelope.clearance,0]),model=ship().model;
 r.mesh('Greyhaven parked gear '+model,()=>Landmarks.parkedUndercarriage(parkedGearSockets(shipMesh(model)),v.envelope.clearance),floor,1,v.direction);
 drawShip(model,pos,pilotHullScale,v.direction,ship().livery||null,0,r);visitPlayerEquipment({pos,direction:v.direction},r);
 const fall=clock*3.25%3.6;
 for(const y of [-1.52,2.08,5.68])r.mesh('Greyhaven descending rain',Landmarks.tobinRain,[0,y-fall,0],1,up,27);
 r.mesh(receiving?'Tobin receiving room':'Tobin equipment counter',receiving?Landmarks.tobinReceivingRoom:Landmarks.tobinWorkshop,[0,0,0],1,up,27,'#ffffff',null,shadow);
 if(receiving)r.mesh('Service wall and instrument cabinet',Landmarks.tobinServiceWall,[0,0,0],1,up,30);
 else r.mesh('Greyhaven enamel jambs',Landmarks.tobinYardJambs,[0,0,0],1,up,27);
 r.mesh('Greyhaven public door',Landmarks.tobinDoor,[3.925,.013*(entry?.lift||0),.404],1,V.basis(entry?.door||0),27);
 r.mesh('Greyhaven service door',Landmarks.tobinDoor,[-3.965,0,receiving ? .573 : .395],1,V.basis(backDoor),27);
 if(!receiving)r.mesh('Greyhaven shop side passage',Landmarks.tobinPassage,[0,0,0],1,up,27);
 for(const y of [-1.52,2.08,5.68])r.mesh('Greyhaven descending rain',Landmarks.tobinRain,[-2,y-fall,0],1,V.basis(Math.PI/2),27);
}
// Two fitted views of the same tabletop. Lift the lens ahead of the lid,
// then open a space for the tray as the pilot takes its weight.
// A narrow penumbra at the bottom roll, diffuse shadows farther from
// the cloth. Both renderers sample the mat and tray in their own frames.
let tinLiningLight,tinMatLight;
function tobinClothMap(layer,x0,z0,w,h,density,planeY){
 const pixels=new Uint8Array(w*h).fill(255);
 return {layer,x0,z0,w,h,density,planeY,pixels,revision:1};
}
function shadeTinRect(map,x,z,width,depth,blur,opacity){
 const {x0,z0,density,w,h,pixels}=map;
 const u=(x-x0)*density,v=(z-z0)*density,b=blur*density,rx=width*density/2,rz=depth*density/2;
 for(let j=Math.max(0,Math.floor(v-rz-b));j<=Math.min(h-1,v+rz+b);j++){
  const dz=Math.max(0,Math.abs(j-v)-rz);
  for(let i=Math.max(0,Math.floor(u-rx-b));i<=Math.min(w-1,u+rx+b);i++){
   const dx=Math.max(0,Math.abs(i-u)-rx);
   const a=Math.max(0,1-(dx*dx+dz*dz)/(b*b));
   pixels[j*w+i]*=1-opacity*a*a;
  }
 }
}
function tinTrayShadows(){
 if(tinLiningLight)return tinLiningLight;
 const l=tinLiningLight=tobinClothMap('Parts tray',-.212,-.128,424,256,1000,.006);
 const shade=(...args)=>shadeTinRect(l,...args);
 for(const x of [-.190,-.086,.043,.19])shade(x,0,.003,.22,.025,.57);
 for(const z of [-.111,.111])shade(0,z,.36,.003,.028,.82);
 for(const z of [-.063,-.011,.042])shade(-.137,z+.004,.064,.013,.014,.62);
 for(let i=0;i<4;i++){
  const x=-.063+.024*i;
  shade(x,-.006,.010,.144,.010,.58);
  shade(x,.086,.014,.014,.009,.46);
 }
 for(const x of [.078,.123,.164])shade(x,-.043,.012,.077,.018,.66);
 shade(.116,.053,.008,.080,.021,.55);
 return l;
}
function tinBenchShadows(pose){
 const m=tinMatLight??=tobinClothMap('Apprentice counter',-.35,-.55,896,512,640,.877);
 const lift=pose.tray[1]-pose.at[1],stamp=[...pose.tray,pose.lid].map(v=>Math.round(v*640)).join('/');
 if(m.state===stamp)return m;
 m.state=stamp;m.pixels.fill(255);m.revision++;
 const shade=(...args)=>shadeTinRect(m,...args);
 shade(.2,-.059,.411,.245,.055,.59);
 shade(.2,-.070,.391,.228,.041,.42);
 shade(.19,-.016,.405,.23,.092,.31);
 shade(.2,-.183,.386,.07+.18*Math.sin(pose.lid),.076,.42);
 const [x,,z]=pose.tray;
 shade(x,z+.007+lift*.22,.376,.216,.034+lift*.52,.86/(1+11*lift));
 shade(x,z+.024+lift*.23,.391,.202,.06+lift*.29,.56/(1+10*lift));
 for(const [X,Z,R] of [[.675,-.346,.054],[.537,-.388,.048],[.579,-.317,.023]])
  shadeDeckFootprint(m,m.pixels,X,Z+.008,R*1.65,R*1.55,.98);
 shade(-.146,-.338,.018,.086,.036,.63);
 return m;
}
function tobinInspectionCamera(travel,w,h){
 const wide=arrivalEase(travel,.12,.75),shift=arrivalEase(travel,.96,1.65);
 const short=h<=580,ratio=w/h;
 const at=V.mix([.217,.988,-.058],[.22+.161*shift,1,-.129],wide);
 if(short)at[2]+=.015+.031*(1-wide);
 const eye=V.add(at,V.mix([.242,.90,1.185],[.128,1.83,1.015],wide));
 const lens=(.302+.060*wide-.007*shift)*Math.max(1,1.62/ratio);
 const cam=lookAt(eye,at,lens*(short?1.115:1));
 cam.closeupDetail=true;cam.enclosedWorkroom=true;
 return cam;
}
function drawTobinBench(pose,travel,clock){
 const r=renderer,cam=tobinInspectionCamera(travel,r.canvas?.clientWidth||globalThis.innerWidth||1440,r.canvas?.clientHeight||globalThis.innerHeight||810);
 cam.workLamps=[[.55,1.78,-.22,1.05],[-.46,1.52,-.42,.38],[.31,1.29,.58,.15]];
 cam.tinPose=pose;
 r.spaceDust=null;r.fog=null;
 r.begin(cam,null,'#251d19',prefs.quality,null,{pos:[-510,850,-1050],directional:true},1,null,clock);
 r.mesh('Tobin inspection table',()=>Landmarks.tobinTin('bench'),[0,0,0],1,V.basis(),27,'#ffffff',null,tinBenchShadows(pose));
}
function renderTobinWorkshop(dt){
 const v=tobinVisit,s=p.mission?.tobinBench;if(v?.mission!==p.mission||!s)return;
 advanceTobinBench(dt);
 const r=renderer,pose=tobinTinPose(r.presentingStory?1:s.slide,s.travel),up=V.basis();
 if(r.presentingStory&&!s.inside)return r.storyFrame('art/tobin-workshop.webp');
 const close=r.presentingStory?1:smoothStep(s.approach);
 const catchPose=tobinCatchPose(pose);
 const arrival=tobinEntrance(s.entry),wide=smoothStep(clamp((s.entry-.35)/3.9,0,1));
 const eye=V.mix(V.mix([1.64,1.45,1.68],[.035,1.28,1.44],wide),[.54,1.74,.60],close);
 const aim=V.mix(V.mix([3.32,1.30,-.19],[.02,1.17,-.32],wide),[.370,.936,-.061],close);
 const cam=lookAt(eye,aim,.99-.20*close);
 if(r.presentingStory)drawTobinBench(pose,s.travel,s.clock);
 else drawTobinRoom(cam,s.clock,arrival,0,tobinCounterShadows(pose));
 for(const [part,at,basis] of [
   ['box',pose.at,up],['nameplate',pose.at,up],['receipt',pose.at,up],['tray',pose.tray,up],
   ['lid',V.add(pose.at,[0,.144,-.133]),V.basis(0,pose.lid)],
   ['latch',catchPose.at,catchPose.axes]])
   r.mesh('Apprentice tin '+part,()=>Landmarks.tobinTin(part),at,1,basis,27,'#ffffff',null,part==='tray'&&r.presentingStory?tinTrayShadows():null);
 if(r.presentingStory)return r.finish(true);
 const jaw=recordedJaw(hearthSpeech[VoiceBank.key(v.spoken,v.speaker)],s.age);
 const handY=tobinCounterHeight+.026,handling=s.offered?smoothStep(s.slide):0;
 const tobinPos=[-.69,0,-.49],rookPos=arrival.pos,travel=s.travel;
 const handAt=(from,to,a,b)=>V.mix(from,to,smoothStep(clamp((travel-a)/(b-a),0,1)));
 const catchAt=catchPose.grasp;
 const handle=mountToWorld([.274,.026,.170],V.add(pose.at,[0,.144,-.133]),V.basis(0,pose.lid),1);
 const bail=V.add(pose.tray,[.117,.083,.049]);
 const rest=[.60,handY+.028,-.359],hover=V.add(bail,[.019,.088,-.045]);
 const raised=V.add(catchAt,[.025,.062,.012]);
 let grasp=handAt(catchAt,raised,.24,.305);grasp=handAt(grasp,handle,.305,.39);
 const lidRoll=pose.lid*(1-arrivalEase(travel,.85,1));
 const wristBasis=[[0,Math.sin(lidRoll),Math.cos(lidRoll)],[0,Math.cos(lidRoll),-Math.sin(lidRoll)],[-1,0,0]];
 const clearEnd=V.add(pose.at,[.292,.321,.045]);
 grasp=handAt(grasp,clearEnd,.85,1.01);grasp=handAt(grasp,bail,1.01,1.12);
 grasp=handAt(grasp,hover,1.85,1.92);grasp=handAt(grasp,rest,1.92,2);
 const casting=[
   {role:'tobin',pos:tobinPos,yaw:.91,phase:.43,seatLean:-.48,restHands:true,
    elbowAt:side=>[-.73+.085*side,1.055,-.28+.077*side],
    grips:side=>side<0?[-.76,handY,-.37]:V.mix(V.add(pose.at,[-.207,.096,-.038]),[-.49,handY,-.274],smoothStep(clamp((s.age-1.5)/.68,0,1))*(s.offered?1:0)),
    look:s.offered&&(s.inside||s.age<2.8)?pose.at:V.add(rookPos,[0,1.38,0]),jaw:v.speaker==='Tobin'?jaw:0},
   {role:'rook',pos:rookPos,yaw:arrival.yaw,along:arrival.along,distance:arrival.length,phase:.68,seated:arrival.sit,seatHeight:.72,gripWeight:arrival.ready,fixedToolRoll:true,seatLean:-.37-.12*handling*(1-pose.lower),restHands:arrival.sit>0,
    elbowAt:arrival.sit>0?side=>[.84+.13*side,1.19+(side>0?.24*arrivalEase(travel,.91,.96)*(1-arrivalEase(travel,1,1.1)):0),-.47+.044*side]:null,
    grips:side=>side>0?V.mix([.65,handY,-.323],grasp,handling):[.83,handY+.017,-.39],
    toolHands:side=>side>0&&handling>.01&&travel<1.99?wristBasis:null,
    look:s.offered?pose.at:arrival.sit>0?V.add(tobinPos,[0,1.53,0]):[.79,1.15,-.62],jaw:v.speaker==='Elias Rook'?jaw:0}
 ];
 for(const actor of casting)arrivalActor(actor,s.clock);
 r.finish(true);
}


function buildTobinPassage({mesh,box,tube,panel}){
 const m=mesh(),iron='#4e575a',rust='#887566',light='#cca16b';
 m.closedSolids=true;m.surfaceAtlas='art/greyhaven-counter-materials.webp';
 const rod=(a,b,r,c,n=10)=>tube(m,a,b,r,r,c,n);
 // The door opens onto a grated service way one storey above the ship pad.
 for(let j=0;j<14;j++){
   const z=1.18-j*1.16;panel(m,[-5.15,-.078,z],[2.51,.15,1.15],iron,1);
   for(let k=0;k<13;k++)box(m,[-5.11,-.002,z-.53+.085*k],[1.85,.008,.019],'#434c50');
   rod([-6.34,.008,z],[-6.34,.97,z],.025,iron);
   for(const y of [.53,.94])rod([-6.34,y,z],[-6.34,y,z-1.16],.018,rust);
 }
 // Shielded guide lights face the paving from the uprights of the handrail.
 for(const z of tobinRailLampZ){
  box(m,[-6.29,.63,z],[.12,.13,.086],iron);
  tube(m,[-6.228,.627,z],[-6.192,.610,z],.048,.041,rust,18);
  tube(m,[-6.193,.610,z],[-6.182,.605,z],.035,.030,'#ffd59a',18,.92);
  box(m,[-6.216,.676,z],[.089,.010,.114],iron);
 }
 for(const z of tobinWalkLampZ){
   tube(m,[-6.35,-1.51,z],[-6.35,2.17,z],.065,.046,iron,16);
   rod([-6.35,2.17,z],[-6.02,2.32,z],.032,iron);
   tube(m,[-6.02,2.18,z],[-6.02,2.32,z],.137,.056,rust,24);
   tube(m,[-6.02,2.168,z],[-6.02,2.18,z],.122,.135,light,24,.65);
 }
 for(const j of [0,1,4]){
   const x=-29.3-(j%2)*.8,z=-1.55-j*5.47;
   panel(m,[x,-.76,z],[2.22,1.55,3.74],rust,1);
   panel(m,[x,1.56,z],[2.20,3.15,3.72],iron,1);
   for(let k=0;k<10;k++)box(m,[x+1.124,1.58,z-1.68+k*.375],[.07,3.15,.038],rust);
   for(let k=0;k<3;k++)box(m,[x+1.17,2.67,z-1.07+k*1.09],[.034,.38,.84],'#a09b87',.34);
   for(const h of [.25,.38])rod([x+1.25,h,z-1.85],[x+1.25,h,z+1.85],.039,iron,12);
 }
 // A weather bridge carries the upper pipe mains across the loading cut.
 // Looking past Senet reveals the truss depth, expansion joints and downpipes.
 for(const side of [-1,1]){
   const z=-4.6+side*.42;
   for(const y of [2.78,3.39])rod([-12.2,y,z],[-6.47,y,z],.047,iron,12);
   for(let i=0;i<9;i++){
     const x=-12.2+i*.635;
     rod([x,2.78,z],[x+.635,3.39,z],.027,rust);
     rod([x,2.78,z],[x,3.39,z],.025,iron);
     box(m,[x,2.795,z],[.14,.14,.035],iron);
   }
 }
 for(const z of [-4.82,-4.40]){
   tube(m,[-12.25,3.02,z],[-6.47,3.02,z],.10,.10,iron,24);
   for(const x of [-11.6,-10.3,-9.0,-7.7,-6.58])tube(m,[x,3.02,z],[x+.07,3.02,z],.127,.127,rust,20);
 }
 for(const x of [-8.95,-6.48]){
   for(const z of [-5.02,-4.18])rod([x,-1.52,z],[x,2.78,z],.067,iron,16);
   for(const y of [-1.01,.06,1.13,2.20])rod([x,y,-5.02],[x,y+.55,-4.18],.031,iron);
 }
 return m;
}

function buildTobinPanelCart({mesh,box,tube}){
 const m=mesh(),steel='#85867c',iron='#4b514c',brass='#ac9365',wood='#735b43';
 const rod=(a,b,r,c,n=12)=>tube(m,a,b,r,r,c,n);
 for(const x of [-.285,.285])for(const z of [-.17,.17]){
   rod([x,.10,z],[x,.846,z],.014,steel);
   box(m,[x,.131,z],[.071,.017,.066],iron);
   for(const s of [-1,1])box(m,[x,.082,z+.026*s],[.059,.084,.009],steel);
   rod([x,.053,z-.035],[x,.053,z+.035],.012,brass);
 }
 for(const x of [-.284,.284])rod([x,.19,-.17],[x,.19,.17],.015,steel);
 for(const z of [-.17,.17]){
   rod([-.284,.19,z],[.284,.19,z],.015,steel);
   rod([-.315,.245,z],[-.36,1.018,z],.013,steel);
 }
 rod([-.36,1.018,-.17],[-.36,1.018,.17],.020,wood,18);
 for(let i=0;i<6;i++)box(m,[0,.217,-.153+i*.061],[.57,.028,.058],wood);
 box(m,[0,tobinCounterHeight-.023,0],[.748,.049,.46],wood);
 for(let i=0;i<14;i++){
   const x=-.343+i*.051;
   tube(m,[x,tobinCounterHeight+.001,-.203],[x,tobinCounterHeight+.001,.203],.005,.005,steel,12);
 }
 return m;
}

function buildTobinCastor({mesh,tube}){
 const m=mesh(),n=32;
 tube(m,[-.022,0,0],[.022,0,0],.053,.053,'#42443f',n);
 for(const side of [-1,1]){
   const x=side*.023;
   tube(m,[x,0,0],[x+side*.0015,0,0],.036,.033,'#797970',n);
   for(let j=0;j<5;j++){
     const a=j*2*Math.PI/5,c=Math.cos(a),s=Math.sin(a);
     tube(m,[x+side*.002,.012*c,.012*s],[x+side*.002,.029*c,.029*s],.0026,.0034,'#54594f',7);
   }
 }
 for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,b=a+.034;
   tube(m,[-.017,.053*Math.cos(a),.053*Math.sin(a)],[.017,.053*Math.cos(b),.053*Math.sin(b)],.0012,.0012,'#53574f',5);
 }
 return m;
}
function buildTobinLoanCoat({mesh,tube,quad}){
 const m=mesh();m.surfaceAtlas='art/arrival-workwear.webp';
 // Four folds lie on top of one another. Each is joined along its turned
 // outside hem. The cuffs are rolled tubes with a lining at both mouths.
 for(let k=0;k<4;k++){
   const length=.345-.024*k,width=.245-.009*k,offset=.009*k;
   const at=(u,v,under)=>[(u-.5)*length+.016*Math.sin(v*4+k)*u+offset,
     .009+k*.012+.007*Math.sin(Math.PI*v)+.005*Math.sin(u*7+v*3+k)-.009*under,(v-.5)*width+.003*Math.sin(u*11)];
   const first=m.p.length;
   for(let i=0;i<10;i++)for(let j=0;j<7;j++){
     const a=i/10,b=(i+1)/10,c=j/7,d=(j+1)/7;
     for(const side of [0,1])quad(m,at(a,c,side),at(b,c,side),at(b,d,side),at(a,d,side),'#665447',0,at((a+b)/2,(c+d)/2,.5));
     if(j===0||j===6){
       const v=j===0?c:d;quad(m,at(a,v,0),at(b,v,0),at(b,v,1),at(a,v,1),'#5e493b',0,at(a,.5,.5));
     }
     if(i===0||i===9){
       const u=i===0?a:b;quad(m,at(u,c,0),at(u,d,0),at(u,d,1),at(u,c,1),'#5e493b',0,at(.5,c,.5));
     }
   }
   mapSurfaceTriangles(m,first,m.p.length,(x,y,z)=>atlasQuarter(0,.41+.40*x,.61+.64*z));
 }
 for(const side of [-1,1]){
   const start=m.p.length;
   for(let j=0;j<24;j++){
     const point=(t,u,r)=>[side*(.101+.047*Math.cos(t)*r)+.024*(u-.5),.057+.032*Math.sin(t)*r,.093-.16*u+.013*Math.cos(t)];
     const a=j*Math.PI/12,b=(j+1)*Math.PI/12;
     const center=[side*.10,.057,.011];
     quad(m,point(a,0,1),point(b,0,1),point(b,1,.78),point(a,1,.78),'#665447',0,center);
     for(const [u,r] of [[0,1],[1,.78]])quad(m,point(a,u,r),point(b,u,r),point(b,u,r-.14),point(a,u,r-.14),'#806747',0,center);
     quad(m,point(a,0,.86),point(b,0,.86),point(b,1,.64),point(a,1,.64),'#4a423c',0,point((a+b)/2,.5,1.3));
   }
   mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>atlasQuarter(0,.37+.46*x,.65+.65*z));
   tube(m,[.103*side,.085,-.018],[.103*side,.088,-.018],.007,.007,'#9d8865',14);
 }
 return m;
}
function buildTobinDocket({mesh,box,quad}){
 const m=mesh();m.surfaceAtlas='art/tobin-panel-docket.webp';
 box(m,[0,.002,0],[.203,.004,.147],'#705742');
 const x=.097,z=.069,y=.005,start=m.p.length;
 quad(m,[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z],'#cfc3a9',0,[0,0,0]);
 mapSurfaceTriangles(m,start,m.p.length,(X,Y,Z)=>[.5-X/(2*x),.5+Z/(2*z)]);
 for(const X of [-.086,.086])box(m,[X,.006,-.060],[.012,.003,.012],'#8b846c');
 return m;
}

const rackDocketAt=[.508,tobinCounterHeight+.006,.105];
function tobinFieldCopy(v,dt){
 if(!broughtBlueCopy())return null;
 v.pageTurn=clamp((v.pageTurn??(v.numberUp?1:0))+(v.numberUp?1:-1)*dt/.72,0,1);
 const angle=Math.PI*smoothStep(v.pageTurn),s=Math.sin(angle),c=Math.cos(angle);
 // Lift just enough for the outside edge of the 4.4-unit sheet to clear the wood.
 const scale=.053,at=[.318,tobinCounterHeight+.0085+2.2*scale*s,.305];
 return {at,scale,angle,axes:[[-c,s,0],[0,0,-1],[-s,-c,0]]};
}
function senetSignature(t){
 // One continuous pencil stroke underneath the custody receipt.
 const points=[[-.042,.004],[-.033,-.006],[-.035,.003],[-.020,-.004],[-.021,.003],[-.006,-.008],[-.010,.001],
   [.001,-.004],[.005,.000],[.014,-.005],[.013,-.001],[.024,-.006],[.021,.000],[.037,-.003]];
 const v=clamp(t,0,1)*(points.length-1),k=Math.min(points.length-2,Math.floor(v));
 const q=V.mix(points[k],points[k+1],v-k);
 return V.add(rackDocketAt,[q[0],.00565,.033+q[1]]);
}
// The three listeners share the recording clock, including when a save
// restores part of the line. A glance leads a smaller shift in posture.
// Foot positions, grip targets and Senet's own performance stay unchanged.
function listenAtServiceDoor(human,time,coat){
 const beat=(start,attack,release,end)=>arrivalEase(time,start,attack)*(1-arrivalEase(time,release,end));
 function glance(at,start,back,amount){
   human.lookFrom=human.look;human.look=at;human.eyeLead=true;
   human.eyeTravel=amount*beat(start,start+.26,back,back+.30);
   human.lookTravel=amount*beat(start+.09,start+.56,back+.08,back+.60);
 }
 switch(human.role){
  case 'kade':{
   // The last worker got out. Check the folded coat, then watch Senet again.
   glance(coat,2.63,3.34,.69);
   const release=beat(2.74,3.42,3.74,4.56);
   human.seatLean+=.075*release;
   human.headTilt=-.07*release;
   human.chestTurn=.09*release;
   break;
  }
  case 'tobin':{
   // Look down at the work waiting for him on "nobody left the apron".
   glance([-.67,tobinCounterHeight,.06],3.86,5.26,.72);
   const brace=beat(4.07,4.87,5.58,6.52);
   human.seatLean-=.059*brace;
   human.chestTurn=.083*brace;
   human.headTilt=.062*brace;
   break;
  }
  case 'rook':{
   // Lean in as Senet turns. Acknowledge the detour before introducing her.
   const lean=beat(1.63,2.57,4.88,5.89);
   human.seatLean-=.085*lean;
   human.chestTurn=-.14*lean;
   human.headTilt=.074*beat(1.86,2.83,3.17,4.38);
   glance([-.83,tobinCounterHeight,.10],6.73,7.24,.69);
   break;
  }
 }
}
function renderTobinHome(dt){
 const m=p.mission,v=m.shopVisit,key=tobinHomeLines[m.quillLine||0],line=m.quillLine||0;
 const [actor,words]=quillTalk[key],clock=v.clock||0,r=renderer,up=V.basis(),paper=key==='shopRack';
 // The visitors use the side passage. Senet checks the yard before wheeling
 // the samples inside. The wheels stop beside the counter before the rack moves.
 const target=line>5?1:0;
 v.walk??=target;
 if(target){
  // A pilot can interrupt the glance while Senet still faces the yard.
  // Give that remaining turn up to one extra second before she pushes off.
  const reachDuration=.23*4.1+(v.doorLook?.shoulderCheck??0);
  const reachingTime=Math.min(dt,Math.max(0,1-v.walk/.23)*reachDuration);
  v.walk=clamp(v.walk+.23*reachingTime/reachDuration+(dt-reachingTime)/4.1,0,1);
 }
 v.rackSlide=clamp((v.rackSlide??(line>10?1:0))+(line>=10&&v.walk===1?dt/2.5:0),0,1);
 // Pause with the point just above the docket until the player signs.
 const delivered=p.senetPanels==='delivered',penLimit=delivered?3.9:line>=11?1:0;
 v.penTravel=Math.min(penLimit,(v.penTravel??(delivered?(line>12?3.9:1.36+(v.signature||0)*1.45):0))+(v.aisle===1?dt:0));
 v.signature=clamp((v.penTravel-1.36)/1.45,0,1);
 v.coat=clamp((v.coat??(line>17?1:0))+(line>=16?dt/2.14:0),0,1);
 // The close-up starts after the transfer, including on rapid Next.
 const walk=r.presentingStory?1:arrivalEase(v.walk,.23,1),slide=r.presentingStory?1:smoothStep(v.rackSlide);
 const door=r.presentingStory?0:1.36*(1-arrivalEase(v.walk,.20,.57));
 const cart=V.mix([-2.60,0,-.074],[-1.475,0,-.074],walk),bench=[-.066,tobinCounterHeight+.007,-.042];
 const rackFloor=V.mix(V.add(cart,[0,tobinCounterHeight+.007,0]),bench,slide),rackScale=.225;
 const rack=V.add(rackFloor,[0,1.14*rackScale,0]),heading=v.heading??-.16;
 const aperture=key==='shopClear'?1:0,atBench=paper||delivered&&v.penTravel<3.72?1:0;
 v.doorCamera=clamp((v.doorCamera??aperture)+(aperture?1:-1)*dt/.90,0,1);
 v.rackCamera=clamp((v.rackCamera??atBench)+(atBench?1:-1)*dt/.90,0,1);
 v.aisle=clamp((v.aisle??(line>7?1:0))+(line>=7&&v.walk===1?dt/3.9:0),0,1);
 if(r.presentingStory&&!paper){
  if(line>5)delete v.doorLook;
  const painting=line<5?'workshop':line===5?'back-door':
   line<tobinHomeLines.indexOf('shopCoat')?'introduction':'visitors';
  return r.storyFrame('art/tobin-'+painting+'.webp');
 }
 const d=smoothStep(v.doorCamera),close=r.presentingStory?1:smoothStep(v.rackCamera);
 const aspect=(r.canvas.clientWidth||1280)/(r.canvas.clientHeight||800);
 const tilt=clamp(v.tilt??.37,.12,.97),range=1.27/Math.min(1,Math.max(.45,aspect)/1.09)/(v.zoom||1);
 const rackAim=V.mix(rack,[.16,1.06,.014],slide);
 const narrow=smoothStep(clamp((1.1-aspect)/.65,0,1));
 // Keep the portrait lens inside the surveyed yard. Raising it or opening
 // the vertical field exposes the clamped top edge of the building atlas.
 const doorEye=V.mix(tobinYardSurvey.eye,[-2.94,1.53,1.08],narrow);
 const doorAim=V.mix([-3.80,1.295,-.064],[-3.546,1.31,.151],narrow);
 const eye=V.mix(V.mix([.06,1.45,1.97],doorEye,d),V.add(rackAim,[.12,Math.sin(tilt)*range,Math.cos(tilt)*range]),close);
 // In portrait the centre seat alone fills the frame. Follow the speaker
 // across the counter without cutting when the line changes.
 const speakerX=actor==='Tobin'?-.77:actor==='Elias Rook'?1.20:actor==='Mara Senet'? .55:-.11;
 v.counterFocus??=speakerX;
 v.counterFocus+=(speakerX-v.counterFocus)*(1-Math.exp(-dt*5));
 const aim=V.mix(V.mix([-.05+(v.counterFocus+.05)*narrow,1.23,-.42],doorAim,d),rackAim,close);
 const copy=tobinFieldCopy(v,dt),reading=copy&&paper&&v.reading;
 v.copyFocus=clamp((v.copyFocus??(reading?1:0))+(reading?1:-1)*dt/.76,0,1);
 const focus=smoothStep(v.copyFocus);
 if(copy&&focus){
   const distance=.31/Math.min(1,Math.max(.38,aspect)/1.12);
   const point=V.add(copy.at,[0,0,.03]);
   const above=V.add(point,[0,distance,.31*distance]);
   for(let i=0;i<3;i++){eye[i]+=(above[i]-eye[i])*focus;aim[i]+=(point[i]-aim[i])*focus}
 }
 const cam=lookAt(eye,aim,1.02-(.33+.06*narrow)*d*(1-close)-.14*close);
 cam.closeupDetail=true;
 const folded=V.mix([-.60,tobinCounterHeight+.008,.165],[.146,tobinCounterHeight+.008,-.215],smoothStep(v.coat));
 folded[1]+=.145*Math.sin(Math.PI*v.coat);
 drawTobinRoom(cam,clock,null,door,tobinReceivingShadows(rackFloor,heading,folded,copy),true);
 if(copy){
   const tally=p.docketCustody==='tally';
   r.mesh(tally?'blue-docket-tally':'blue-docket',()=>Landmarks.vossDocket(tally),copy.at,copy.scale,copy.axes,33);
 }
 r.mesh('Greyhaven surveyed wet quay',Landmarks.tobinReceivingQuay,[0,0,0],1,up,30);
 const rainfall=clock*3.15%5.4;
 for(const y of [-5.4,0,5.4])r.mesh('Service walk rainfall',Landmarks.tobinYardRain,[0,y-rainfall,0],1,up,30);
 r.mesh('Greyhaven quay metalwork',Landmarks.tobinQuayHardware,[0,0,0],1,up,30);
 r.glow([-3.544,1.578,-.604],'#ffcc82',.029);
 r.mesh('Greyhaven panel cart',Landmarks.tobinPanelCart,cart,1,up,27);
 const angle=(cart[0]+2.60)/.053,wheelAxes=[[0,0,1],[Math.sin(angle),Math.cos(angle),0],[-Math.cos(angle),Math.sin(angle),0]];
 // Axles run transversely to the direction of travel. The rubber rolls the
 // surveyed distance along the planks while the brackets stay on the cart.
 for(const x of [-.285,.285])for(const z of [-.17,.17])
   r.mesh('Greyhaven panel cart wheel',Landmarks.tobinCastor,V.add(cart,[x,.053,z]),1,wheelAxes,27);
 r.mesh('Nell’s excavation rack',Landmarks.senetPanels,rack,rackScale,V.basis(heading),27);
 r.mesh('Greyhaven transfer docket',Landmarks.tobinDocket,rackDocketAt,1,up,27);
 r.mesh('Rook’s folded field coat',Landmarks.tobinLoanCoat,folded,1,up,27);
 if(r.presentingStory)return r.finish(true);
 const reachCart=arrivalEase(v.walk,.02,.23);
 const field=V.mix([-3.620,0,.089],V.add(cart,[-.69,0,-.015]),reachCart);
 const aisle=smoothStep(v.aisle),path=[field,[-1.76,0,-.87],[-1.48,0,-1.24],[.46,0,-1.29],[.63,0,-.43]];
 const lengths=path.slice(1).map((q,i)=>dist(q,path[i])),length=lengths.reduce((a,b)=>a+b,0);
 let k=0,remaining=aisle*length;
 while(k<lengths.length-1&&remaining>lengths[k])remaining-=lengths[k++];
 const senet=V.mix(path[k],path[k+1],remaining/lengths[k]);
 const tangent=V.sub(path[k+1],path[k]);
 const travel=v.penTravel,signing=travel>0&&travel<3.9,atDesk=aisle>.93;
 const tip=senetSignature(v.signature),axis=V.unit([-.54,.81,-.18]),flat=V.unit([.98,.028,.19]);
 const pickup=arrivalEase(travel,0,1),lower=arrivalEase(travel,1,1.36),park=arrivalEase(travel,2.81,3.72);
 const horizontal=V.add(rackDocketAt,[-.040,.010,-.047]),atPaper=pickup*(1-park);
 const pencilAt=V.mix(horizontal,tip,atPaper);
 pencilAt[1]+=.042*atPaper*(1-lower)+.058*Math.sin(park*Math.PI)+.027*Math.sin(pickup*Math.PI);
 const pencilUp=V.unit(V.mix(flat,axis,atPaper)),pencilX=V.unit(V.cross(pencilUp,[0,0,1]));
 r.mesh('Lantern tally pencil',Landmarks.lanternPencil,pencilAt,1,[pencilX,pencilUp,V.cross(pencilX,pencilUp)],27);
 for(let i=0;i<13&&i/13<v.signature;i++){
   const a=senetSignature(i/13),b=senetSignature(Math.min((i+1)/13,v.signature)),span=V.sub(b,a);
   if(V.len(span)<.00001)continue;
   const y=V.unit(span),x=[0,1,0];r.mesh('Senet pencil stroke',Landmarks.tobinInk,a,[1,V.len(span),1],[x,y,V.cross(x,y)],27);
 }
 const voiceKey=VoiceBank.key(words,actor),take=hearthSpeech[voiceKey];
 const aligned=key==='shopClear'&&VoiceBank.clips[voiceKey]===senetDoorRecording;
 const speechTime=aligned?tobinDoorSpeechTime(v,voiceKey):v.age;
 const performance=aligned?senetDoorPerformance(speechTime,take):null;
 const jaw=performance?.jaw??recordedJaw(take,v.age),point=(pos,h)=>V.add(pos,[0,h,0]);
 const tobin=[-.83,0,-.45],kade=[-.13,0,-.50],rook=[1.14,0,-.64];
 const pencilGrip=V.add(pencilAt,V.mul(pencilUp,.044)),robe=point(folded,.039);
 const fellows={'Mara Senet':senet,'Elias Rook':rook,Kade:kade,Tobin:tobin},turn=point(fellows[actor]||senet,1.48);
 const shifting=v.rackSlide>0&&v.rackSlide<1;
 const rackEdge=side=>mountToWorld([side*1.31,-.74,.21],rack,V.basis(heading),rackScale);
 // Let the camera arrive before Senet turns from the yard to Rook.
 const yardLook=[-5.59,1.38,-2.87],rookLook=[-2.61,1.52,.65],returnLook=arrivalEase(v.age,1.08,2.43);
 const reaching=line>5&&v.walk<.23,handle=V.add(cart,[-.36,1.02,0]);
 const settle=arrivalEase(v.walk,0,.23);
 // Leave the comparison pose clear at the first pause. Senet gives a
 // small shake on “nobody”, checks the cart on “behind them”, then lets
 // the shoulder settle as she explains the detour. The recording clock
 // also drives the other three actors, including after a restored save.
 const beat=(a,b,c,e)=>arrivalEase(speechTime,a,b)*(1-arrivalEase(speechTime,c,e));
 const no=beat(3.13,3.36,3.39,3.68)-.67*beat(3.42,3.66,3.71,4.03);
 const checkCart=beat(4.41,4.98,5.31,5.96),aside=beat(6.14,6.76,7.1,8.13);
 if(key==='shopClear'){
  rookLook[1]+=.028*no-.128*checkCart-.077*beat(7.28,7.65,7.75,8.16);
  rookLook[2]+=.065*no+.146*checkCart-.045*aside;
 }
 const shoulderCheck=line<5?1:key==='shopClear'?1-returnLook+.135*checkCart-.065*aside:reaching?(v.doorLook?.shoulderCheck??0)*(1-settle):0;
 const headTilt=key==='shopClear'?-.19*d*returnLook+.040*no+.073*checkCart-.029*aside:reaching?(v.doorLook?.tilt??-.19)*(1-settle):0;
 // She is side-on in the doorway, with her near shoulder between the
 // breast fastening and the rear yoke. Her feet turn toward the cart on reach.
 const doorwayYaw=-1.39;
 const group=[
   {role:'rook',pos:rook,yaw:-.86,phase:.61,seatLean:-.12,
    elbowAt:side=>mountToWorld([side*.227,1.07,-.083],rook,V.basis(-.86),1),look:actor==='Elias Rook'?point(tobin,1.49):turn},
   {role:'tobin',pos:tobin,yaw:.55,phase:.24,seatLean:-.23,restHands:true,look:line===16?robe:actor==='Tobin'?point(kade,1.48):turn,
    grips:side=>shifting&&v.rackSlide<.72?V.add(rackEdge(v.rackSlide<.47?1:-1),[0,.012,.052*side]):line>=16&&v.coat<.82?V.add(robe,[-.111,.02,.052*side]):[-.74+side*.16,tobinCounterHeight+.026,-.21+.053*side]},
   {role:'kade',pos:kade,yaw:.13,phase:.73,seatLean:-.23,restHands:true,look:v.coat>0?robe:line>=10?rack:point(tobin,1.5),
    grips:side=>shifting&&v.rackSlide>.47?V.add(rackEdge(1),[0,.014,.047*side]):line>=16?V.add(robe,[.093+.063*side,.037,-.069]):[-.082+.14*side,tobinCounterHeight+.026,-.25]},
   {role:'senet',pos:senet,armFollow:1-settle,chestTurn:(.62-.66*shoulderCheck)*(1-arrivalEase(v.walk,.02,.23)),shoulderRise:(.028+.006*shoulderCheck)*(1-settle),headTilt,eyeLead:true,neckLimit:1.06,yaw:v.walk<1||v.aisle===0?doorwayYaw+(Math.PI/2-doorwayYaw)*arrivalEase(v.walk,0,.23):v.aisle<1?Math.atan2(tangent[0],tangent[2]):-.43,phase:.35,along:v.walk<1?.40*reachCart+1.125*walk:aisle*length,
    distance:v.walk<1?1.525:length,stance:v.walk<1?[.031,-.016]:null,
    seatLean:signing?-.48:-.17+.12*(1-settle),restHands:atDesk||v.walk>0&&v.walk<1,gripWeight:atDesk?arrivalEase(aisle,.93,1):arrivalEase(v.walk,.03,.23),
    toolHands:v.walk>0&&v.walk<1?()=>[[0,0,-1],[0,1,0],[1,0,0]]:null,fixedToolRoll:v.walk>0&&v.walk<1,
    writingHand:atDesk&&travel<3.9?1:null,grips:atDesk?side=>side>0?V.mix(pencilGrip,[.60,tobinCounterHeight+.039,-.117],arrivalEase(travel,3.72,3.9)):[.384,tobinCounterHeight+.027,.012]:
     v.walk<1?side=>V.add(cart,[-.36,1.02,-side*.127]):null,
    lookPose:reaching?v.doorLook?.aim:null,lookFrom:key==='shopClear'?yardLook:reaching?rookLook:null,
    lookTravel:reaching?settle:returnLook,eyeTravel:reaching?arrivalEase(v.walk,0,.19):arrivalEase(v.age,1.02,2.24),
    look:line<5?yardLook:key==='shopClear'?rookLook:signing?tip:v.walk<1?handle:actor==='Mara Senet'?rack:turn}
 ];
 for(const human of group){
  human.jaw=fellows[actor]===human.pos?jaw:0;
  if(key==='shopClear'){
   listenAtServiceDoor(human,speechTime,robe);
   if(human.role==='senet'){
    human.shoulderRise+=.005*no-.008*checkCart+.004*aside;
    human.wristTravel=.028*checkCart-.019*aside;
   }
  }
  if(human.role==='senet'&&performance)human.performance=performance;
  const aim=arrivalActor(human,clock);
  if(human.role==='senet'&&key==='shopClear')v.doorLook={aim,shoulderCheck,tilt:headTilt};
 }
 if(!reaching&&line>5)delete v.doorLook;
 r.finish(true);
}

// Drawer cases, conduit and enamel are mounted on the workshop side of the
// bulkhead. The service walk and apron remain accessible beyond the threshold.
function buildTobinYardJambs({mesh,tube,quad,cap}){
 const m=mesh(),height=2.275,paint='#99682f',steel='#534638';
 m.surfaceAtlas='art/greyhaven-jamb-enamel.webp';m.closedSolids=true;
 // Unfold around the section so paint chips keep their physical width as
 // they cross the corner. Each half-height course occupies half the page.
 const rim=[[-.095,-.039],[.095,-.039],[.099,-.035],[.099,.035],[.095,.039],
  [-.095,.039],[-.099,.035],[-.099,-.035]];
 const distances=[0];
 for(const [i,a] of rim.entries()){
  const b=rim[(i+1)%rim.length];distances.push(distances[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));
 }
 for(const [post,z] of [-.574,.452].entries()){
  const center=[-3.94,height/2,z],point=(v,y)=>[center[0]+v[0],y,z+v[1]];
  for(let i=0;i<rim.length;i++){
   const a=rim[i],b=rim[(i+1)%rim.length],du=b[0]-a[0],dv=b[1]-a[1],length=distances[i+1]-distances[i];
   for(let course=0;course<2;course++){
    const y0=height*course/2,y1=y0+height/2,start=m.p.length;
    quad(m,point(a,y0),point(b,y0),point(b,y1),point(a,y1),paint,0,center);
    mapSurfaceTriangles(m,start,m.p.length,(x,y,depth)=>{
     const along=((x-center[0]-a[0])*du+(depth-z-a[1])*dv)/length;
     const around=(distances[i]+along)/distances.at(-1);
     const strip=post?course:1-course,down=post?(y-y0)/(y1-y0):(y1-y)/(y1-y0);
     return [(strip*1024+3+1018*(post?1-around:around))/2048,(128+3+1914*down)/2048];
    });
   }
  }
  for(const y of [0,height])cap(m,rim.map(v=>point(v,y)),steel,0,center);
  // Countersunk machine screws fix the folded face to the concealed framing.
  for(const [index,y] of [.18,.63,1.02,1.43,1.76,2.13].entries()){
   const face=center[0]+.099;
   const radius=.0070,slot=.00068,angle=index*.71+post*1.56;
   const inner=[face-.001,y,z];
   tube(m,inner,[face+.00025,y,z],radius+.0004,radius,'#302b26',48);
   const start=m.p.length;
   // Two domed segments above the slot floor. A driver contacts the actual
   // vertical walls, visible below the rounded lip when viewed obliquely.
   for(const sign of [-1,1]){
    const lipInterior=[face,y-sign*.003*Math.sin(angle),z+sign*.003*Math.cos(angle)];
    let prior;
    for(const r of [slot,.0017,.0036,.0054,.0064,radius]){
     const edge=Math.asin(slot/r),crown=.00034+.0015*(1-(r/radius)**2);
     const row=Array.from({length:25},(_,k)=>{
      const a=angle+sign*(edge+(Math.PI-2*edge)*k/24);
      return [face+crown,y+r*Math.cos(a),z+r*Math.sin(a)];
     });
     if(prior){
      for(let k=1;k<row.length;k++)quad(m,prior[k-1],row[k-1],row[k],prior[k],steel,0,inner);
      for(const k of [0,24]){
       const a=prior[k],b=row[k];
       quad(m,a,b,[face+.00025,b[1],b[2]],[face+.00025,a[1],a[2]],steel,0,lipInterior);
      }
     }
     prior=row;
    }
   }
   mapSurfaceTriangles(m,start,m.p.length,(x,Y,Z)=>[(64+55*(Y-y)/radius)/2048,(64+55*(Z-z)/radius)/2048]);
  }
 }
 return m;
}
// The mounted rail lights and overhead shades have a reflected image
// on its rain-soaked surface. Both renderers sample this map in world metres.
const tobinWalkLampZ=[.65,-4.12,-8.89,-13.66];
const tobinRailLampZ=[3,6,9,12].map(i=>1.18-i*1.16);
const tobinWalkLights=[...tobinWalkLampZ.map(z=>[-6.02,2.168,z,.122]),...tobinRailLampZ.map(z=>[-6.182,.605,z,.035])];
const tobinWalkTop=.0225;
let tobinWalkLight;
function tobinWalkReflections(eye){
 if(!tobinWalkLight){
  const w=104,h=832;
  tobinWalkLight={w,h,x0:-6.06,z0:-14.75,density:52,planeY:tobinWalkTop,
   pixels:new Uint8Array(w*h).fill(255),revision:0,layer:'Greyhaven wet paving'};
 }
 reflectDeckLamps(tobinWalkLight,eye,tobinWalkLights,tobinWalkTop);
 return tobinWalkLight;
}
function buildTobinWalk({mesh,quad,cap}){
 const m=mesh(),stone='#505457',rng=seeded('Greyhaven quarried walkway');
 m.surfaceAtlas='art/greyhaven-wet-stone.webp';m.closedSolids=true;
 for(let i=0;i<22;i++)for(let j=0;j<3;j++){
  const x=-4.45-j*.61,z=.38-i*.68+(j%2)*.23,halfX=.3015,halfZ=.337;
  const chip=Array.from({length:4},()=>.004+.019*rng());
  const edge=[[-halfX+chip[0],-halfZ],[halfX-chip[1],-halfZ],[halfX,-halfZ+chip[1]],
   [halfX,halfZ-chip[2]],[halfX-chip[2],halfZ],[-halfX+chip[3],halfZ],[-halfX,halfZ-chip[3]],[-halfX,-halfZ+chip[0]]];
  const inside=[x,0,z],ring=(y,f)=>edge.map(([dx,dz])=>[x+dx*f,y,z+dz*f]);
  const low=ring(-.001,1),lip=ring(tobinWalkTop-.004,1),top=ring(tobinWalkTop,.984);
  const first=m.p.length;
  for(let k=0;k<8;k++){
   const n=(k+1)%8;
   quad(m,low[k],low[n],lip[n],lip[k],stone,0,inside);
   quad(m,lip[k],lip[n],top[n],top[k],stone,0,inside);
  }
  cap(m,low,stone,0,inside);cap(m,top,stone,0,inside);
  const tile=Math.floor(16*rng()),turn=Math.floor(4*rng());
  mapSurfaceTriangles(m,first,m.p.length,(X,Y,Z)=>{
   const u=.5+(X-x)/(2*halfX),v=.5+(Z-z)/(2*halfZ);
   const U=[u,v,1-u,1-v][turn],V=[v,1-u,1-v,u][turn];
   return [(tile%4+.004+.992*U)/4,(Math.floor(tile/4)+.004+.992*V)/4];
  });
 }
 return m;
}

// Survey coordinates are pixels on the 1050 x 591 working copy of the
// service-door painting. They are unprojected once at mesh construction.
// The set stays in world space when the camera trucks to the counter or
// changes aspect. The apron slopes away below the service walk.
const tobinYardSurvey=lookAt([-3.12,1.53,.81],[-3.80,1.295,-.064],.69);
function tobinYardPoint(x,y,depth){
 const cam=tobinYardSurvey,focal=591/(2*Math.tan(cam.fov/2));
 const ray=V.add(cam.basis[2],V.add(V.mul(cam.basis[0],(x-525)/focal),V.mul(cam.basis[1],(295.5-y)/focal)));
 return V.add(cam.eye,V.mul(ray,depth));
}
function tobinQuayDepth(y){return 1250/Math.max(14,y-235)}
function buildTobinReceivingQuay({mesh,tri,quad}){
 const m=mesh(),color='#78828a';
 m.surfaceAtlas='art/greyhaven-service-yard.webp';m.uv=[];
 // The surveyed front, roof and sides have their own depth. Narrow cells
 // preserve the registration of projected paint on steeply receding surfaces.
 function patch(corners,source,depth,cols=1,rows=1){
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const sample=(points,u,v)=>mix(mix(points[0],points[1],u),mix(points[3],points[2],u),v);
  function vertex(u,v){
   const [x,y]=sample(corners,u,v),[s,t]=sample(source||corners,u,v);
   return [tobinYardPoint(x,y,typeof depth==='function'?depth(u,v,x,y):depth),[s/1050,t/591]];
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=vertex(i/cols,j/rows),b=vertex((i+1)/cols,j/rows),c=vertex((i+1)/cols,(j+1)/rows),d=vertex(i/cols,(j+1)/rows);
   for(const face of [[a,b,c],[a,c,d]]){
    const start=m.p.length;tri(m,face[0][0],face[1][0],face[2][0],color);
    if(m.p.length>start)for(const v of face)m.uv.push(...v[1]);
   }
  }
 }
 const rect=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 // The visible edges of Senet and the doorposts bound the clean scenery.
 // Only unseen strips are extrapolated. The open aisle keeps its paving,
 // reflections and skyline continuously across the different depth surfaces.
 function cleanPixel(x,y){
  // Only the hidden extension beyond the frame is folded back. The atlas
  // itself supplies the uninterrupted facades underneath the actress.
  // Outside the survey, continue the vertical ribs and wet paving
  // from unoccupied courses. A clamped row stretches on a wide lens.
  const course=y<0?2+Math.abs((40-y)%80-40):y>588?588-Math.abs((y-548)%80-40):y;
  return [x>970?970-(x-970)%58:Math.max(0,x),course];
 }
 function tiledSurface(x0,y0,x1,y1,dx,dy,depth,sample){
  for(let top=y0;top<y1;top+=dy)for(let left=x0;left<x1;left+=dx){
   const face=rect(left,top,Math.min(x1,left+dx),Math.min(y1,top+dy));
   patch(face,face.map(([x,y])=>sample(x,y)),(u,v,x,y)=>depth(x,y));
  }
 }
 // The backdrop behind the parked ship includes the far parapet and wet
 // apron. Continue adjacent skyline and concrete only where the ship hides it.
 const farSample=(x,y)=>{
  if(x>795&&y>127&&y<270){
   const upper=198-.41*(x-797);
   const belly=204+23*clamp((x-797)/175,0,1);
   if(y>=upper-2&&y<belly)return cleanPixel(744+(x-795)%44,y);
  }
  return cleanPixel(x,y);
 };
 tiledSurface(245,-120,1210,625,13,8,(x,y)=>y<125?82:y<255?99:Math.min(99,tobinQuayDepth(y)*1.98),farSample);
 // The nearer facade, stacks of freight and the wet service walk occlude
 // one another. Keep the grazing reflection at the same height as its stone.
 // Fill behind cargo with an adjacent dry-wall or paved surface.
 const nearPixel=cleanPixel;
 const foot=x=>Math.max(264,456-(x-580)*1.58);
 for(let x=280;x<734;x+=8){
  const right=Math.min(734,x+8),y0=foot(x),y1=foot(right);
  for(let j=0;j<40;j++){
   const top=j/40,bottom=(j+1)/40;
   const face=[[x,-90+(y0+90)*top],[right,-90+(y1+90)*top],[right,-90+(y1+90)*bottom],[x,-90+(y0+90)*bottom]];
   patch(face,face.map(([a,b])=>nearPixel(a,b)),(u,v,px)=>3.5+23*clamp((px-400)/334,0,1)**2,1,2);
  }
 }
 // The right edge meets the raised rail's bases and the paving extends
 // behind the foreground cabinet. All unobstructed pavers keep their own UVs.
 for(let y=267;y<662;y+=5){
  const bottom=y+5,edge=h=>703+1.30*(h-254);
  for(let i=0;i<44;i++){
   const coord=(h,k)=>300+(edge(h)-300)*k/44;
   const face=[[coord(y,i),y],[coord(y,i+1),y],[coord(bottom,i+1),bottom],[coord(bottom,i),bottom]];
   patch(face,face.map(([x,h])=>nearPixel(x,h)),(u,v,x,h)=>tobinQuayDepth(h));
  }
 }
 // The red survey packet at the far berth. Project the visible paint onto
 // separate canopy, fuselage and belly sections with a rounded cross-section.
 const hull=[[797,195,201,204],[808,187,201,209],[824,181,200,213],[852,174,197,217],
  [887,163,193,220],[927,150,188,223],[948,138,184,224],[960,130,180,225],[972,126,178,225],[1040,117,166,228]];
 for(let i=1;i<hull.length;i++){
  const a=hull[i-1],b=hull[i];
  for(let k=1;k<=2;k++){
   const face=[[a[0],a[k]],[b[0],b[k]],[b[0],b[k+1]],[a[0],a[k+1]]];
   const uv=face.map(([x,y])=>[x<=972?x:972-(x-972),y]);
   patch(face,uv,(u,v,x)=>20.5-(x-797)*.019+(k===1?.7*(1-v)**2:.46*v*v),3,2);
  }
 }
 // Landing legs and oleos. Keep daylight between the pairs of braces.
 for(const [x,top,foot] of [[866,217,850],[884,220,857],[944,222,930],[960,220,947]]){
  const face=[[x-3,top],[x+3,top],[foot+2.5,265],[foot-3,265]];
  patch(face,null,(u,v)=>19.1+.4*v,1,4);
  patch(rect(foot-5,264,foot+8,269),null,19.4);
 }
 // Freight occupies the walk, not the wall. Each case has a crown, visible
 // front and short return; wet canvas folds remain attached to their load.
 function caseAt(top,bottom,depth){
  patch(top,null,(u,v)=>depth+.31*(1-v),4,3);
  patch(bottom,null,(u,v)=>depth+.10*Math.abs(2*u-1),5,5);
 }
 caseAt([[580,218],[634,211],[655,219],[583,227]],[[583,227],[655,219],[652,279],[582,277]],8);
 caseAt([[626,364],[686,352],[708,364],[643,375]],[[643,375],[708,364],[709,438],[640,449]],5.55);
 caseAt([[631,319],[672,314],[686,322],[644,330]],[[644,330],[686,322],[686,351],[640,356]],6.7);
 // Circular drum heads and beaded rims retain lobed silhouettes under
 // a side view. The back half is a second strip behind the crown.
 for(const [l,r,y,h,d] of [[585,618,282,72,6.1],[613,641,281,73,6.3],[581,630,360,82,5.45]]){
  const mid=(l+r)/2,point=(theta,H)=>[mid+(r-l)*.5*Math.sin(theta),y+H+2.6*Math.cos(theta)];
  for(let j=0;j<12;j++){
   const a=-Math.PI/2+j*Math.PI/12,b=a+Math.PI/12;
   const top=[point(a,0),point(b,0),point(b,3.6),point(a,3.6)];
   const face=[point(a,3.6),point(b,3.6),point(b,h),point(a,h)];
   const depth=(u)=>d-.17*Math.cos(a+(b-a)*u);
   patch(top,null,depth);patch(face,null,depth,1,4);
  }
 }
 return m;
}
// Fine drops travel across the reference camera at different angular speeds.
// Repeat a vertical course while keeping each storm band outside the door.
function buildTobinYardRain({mesh,tri}){
 const m=mesh(),random=seeded('Tobin rain over the receiving walk');
 for(let i=0;i<490;i++){
  const depth=3.5+17*random(),x=440+650*random();
  const world=tobinYardPoint(x,250,depth);
  const a=[world[0],5.4*random(),world[2]];
  const height=.038+.068*random(),tip=V.add(a,[-height*.14,height,height*.035]);
  const edge=V.add(a,V.mul(tobinYardSurvey.basis[0],.0012+.0015*random()));
  tri(m,a,edge,tip,i%5?'#8a959c':'#c0c6c5');
  tri(m,edge,a,tip,i%5?'#8a959c':'#c0c6c5');
 }
 return m;
}
function buildTobinQuayHardware({mesh,tube,quad}){
 const m=mesh(),steel='#626c73',rust='#4f4541',amber='#eeb77d';
 const point=tobinYardPoint,pipe=(a,b,r,color,n=10,e=0)=>tube(m,a,b,r,r,color,n,e);
 // Match the painted top/bottom edges of the tube in each cross-section.
 // The rail recedes to the illuminated mooring bollard at the end of the walk.
 m.surfaceAtlas='art/greyhaven-service-yard.webp';
 function rail(a,b,width,from,to){
  const start=m.p.length;pipe(point(...a,from),point(...b,to),width,steel,12);
  const eye=tobinYardSurvey.eye,[right,up,forward]=tobinYardSurvey.basis;
  const focal=591/(2*Math.tan(.69/2));
  mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>{
   const d=V.sub([x,y,z],eye),depth=V.dot(d,forward);
   return [clamp((525+focal*V.dot(d,right)/depth)/1050,.001,.924),
    clamp((295.5-focal*V.dot(d,up)/depth)/591,.001,.999)];
  });
 }
 const horizon=[690,252],posts=[735,752,772,797,835,879,934,993];
 const top=x=>horizon[1]+(x-horizon[0])*.264;
 const lower=x=>horizon[1]+(x-horizon[0])*.501;
 const floor=x=>horizon[1]+(x-horizon[0])*.831;
 const distance=x=>1020/(x-horizon[0]);
 for(let i=0;i<posts.length;i++){
  const x=posts[i],at=distance(x);
  rail([x,top(x)],[x,floor(x)],.019,at,at);
  if(i){
   const prev=posts[i-1];
   for(const [h,radius] of [[top,.016],[lower,.012]]){
    rail([prev,h(prev)],[x,h(x)],radius,distance(prev),at);
   }
  }
 }
 for(const [x,y,d] of [[676,110,6.5],[714,190,14.4],[720,260,32],[759,262,39],[826,260,34]]){
  const lamp=point(x,y,d),out=V.mul(tobinYardSurvey.basis[0],-.43),wall=V.add(lamp,V.add(out,[0,.22,0]));
  pipe(wall,V.add(lamp,[0,.22,0]),.014,rust);
  pipe(V.add(lamp,[0,.22,0]),lamp,.009,steel);
  tube(m,lamp,V.add(lamp,[0,.095,0]),.14,.045,rust,30);
  tube(m,V.add(lamp,[0,-.011,0]),lamp,.120,.138,'#ffe5b4',30,1.0);
 }
 return m;
}
