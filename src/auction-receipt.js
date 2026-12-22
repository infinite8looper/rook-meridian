'use strict';
// Crownwell lot 07. The receipt and the archivist's contact print lie
// inside the flight case. Neither document carries a route or a name.
let auctionSheet;
function auctionReceiptTexture(){
 if(auctionSheet)return auctionSheet;
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=2048;
 const g=sheet.getContext('2d'),rnd=seeded('Lot seven / night launch'),tau=2*Math.PI;
 // A power-of-two atlas keeps mip filtering enabled in WebGL 1 as the
 // camera moves across the printed grain. UV layout uses 3072 × 2048 units.
 g.scale(sheet.width/3072,1);
 function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function path(a,c,edge,width=1){
  g.beginPath();g.moveTo(...a[0]);
  for(let j=1;j<a.length;j++)g.lineTo(...a[j]);
  if(c){g.closePath();g.fillStyle=c;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}
 }
 function line(x,y,u,v,w,c){path([[x,y],[u,v]],null,c,w)}
 function circle(x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();
 }
 function gradient(y,h,stops){
  const color=g.createLinearGradient(0,y,0,y+h);
  for(const [t,c] of stops)color.addColorStop(t,c);
  return color;
 }
 // Folded bond paper. Grain, carbon and the stamp follow the warp.
 g.save();g.translate(16,16);g.scale(1.6,1.6);
 const brown='#302120',violet='#533653',rust='#a82f24';
 fill(-10,-10,1234,1106,gradient(-5,1093,[[0,'#bf956a'],[.114,'#e6c391'],[.34,'#f3d5a9'],[.68,'#e8c497'],[.99,'#ceab84']]));
 for(let i=0;i<18000;i++){
  const x=1224*rnd(),y=1090*rnd();
  line(x,y,x+rnd()*13,y+rnd()*3-1.5,.74+rnd(),i%3?'#79563219':'#ffe5b832');
 }
 // Punch-cut auction-room stencil. Build the bowls individually so that
 // heading width and counters stay the same on every machine.
 const stencil=(x,points)=>path(points.map(([u,v])=>[x+u,64+v]),brown);
 stencil(242,[[0,0],[31,0],[31,181],[99,181],[99,219],[0,219]]);
 stencil(356,[[0,29],[26,0],[109,0],[136,30],[136,187],[108,219],[25,219],[0,190]]);
 stencil(507,[[0,0],[135,0],[135,39],[84,39],[84,219],[51,219],[51,39],[0,39]]);
 stencil(709,[[0,29],[26,0],[109,0],[136,30],[136,187],[108,219],[25,219],[0,190]]);
 stencil(865,[[0,0],[117,0],[117,43],[53,219],[14,219],[83,41],[0,41]]);
 for(const x of [356,709])fill(x+34,104,68,138,'#eccb9e');
 fill(74,319,1052,5,violet);fill(74,337,1052,7,violet);
 g.font='bold 105px monospace';g.fillStyle=violet;g.textAlign='center';g.letterSpacing='4px';
 g.scale(1,1.23);g.fillText('INFIRMARY LAUNCH',600,442,1054);g.scale(1,1/1.23);
 for(let i=0;i<4;i++)fill(74,615+i*87,1052,2.3,'#5534519f');
 for(const x of [267,728])fill(x,615,2,263,'#5534518c');
 // Rubber stamp, including voids where the ink skipped over the fibres.
 g.save();g.translate(909,831);g.rotate(-.374);
 g.strokeStyle=rust;g.lineWidth=12;g.strokeRect(-206,-115,412,230);
 g.scale(1,1.34);g.font='900 141px Georgia,serif';g.fillStyle=rust;
 g.strokeStyle=rust;g.lineWidth=5;g.strokeText('SOLD',0,49,372);g.fillText('SOLD',0,49,372);
 for(let i=0;i<1390;i++)fill(rnd()*418-209,rnd()*179-89,rnd()*4,rnd()*2.1,'#efd1ab92');
 g.restore();
 for(let i=0;i<5700;i++)fill(rnd()*1212,rnd()*1080,rnd()*4,rnd()*2.8,'#ffeec252');
 for(let i=0;i<870;i++){
  const x=i%2?rnd()**3*57:1200-rnd()**3*57,y=rnd()*1080;
  circle(x,y,.5+rnd()**6*6,'#53240c31');
 }
 for(const [x,y,u,v] of [[485,1080,584,905],[948,1080,1016,987],[51,134,158,4],[782,1052,878,931]]){
  line(x,y,u,v,5,'#9c6a435e');line(x+3,y,u+3,v,3,'#fff2c7bc');
 }
 g.restore();

 // Emulsion on a separate clipped print. A monochrome side elevation
 // with two fins, gear skids, painted blue band and hospital marking.
 g.save();g.translate(1992,18);g.scale(1.85,1.85);
 const hull='#e2cead',ink='#332d2a',blue='#4b5660',trim='#897766',warm='#d2b894';
 fill(-10,-8,588,734,'#caaa80');
 fill(13,15,534,672,gradient(15,668,[[0,'#605149'],[.53,'#ae9880'],[.723,'#e3c5a0'],[.73,'#494038'],[1,'#ac977f']]));
 for(let i=0;i<500;i++){
  const x=rnd()*530+14,y=504+rnd()*176;
  line(x,y,Math.max(14,x-rnd()*132),y+1,rnd()*2.3,i%2?'#2f24212c':'#fff3d734');
 }
 // The contact print shows the same vent housings and swept empennage
 // as the launch in the next shot. It was photographed on its skids.
 g.save();g.translate(0,78);g.scale(1,.85);
 g.beginPath();g.ellipse(285,511,214,8,0,0,tau);g.fillStyle='#332924bf';g.fill();
 const skin=(p,c,w=2)=>path(p,c,ink,w);
 for(const x of [112,407]){
  line(x,456,x-14,509,11,ink);line(x,452,x+19,508,7,ink);
  line(x-29,510,x+29,510,9,ink);circle(x-9,477,9,'#5a4940');
 }
 skin([[337,254],[398,138],[426,138],[402,254]],warm);
 skin([[364,248],[430,135],[459,135],[443,270]],hull);
 skin([[429,240],[450,137],[459,135],[443,252]],ink);
 for(const k of [148,157])line(431,k,457,k,3,trim);
 line(384,239,434,157,1.8,trim);
 for(const y of [172,196,220])circle(435,y,2,trim);
 for(const y of [324,416]){
  skin([[420,y-47],[500,y-43],[519,y-16],[519,y+22],[502,y+47],[421,y+47]],ink);
  for(let k=0;k<5;k++)fill(469+k*7,y-34,4,71,k%2?trim:'#51473b');
  line(462,y-29,510,y-27,4,'#b09775');
 }
 skin([[68,402],[129,325],[438,319],[450,430],[413,476],[139,474]],ink);
 skin([[37,391],[86,332],[143,256],[211,238],[424,234],[465,258],[473,376],[447,432],[357,449],[154,446],[48,422]],hull);
 skin([[52,401],[129,380],[282,383],[321,303],[467,303],[467,383],[440,385],[438,433],[146,438]],blue);
 skin([[43,379],[65,368],[68,428],[51,423],[35,397]],ink);
 skin([[86,337],[140,262],[140,286],[88,352]],ink);
 line(92,331,136,271,3,'#f2dab4');
 skin([[144,323],[156,278],[166,270],[198,266],[200,310],[149,326]],trim);
 path([[148,321],[159,280],[167,274],[195,270],[197,307]],
  gradient(272,48,[[0,'#201a17'],[.68,'#33302e'],[1,'#72675d']]));
 line(158,298,170,280,2,'#8e8173');line(160,310,182,277,2,'#625b54');
 for(const x of [199,304,393]){
  skin([[x,247],[x+7,224],[x+44,224],[x+49,247]],trim);
  fill(x+9,227,32,17,ink);
  for(let j=0;j<5;j++)line(x+11+6*j,228,x+13+6*j,242,2,'#665d53');
  line(x+8,224,x+45,224,3,warm);
 }
 for(const x of [137,211,269,299,338,400,438]){
  line(x,265,x+10,427,1,'#362819ab');
  for(let j=0;j<7;j++)circle(x+3+j*1.4,277+21*j,1.6,ink);
 }
 for(const [x,y] of [[186,399],[235,403],[282,412]]){
  fill(x,y,28,21,ink);fill(x+3,y+3,22,15,trim);
 }
 skin([[221,299],[259,296],[261,353],[223,355]],trim);
 fill(225,303,32,46,ink);fill(228,308,24,36,'#302f2c');
 fill(351,395,24,13,warm);fill(418,394,21,13,warm);
 for(const x of [230,238,244])line(x,309,x+3,333,3,'#5b5347');
 fill(391,317,14,56,'#e6d7be');fill(376,337,44,15,'#e6d7be');
 line(197,247,422,240,4,'#fff1da');
 // Backlight on the upper hull, steeper falloff around the pressure
 // seam. Small exposure marks also cross the painted hospital band.
 path([[39,390],[133,385],[237,388],[465,365],[448,431],[357,449],[154,446],[48,422]],
  gradient(375,74,[[0,'#38281d03'],[.62,'#4e2b113f'],[1,'#312017a3']]));
 path([[133,280],[200,241],[418,235],[462,258],[461,276],[230,279]],
  gradient(235,44,[[0,'#ffebc199'],[1,'#ffeabb04']]));
 for(const x of [157,224,254,292,327,401,434]){
  line(x,290,x+2,307,1.4,'#69564f');
  for(let j=0;j<3;j++)circle(x+2+j*3,304,1.38,'#514436');
  line(x+8,417,x+13,437,2.6,'#50362599');
  line(x+12,419,x+18,437,1.5,'#fff8c649');
 }
 path([[42,391],[85,346],[254,304],[469,301],[466,389],[409,463],[160,458],[51,420]],
  gradient(302,149,[[0,'#7d60482e'],[.38,'#faeab615'],[.78,'#31191838'],[1,'#2e181599']]));
 line(212,275,454,271,1.5,trim);line(319,303,466,303,1,'#2e241b');
 line(277,389,440,381,1,ink);line(207,256,218,436,2,ink);
 for(const x of [179,218,261,302,348,412]){
  line(x,274,x+6,382,1,'#ffc78061');
  for(let j=0;j<4;j++){
   const y=282+j*42;
   circle(x+j*2,y,1.9,ink);circle(x+j*2-.6,y-.85,.9,warm);
  }
 }
 for(let i=0;i<4200;i++){
  const x=89+rnd()*375,y=Math.max(270,375-(x-80)*.86)+rnd()*150;
  if(y<432)fill(x,y,1.8+rnd()*2,1.9,i%3?'#23181547':'#fff4c859');
 }
 g.restore();
 for(let i=0;i<18500;i++)fill(13+rnd()*533,15+rnd()*672,rnd()*2.65,1.3,i%3?'#130e0e34':'#fff2c044');
 for(const [x,y,u,v] of [[26,99,109,14],[42,686,123,510],[362,685,543,603],[523,11,545,39]])
  line(x,y,u,v,2,'#f5debad1');
 g.restore();
 auctionSheet=sheet;return sheet;
}

