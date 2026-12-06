// Senet's field shirt is open at the throat. Cloth, skin, collar points,
// harness and sleeve cuffs follow the same body joints as her moving hands.
function buildFieldShirt({mesh,quad,tube,cap,havenPlate}){
 const m=mesh(),cloth='#997347',hide='#504538',edge='#7b6044',metal='#97846b';
 const rows=[[.81,.179,.118],[.837,.187,.124],[.915,.174,.116],[.978,.158,.105],
   [1.025,.152,.109],[1.093,.162,.12],[1.172,.178,.127],[1.234,.192,.122],
   [1.284,.198,.107],[1.316,.186,.091],[1.336,.148,.080],[1.354,.075,.058]];
 function surface(a,y,offset=0){
   const hi=y>=rows.at(-1)[0]?rows.length-1:Math.max(1,rows.findIndex(r=>r[0]>=y)),lo=rows[hi-1],up=rows[hi];
   const t=clamp((y-lo[0])/(up[0]-lo[0]),0,1),w=lo[1]+t*(up[1]-lo[1]),d=lo[2]+t*(up[2]-lo[2]);
   const sn=Math.sin(a),cs=Math.cos(a),front=Math.max(0,cs);
   const folds=.0035*Math.sin(8*a+2.6*Math.sin(y*21))+.0024*Math.sin(14*a-10*y)+.0018*Math.sin(y*49+4*sn);
   const throat=front**9*.092*smoothStep(clamp((y-1.230)/.124,0,1));
   return [(w+offset+folds)*sn,y-throat,(d+offset+folds)*cs];
 }
 const around=72,n=37,rings=[];
 for(let j=0;j<=n;j++){
   const h=rows[0][0]+(rows.at(-1)[0]-rows[0][0])*j/n;
   rings.push(Array.from({length:around},(_,i)=>surface(i*2*Math.PI/around,h)));
 }
 // Average the four neighboring tangents at each vertex. Flat triangular
 // normals make the bias-cut cloth look like armor when seen from the side.
 const normals=rings.map((row,j)=>row.map((p,i)=>V.unit(V.cross(
    V.sub(row[(i+1)%around],row[(i+around-1)%around]),
    V.sub(rings[Math.min(n,j+1)][i],rings[Math.max(0,j-1)][i])))));
 const insert=(j,i)=>{
   const p=rings[j][i];m.p.push(...p);m.n.push(...normals[j][i]);m.e.push(0);m.c.push(.59,.43,.30);
   const a=i*2*Math.PI/around,front=Math.cos(a)>=0;
   const level=clamp((1.354-p[1])/.544,0,1),width=.103+.121*smoothStep(clamp(level/.27,0,1));
   (m.uv??=[]).push(...atlasQuarter(front?1:3,.50+(front?-1:1)*width*Math.sin(a),.22+.64*level));
 };
 for(let j=0;j<n;j++)for(let i=0;i<around;i++){
   const k=(i+1)%around;
   insert(j,i);insert(j,k);insert(j+1,k);insert(j,i);insert(j+1,k);insert(j+1,i);
 }
 cap(m,rings[0],edge,0,[0,.9,0]);
 // A shallow, continuous collarbone surface meets the neck above the open V.
 // Its upper rim stays underneath the anatomical neck when the head turns.
 const collar=rings[n],neck=collar.map((q,i)=>[.045*Math.sin(i*2*Math.PI/around),1.370,.043*Math.cos(i*2*Math.PI/around)-.009]);
 cap(m,neck,edge,0,[0,1.26,0]);
 const skin=m.p.length;
 for(let i=0;i<around;i++){
   const k=(i+1)%around;quad(m,collar[i],collar[k],neck[k],neck[i],'#ac8065',0,[0,1.19,0]);
 }
 mapSurfaceTriangles(m,skin,m.p.length,(x,y)=>atlasQuarter(0,.554+x*.78,.777+(1.37-y)*.42));
 for(const side of [-1,1]){
   // Roll a separate collar leaf over each shoulder. It tapers to a point
   // above the clavicle and has a visible stitched edge and underside.
   const contour=[];
   for(let j=0;j<=17;j++){
     const t=j/17,a=side*(.16+2.89*t),top=surface(a,1.354,.002);
     const dart=.057*Math.exp(-(((t-.17)/.14)**2));
     const bottom=surface(a,1.336-dart,.004);
     contour.push([top,V.add(V.mix(top,bottom,.55),[.003*Math.sin(a),.002,.004*Math.cos(a)]),bottom]);
   }
   const from=m.p.length;
   for(let j=1;j<contour.length;j++){
     for(let i=0;i<2;i++){
       const q=contour[j][i],inward=V.mul(V.unit([q[0],.07,q[2]]),-.002);
       havenPlate(m,[contour[j-1][i],q,contour[j][i+1],contour[j-1][i+1]],inward,cloth);
     }
     tube(m,contour[j-1][2],contour[j][2],.0013,.0013,edge,6);
   }
   mapSurfaceTriangles(m,from,m.p.length,(x,y,z)=>atlasQuarter(1,.53+x*.40,.29+(1.35-y)*.69));
   // The harness runs continuously from the belt over the shoulder and
   // crosses the back. The narrow rolled edges meet the buckle's two pins.
   const strips=[];
   for(let j=0;j<=34;j++){
     const t=j/34,h=.99+.352*Math.sin(t*Math.PI);
     const a=side*(t<=.50?.68+.89*smoothStep(t*2):1.57+1.96*smoothStep((t-.50)*2));
     const make=k=>surface(a+side*k*.107,h,.007);
     strips.push([make(-1),make(1)]);
   }
   for(let j=1;j<strips.length;j++){
     const a=strips[j-1],b=strips[j];
     const mid=V.mul(V.add(a[0],b[1]),.5),normal=V.unit([mid[0],0,mid[2]]);
     havenPlate(m,[a[0],a[1],b[1],b[0]],V.mul(normal,-.0025),hide);
     for(let k=0;k<2;k++)tube(m,a[k],b[k],.0017,.0017,edge,6);
   }
   const belt=surface(side*.84,1.20,.013);
   for(const dx of [-.017,.017])tube(m,V.add(belt,[dx,-.012,0]),V.add(belt,[dx,.012,0]),.0024,.0024,metal,8);
   for(const dy of [-.012,.012])tube(m,V.add(belt,[-.017,dy,0]),V.add(belt,[.017,dy,0]),.0024,.0024,metal,8);
 }
 for(let i=0;i<6;i++){
   const b=surface(0,.899+i*.065,.003);
   tube(m,b,V.add(b,[0,0,.003]),.0039,.0038,edge,12);
 }
 return m;
}

