'use strict';

// Crown League auction relay. Local metres. The outgoing side faces −Z.
// The receipt, its latch and its departure are owned by the flight scene.
// Leave the mouth open in the contact mesh after the case has gone.
function buildAuctionExchange(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}){
 const m=mesh(),tau=2*Math.PI,sides=[-1,1],rng=grow(778642);
 const blue='#1d3e5d',enamel='#2b5072',navy='#142539',basalt='#141a20',iron='#343c42',
  steel='#6b7273',nickel='#9b988b',ceramic='#d1bfa2',cream='#e1d4b7',patina='#784324',
  copper='#935322',brass='#cd9851',gold='#ce8729',lamp='#ffae29',ink='#20180e';
 const block=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const bar=(a,b,r,c,n=8,e=0)=>tube(m,a,b,r,r,c,n,e);
 const deck=(x,z,b,t,r,col,n=18,e=0)=>bar([x,b,z],[x,t,z],r,col,n,e);
 const face=(x,y,z,r,l,col,n=8,e=0)=>bar([x,y,z],[x,y,z+l],r,col,n,e);
 // Interchangeable placement frames for relief parts on the bow,
 // rear and both sides. Dimensions include the clipped corners.
 const front=(u,v,z)=>[u,v,z],port=(u,v,z)=>[z,v,-u],aft=(u,v,z)=>[-u,v,-z],star=(u,v,z)=>[-z,v,u];
 const ring=(to,x,y,z,w,h,b)=>[[w-b,h],[b-w,h],[-w,h-b],[-w,b-h],[b-w,-h],[w-b,-h],[w,b-h],[w,h-b]]
  .map(([u,v])=>to(x+u,y+v,z));
 function panel(to,x,y,z,w,h,d,b,col,rim=steel,e=0){
  const bevel=Math.min(b*.31,d*.39,.087);
  const back=ring(to,x,y,z+d,w/2,h/2,b),rimRing=ring(to,x,y,z+bevel,w/2,h/2,b);
  const top=ring(to,x,y,z,w/2-bevel,h/2-bevel,b*.75);
  join(m,back,rimRing,rim);join(m,rimRing,top,shade(col,.74));cap(m,top,col,e,to(x,y,z+d));
  // The thin relief plates rest on a backing. Close the free-standing
  // volumes too, in particular the gap between the two rear heat banks.
  if(d>.3)cap(m,back,rim,0,to(x,y,z));
 }
 function fasten(to,x,y,z,w,h,g=.057){
  for(const s of sides)for(const t of sides){
   const pin=d=>to(x+s*w,y+t*h,z-d);
   bar(pin(-.018),pin(.02),g,iron,6);
   bar(pin(.019),pin(.049),g*.68,nickel,6);
  }
 }
 function grille(to,x,y,z,w,h){
  panel(to,x,y,z,w,h,.137,.062,basalt,iron);
  for(let i=0;i<6;i++){
   const v=y+h*(i-2.5)*.138;
   bar(to(x-w*.431,v,z-.009),to(x+w*.431,v,z-.009),h*.046,steel,4);
  }
 }
 function light(to,x,y,z,n=4){
  panel(to,x,y,z,.218*n+.12,.306,.138,.07,basalt,steel);
  for(let i=0;i<n;i++)panel(to,x+.211*(i-(n-1)/2),y,z-.016,.18,.112,.025,.015,lamp,iron,1.52);
 }
 // Single-line lettering in plate space. The negative strokes in the
 // light box remain opaque even after the surrounding lamps are lit.
 const type={
  A:'0620 2046 1333',B:'0006 0030 3041 4142 4233 3303 3344 4445 4536 3606',
  C:'4010 1001 0105 0516 1646',E:'0040 0006 0333 0646',
  G:'4010 1001 0105 0516 1646 4643 4323',H:'0006 4046 0343',
  M:'0600 0023 2340 4046',N:'0600 0046 4640',R:'0600 0030 3041 4142 4233 3303 2346',
  X:'0046 4006','-':'0333',0:'1030 3041 4145 4536 3616 1605 0501 0110',
  2:'0010 1030 3041 4142 4206 0646',4:'0004 0444 3036',5:'4000 0003 0333 3344 4445 4536 3606',
  6:'4010 1001 0105 0516 1636 3645 4544 4433 3303',7:'0040 4016',
  8:'1030 3041 4142 4233 3313 1302 0201 0110 3344 4445 4536 3616 1605 0504 0413',
  9:'0030 3041 4145 4536 3616 0003 0343'
 };
 function stencil(to,label,x,y,z,w,h){
  const sx=w/(label.length*6.6-2.6),sy=h/6;
  for(let i=0;i<label.length;i++){
   const point=(a,b)=>to(x-w/2+(6.6*i+a)*sx,y+h/2-b*sy,z);
   for(const line of type[label[i]].split(' ')){
    const [u,v,U,W]=[...line].map(Number);
    const a=u===U?0:.35*Math.sign(U-u),b=v===W?0:.35*Math.sign(W-v);
    const dx=U-u,dy=W-v,k=.519/Math.hypot(dx,dy),X=dy*k,Y=-dx*k;
    quad(m,point(u-a-X,v-b-Y),point(U+a-X,W+b-Y),point(U+a+X,W+b+Y),point(u-a+X,v-b+Y),ink,0,to(x,y,z+.15));
   }
  }
 }
 const conduit=(path,r,col,n=6)=>{
  for(let j=1;j<path.length;j++)bar(path[j-1],path[j],r,col,n);
 };
 // The upper vault and two cheeks support the lower transfer drawer.
 // The central spar sits behind the drawer's rear bulkhead.
 panel(front,0,.1,.45,7.29,9.06,4.38,.81,iron,navy);
 panel(front,0,1.21,-3.04,7.33,6.81,3.52,.74,blue,navy);
 panel(front,0,1.28,-3.26,6.97,6.57,.25,.61,enamel,iron);
 block(0,-4.153,-1.25,5.92,.51,3.48,blue);
 block(0,-3.065,.46,3.67,1.91,.182,basalt);
 for(const s of sides){
  panel(front,s*2.63,-2.94,-3.049,1.81,2.97,3.63,.332,blue,navy);
  block(1.799*s,-3.04,-1.54,.142,1.71,4.08,iron);
  for(let i=0;i<6;i++){
   const z=-3.1+i*.57;
   block(1.681*s,-3.07,z,.102,1.531,.142,navy);
   block(1.616*s,-3.11,z,.04,.22,.088,brass);
  }
  block(s*.949,-3.894,-2.08,.324,.217,4.811,basalt);
  block(s*.949,-3.795,-2.1,.218,.07,4.836,nickel);
  for(let i=0;i<9;i++){
   const z=-4.31+i*.541;
   bar([s*.949-.124,-3.838,z],[s*.949+.124,-3.838,z],.078,steel,10);
  }
 }
 block(0,-2.06,-1.55,3.91,.28,4.12,basalt);
 // Open, deep bevels around the transfer slot.
 const collar=(z,w,h,b)=>ring(front,0,-3.05,z,w,h,b);
 const lips=[[-3.19,2.034,1.24,.33],[-3.47,2.034,1.24,.33,navy],[-3.62,1.947,1.14,.28,steel],
  [-3.64,1.852,1.064,.25,iron],[-3.58,1.776,.926,.197,basalt],[-3.46,1.693,.854,.132,steel],
  [-3.079,1.692,.854,.132,basalt]];
 for(let i=1;i<lips.length;i++){
  const [z,w,h,b,col]=lips[i],A=collar(...lips[i-1]),B=collar(z,w,h,b);
  for(let j=0;j<8;j++){
   const k=(j+1)%8;
   // The profile advances towards -Z outside and returns along +Z
   // inside, so this winding also exposes the inner faces of the lip.
   quad(m,A[j],B[j],B[k],A[k],col);
  }
 }
 light(front,0,-2.028,-3.676,7);
 fasten(front,0,-3.05,-3.631,1.731,.94);

 // Dish parabola z = -r²/(4f) relative to vertex. Supports meet
 // the receiver at the focus. Distinct petals keep their subtle seams.
 const cy=.645,cz=-3.366,f=1.412,R=2.144;
 const dish=(a,r,h=0)=>[r*Math.cos(a),cy+r*Math.sin(a),cz-r*r/(4*f)+h];
 face(0,cy,-3.375,2.327,.214,iron,40);
 for(let i=0;i<32;i++){
  const a=tau*i/32,b=tau*(i+1)/32;
  const row=[.361,.616,.974,1.356,1.696,1.951,R];
  for(let j=1;j<row.length;j++){
   const p=row[j-1],q=row[j],hue=shade(gold,.87+.213*rng());
   const begin=m.n.length;
   quad(m,dish(a,p),dish(b,p),dish(b,q),dish(a,q),hue,.038);
   for(const [k,[angle,r]] of [[a,p],[b,p],[b,q],[a,p],[b,q],[a,q]].entries()){
    const normal=V.unit([-r*Math.cos(angle)/(2*f),-r*Math.sin(angle)/(2*f),-1]);
    for(let d=0;d<3;d++)m.n[begin+3*k+d]=normal[d];
   }
   const back=p=>dish(a,p,.068);
   quad(m,back(p),back(q),dish(b,q,.068),dish(b,p,.068),copper);
   quad(m,dish(a,p,-.006),dish(a+.009,p,-.006),dish(a+.009,q,-.006),dish(a,q,-.006),patina);
   if(i%4===0)bar(back(p),back(q),.044,steel,5);
   quad(m,dish(a,q-.012,-.004),dish(b,q-.012,-.004),dish(b,q,-.004),dish(a,q,-.004),copper);
  }
  bar(dish(a,R),dish(b,R),.049,brass,8);
  if(i%4===0)bar(dish(a,R,.056),[2.285*Math.cos(a),cy+2.285*Math.sin(a),-3.239],.113,iron,6);
 }
 for(const [z,r,len,col] of [[cz-.071,.456,.173,brass],[-3.559,.365,.135,basalt],
  [-3.893,.238,.364,brass],[-4.461,.126,.594,iron],[-4.572,.228,.146,nickel],
  [-4.778,.253,.218,iron],[-4.873,.271,.105,brass],[-4.965,.22,.105,steel],
  [-4.999,.153,.047,cream]])face(0,cy,z,r,len,col,18);
 for(let i=0;i<3;i++){
  const a=tau*i/3+Math.PI*.5,p=dish(a,2.018);
  bar(p,[.166*Math.cos(a),cy+.166*Math.sin(a),cz-f],.053,iron,8);
  bar(p,dish(a,2.018,-.131),.116,brass,8);
 }
 for(const s of sides){
  // Individual castings reveal separate panel thicknesses on the
  // seam between the central instrument and each service spine.
  for(const [y,h,col] of [[3.239,1.84,blue],[1.46,1.63,enamel],[-.32,1.81,ceramic],[-2.487,2.39,blue]]){
   panel(front,3.12*s,y,-3.371,.812,h,.253,.092,col,navy);
   fasten(front,3.12*s,y,-3.373,.267,h*.5-.159,.041);
  }
  panel(front,2.87*s,-1.648,-3.413,.963,1.031,.29,.14,s>0?ceramic:blue);
  grille(front,s*2.991,-1.68,-3.478,.541,.61);
  panel(front,s*2.75,-2.974,-3.412,1.34,1.582,.418,.128,s>0?ceramic:enamel);
  fasten(front,s*2.75,-2.974,-3.414,.511,.626,.047);
  if(s>0){
   stencil(front,'AR-4059',2.75,-2.651,-3.427,1.023,.206);
   grille(front,2.75,-3.233,-3.472,.774,.403);
  }else light(front,-2.74,-3.163,-3.516,3);
  panel(front,s*2.631,1.52,-3.436,.632,2.19,.323,.209,navy);
  light(front,s*1.8,2.655,-3.56,3);
  block(s*2.603,1.706,-3.461,.108,.372,.062,lamp,1.22);
 }
 // One sign with the characters cut through the luminous diffuser.
 panel(front,0,3.66,-3.57,6.242,1.749,.419,.389,blue,iron);
 panel(front,0,3.66,-3.665,6.042,1.523,.124,.333,steel);
 panel(front,0,3.66,-3.734,5.862,1.38,.079,.265,basalt);
 panel(front,0,3.66,-3.759,5.523,1.098,.046,.187,'#d07213',iron,.51);
 for(let i=0;i<12;i++)block(0,3.222+i*.079,-3.763,5.108,.014,.014,'#de7c17',.65);
 stencil(front,'EXCHANGE',0,3.662,-3.782,4.657,.617);
 fasten(front,0,3.66,-3.708,2.689,.582,.048);
 panel(front,0,4.584,-3.062,5.317,.624,.72,.196,steel);
 for(let i=0;i<47;i++)block(.097*(i-23),4.618,-3.066,.062,.313,.063,basalt);

 // Cream identification plate, work lights, cable trays and oil lines.
 for(const s of sides){
  const side=s<0?port:star;
  panel(front,s*4.157,.21,-1.496,1.75,6.63,5.742,.42,blue,navy);
  panel(front,s*4.19,.35,-1.576,1.283,5.86,.196,.252,enamel,iron);
  panel(front,4.723*s,.148,-2.414,.875,4.514,1.183,.27,blue,iron);
  panel(front,4.723*s,.788,-2.532,.709,1.713,.21,.064,steel);
  fasten(front,s*4.723,.788,-2.532,.209,.69,.042);
  panel(front,s*4.723,-1.29,-2.534,.709,1.709,.21,.064,ceramic);
  grille(front,s*4.723,-1.507,-2.581,.426,.481);
  for(const y of [-.59,.147,2.48]){
   block(s*3.65,y,-2.594,.56,.141,.573,iron);
   block(s*3.944,y,-2.599,.103,.167,.53,nickel);
  }
  for(const z of [-2.56,-1.971,-1.385]){
   block(s*4.023,3.117,z,.721,.221,.529,steel);
   block(s*4.133,3.21,z,.285,.106,.173,brass);
  }
  for(let j=0;j<4;j++){
   const z=s*(-2.063+1.829*j);
   panel(side,z,.08,-3.78,1.78,8.313,.374,.232,blue);
   fasten(side,z,.08,-3.78,.743,3.913);
   panel(side,z,3.822,-3.803,1.69,.654,.105,.112,iron);
  }
  panel(side,0,2.265,-5.17,4.97,1.89,1.738,.396,blue);
  panel(side,0,2.265,-5.247,4.681,1.671,.127,.26,iron);
  panel(side,0,2.265,-5.274,4.455,1.502,.057,.203,ceramic);
  fasten(side,0,2.265,-5.278,1.978,.576);
  stencil(side,'RM-778642',0,2.268,-5.299,3.399,.437);
  panel(side,0,.534,-5.239,4.64,1.497,1.782,.217,blue);
  panel(side,0,.521,-5.287,4.28,1.219,.171,.127,basalt);
  for(let j=0;j<9;j++){
   const u=(j-4)*.437;
   bar(side(u,.018,-5.323),side(u,1.048,-5.323),.049,steel,5);
   if(j<8)panel(side,u+.23,.331,-5.302,.181,.141,.05,.024,lamp,iron,.69);
  }
  panel(side,0,-1.213,-5.222,4.667,1.932,1.373,.261,blue);
  for(const k of sides){
   panel(side,k*1.146,-1.219,-5.287,2.239,1.773,.118,.18,ceramic);
   fasten(side,k*1.146,-1.219,-5.287,.913,.709);
   grille(side,k*1.1,-1.275,-5.324,1.589,.416);
  }
  light(side,-1.364,1.204,-5.367,5);
  // Painted identification plates weather at their mounting screws.
  for(let i=0;i<121;i++){
   const u=4.17*(rng()-.5),v=2.26+(rng()>.5?-1:1)*(.451+rng()*.212);
   tri(m,side(u,v,-5.279),side(u+.026+rng()*.044,v+.017,-5.279),
    side(u+.019,v-.031*rng(),-5.279),i%3?steel:patina,0,side(0,2.26,-5.016));
  }
  panel(side,0,-2.51,-4.751,3.66,.708,1.44,.23,steel);
  for(let j=0;j<3;j++){
   const x=3.961+j*.188,z=-1.571-.233*j;
   const path=[[x,3.023,z],[x,2.739,-2.697],[x,2.48,-2.919],[x,-.617,-2.919],
    [x,-.929,-2.644],[x,-.929,z+.18],[x,-1.497,z+.36],[x,-2.477,z+.36],[x,-2.826,-.71]]
    .map(([u,y,v])=>[s*u,y,v]);
   conduit(path,j===1?.126:.065,j===2?copper:iron,8);
   for(const y of [-.33,.37,1.64,2.09])deck(x*s,-2.917,y,y+.126,j===1?.15:.083,j===1?nickel:brass,7);
  }
  for(const y of [-.421,2.071])block(s*3.884,y,-2.824,.93,.139,.263,iron);
  // Four separate radiators. Copper vanes wrap around dark backing
  // spines and cross-braced roots, leaving open space between the arms.
  panel(front,5.016*s,.11,2.61,.707,6.31,1.65,.218,enamel);
  for(const k of sides){
   const y=.18+k*1.426,lo=y-1.276,hi=y+1.276;
   for(const v of [lo,hi]){
    block(s*9.575,v,3.692,8.846,.173,1.02,iron);
    bar([s*5.198,v,3.16],[s*13.919,v,3.16],.087,brass);
    bar([s*5.198,v,4.199],[s*13.919,v,4.199],.067,steel);
    for(const x of [5.32,7.391,13.825]){
     block(s*x,v,3.67,.356,.437,1.336,iron);
     block(s*x,v,2.999,.296,.316,.077,nickel);
     block(s*x,v,2.958,.179,.196,.021,basalt);
     block(s*x,v,2.937,.117,.112,.039,lamp,.77);
    }
   }
   for(const x of [5.32,7.39,13.82])block(s*x,y,3.681,.153,2.638,1.03,steel);
   for(const z of [3.286,3.991]){
    bar([s*5.29,lo,z],[s*7.43,hi,z],.104,steel,5);
    bar([s*5.29,hi,z],[s*7.43,lo,z],.093,brass,5);
   }
   block(10.57*s,y,3.745,6.183,2.479,.391,basalt);
   for(let j=0;j<38;j++){
    const x=s*(7.559+j*.163),paint=shade(copper,.74+.456*rng());
    block(x,y,3.68,.089,2.386,.792,paint);
    bar([x,lo+.063,3.284],[x,hi-.063,3.284],.026,j%4?brass:gold,5);
   }
  }
  // Conduits under the vanes feed a pair of independently hinged
  // frames. Hardware in the narrow gap connects back to the vault.
  for(const k of sides){
   const y=k*2.543;
   conduit([[s*4.688,y,2.414],[s*5.42,y,2.436],[s*5.58,y,2.994],[s*5.68,y,3.712]],.113,brass);
   block(s*5.43,y,3.697,.908,.568,.49,blue);
   bar([s*5.78,y,3.446],[s*5.78,y,3.943],.203,steel,10);
  }
  // Dorsal radio posts, rail frame and ventral coolant couplings.
  for(const z of [-.705,2.73]){
   const x=4.345*s;
   deck(x,z,3.42,3.76,.49,steel,12);
   deck(x,z,3.69,4.13,.29,iron,10);
   deck(x,z,4.08,4.55,.148,nickel);
   deck(x,z,4.51,5.883,.038,steel,6);
   deck(x,z,5.878,5.99,.048,lamp,6,.52);
   deck(x,z,-3.59,-2.81,.613,iron,12);
   deck(x,z,-3.73,-3.52,.534,nickel,12);
   deck(x,z,-3.87,-3.66,.411,basalt,12);
   deck(x,z,-3.969,-3.84,.294,copper,12);
  }
  for(const z of [-.72,3.01]){
   const x=s*2.321;
   deck(x,z,4.42,4.863,.421,steel,12);
   deck(x,z,4.849,5.39,.277,iron,12);
   deck(x,z,5.32,6.07,.106,steel,8);
   deck(x,z,6.04,6.924,.039,nickel,6);
  }
  for(let j=0;j<4;j++){
   const x=s*(1.97+.311*j);
   conduit([[x,-4.31,-1.775],[x,-4.685,-1.412],[x,-4.685,1.432],[x,-4.31,1.731]],.103,j%2?brass:iron);
  }
  panel(aft,1.71*s,.106,-4.938,3.21,7.522,.233,.38,enamel);
  // A service ladder along the spine and two high-current return lines.
  bar([.147*s,-3.31,4.992],[.147*s,3.52,4.992],.068,iron);
  for(const k of sides){
   const h=k*3.545;
   conduit([[s*.534,h,4.884],[s*.65,h,5.109],[s*2.337,h,5.109],[s*2.538,h,4.924]],.091,brass);
   for(const x of [1.004,1.927])block(s*x,h,5.011,.13,.233,.279,steel);
  }
  for(const k of sides){
   panel(aft,1.71*s,1.869*k,-5.017,2.87,3.124,.092,.252,ceramic);
   fasten(aft,1.71*s,1.869*k,-5.026,1.185,1.282);
   grille(aft,1.71*s,1.869*k,-5.117,1.856,1.691);
  }
 }
 for(let j=0;j<19;j++)bar([-.204,-3.18+.364*j,5.013],[.204,-3.18+.364*j,5.013],.048,nickel,5);
 // Inset control deck and three concentric heat fins around the base.
 for(const [y,h,r,col] of [[4.418,.353,2.162,iron],[4.734,.149,2.187,steel],
  [4.876,.326,1.933,navy],[5.194,.42,1.821,iron],[5.576,.271,1.774,basalt],
  [5.841,.103,1.885,nickel],[5.933,.16,1.761,iron],
  [-4.639,.573,2.441,navy],[-4.772,.14,2.247,steel],[-5.052,.352,2.062,iron],
  [-5.198,.173,2.111,nickel],[-5.47,.296,1.476,blue],[-5.593,.137,1.528,steel],
  [-5.779,.208,1.144,iron],[-5.839,.082,.604,lamp]])deck(0,.266,y,y+h,r,col,24,y<-5.8?.8:0);
 for(let j=0;j<24;j++){
  const a=j*tau/24;
  const ringAt=(r,y,dx=0)=>[r*Math.sin(a)+dx*Math.cos(a),y,.266-r*Math.cos(a)+dx*Math.sin(a)];
  bar(ringAt(1.787,5.708,-.17),ringAt(1.787,5.708,.17),.047,j%5?lamp:steel,5,j%5?.89:0);
  bar(ringAt(2.067,-5.057),ringAt(2.067,-4.774),.042,basalt,5);
  if(j%3===0)bar(ringAt(1.541,6.014),ringAt(1.541,6.395),.034,nickel,5);
 }
 for(const [a,b,r,c] of [[6.082,6.236,.39,steel],[6.212,6.546,.22,iron],[6.51,6.92,.099,nickel],
  [6.871,7.095,.122,'#ff4a1b']])deck(0,.266,a,b,r,c,12,b>7?1:0);
 // Fibreglass radome and the horizontal feed which connects it to the
 // control deck. Only the dome has blended vertex normals.
 const point=(a,b)=>[3.044+.528*Math.cos(b)*Math.cos(a),5.317+.528*Math.sin(b),1.572+.528*Math.cos(b)*Math.sin(a)];
 deck(3.044,1.572,4.227,5.322,.348,iron,12);
 deck(3.044,1.572,5.217,5.345,.551,steel,18);
 bar([1.478,4.967,1.572],[3.044,4.967,1.572],.086,steel);
 for(let i=0;i<16;i++)for(let j=0;j<6;j++){
  const a=i*tau/16,b=a+tau/16,t=j*tau/24,u=t+tau/24;
  const begin=m.n.length,center=[3.044,5.317,1.572];
  quad(m,point(a,t),point(a,u),point(b,u),point(b,t),cream,0,center);
  for(let k=begin;k<m.n.length;k+=3){
   const n=V.unit(V.sub(m.p.slice(k,k+3),center));
   for(let l=0;l<3;l++)m.n[k+l]=n[l];
  }
 }
 // Dampen the inside of the conveyor and the recesses in the louvres.
 for(let i=0;i<m.p.length;i+=3){
  if(m.e[i/3]>0)continue;
  const slot=Math.abs(m.p[i])<1.863&&m.p[i+1]<-2.08&&m.p[i+1]>-4.236;
  const attenuation=slot?.37:Math.abs(m.p[i])>7.4?.807:.894;
  for(let j=0;j<3;j++)m.c[i+j]*=attenuation;
 }
 m.canvasDepth=true;
 m.materialScale=.357;
 return m;
}

function drawAuctionExchange(r,pos,basis,t,scanned=false){
 r.mesh('auction-exchange',()=>Landmarks.auctionExchange('body'),pos,1,basis,r.gl?0:8,'#ffffff','art/material-hull.webp');
 const at=(x,y,z)=>mountToWorld([x,y,z],pos,basis,1);
 r.glow(at(0,7.078,.266),'#ff5028',.34+1.1*Math.max(0,Math.cos(t*4.3))**8);
 const emitter=at(0,.645,-5);
 if(!r.cam||V.dot(V.sub(r.cam.eye,emitter),basis[2])<0){
  r.glow(emitter,scanned?'#71eda5':'#ffbd5b',scanned?.469:.229+.341*Math.max(0,Math.cos(t*4.61))**4);
  for(const s of [-1,1])r.glow(at(s*1.8,2.655,-3.58),'#ffac42',.552);
 }
}
