'use strict';

// Close hardware for the two columns. Coordinates are in Broadback hull
// units (ship-models.js, broadbackCab / broadbackCase / broadbackSill).
// Nothing is added to the flight mesh, its sockets or the contact tree.
function buildRegisterFittings({mesh,tube,box,tri,quad,join,shade,grow}){
 const m=mesh(),rng=grow(2807),sides=[-1,1];
 const tire='#161c22',iron='#31363d',navy='#28394c',steel='#626768',rim='#88867e',
  salt='#c7bc9f',rust='#70412a',amber='#fcab44',lamp='#ffd493',mustard='#bd8128';
 const block=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const bar=(a,b,r,c,n=6,e=0)=>tube(m,a,b,r,r,c,n,e);
 // A face-local coordinate frame keeps every glazing bar, seal and
 // reflection on the correct side of the raked bridge.
 function sheet(a,b,c,d,inside){
  const normal=V.unit(V.cross(V.sub(b,a),V.sub(d,a)));
  const outward=V.dot(normal,V.sub(a,inside))<0?V.mul(normal,-1):normal;
  const point=(u,v,lift=0)=>V.add(V.mix(V.mix(a,b,u),V.mix(d,c,u),v),V.mul(outward,lift));
  function patch(x,y,X,Y,h,color,e=0){
   quad(m,point(x,y,h),point(X,y,h),point(X,Y,h),point(x,Y,h),color,e,inside);
  }
  function scratch(x,y,w,h,k){
   tri(m,point(x,y,k),point(x+w,y-h*.27,k),point(x+w*.24,y+h,k),rng()<.54?rust:rim,0,inside);
  }
  return {point,patch,scratch};
 }
 const cabin=[0,.21,1.37];
 function glazing(a,b,c,d,side){
  const {patch,point}=sheet(a,b,c,d,cabin);
  // The upper and lower rails pick up the original .068/.10 rubber lip.
  for(const [v,w] of [[.045,.009],[.941,.006]]){
   bar(point(.01,v,.005),point(.99,v,.005),w,iron);
   bar(point(.095,v-.025,.009),point(.905,v-.025,.009),.0027,rim,5);
  }
  for(const u of [.054,.946]){
   bar(point(u,.036,.003),point(u,.976,.003),.006,iron);
   for(const v of [.115,.463,.865])bar(point(u,v,.008),point(u,v,.013),.0048,steel);
  }
  // The low consoles and caution lamps in the standard panes remain
  // visible. The shaded overhead, reflections and grab rail sit above.
  patch(.115,.12,.885,.186,.003,navy);
  patch(.124,.14,.876,.157,.004,iron);
  for(const x of [.18,.41,.64])patch(x,.157,x+.165,.172,.004,amber,.47);
  for(const [x,w] of [[.129,.03],[.794,.074]])patch(x,.235,x+w,.54,.004,'#573824',.11);
  patch(.14,.508,.861,.544,.004,'#a06029',.19);
  for(let j=0;j<3;j++){
   const u=.178+j*.224;
   patch(u,.447,u+.188,.511,.004,'#703e20',.22);
   patch(u+.022,.46,u+.127,.483,.005,j===1?'#ffdc9a':amber,.76);
   for(let k=0;k<3;k++){
    const n=u+.024+.046*k;
    patch(n,.757,n+.02,.776,.005,k===1?'#7cc6cb':amber,.68);
   }
  }
  if(!side){
   // Narrow central lookout mullion on each of the forward panes.
   bar(point(.637,.049,.004),point(.637,.955,.004),.005,tire);
   bar(point(.625,.055,.006),point(.625,.95,.006),.0019,steel,5);
  }
  bar(point(.08,.877,.004),point(.92,.877,.004),.004,steel);
 }
 const cases=['#b5a781','#5d7666','#4d6a85','#9f4533'];
 for(const s of sides){
  const top=[0,.48,1.46],corner=[s*.19,.475,1.46],sill=[0,.265,1.88],post=[s*.17,.26,1.87];
  const cheek=[s*.32,.26,1.54],rear=[s*.35,.26,1.07],lintel=[s*.221,.477,1.07],peak=[s*.29,.421,1.37];
  glazing(top,corner,post,sill,false);
  glazing(corner,peak,cheek,post,true);
  // Fasteners, plating breaks and scraped enamel on the bonnet. The
  // original livery is still the field colour under the inspection covers.
  const toe=[s*.15,.124,1.975],nose=[0,.13,1.982];
  const deck=sheet(sill,post,toe,nose,cabin);
  deck.patch(.025,.057,.974,.965,.0028,mustard);
  for(const x of [.046,.947]){
   deck.patch(x,.081,x+.011,.948,.0036,rust);
   for(const y of [.132,.79])deck.patch(x-.009,y,x+.035,y+.049,.004,iron);
  }
  for(const x of [.137,.71]){
   deck.patch(x,.05,x+.147,.15,.004,steel);
   deck.patch(x+.012,.063,x+.134,.125,.005,iron);
  }
  for(let i=0;i<32;i++)deck.scratch(.03+.89*rng(),.085+.8*rng(),.01+rng()*.051,.006+rng()*.029,.0042);
  const cornerPlate=sheet(post,cheek,[s*.315,.078,1.52],toe,cabin);
  cornerPlate.patch(.07,.115,.92,.512,.004,salt);
  cornerPlate.patch(.068,.518,.926,.552,.004,iron);
  for(let i=0;i<4;i++)cornerPlate.patch(.12+i*.223,.13,.147+i*.223,.165,.005,iron);
  const roof=sheet([0,.497,1.07],lintel,corner,top,cabin);
  roof.patch(.694,.04,.71,.973,.002,steel);
  for(let i=0;i<5;i++)roof.patch(.69,.062+.17*i,.72,.08+.17*i,.003,tire);
  const cheekPlate=sheet(lintel,peak,cheek,rear,cabin);
  for(const u of [.12,.61]){
   cheekPlate.patch(u,.05,u+.013,.958,.003,iron);
   for(const y of [.091,.838])cheekPlate.patch(u-.02,y,u+.027,y+.035,.004,steel);
  }
  block(s*.104,.503,1.18,.101,.061,.184,iron);
  block(s*.104,.517,1.275,.068,.019,.012,amber,.58);
  for(let j=0;j<3;j++)block(s*.105,.535,1.125+.048*j,.079,.005,.018,steel);
  // Corner lamp housings, rubber fender and tie eyes on the end plate.
  block(s*.154,.032,1.985,.059,.115,.035,iron);
  for(const y of [.009,.056]){
   block(s*.154,y,2.004,.042,.036,.012,tire);
   block(s*.154,y,2.011,.028,.024,.006,lamp,.9);
  }
  block(s*.083,-.073,1.985,.054,.034,.026,steel);
  block(s*.083,-.074,1.999,.029,.013,.006,tire);
  // The driver sits beside the first case, above the cross-feed tank.
  const shoulder=s*.45;
  block(shoulder,.235,1.274,.227,.036,.178,iron);
  block(shoulder,.25,1.279,.157,.039,.134,steel);
  block(shoulder,.256,1.351,.125,.026,.02,tire);
  for(const d of [-.03,.03])block(shoulder+d,.255,1.365,.041,.015,.01,lamp,.79);
  block(shoulder,.149,1.389,.19,.114,.022,tire);
  for(let k=0;k<4;k++)block(shoulder,.105+.026*k,1.404,.152,.01,.016,steel);
  bar([s*.536,.178,1.333],[s*.768,-.155,1.281],.023,steel);
  bar([s*.538,.176,1.335],[s*.621,.057,1.316],.035,iron);
  bar([s*.332,-.038,1.247],[s*.758,-.153,1.291],.013,rim);
  for(const z of [1.114,1.284,1.335])bar([s*.82,-.17,z-.011],[s*.82,-.17,z+.011],z<1.15?.096:.084,iron,10);
  bar([s*.82,-.17,1.349],[s*.82,-.17,1.364],.055,tire,10);
  bar([s*.82,-.17,1.364],[s*.82,-.17,1.371],.031,steel,8);

  // The two forward doors are the blank gunmetal caps of bay three.
  // Fit ribbed doors, locking rods and an identification lamp to each.
  const x=.73*s;
  for(const d of sides){
   const leaf=x+d*.109;
   block(leaf,.035,1.071,.208,.302,.016,d>0?'#873625':'#934634');
   for(let j=0;j<4;j++)block(leaf-.078+j*.052,.035,1.081,.016,.278,.008,'#713322');
   const lock=leaf+d*.078;
   bar([lock,-.124,1.102],[lock,.191,1.102],.009,rim);
   for(const y of [-.101,.014,.171]){
    block(lock,y,1.088,.042,.023,.031,iron);
    block(lock,y,1.112,.022,.012,.01,steel);
   }
   for(const y of [-.14,.211])block(leaf,y,1.075,.231,.023,.031,steel);
  }
  block(x,.038,1.086,.019,.322,.026,iron);
  block(x+.088*s,.121,1.091,.112,.042,.019,tire);
  for(let j=0;j<4;j++)block(x+s*(.052+.023*j),.121,1.103,.01,.022,.009,salt);
  block(x,-.112,1.093,.087,.029,.017,tire);
  block(x,-.112,1.104,.045,.014,.009,amber,.75);
  for(let i=0;i<4;i++){
   const z=-1.27+(i+.5)*.59,color=cases[i];
   // Two tension bands wrap over the beveled corners and engage the
   // side shoe. Keep the lid locks at ±.224 clear of both bands.
   for(const d of sides){
    const Z=z+d*.174;
    const wrap=(u,y)=>[[s*u,y,Z-.015],[s*u,y,Z+.015],[s*u,y-.009,Z+.015],[s*u,y-.009,Z-.015]];
    block(x,.255,Z,.461,.021,.031,iron);
    join(m,wrap(.957,.265),wrap(1.014,.21),steel);
    block(s*1.008,.033,Z,.019,.359,.031,iron);
    block(s*1.023,.012,Z,.017,.077,.046,rim);
    block(s*1.036,.021,Z,.012,.027,.03,tire);
    block(s*.969,-.184,Z,.091,.096,.051,steel);
    for(const u of [.56,.914]){
     block(s*u,.269,Z,.063,.018,.046,shade(steel,.81+.29*rng()));
     block(s*u,.28,Z,.024,.009,.024,tire);
    }
   }
   for(const k of [-1,1]){
    const lock=s*(.73+k*.144);
    for(const d of sides)block(lock,.265,z+.224*d,.039,.009,.02,rim);
   }
   for(const y of [-.104,.156])block(s*1.008,y,z,.009,.009,.306,shade(color,.6));
   for(const Z of [-.114,0,.11])block(s*1.008,.021,z+Z,.01,.176,.009,shade(color,.65));
   block(s*.985,-.227,z,.061,.095,.168,iron);
   block(s*1.017,-.222,z,.017,.046,.125,tire);
   block(s*1.029,-.222,z,.013,.022,.098,amber,.81);
   // Spine gutters and clamped return pipe above the inner hinge.
   bar([s*.406,.151,z-.295],[s*.406,.151,z+.295],.03,iron);
   for(const d of sides){
    bar([s*.406,.151,z+d*.221],[s*.406,.151,z+d*.259],.037,steel);
    block(s*.406,.117,z+d*.24,.073,.055,.047,iron);
   }
  }
  // Tapered rudder braces follow the actual asymmetric fin stations.
  bar([s*.572,.244,-1.35],[s*.83,.423,-1.281],.024,steel);
  bar([s*.61,.19,-1.69],[s*.842,.424,-1.546],.018,tire);
  block(s*.464,.344,-1.57,.174,.024,.21,iron);
  for(let k=0;k<4;k++)block(s*.464,.36,-1.645+.05*k,.135,.012,.021,rim);
 }
 block(0,.012,1.987,.228,.106,.018,iron);
 block(0,.012,1.998,.211,.084,.012,tire);
 for(let i=0;i<4;i++)block(0,-.017+i*.019,2.007,.184,.009,.009,steel);
 for(const x of [-.075,0,.075])block(x,.11,1.989,.038,.019,.025,mustard);
 // Guard at the central division and a receiver on the roof flange.
 bar([0,.48,1.465],[0,.267,1.886],.013,iron,8);
 bar([0,.518,1.115],[0,.613,1.115],.006,steel);
 bar([0,.607,1.115],[0,.626,1.115],.008,'#ff7838',6,.81);
 // Request the normal per-body depth pass where Canvas supports it.
 // A lit scene still follows the renderer's shared triangle sort.
 m.canvasDepth=m.canvasAssembly=true;
 return m;
}

function drawRegisterFittings(r,pos,basis,scale,time,berth){
 r.mesh('register hauler fittings',Landmarks.registerFittings,pos,scale,basis);
 const point=(x,y,z)=>mountToWorld([x,y,z],pos,basis,scale);
 const flash=(time+(berth?.phase||0))%2.4;
 if(flash<.09||flash>.18&&flash<.25)r.glow(point(0,.628,1.115),'#ff7135',scale*.146);
 if(r.cam&&V.dot(V.sub(r.cam.eye,pos),basis[2])<0)return;
 for(const s of [-1,1]){
  r.glow(point(.154*s,.033,2.016),'#ffcf7a',scale*.133);
  r.glow(point(.45*s,.257,1.372),'#ffb350',scale*.078);
 }
}
