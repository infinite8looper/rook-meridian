// Dressed civilian legs. Circumferences use sections through the CC0 donor
// at the knee, calf and ankle. The hem hangs outside the laced boot shaft.
function buildCrewTrousers(part,side,swatch,{mesh,deckContour,quad,cap,tube}){
 const m=mesh(),fabric='#58605a',thread='#6b6354',leather='#53473c';
 function map(from,tile,bottom,top){
   mapSurfaceTriangles(m,from,m.p.length,(x,y,z,c)=>{
     const a=Math.atan2(side*x,z);
     // Keep the wrap on one side of the inseam for the triangle crossing it.
     const az=Math.abs(a)>Math.PI-.001?(c[0]*side<0?-Math.PI:Math.PI):a;
     return atlasQuarter(tile,.5+.46*az/Math.PI,.09+.82*clamp((top-y)/(top-bottom),0,1));
   });
 }
 if(part==='pelvis'){
   // Top of the seat and lower abdomen disappear into the shirt. The
   // crotch narrows between the thighs and follows the hip through sitting.
   deckContour(m,[0,0,0],[[-.128,.047,.064,-.004],[-.094,.105,.079,-.004],
     [-.060,.139,.090,-.004],[-.030,.153,.098,-.006],[.008,.153,.097,-.005],
     [.048,.149,.092],[.085,.143,.087]],fabric,42,true);
   map(0,swatch,-.128,.085);return m;
 }
 if(part!=='boot'){
   const thigh=part==='thigh';
   const rows=thigh?[[-.430,.043,.051,.009],[-.414,.054,.062,.009],[-.392,.058,.063,.007],
     [-.346,.061,.068,.003],[-.296,.065,.071,.005],[-.235,.071,.081,.005],
     [-.166,.077,.089,.006],[-.102,.077,.090,.005],[-.054,.074,.085,.002],
     [-.022,.062,.071,-.001],[.020,.046,.056,-.002],[.044,.023,.034,-.004]]:
     [[-.419,.043,.049,-.004],[-.409,.046,.051,-.005],[-.396,.046,.052,-.006],
     [-.373,.043,.048,-.006],[-.322,.040,.045,-.006],[-.262,.044,.049,-.009],
     [-.195,.049,.055,-.017],[-.135,.053,.064,-.021],[-.084,.054,.068,-.021],
     [-.036,.052,.063,-.008],[.005,.049,.051,.004],[.031,.036,.039,.006]];
   deckContour(m,[0,0,0],rows,fabric,32,true);
   map(0,swatch,rows[0][0],rows.at(-1)[0]);
   // The outseam curves over the thigh and calf, ending above the turned hem.
   for(let i=1;i<rows.length-1;i++){
     const at=row=>[side*(row[1]-.0005),row[0],(row[3]||0)-.012];
     tube(m,at(rows[i-1]),at(rows[i]),.0011,.0011,thread,6);
   }
   return m;
 }
 const rings=[],slices=42;
 // Width follows the toe box and ball before narrowing around the arch and
 // the heel. Welt, outsole, upper and quarter have distinct profiles.
 const profile=[[-.128,.059,.170,.052],[-.124,.061,.172,.054],[-.117,.061,.172,.054],
   [-.113,.060,.170,.053],[-.108,.058,.167,.052],[-.105,.058,.166,.051],
   [-.090,.057,.164,.051],[-.075,.055,.154,.050],[-.060,.052,.125,.049],
   [-.045,.047,.096,.047],[-.020,.043,.069,.046],[.006,.041,.054,.046],
   [.027,.041,.049,.045],[.030,.040,.048,.045]];
 function section([y,w,front,back],i){
   const a=i*2*Math.PI/slices,c=Math.cos(a),s=Math.sin(a),z=.5*(front-back)+.5*(front+back)*c;
   return [side*(.005*c+w*s*(.90+.13*c)),y,z];
 }
 for(const row of profile)rings.push(Array.from({length:slices},(_,i)=>section(row,i)));
 for(let j=1;j<rings.length;j++){
   const begin=m.p.length;
   for(let i=0;i<slices;i++){
     const k=(i+1)%slices;
     quad(m,rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i],j<=3?'#373635':j<=5?thread:leather,0,[0,-.074,.028]);
   }
   if(j>5)map(begin,3,-.109,.031);
 }
 cap(m,rings[0],leather,0,[0,-.080,.027]);cap(m,rings.at(-1),leather,0,[0,-.08,.024]);
 for(let j=0;j<4;j++){
   const y=-.064+.015*j,z=.126-.019*j,w=.019-.001*j;
   for(const s of [-1,1]){
     tube(m,[s*w,y,z],[s*w,y+.002,z+.002],.0035,.0034,'#938169',8);
     tube(m,[s*w,y+.002,z+.002],[-s*(w-.001),y+.014,z-.016],.0017,.0017,'#53453c',6);
   }
 }
 return m;
}