function buildFieldSleeve(part,side,{mesh,tube,deckContour,fitCrewGarment,restingCrewHand}){
 const m=mesh(),upper=part==='sleeve',cloth='#927047';
 const rows=upper?[[-.325,.023,.025],[-.314,.044,.045],[-.288,.057,.054],[-.246,.052,.053,-.004],
   [-.206,.058,.060],[-.157,.059,.063,.005],[-.095,.063,.067,.006],[-.040,.068,.066],
   [.015,.067,.061],[.049,.049,.044],[.069,.019,.026]]:
   [[-.246,.034,.031],[-.230,.038,.036],[-.207,.037,.035],[-.158,.043,.045],
    [-.102,.052,.054,-.004],[-.072,.054,.054,-.006],[-.035,.056,.051,-.003],[.005,.048,.045],[.028,.025,.029]];
 deckContour(m,[0,0,0],rows,cloth,36,true);
 if(!upper){
   deckContour(m,[0,0,0],[[-.247,.038,.036],[-.243,.040,.038],[-.215,.041,.039],[-.211,.038,.036]],cloth,32);
   tube(m,[side*.035,-.228,.008],[side*.040,-.228,.009],.003,.003,'#745942',12);
 }
 mapSurfaceTriangles(m,0,m.p.length,(x,y,z,c)=>{
   const level=upper?clamp((.069-y)/.394,0,1):clamp((.028-y)/.275,0,1);
   const v=upper?.185+.332*level:.517+.346*level,mid=.66+.282*v;
   const front=c[2]>=0;
   return atlasQuarter(front?1:3,mid+.039*(front?1:-1)*Math.sin(Math.atan2(side*x,Math.abs(z))),v);
 });
 fitCrewGarment(m,part,side);
 m.hand=mesh();
 if(!upper){
   const hand=restingCrewHand(side);
   for(let i=0;i<hand.p.length;i+=3){
     m.hand.p.push(hand.p[i],-.241-hand.p[i+2],hand.p[i+1]);
     m.hand.n.push(hand.n[i],-hand.n[i+2],hand.n[i+1]);
   }
   m.hand.c=hand.c;m.hand.e=hand.e;m.hand.uv=hand.uv;
 }
 return m;
}