// Local +Y up. The rear pin defines a single axis for the top, all its
// ribs and its padding. Half-extents include the feet, latches and hinge.
const auctionPin=[0,.085,.726];
function buildAuctionReceipt(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}){
 const m=mesh(),rnd=grow(143376),tau=2*Math.PI,sign=[-1,1];
 const orange='#b64315',rust='#78331b',copper='#df621e',coal='#221e1a',rubber='#171517',
  steel='#79716a',tin='#afa38c',brass='#b78341',gold='#efb558',cream='#f3d7a1',felt='#322d2c';
 const flat=(x,z,h)=>[x,h,z],lower=(x,z,h)=>[x,-h,z],front=(x,y,h)=>[x,y,-h];
 const block=(x,y,z,w,h,d,c)=>box(m,[x,y,z],[w,h,d],c);
 const rod=(a,b,r,c,n=8,e=0,R=r)=>tube(m,a,b,r,R,c,n,e);
 const disk=(p,x,v,h,r,b,c,n=12,e=0,R=r)=>rod(p(x,v,h),p(x,v,h+b),r,c,n,e,R);
 const corners=(p,x,v,h,w,d,k)=>[[-w/2+k,-d/2],[-w/2,-d/2+k],[-w/2,d/2-k],[-w/2+k,d/2],
  [w/2-k,d/2],[w/2,d/2-k],[w/2,-d/2+k],[w/2-k,-d/2]].map(([s,t])=>p(x+s,v+t,h));
 function slab(p,x,v,h,w,d,b,k,c,l=0){
  const a=corners(p,x,v,h,w,d,k),z=corners(p,x,v,h+b,w-2*l,d-2*l,k);
  const mid=p(x,v,h+b/2);
  join(m,a,z,c);cap(m,a,c,0,mid);cap(m,z,c,0,mid);
 }
 function border(p,x,v,h,w,d,k,b,c){
  const a=corners(p,x,v,h,w,d,k),z=corners(p,x,v,h,w-2*b,d-2*b,k*.68);
  for(let j=0;j<8;j++){
   const k=(j+1)%8;
   quad(m,a[j],a[k],z[k],z[j],c,0,p(x,v,h-.06));
  }
 }
 function bolt(p,x,v,h,r=.012){
  disk(p,x,v,h,r,.245*r,rubber);
  disk(p,x,v,h+.235*r,.76*r,.239*r,brass,9);
  const t=rnd()*tau,c=.518*r*Math.cos(t),s=.518*r*Math.sin(t);
  rod(p(x-c,v-s,h+.47*r),p(x+c,v+s,h+.47*r),.096*r,coal,5);
 }
 function rail(points,r,c,n=8){
  for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,c,n);
 }
 function stripe(p,h,a,b,t,u,w,c){
  quad(m,p(a-w,t,h),p(b-w,u,h),p(b+w,u,h),p(a+w,t,h),c,0,p(a,t,h-.03));
 }
 function base(){
  slab(flat,0,0,-.281,2.046,1.414,.353,.066,orange);
  slab(flat,0,0,.071,2.059,1.426,.012,.066,rust);
  slab(flat,0,0,.082,2.052,1.42,.009,.062,rubber);
  disk(front,0,.05,.707,.025,.014,rubber,12);
  disk(front,0,.05,.72,.017,.009,gold,12,.95);
  // Yellowed stripe crosses the floor, wall and rolled rim.
  stripe(front,.708,-.046,.112,-.281,.07,.094,cream);
  stripe(lower,.282,-.046,-.45,-.701,.695,.094,cream);
  for(const s of sign){
   const x=s*.539;
   for(const k of sign){
    const foot=s*.949,z=k*.631;
    slab(flat,foot,z,-.30,.146,.133,.024,.023,rubber);
    for(let j=0;j<3;j++)block(foot+s*(.034+j*.017),-.144,z,.013,.213,.169,steel);
    // Wrap each corner with a radiused strike plate.
    const points=[[.875,.719],[.957,.719],[1.038,.648],[1.038,.553]];
    const at=(i,h,r=0)=>[s*(points[i][0]+(i>1?r:0)),h,k*(points[i][1]+(i<=1?r:0))];
    for(let j=1;j<points.length;j++){
     const a=[at(j-1,-.262,-.016),at(j-1,-.254,.004),at(j-1,.085,.004),at(j-1,.085,-.017)];
     const b=[at(j,-.262,-.016),at(j,-.254,.004),at(j,.085,.004),at(j,.085,-.017)];
     join(m,a,b,steel);if(j===1)cap(m,a,steel,0,b[0]);if(j===3)cap(m,b,steel,0,a[0]);
     rod(at(j-1,.083,.004),at(j,.083,.004),.008,tin);
    }
    disk(flat,s*.944,k*.671,.06,.022,.033,steel);
    bolt(flat,s*.944,k*.671,.091,.016);
   }
   for(let i=0;i<9;i++){
    const z=(i-4)*.113;
    block(1.029*s,-.109,z,.032,.281,.048,rust);
    block(1.043*s,-.109,z,.013,.264,.027,copper);
   }
   for(const k of [-.188,.188])bolt(front,x+k,-.112,.709,.027);
   slab(front,x,-.089,.701,.292,.305,.026,.023,coal);
   slab(front,x,-.089,.726,.267,.282,.016,.025,steel);
   slab(front,x,-.089,.74,.223,.236,.009,.021,coal);
   slab(front,x,-.088,.748,.112,.123,.026,.012,steel);
   rail([[x-.088,-.062,-.755],[x-.088,-.16,-.755],[x-.066,-.182,-.755],
     [x+.066,-.182,-.755],[x+.088,-.16,-.755],[x+.088,-.062,-.755]],.014,tin,8);
   for(const k of sign)bolt(front,x+.11*k,-.192,.742,.011);
   slab(flat,x,.645,.09,.257,.101,.024,.012,steel);
   for(const k of sign){
    const u=x+k*.094;
    bolt(flat,u,.628,.114,.012);
    rod([u-.033,.085,.726],[u+.033,.085,.726],.047,steel,14);
   }
   rod([x-.14,.085,.726],[x+.14,.085,.726],.023,brass,12);
  }
 }
 function lid(){
  slab(flat,0,0,.091,2.047,1.423,.173,.057,orange,.009);
  slab(flat,0,0,.092,2.058,1.434,.031,.071,steel);
  const slope=.428,width=.094,band=z=>.112+(z+.708)*slope;
  stripe(flat,.265,band(-.701),band(.701),-.701,.701,width,cream);
  stripe(front,.708,.111,.115,.123,.264,.094,cream);
  for(let i=-11;i<=11;i++){
   const x=i*.081;
   const frontZ=-.665,tailZ=.665;
   // Cut every side of the rib on the same two paint planes as the lid.
   const rows=[-Infinity,-width,width,Infinity].map(offset=>
    [[-.018,0],[-.014,.033],[.014,.033],[.018,0]].map(([u,h])=>
     [x+u,.261+h,Math.min(tailZ,Math.max(frontZ,(x+u+offset-band(0))/slope))]));
   for(let j=0;j<3;j++){
    const A=rows[j],B=rows[j+1],c=j===1?cream:copper;
    if(A.every((a,k)=>a[2]===B[k][2]))continue;
    join(m,A,B,c);
    if(A.every(a=>a[2]===frontZ))cap(m,A,c,0,B[0]);
    if(B.every(b=>b[2]===tailZ))cap(m,B,c,0,A[0]);
   }
  }
  for(const s of sign){
   const x=s*.539;
   rod([x-.058,.085,.726],[x+.058,.085,.726],.049,brass,16);
   slab(flat,x,.639,.096,.114,.159,.171,.018,steel);
   slab(front,x,.191,.704,.246,.135,.041,.013,tin);
   slab(front,x,.189,.744,.133,.098,.017,.007,steel);
   for(const v of sign){
    bolt(front,x+v*.091,.184,.745,.012);
    slab(flat,s*.953,v*.613,.123,.169,.181,.156,.055,steel,.01);
    bolt(flat,s*.952,v*.613,.28,.017);
   }
  }
 }
 if(part==='case'){
  // On oblique views the front face otherwise sorts on top of one
  // latch in Canvas, even though both physically clear the shell.
  m.canvasDepth=true;
  base();lid();
  // Closed bail straps bridge the joint. The desk model unhooks these.
  for(const x of [-.539,.539])slab(front,x,.065,.746,.097,.276,.026,.011,tin);
 }else if(part==='base'){
  base();
  // Lacquer stripe continues onto the exposed front lip.
  stripe(flat,.093,.112,.151,-.709,-.632,.094,cream);
  border(flat,0,0,.093,2.015,1.39,.058,.025,copper);
  slab(flat,0,0,.09,1.927,1.311,.024,.069,felt);
  border(flat,0,0,.115,1.91,1.299,.057,.034,coal);
  border(flat,.632,0,.115,.567,.992,.036,.022,rubber);
  for(const s of sign){
   rod([-.9,.109,s*.626],[.9,.109,s*.626],.011,coal,8);
   rod([.921*s,.109,-.59],[.921*s,.109,.59],.011,coal,8);
  }
 }else if(part==='lid'){
  lid();
  // Ribbed padding. The bottom edges are trapped under the collar.
  slab(lower,0,0,-.094,1.949,1.339,.021,.053,coal);
  for(let j=0;j<13;j++)
   rod([-.903,.074,(j-6)*.094],[.903,.074,(j-6)*.094],.049,j%3?felt:'#373132',12);
  border(lower,0,0,-.069,1.94,1.35,.067,.047,steel);
  for(const s of sign)rod([s*.922,.065,-.609],[s*.922,.065,.609],.022,coal,8);
 }else if(part==='slip'||part==='photo'){
  m.surfaceAtlas='paper/auction-receipt';m.uv=[];
  const picture=part==='photo';
  function position(u,v){
   if(picture){
    const a=(u-.5)*.488,b=(v-.5)*.697;
    const lift=.013*(1-u)**7+.004*v**8+.003*Math.sin(v*4.5);
    return [.631+.993*a-.115*b,.118+lift,.046+.993*b+.115*a];
   }
   const tear=(y,k)=>.003*Math.sin(168*y+k)+.004*Math.cos(259*y+2*k)+.0024*Math.cos(y*442+k);
   const wrinkle=.009*Math.exp(-51*Math.abs(u-.43-.411*v))+.007*Math.exp(-55*Math.abs(u-.783-.66*v));
   return [-.883+u*1.201+(u===0||u===1?tear(v,u):0),.122+wrinkle+.004*Math.sin(u*17+v*8)**2+.011*(1-v)**8,
    -.588+v*1.136+(v===0||v===1?tear(u,v):0)];
  }
  function cell(a,b,c,d){
   const pts=[a,b,c,d];
   quad(m,...pts.map(([u,v])=>position(u,v)),cream);
   for(const j of [0,1,2,0,2,3]){
    const [u,v]=pts[j];
    m.uv.push((picture?1992+u*1036:16+u*1920)/3072,(picture?18+(1-v)*1295:16+(1-v)*1728)/2048);
   }
  }
  const columns=38,rows=48;
  const step=(i,j)=>[picture?i/columns:.034+.932*i/columns,j/rows];
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)
   cell(step(i,j),step(i,j+1),step(i+1,j+1),step(i+1,j));
  if(!picture){
   // True holes in the two tractor-feed margins. The dark felt below
   // remains visible through them, independent of paper and camera roll.
   for(const u of [.017,.983])for(let i=0;i<12;i++){
    const v=(i+.5)/12;
    const point=(j,outer)=>{
     const a=-Math.PI*.75-j*tau/16,x=Math.cos(a),y=Math.sin(a);
     const k=Math.max(Math.abs(x),Math.abs(y));
     return outer?[Math.round((u+x*.017/k)*1e8)/1e8,v+y/(24*k)]:[u+x*.0071,v+y*.0075];
    };
    for(let j=0;j<16;j++)cell(point(j,true),point(j+1,true),point(j+1,false),point(j,false));
   }
  }
 }else if(part==='fixtures'){
  for(const x of [-.754,.203]){
   slab(flat,x,.598,.089,.079,.073,.04,.006,steel);
   slab(flat,x,.562,.126,.089,.217,.022,.009,steel,.004);
   slab(flat,x,.559,.147,.081,.201,.009,.008,tin);
   bolt(flat,x,.505,.156,.018);
  }
  slab(flat,-.628,-.478,.128,.309,.104,.021,.013,brass);
  border(flat,-.628,-.478,.15,.292,.093,.012,.006,gold);
  for(const s of sign)for(const k of sign)bolt(flat,-.628+s*.126,-.478+k*.025,.15,.009);
  // A single length of spring wire passes under the print at the top
  // and returns across it on the outside.
  const wire=(x,z,h)=>[.645+.967*x+.255*z,.1173+.32*(h-.126),.38+.967*z-.255*x];
  const a=[wire(-.018,.06,.126),wire(-.018,-.054,.126),wire(-.013,-.089,.128),
   wire(.001,-.095,.128),wire(.016,-.086,.128),wire(.018,.065,.126),wire(.018,.08,.145),
   wire(.014,.073,.16),wire(.012,-.104,.159)];
  for(let j=1;j<=11;j++){
   const t=j*Math.PI/11;
   a.push(wire(-.007+.019*Math.cos(t),-.104-.022*Math.sin(t),.159));
  }
  a.push(wire(-.026,.041,.161),wire(-.019,.053,.164),wire(-.012,.052,.164),wire(-.007,.046,.161),wire(-.007,-.069,.159));
  rail(a,.0031,'#b8ac94',8);
 }else if(part==='bench'){
  block(0,-.501,.16,9,.352,6.3,'#142027');
  for(let j=-14;j<16;j++){
   const y=j*.209;
   slab(flat,0,y,-.326,8.93,.199,.006,.003,j%2?'#29474d':'#30464a');
   rod([-4.4,-.322,y-.097],[4.4,-.322,y-.097],.0028,steel,5);
   for(let k=0;k<49;k++){
    const x=5.5*rnd()-2.75,z=y-.09+.184*rnd();
    tri(m,[x,-.319,z],[x+rnd()*.023,-.319,z+.004],[x+rnd()*.05,-.319,z-.003],rnd()<.52?rust:steel);
   }
  }
  // Low rubber runners seat the metal case in the grooves.
  slab(flat,.024,-.008,-.32,2.154,1.612,.003,.071,rubber);
  for(const s of sign)block(0,-.309,s*.631,2.058,.018,.142,coal);
  block(0,.817,2.815,8,2.523,.187,'#1b1d20');
  for(let i=0;i<4;i++)rod([-3.88,-.056+i*.139,2.591],[3.88,-.056+i*.139,2.591],.062,i%2?steel:coal);
 }else if(part==='lamp'){
  disk(flat,-1.614,.511,-.32,.181,.096,coal,20);
  disk(flat,-1.614,.511,-.225,.134,.072,brass,20);
  const base=[-1.614,-.175,.511],pivot=[-1.529,.413,.58],neck=[-1.149,.642,.316];
  for(const s of sign){
   const elbow=[pivot[0]+.035*s,pivot[1],pivot[2]];
   rod(base,elbow,.024,brass);rod(elbow,neck,.021,steel);
  }
  rod([-1.529,.413,.492],[-1.529,.413,.649],.087,brass,18);
  rod([-1.529,.413,.475],[-1.529,.413,.501],.047,steel,6);
  const light=l=>[neck[0]+.544*l,neck[1]-.69*l,neck[2]-.474*l];
  for(const [a,b,r,R,c,e] of [[-.067,.042,.063,.075,steel],[.041,.077,.094,.16,brass],
   [.076,.123,.161,.21,copper],[.122,.181,.21,.233,brass],[.18,.20,.237,.239,gold],
   [.197,.203,.223,.219,'#ffad43',.72],[.201,.236,.095,.067,'#ffe69a',1]])
    rod(light(a),light(b),r,c,32,e,R);
 }else throw Error('Unknown auction receipt part '+part);
 return m;
}