// A continuous pattern from both cuffs to the waistband. The two inner
// arcs meet at the saddle, then become a shared front and back centreline.
// All dimensions are relative to the planted hip in the neutral rig.
const standingPants=new Map();
function hearthTrousers(role){
 if(standingPants.has(role))return standingPants.get(role);
 const m={p:[],n:[],c:[],e:[],uv:[]},fit=hearthFittings[role];
 const stance=.094*arrivalBuilds[role].chest,scale=fit.legs;
 const ease=(lo,hi,x)=>smoothStep(clamp((x-lo)/(hi-lo),0,1));
 // Height, outer width from leg centre, depth and forward offset in mm.
 // Folds at the hem sit outside the ankle and the boot tongue.
 const sections=[
   [103,53,67,12],[106,55,68,12],[111,54,67,11],[119,56,68,10],
   [143,54,64,5],[170,51,60,0],[212,49,58,-3],[278,52,62,-6],
   [343,56,66,-7],[395,56,67,-5],[453,54,64,4],[483,55,65,12],
   [518,58,66,21],[548,60,67,24],[586,61,69,22],[648,68,76,17],
   [716,74,84,11],[775,79,90,5],[812,83,94,1],[841,84,98,-1],
   [895,80,103,-4],[949,72,100,-3],[982,65,96,-2],[999,64,95,-2]
 ];
 const slices=64;
 for(const side of [-1,1]){
   const rows=[];
   for(let j=1;j<sections.length;j++){
     const lo=sections[j-1],hi=sections[j],count=Math.ceil((hi[0]-lo[0])/6);
     for(let k=j===1?0:1;k<=count;k++){
       const [y,w,d,z0]=lo.map((v,i)=>(v+(hi[i]-v)*k/count)*.001);
       const girth=scale+.14*(1-ease(.42,.72,y));
       const saddle=ease(.763,.841,y),rise=ease(.841,.935,y);
       const outer=stance+w*girth,inside=(stance-w*girth)*(1-saddle);
       const arc=Math.PI*(1-rise*.5),width=(outer-inside)/(1-Math.cos(arc));
       rows.push(Array.from({length:slices+1},(_,i)=>{
         const a=(2*i/slices-1)*arc,c=Math.cos(a),s=rise===0&&(i===0||i===slices)?0:Math.sin(a);
         // Gravity makes long shallow ridges in the thigh. Compression
         // gathers the cloth behind the knee and above each boot.
         const knee=Math.exp(-(((y-.503)/.060)**2)),hem=Math.exp(-(((y-.149)/.054)**2));
         const tension=.0017*Math.sin(5*a+11*y+side)+.0012*Math.sin(9*a-15*y);
         const pleat=.0047*Math.cos(124*y+4*c+side)*(hem+knee*(.5-.43*s));
         const crease=.0014*Math.sin(75*y+5*c+side+3*s)*Math.exp(-(((y-.748)/.095)**2));
         const ripple=(tension+pleat+crease)*ease(.106,.124,y)*(1-ease(.772,.841,y));
         const stepOut=.012*(1-ease(.16,.72,y));
         const x=saddle===1&&(i===0||i===slices)?0:outer-width*(1-c)+ripple*c+stepOut;
         const z=z0+(d*girth+ripple)*s;
         return [side*x,y-.939,z];
       }));
     }
   }
   const grid=rows.map((row,j)=>row.map((p,i)=>{
     const across=V.sub(row[i===slices?slices:i+1],row[i?i-1:0]);
     const up=V.sub(rows[Math.min(j+1,rows.length-1)][i],rows[Math.max(0,j-1)][i]);
     let normal=V.unit(V.mul(V.cross(up,across),side));
     if(p[1]>=-.098-1e-7&&(i===0||i===slices)){
       // Opposite panels share the normal at the seat and centre front.
       normal=V.unit([0,normal[1],normal[2]]);
     }
     const [x,y]=p;
     const uv=atlasQuarter(1,.635+.45*x,.092-y*.37);
     return {p,normal,uv};
   }));
   function emit(v){
     m.p.push(...v.p);m.n.push(...v.normal);m.uv.push(...v.uv);
     m.c.push(.345,.376,.353);m.e.push(v.seam===2?-3:v.seam?-2:-1);
   }
   for(let j=1;j<grid.length;j++)for(let i=0;i<slices;i++){
     const a=grid[j-1][i],b=grid[j][i],c=grid[j][i+1],d=grid[j-1][i+1];
     const cell=(a,b,c,d)=>(side>0?[a,b,c,a,c,d]:[a,c,b,a,d,c]).forEach(emit);
     cell(a,b,c,d);
     // Set the curved rear patch pocket onto the same pattern.
     // The turned lip follows the seat instead of floating above it.
     const h=a.p[1]+.939;
     if(h>.81&&h<.954&&i>=6&&i<22){
       const patch=(v,col)=>{
         const x=(col-6)/16,y=(v.p[1]+.939-.81)/.144;
         const lip=ease(.83,.95,y),full=Math.sin(Math.PI*x)*Math.sin(Math.PI*y);
         const lift=.0016+.004*full+.003*lip;
         const ridge=col===6||col===22||y>.94||y<.02;
         return {...v,p:V.add(v.p,V.mul(v.normal,lift+(ridge?.001:0))),seam:ridge?2:1};
       };
       const A=patch(a,i),B=patch(b,i),C=patch(c,i+1),D=patch(d,i+1);
       cell(A,B,C,D);
       if(i===6)cell(a,b,B,A);
       if(i===21)cell(D,C,c,d);
       if(h<=.816)cell(a,A,D,d);
       if(b.p[1]+.939>=.954)cell(B,b,c,C);
     }
   }
 }
 standingPants.set(role,m);
 return m;
}
