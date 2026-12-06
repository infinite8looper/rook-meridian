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