function drawAuctionCase(r,pos,basis,t){
 r.mesh('auction-receipt-case',()=>Landmarks.auctionReceipt('case'),pos,1,basis,42);
 // The pin light is separate from the scan marker and stays on the case.
 r.glow(mountToWorld([0,.05,-.73],pos,basis,1),'#ff8d23',.047*(1+.23*Math.sin(t*4)));
}

function drawAuctionReceipt(r,t,index){
 const put=(part,at,mode=42,pos=[0,0,0],axes=V.basis())=>
  r.mesh('auction-receipt-'+part,()=>Landmarks.auctionReceipt(part),pos,1,axes,mode,'#ffffff',null,null,null,at);
 // A spring-loaded cover lifts quickly, then slows against its stop.
 // Keep the pin fixed in both coordinate frames throughout the shot.
 const angle=index===0?.61+1.193*smoothStep(clamp(t/.92,0,1)):1.803;
 const s=Math.sin(angle),c=Math.cos(angle);
 const axes=[[1,0,0],[0,c,s],[0,-s,c]],pivot=V.sub(auctionPin,mountToWorld(auctionPin,[0,0,0],axes,1));
 put('bench',[0,-.304,.8]);
 if(index===3){
  drawAuctionCase(r,[0,0,0],V.basis(),t);
 }else{
  put('lid',[0,.56,.945],42,pivot,axes);
  put('base',[0,0,0]);
  put('slip',[-.283,.124,-.012],30);
  put('photo',[.63,.142,.027],30);
  put('fixtures',[0,.159,-.091]);
 }
 put('lamp',[-1.1,.574,.336]);
 r.glow([-1.025,.477,.207],'#ffbc53',.35+.004*Math.sin(t*4.84));
}
