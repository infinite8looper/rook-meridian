'use strict';

// Bench heights and all operating clearances are in metres. The hatch glass
// looks out from the collector's inhabited drum along the third intake arm.
const beckfordBench={stone:[.19,.946,.03],inspectEye:[.30,1.217,.281],port:[-.54,1.76,-2.16],lamp:[.86,1.63,-.26]};
function buildBeckfordLab({mesh,box,tube,quad,join,cap,panel}){
 const m=mesh(),steel='#64716f',iron='#333d3e',nickel='#a7aaa0',bronze='#927960',ivory='#dad1b6';
 m.surfaceAtlas='art/beckford-mineral-materials.webp';m.closedSolids=true;
 const bar=(a,b,r,tone=steel,n=10)=>tube(m,a,b,r,r,tone,n);
 const sheet=(at,size,tone=steel,swatch=2)=>panel(m,at,size,tone,swatch);
 const [cx,cy,cz]=beckfordBench.port,tau=Math.PI*2;
 const port=(r,a,z)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r,z];
 for(let j=0;j<64;j++){
   const a=j*tau/64,b=(j+1)*tau/64;
   // The diagonal rays meet a square outer frame. The remaining bulkhead
   // panels meet this frame without filling the centre of the opening.
   const outer=t=>1.18/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t)));
   const front=[port(.78,a,cz),port(.78,b,cz),port(outer(b),b,cz),port(outer(a),a,cz)];
   const rear=front.map(([x,y,z])=>[x,y,z-.19]),inside=V.add(front[2],[0,0,-.09]);
   const first=m.p.length;
   join(m,front,rear,steel);cap(m,front,steel,0,inside);cap(m,rear,iron,0,inside);
   mapSurfaceTriangles(m,first,m.p.length,(x,y)=>atlasQuarter(2,.5+.35*(x-cx),.5-.35*(y-cy)));
   for(const [rad,z,r,tone] of [[.798,cz+.017,.031,bronze],[.832,cz+.016,.014,iron],[.930,cz+.025,.027,nickel]])
     bar(port(rad,a,z),port(rad,b,z),r,tone);
   if(j%2===0)tube(m,port(.873,a,cz),port(.873,a,cz+.041),.027,.023,iron,6);
 }
 for(const x of [-3.36,-2.97,2.86]){
   const r=x===-3.36?.125:.068,z=cz+.16;
   bar([x,0,z],[x,3.12,z],r,bronze,24);
   for(const y of [.34,.70,1.77,2.44,2.86])tube(m,[x,y,z],[x,y+.044,z],r*1.24,r*1.24,iron,22);
   bar([x,3.10,z],[x,3.10,2.16],r,bronze,24);
 }
 // Two drying racks hold precisely forty mugs, one for each missing worker.
 function mug(x,y,z,i){
   const col=[ivory,'#aaa597','#c3c1aa','#b6ada2'][i%4],r=.048;
   tube(m,[x,y,z],[x,y+.108,z],r*.88,r,col,20);
   tube(m,[x,y+.108,z],[x,y+.111,z],r*.91,r*.91,'#564d42',20);
   for(let j=0;j<10;j++){
     const a=-Math.PI/2+j*Math.PI/10,b=a+Math.PI/10;
     bar([x+.045+.025*Math.cos(a),y+.059+.036*Math.sin(a),z],
         [x+.045+.025*Math.cos(b),y+.059+.036*Math.sin(b),z],.006,col,7);
   }
 }
 for(const x of [-3.56,-2.20])for(const z of [-1.84,-1.41])bar([x,.02,z],[x,2.24,z],.029,steel);
 for(let shelf=0;shelf<4;shelf++){
   const y=.64+shelf*.38;
   sheet([-2.88,y,-1.62],[1.48,.046,.58],steel,3);
   for(let i=0;i<10;i++)mug(-3.45+(i%5)*.265,y+.023,-1.79+Math.floor(i/5)*.241,i+shelf);
 }
 // A shallow drawer cabinet supports the battered assay bench. Open space
 // below the middle leaves room for Van Esch's knees.
 const top=.820;
 for(let j=0;j<3;j++)sheet([-.94+j*.94,top-.038,.29],[.936,.076,.96],steel,2);
 for(const x of [-1.34,1.34])for(const z of [-.115,.695]){
   box(m,[x,.39,z],[.057,.78,.065],iron);sheet([x,.018,z],[.11,.036,.12],steel,3);
 }
 for(const z of [-.13,.71])bar([-1.36,.68,z],[1.36,.68,z],.027,iron);
 for(const x of [-.99,.98]){
   sheet([x,.59,.30],[.61,.34,.71],steel,2);
   for(const y of [.51,.65]){
     box(m,[x,y,.668],[.57,.127,.03],'#747e76');
     bar([x-.107,y,.703],[x+.107,y,.703],.011,iron);
   }
 }
 // Raised, bolted backstop keeps the drill cores from rolling off the bench.
 // Carry the left and right rails past the pedestal at the edge of the loupe.
 sheet([0,.835,-.176],[.74,.030,.026],iron,2);
 bar([-.37,.852,-.176],[.37,.852,-.176],.007,bronze,16);
 bar([-.37,.824,-.161],[.37,.824,-.161],.003,nickel,12);
 for(const x of [-.37,.37]){
   box(m,[x,.838,-.172],[.011,.036,.036],iron);
   tube(m,[x,.838,-.154],[x,.838,-.152],.003,.003,nickel,8);
 }
 for(let j=-3;j<=3;j++){
   const x=.112*j;
   sheet([x,.841,-.158],[.020,.037,.009],iron,1);
   tube(m,[x,.841,-.154],[x,.841,-.151],.005,.004,nickel,10);
   bar([x-.002,.839,-.151],[x+.002,.843,-.151],.0007,iron,6);
   if(j===3)continue;
   for(let i=1;i<=9;i++){
     const u=x+.0112*i;
     bar([u,.840,-.1625],[u,i===5?.828:.834,-.1625],.00055,ivory,5);
   }
 }
 // The brass instrument foot, knurled rotation wheel and three independent
 // spring jaws hold the specimen entirely above the black velvet pad.
 for(const [low,high,r0,r1,tone] of [[top,.841,.121,.126,iron],[.841,.850,.126,.119,bronze],[.850,.860,.091,.091,iron]]){
   const [x,,z]=beckfordBench.stone,from=m.p.length;
   tube(m,[x,low,z],[x,high,z],r0,r1,tone,48);
   mapSurfaceTriangles(m,from,m.p.length,(px,y,pz)=>atlasQuarter(1,.48+(px-x)*2.7,.51+(pz-z)*2.7));
 }
 // Hinged bronze task lamp with a counterweight, spun reflector, bulb and
 // an optical loupe on a movable arm next to the stage.
 const lamp=beckfordBench.lamp;
 tube(m,[1.11,top,-.08],[1.11,.873,-.08],.127,.117,iron,36);
 for(const dx of [-.034,.034]){
   bar([1.11+dx,.873,-.08],[1.31+dx,1.41,-.25],.014,bronze);
   bar([1.31+dx,1.41,-.25],[.94+dx,1.75,-.30],.014,bronze);
 }
 for(const [x,y,z] of [[1.11,.893,-.08],[1.31,1.41,-.25],[.94,1.75,-.30]]){
   tube(m,[x-.068,y,z],[x+.068,y,z],.044,.044,iron,24);
   tube(m,[x+.068,y,z],[x+.080,y,z],.024,.024,nickel,8);
 }
 bar([.94,1.75,-.30],lamp,.031,bronze);
 const bell=(rad,y,a)=>[lamp[0]+Math.cos(a)*rad,lamp[1]+y,lamp[2]+Math.sin(a)*rad];
 for(let j=0;j<36;j++){
   const a=j*tau/36,b=(j+1)*tau/36;
   for(const [r0,h0,r1,h1,col] of [[.037,.053,.083,.011,bronze],[.083,.011,.158,-.074,bronze],[.158,-.074,.158,-.084,nickel],[.158,-.084,.038,.030,ivory]]){
     const face=[bell(r0,h0,a),bell(r0,h0,b),bell(r1,h1,b),bell(r1,h1,a)];
     const inside=r0>.15&&r1<.05?bell(.22,0,(a+b)/2):lamp;
     quad(m,...face,col,0,inside);
   }
 }
 // Conduit runs, a fluted ceramic socket and a pull paddle hang inside the shade.
 for(let i=0;i<5;i++)tube(m,bell(0,.007-i*.006,0),bell(0,.011-i*.006,0),.029,.029,ivory,24);
 bar(bell(.082,-.047,2.1),bell(.082,-.096,2.1),.002,steel,8);
 const eye=[.422,1.217,-.365],lensA=V.mix(beckfordBench.stone,eye,.36),lensB=V.mix(beckfordBench.stone,eye,.65);
 bar([.43,top,-.075],[.43,1.10,-.075],.012,steel);
 bar([.43,1.10,-.075],lensB,.012,bronze);
 tube(m,lensA,lensB,.030,.037,iron,32);
 for(let i=0;i<4;i++){
   const a=V.mix(lensA,lensB,i*.28),b=V.mix(a,lensB,.06);
   tube(m,a,b,.036,.036,bronze,32);
 }
 // Rack and pinion boss along the loupe barrel. Van Esch rests his finger
 // on this thumbwheel before he gives Rook access to the stage.
 tube(m,[.267,1.056,-.155],[.315,1.056,-.155],.019,.019,bronze,28);
 for(let i=0;i<22;i++){
   const a=i*tau/22,b=i*tau/22+.15;
   bar([.285,1.056+.019*Math.sin(a),-.155+.019*Math.cos(a)],[.314,1.056+.019*Math.sin(b),-.155+.019*Math.cos(b)],.002,iron,6);
 }
 // Sorting tray, drill cores, sample jars, pen, tweezers and a chipped cup.
 sheet([-.69,.831,.26],[.46,.020,.305],iron,3);
 for(const x of [-.923,-.457])box(m,[x,.854,.26],[.012,.055,.316],bronze);
 for(const z of [.103,.417])box(m,[-.69,.854,z],[.473,.055,.013],bronze);
 for(let i=0;i<6;i++){
   const x=-.865+i*.065,z=.16+(i%2)*.07;
   tube(m,[x,.867,z],[x+.017,.867,z+.097],.023,.018,i%2?'#927263':'#706e62',9,0,.36*i);
 }
 mug(.77,top,.50,0);
 for(let i=0;i<5;i++){
   const x=.49+i*.075,z=-.032+(i%2)*.146;
   tube(m,[x,top,z],[x,.929,z],.029,.031,'#6e8279',18);
   tube(m,[x,.929,z],[x,.947,z],.033,.033,bronze,18);
 }
 for(let i=0;i<3;i++)bar([-.31+i*.055,top+.008,.52],[-.20+i*.055,top+.008,.34],.0055,i===1?bronze:nickel);
 // A steel caliper has a sliding vernier on a toothed beam and two jaws.
 sheet([-.08,.830,.33],[.248,.013,.019],nickel,1);
 for(const [x,h] of [[-.157,.073],[-.105,.054]]){
   bar([x,.835,.335],[x,.835,.335+h],.006,nickel,9);
   bar([x,.835,.335+h],[x+.013,.835,.342+h],.0025,nickel,7);
 }
 sheet([-.105,.838,.335],[.041,.015,.038],iron,1);
 for(let j=0;j<13;j++)bar([-.051+j*.006,.837,.324],[-.051+j*.006,.837,.330],.0009,iron,6);
 for(const x of [-.39,-.30]){
   tube(m,[x,.820,.14],[x,.827,.14],.026,.031,iron,24);
   tube(m,[x,.827,.14],[x,.869,.14],.030,.029,'#9b7d61',24);
   tube(m,[x,.869,.14],[x,.875,.14],.032,.033,nickel,24);
   for(let j=0;j<3;j++)tube(m,[x,.834+j*.012,.14],[x,.837+j*.012,.14],.032,.032,bronze,20);
 }
 // Receiver trim, individual vent louvers and a screw in each mounting ear.
 for(const x of [1.27,2.32])for(const y of [1.09,1.81]){
   box(m,[x,y,cz+.43],[.11,.095,.034],iron);
   tube(m,[x,y,cz+.446],[x,y,cz+.457],.018,.017,nickel,8);
   bar([x-.010,y,cz+.458],[x+.010,y,cz+.458],.002,iron,6);
 }
 // The monitor's glass and moving signal are separate from its chassis.
 sheet([1.80,1.43,cz+.23],[1.12,.84,.39],iron,2);
 for(const x of [1.36,2.25])box(m,[x,1.45,cz+.443],[.069,.62,.036],iron);
 for(const y of [1.16,1.78])box(m,[1.80,y,cz+.443],[.93,.052,.037],iron);
 for(let i=0;i<4;i++)tube(m,[1.45+i*.154,1.064,cz+.426],[1.45+i*.154,1.064,cz+.472],.024,.023,i%2?nickel:iron,14);
 for(let i=0;i<8;i++)box(m,[2+i*.033,1.07,cz+.43],[.013,.058,.019],iron);
 // The cast's chair is built to the same seat position as the hip solver.
 sheet([.49,.421,-.665],[.53,.086,.52],iron,2);
 for(const dx of [-.21,.21])for(const dz of [-.205,.205])bar([.49+dx,0,-.67+dz],[.49+dx,.421,-.67+dz],.021,steel);
 sheet([.49,.736,-.918],[.53,.49,.067],steel,2);
 return m;
}

function buildBeckfordBulkhead({mesh,box,tube,panel}){
 const m=mesh(),[cx,cy,cz]=beckfordBench.port;
 m.closedSolids=true;m.surfaceAtlas='art/hearth-motor-pool-metals.webp';
 const steel='#596461',iron='#323b39';
 const sheet=(at,size,tone,swatch)=>panel(m,at,size,tone,swatch);
 const wall=(left,right,low,high)=>{
   const columns=Math.ceil((right-left)/1.12),rows=Math.ceil((high-low)/1.34);
   const w=(right-left)/columns,h=(high-low)/rows;
   for(let ix=0;ix<columns;ix++)for(let iy=0;iy<rows;iy++)
     sheet([left+w*(ix+.5),low+h*(iy+.5),cz-.088],[w,h,.175],steel,1);
 };
 wall(-3.75,cx-1.18,0,3.22);wall(cx+1.18,3.75,0,3.22);
 wall(cx-1.18,cx+1.18,0,cy-1.18);wall(cx-1.18,cx+1.18,cy+1.18,3.22);
 for(const x of [-3.72,3.72])for(let z=-1.37;z<4.1;z+=1.54)sheet([x,1.60,z],[.15,3.2,1.53],steel,1);
 for(let x=-2.82;x<3.1;x+=1.88)for(let z=-1.37;z<4.1;z+=1.54){
   sheet([x,-.065,z],[1.87,.13,1.53],iron,2);sheet([x,3.23,z],[1.87,.12,1.53],steel,1);
 }
 // Cast cover ribs bear on each ring boss, and narrow cap strips cover the
 // joint with the surrounding bulkhead. The clear part of the port stays open.
 for(let j=0;j<32;j++){
   const a=j*Math.PI/16,s=Math.sin(a),c=Math.cos(a);
   const r=1.177/Math.max(Math.abs(c),Math.abs(s));
   const at=(radius,z)=>[cx+radius*c,cy+radius*s,cz+z];
   tube(m,at(.954,.018),at(r-.018,.012),j%4===0?.028:.012,.009,iron,9);
   if(j%2===0)tube(m,at(.982,.012),at(.982,.042),.021,.021,steel,6);
 }
 for(const side of [-1,1]){
   const x=cx+side*1.194;
   for(const dx of [-.045,.045])tube(m,[x+dx,0,cz+.08],[x+dx,3.19,cz+.08],.035,.035,iron,16);
   for(let y=.18;y<3.1;y+=.39)box(m,[x,y,cz+.094],[.173,.026,.055],steel);
 }
 // Instrument leads run from the receiver instead of disappearing into its casing.
 for(let i=0;i<4;i++){
   const x=2.04+i*.053,z=cz+.11;
   const path=[[x,1.02,cz+.22],[x,.88,z],[x+.12,.75,z],[2.66+i*.054,.75,z],[2.73+i*.054,.68,z],[2.73+i*.054,.05,z]];
   for(let j=1;j<path.length;j++)tube(m,path[j-1],path[j],.012,.012,i%2?iron:steel,10);
 }
 return m;
}

function buildBeckfordStage({mesh,tube}){
 const m=mesh();m.surfaceAtlas='art/beckford-mineral-materials.webp';
 const brass='#a68c63',iron='#544d48',y=beckfordBench.stone[1];
 function drum(low,high,r0,r1,tone){
   const first=m.p.length;
   tube(m,[0,low-y,0],[0,high-y,0],r0,r1,tone,64);
   mapSurfaceTriangles(m,first,m.p.length,(x,h,z)=>atlasQuarter(1,.5+3.3*x,.5+3.3*z+.7*h));
 }
 for(const section of [[.860,.864,.091,.096,iron],[.864,.876,.096,.096,brass],
   [.876,.880,.096,.092,brass],[.880,.887,.089,.084,iron]])drum(...section);
 for(let j=0;j<72;j++){
   const a=j*Math.PI/36,pt=(r,h,t=a)=>[r*Math.sin(t),h-y,r*Math.cos(t)];
   tube(m,pt(.096,.865),pt(.096,.875,a+.025),.0011,.0011,iron,6);
   tube(m,pt(.087,.878),pt(j%6===0?.077:.082,.880),.0007,.0007,'#e0ceaa',6);
 }
 // A recessed black field gives the lamp a baffled surround. The short
 // ticks denote 7.5 degrees, six to each commanded turn of the stage.
 const dark=(low,high,r,tint,scale)=>{
   const first=m.p.length;
   tube(m,[0,low-y,0],[0,high-y,0],r,r,tint,72);
   mapSurfaceTriangles(m,first,m.p.length,(x,h,z)=>atlasQuarter(2,.51+scale*x,.49+scale*z));
 };
 dark(.887,.8878,.081,'#413a36',5.5);
 drum(.8878,.8883,.069,.068,brass);
 dark(.8883,.889,.066,'#211f24',4.8);
 // Matte central trap and turned trim, below the lower tip of the crystal.
 drum(.889,.8894,.045,.044,brass);
 tube(m,[0,.8894-y,0],[0,.8899-y,0],.043,.042,'#242125',64);
 tube(m,[0,.8899-y,0],[0,.8903-y,0],.038,.037,'#19191c',64);
 for(let j=0;j<4;j++){
   const h=.8903+j*.00032,r=.034-j*.004;
   tube(m,[0,h-y,0],[0,h+.00032-y,0],r,r-.0006,j%2?'#16141b':'#25222b',64);
 }
 const pt=(a,r,h)=>[r*Math.sin(a),h-y,r*Math.cos(a)];
 for(let i=0;i<48;i++){
   const a=i*Math.PI/24,major=i%6===0,r=major?.070:.075;
   tube(m,pt(a,r,.8879),pt(a,.080,.8879),major?.0007:.00035,.00034,major?'#f1bd74':'#c0ab86',5);
 }
 // Each sprung shoe bears on one measured face. The edge of the soft
 // gasket overlaps the cut by 0.6 mm to keep contact between detents.
 for(const face of beckfordJawFaces){
   const {seat,normal}=beckfordJawSeat(face),a=Math.atan2(seat[0],seat[2]);
   const shoe=d=>V.add(seat,V.mul(normal,d));
   const foot=pt(a,.060,.894),elbow=pt(a,.051,.907);
   tube(m,pt(a,.060,.886),pt(a,.060,.890),.011,.011,'#211d20',24);
   tube(m,pt(a,.060,.890),foot,.010,.008,iron,20);
   tube(m,foot,elbow,.0074,.0061,brass,20);
   for(const u of [.18,.28,.38])tube(m,V.mix(foot,elbow,u),V.mix(foot,elbow,u+.045),.00745,.00745,iron,18);
   const joint=shoe(.008),collar=V.mix(elbow,joint,.39);
   tube(m,elbow,collar,.0055,.0055,iron,18);
   tube(m,collar,joint,.0049,.0047,'#9e9a8a',18);
   tube(m,V.mix(elbow,joint,.28),collar,.006,.006,'#938067',18);
   tube(m,shoe(.013),joint,.0046,.006,iron,18);
   tube(m,shoe(.0105),shoe(.008),.006,.006,iron,20);
   tube(m,shoe(.008),shoe(.006),.006,.008,brass,24);
   tube(m,shoe(.006),shoe(.004),.008,.008,'#b7976f',24);
   tube(m,shoe(.004),shoe(-.0006),.0073,.0076,'#353134',24);
   // Slotted pivot screws and a hardened bearing sleeve straddle each elbow.
   const pin=t=>V.add(elbow,[t*Math.cos(a),0,-t*Math.sin(a)]);
   tube(m,pin(-.008),pin(.008),.0068,.0068,'#78614a',16);
   for(const side of [-1,1]){
     tube(m,pin(side*.008),pin(side*.009),.0042,.0038,'#bbb29a',12);
     const tip=pin(side*.009),end=[.0014*Math.sin(a),.0024,.0014*Math.cos(a)];
     tube(m,V.add(tip,end),V.sub(tip,end),.00055,.00055,'#292622',6);
   }
 }
 return m;
}
// The right half of the Pryce sheet is Kez's specimen. Coordinates are
// measured [scanline, left, right] on the 1774 x 887 sheet. Follow both
// sides of the missing chip instead of filling its mouth with a convex hull.
const kezProfiles=[
 [20,1464,1487],[28,1450,1494],[46,1428,1500],[73,1391,1514],
 [96,1345,1526],[117,1327,1554],[142,1288,1573],[162,1242,1581],
 [189,1206,1583],[215,1192,1592],[238,1171,1596],[256,1153,1603],
 [276,1144,1586],[296,1137,1570],[316,1130,1584],[337,1127,1614],
 [366,1104,1618],[394,1092,1618],[418,1071,1621],[443,1048,1631],
 [470,1037,1632],[493,1027,1634],[522,1014,1628],[546,1008,1633],
 [570,997,1630],[601,1010,1631],[627,1019,1641],[653,1031,1647],
 [670,1044,1649],[687,1045,1637],[710,1045,1630],[732,1052,1620],
 [754,1061,1611],[777,1086,1583],[797,1098,1564],[819,1105,1536],
 [842,1113,1469],[854,1124,1426],[862,1136,1412]
];
const kezGrain=.000108,kezAtlas='art/kez-survey-pair.webp';
function buildKezStone(){
 const m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:kezAtlas};
 // The viewer looks down -Z, with screen right along -X.
 const stops=[0,.039,.092,.18,.29,.44,.59,.72,.84,.925,.974,1],n=stops.length-1;
 const planes=[1,-1].map(side=>kezProfiles.map(([v,l,r],i)=>stops.map((t,j)=>{
  const u=l+t*(r-l),edge=Math.min(u-l,r-u,v-20,862-v);
  const rind=1-smoothStep(clamp(edge/83,0,1));
  const grain=Math.sin(i*2.47+j*5.23+side)*Math.cos(i*1.71-j*.98);
  const z=side>0?19.5+4.5*Math.sin(t*3.13)+.8*Math.sin(v*.013+t*2.3)-7*rind+grain*(.2+1.3*rind):
   -19.4+6*rind+2.2*Math.sin(t*13+v*.016)+1.25*grain;
  const back=side<0?.93:1;
  return [(1324-u)*kezGrain*back,(441-v)*kezGrain*back,z*.001];
 })));
 const [front,back]=planes;
 function face(a,b,c,paint){
  const normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
  for(const p of [a,b,c]){
   m.p.push(...p);m.n.push(...normal);m.c.push(.29,.27,.28);m.e.push(0);
   const [x,y,z]=p;
   if(paint)m.uv.push((1324-x/kezGrain)/1774,(441-y/kezGrain)/887);
   else{
    // An unengraved patch on the left shoulder supplies the cleavage
    // on the back and cut edges. No duplicate numbers on the reverse.
    const u=1095+20*Math.sin(x*251+y*37+z*75),v=550+43*Math.cos(y*198-z*120);
    m.uv.push(u/1774,v/887);
   }
  }
 }
 for(let i=1;i<front.length;i++)for(let j=1;j<=n;j++){
  for(const layer of planes){
   const a=layer[i-1][j-1],b=layer[i-1][j],c=layer[i][j],d=layer[i][j-1];
   if(layer===front){face(a,b,c,true);face(c,d,a,true)}
   else{face(a,d,b,false);face(b,d,c,false)}
  }
 }
 const outline=grid=>[...grid[0],...grid.slice(1).map(row=>row[n]),
  ...grid.at(-1).slice(0,n).reverse(),...grid.slice(1,-1).reverse().map(row=>row[0])];
 const rim=outline(front),base=outline(back);
 const belt=rim.map((p,i)=>{
  const q=V.mix(p,base[i],.4+.15*Math.sin(7*i)),k=1+.022*Math.sin(1.8*i);
  return [q[0]*k,q[1]*k,q[2]];
 });
 for(const [a,b] of [[rim,belt],[belt,base]])for(let j=0;j<a.length;j++){
  const k=(j+1)%a.length;
  face(a[j],b[j],a[k],false);face(a[k],b[j],b[k],false);
 }
 return m;
}
// The optical cradle pitches the same stone toward the inspection lens.
const beckfordCradleTilt=.49;
const beckfordJawFaces=[0,1,2];
function beckfordJawSeat(i){
 const angle=[-2.21,-.17,2.04][i],normal=[Math.sin(angle),0,Math.cos(angle)];
 const origin=V.add([0,-.009,0],V.mul(normal,.065));
 const hit=orientedMeshContact(Landmarks.kezStone(),[0,0,0],V.basis(0,beckfordCradleTilt),1,origin,V.mul(normal,-1));
 return {seat:V.sub(origin,V.mul(normal,hit.distance)),normal:hit.normal};
}
function buildBeckfordBulb(lit,{mesh,tube}){
 const m=mesh(),glass=lit?'#ffe4ad':'#b5b5a4',glow=lit?.77:0;
 for(const [high,low,r0,r1,tone] of [[-.020,-.032,.021,.026,'#8d8174'],[-.032,-.047,.026,.032,glass],[-.047,-.060,.032,.021,glass],[-.060,-.065,.021,.007,glass]]){
   tube(m,[0,high,0],[0,low,0],r0,r1,tone,28,tone===glass?glow:0);
 }
 const switchFoot=[.082*Math.cos(2.1),-.096,.082*Math.sin(2.1)];
 const paddle=V.add(switchFoot,[lit?.016:-.016,-.019,0]);
 tube(m,switchFoot,paddle,.005,.007,'#6e4b36',12);
 return m;
}

const beckfordStoneStops=96;
function buildBeckfordStone(stop,lit){
 const stone=Landmarks.kezStone(),m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:stone.surfaceAtlas};
 const basis=V.basis(stop*2*Math.PI/beckfordStoneStops,beckfordCradleTilt);
 // The irregular shell rotates through a fixed plane of dark material.
 // Carry texture coordinates with every clipped vertex, including slivers
 // smaller than the ordinary ship mesh builder's triangle tolerance.
 const [right,up,forward]=lookAt(beckfordBench.inspectEye,beckfordBench.stone).basis;
 const plane=V.unit(V.sub(up,V.mul(right,1.26)));
 const lamp=V.unit(V.sub(beckfordBench.lamp,beckfordBench.stone));
 const vertex=i=>{
  const v=mountToWorld(stone.p.slice(i,i+3),[0,0,0],basis,1),j=i/3*2;
  return [...v,stone.uv[j],stone.uv[j+1],V.dot(plane,v)];
 };
 function cut(points,level,sign){
  const out=[];
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],d=a[5]-level,e=b[5]-level;
   if(sign*d>=0)out.push(a);
   if(d*e<0)out.push(V.mix(a,b,d/(d-e)));
  }
  return out;
 }
 const levels=[-Infinity,-.0021,-.00089,-.00046,.00046,.0008,.00146,Infinity];
 const rim=lit?[[.17,.10,.19],[.46,.20,.78],[.93,.78,1],[.48,.24,.70],[.32,.15,.51],[.20,.10,.25]]:
   [[.22,.17,.21],[.48,.39,.49],[.62,.50,.63],[.55,.42,.56],[.50,.39,.51],[.32,.25,.32]];
 const dark=rgb('#100e16'),mineral=rgb('#52494a');
 for(let i=0;i<stone.p.length;i+=9){
  const base=[vertex(i),vertex(i+3),vertex(i+6)];
  const lo=Math.min(base[0][5],base[1][5],base[2][5]),hi=Math.max(base[0][5],base[1][5],base[2][5]);
  const normal=mountToWorld(stone.n.slice(i,i+3),[0,0,0],basis,1);
  const shine=Math.max(0,V.dot(normal,lamp)),glow=lit?.42+.53*shine+.37*Math.abs(normal[0]):.10;
  for(let j=0;j<levels.length-1;j++){
   const l=levels[j],r=levels[j+1];
   if(l>=hi||r<=lo)continue;
   let patch=base;
   if(l>lo)patch=cut(patch,l,1);
   if(r<hi)patch=cut(patch,r,-1);
   for(let k=1;k+1<patch.length;k++)for(const v of [patch[0],patch[k],patch[k+1]]){
    m.p.push(v[0],v[1],v[2]);m.n.push(...normal);
    if(!j||j===6){
     m.uv.push(v[3],v[4]);m.c.push(...mineral);m.e.push(lit?.22*shine**3:0);
    }else{
     m.uv.push(-1,-1);
     if(j===3){m.c.push(...dark);m.e.push(0);continue}
     const f=clamp((v[5]-l)/(r-l),0,1),path=clamp(-V.dot(v,forward)/.038,0,1);
     const ramp=j===1?f*f:j===5?1-(1-f)**2:f;
     m.c.push(...V.mix(rim[j-1],rim[j],ramp));
     m.e.push(glow*(.19+.81*path)*(j===1?f*.55:j===2?.55+.45*f:j===4?.43-.30*f:.13*(1-f)));
    }
   }
  }
 }
 return m;
}
function buildBeckfordBulletin(right,{mesh,quad}){
 const m=mesh(),x=right?1.80:1.38;
 m.surfaceAtlas='art/beckford-warrant-screen.webp';
 const point=(u,v)=>[x+.42*u,1.19+.56*v,-1.694+.018*Math.sin(v*Math.PI)*Math.sin((u+(right?1:0))*Math.PI/2)];
 for(let i=0;i<6;i++)for(let j=0;j<7;j++){
   const first=m.p.length;
   quad(m,point(i/6,j/7),point((i+1)/6,j/7),point((i+1)/6,(j+1)/7),point(i/6,(j+1)/7),'#94acad',.13,[1.8,1.43,-2]);
   mapSurfaceTriangles(m,first,m.p.length,(px,y)=>[(Number(right)+.008+.984*(px-x)/.42)*.5,.99-.98*(y-1.19)/.56]);
   const corners=[[i/6,j/7],[(i+1)/6,j/7],[(i+1)/6,(j+1)/7],[i/6,(j+1)/7]];
   const front=corners.map(q=>point(...q)),back=front.map(([x,y])=>[x,y,-1.701]);
   quad(m,...back,'#444842',0,[x+.21,1.47,-1.697]);
   for(const k of [0,1,2,3]){
     if(k===0&&j||k===1&&i!==5||k===2&&j!==6||k===3&&i)continue;
     const l=(k+1)%4;quad(m,front[k],front[l],back[l],back[k],'#47514f',0,[x+.21,1.47,-1.697]);
   }
 }
 return m;
}
let beckfordTableMap;
function beckfordTableLight(travel,visible){
 const density=125;
 if(!beckfordTableMap){
   const w=356,h=126,base=new Uint8Array(w*h).fill(255);
   const map={w,h,x0:-1.42,z0:-.20,density,base,pixels:new Uint8Array(base),revision:0};
   const shade=(...args)=>shadeDeckFootprint(map,base,...args);
   shade(.178,.043,.175,.16,.83);shade(1.102,-.071,.16,.15,.76);
   shade(-.70,.274,.36,.22,.69);shade(.76,.51,.075,.071,.72);
   for(let j=0;j<5;j++)shade(.486+j*.075,-.028+(j%2)*.146,.040,.045,.70);
   for(const x of [-.39,-.30])shade(x,.14,.044,.044,.7);
   for(const z of [.32,.33,.34])shade(-.083,z,.14,.026,.48);
   for(const [x,z] of [[-.87,-.05],[-1.22,.05],[-.71,-.07],[-.35,-.07],[.66,-.035]])shade(x,z,.092,.148,.62);
   beckfordTableMap=map;
 }
 const map=beckfordTableMap,frame=visible?Math.round(travel*24):24;
 if(map.frame!==frame){
   map.frame=frame;map.pixels.set(map.base);map.revision++;
   shadeDeckFootprint(map,map.pixels,.419,-.087,.085,.14,.60*frame/24);
 }
 return map;
}
let beckfordVisit=null;
function beckfordPlate(i){
 if(i<beckfordTalk.door.length)return 'art/beckford-arrival.webp';
 if(i>beckfordTalk.door.length+beckfordTalk.stone.length)return 'art/beckford-alarm.webp';
 return 'art/beckford-lab.webp';
}
function beginBeckfordView(i,speaker,line){
 Art.cache(beckfordPlate(i));
 Art.cache(beckfordPlate(i+1));
 const prior=p.mission.labMoment,age=prior?.line===i?prior.age:0;
 const first=beckfordTalk.door.length;
 // Warm the silent cutaway while Rook tells Van Esch about Kez. The
 // conversation, including saved pilots, never waits for a decoder.
 const previous=beckfordVisit?.insert;
 previous?.pause();
 const insert=i===first||i===first+1?previous||beckfordFilm():null;
 beckfordVisit={i,speaker,line,age:age||0,clock:prior?.clock||0,insert,elapsed:0};
 for(const art of ['beckford-mineral-materials','hearth-motor-pool-metals','beckford-warrant-screen'])
   Art.cache('art/'+art+'.webp');
 setBackdrop('');overlay.style.display='none';renderBeckfordLab(0);
}
function benchDegrees(turn){
 const stop=((turn%beckfordStoneStops)+beckfordStoneStops)%beckfordStoneStops;
 return Math.round(stop*360/beckfordStoneStops)%360;
}
function beckfordReading(view,turn){
 const scale='Stage '+benchDegrees(turn)+'° · ';
 if(!view.observed)return scale+(view.light===false?'Light the lamp to trace the edge':'Turn the stone under the lamp');
 if(p.beckfordOptics)return scale+'Notebook updated · The violet rim fades. The edge stays put.';
 if(turn!==(view.target||0))return scale+'Wait for the stage to stop';
 if(view.light===false)return scale+(view.comparison===turn?'Light the lamp at this angle':'Hold this angle in dim light');
 return scale+'Edge recorded · Dim the lamp without moving the stage';
}
function advanceBeckfordBench(dt){
 const v=beckfordVisit,m=p.mission;
 v.clock+=dt;v.age+=dt;m.labMoment={line:v.i,age:v.age,clock:v.clock};
 const view=m.labBench||{},inspection=view.inspecting&&v.i>=beckfordTalk.door.length;
 const lit=view.light!==false,goal=view.target||0,current=view.position??0;
 // The stage is a heavy geared plate. It starts gently, turns at a hand
 // wheel's pace and slows into each stop.
 const left=goal-current,way=Math.sign(left),pace=Math.min((v.spin||0)+dt*34,14,Math.sqrt(2*22*Math.abs(left))+.35);
 const delta=left?way*Math.min(Math.abs(left),pace*dt):0,turn=delta===left?goal:current+delta;
 v.spin=turn===goal?0:pace;
 if(delta)view.position=turn;
 // The filament takes a moment to warm or die.
 v.lampLevel=v.lampLevel==null?+lit:v.lampLevel+clamp(+lit-v.lampLevel,-dt*3.2,dt*3.2);
 if(inspection&&lit&&delta&&!view.observed){
   view.watched=(view.watched||0)+Math.abs(delta);
   if(view.watched>=8){
     view.observed=true;recordObservation('artifact','kez-stone','Kez Marr’s stone','Examined at Beckford');save();
   }
 }
 if(inspection){
   if(view.observed&&!p.beckfordOptics){
     if(delta||lit)view.dimTime=0;
     if(delta)delete view.comparison;
     if(!lit&&!delta&&view.comparison!==turn){
       view.dimTime=(view.dimTime||0)+dt;
       if(view.dimTime>=.6){view.comparison=turn;save()}
     }
     if(lit&&view.comparison===turn){
       p.beckfordOptics={angle:benchDegrees(turn)};
       log('Beckford · I dimmed the lamp and brought it back up without turning Kez’s stone. The violet rim faded. The dark edge held.');save();
     }
   }
   const meter=ui.querySelector('.hearth-inspection-readout'),reading=beckfordReading(view,turn);
   if(meter&&meter.textContent!==reading)meter.textContent=reading;
 }
 const stop=((Math.round(turn)%beckfordStoneStops)+beckfordStoneStops)%beckfordStoneStops;
 const blend=clamp((view.approach??0)+(inspection?1:-1)*dt/.78,0,1);
 if(m.labBench)view.approach=blend;
 return {turn,stop,lit:v.lampLevel>.5,lamp:smoothStep(v.lampLevel),travel:smoothStep(blend)};
}
function wardMeter(call,dt){
 const time=AudioDeck.recordedTime?.(call.key);
 const volume=time>0?recordedJaw(hearthSpeech[call.key],time):0;
 // A fast attack and slow fall, driven by playback including pauses and replay.
 call.level+=(volume-call.level)*(1-Math.exp(-dt*(volume>call.level?21:6)));
 if(!call.reduced){
  call.needle?.setAttribute('transform','rotate('+(-55+110*call.level)+' 64 48)');
  if(call.paths.length&&call.age<1){
   call.age+=dt;
   const sag=call.age>=1?72:72-59*Math.exp(-5.8*call.age)*Math.cos(15*call.age);
   const d=wardCord(wardRooms[call.room].boat,call.room,sag);
   for(const path of call.paths)path.setAttribute('d',d);
  }
 }
 return volume;
}
function renderBeckfordLab(dt){
 if(!beckfordVisit||!atBeckford())return;
 const v=beckfordVisit,stone=beckfordBench.stone;
 const {turn,stop,lit,lamp,travel:zoom}=advanceBeckfordBench(dt);
 const mouth=v.call?wardMeter(v.call,dt):recordedJaw(hearthSpeech[VoiceBank.key(v.line,v.speaker)],v.age);
 if(renderer.presentingStory){
  if(v.insert&&v.i===beckfordTalk.door.length+1)beckfordScreening(v,dt);
  if(!(p.mission.labBench?.inspecting&&v.i>=beckfordTalk.door.length))
   return renderer.storyFrame(beckfordPlate(v.i));
 }
 const travel=renderer.presentingStory?1:zoom;
 const camera=lookAt(V.mix([.22,1.34,1.28],beckfordBench.inspectEye,travel),
   V.mix([.03,1.205,-.50],stone,travel),.96-.45*travel);
 camera.enclosedWorkroom=true;camera.workLamps=[[...beckfordBench.lamp,.03+1.09*lamp],[-1.56,2.18,.22,.55]];
 const r=renderer,up=V.basis(),loc=laneRoutePort('Beckford Research Station');
 r.fog=null;r.spaceDust=null;r.begin(camera,'art/sky-'+regionArt()+'.webp','#64757c',prefs.quality,null,{pos:[-3000,5000,-6500],directional:true});
 // Translate the actual flight-scale collecting arms into the lab's frame.
 // Its central drum surrounds the camera; the aperture looks out from its skin.
 const scale=(loc?.r||83)*.82;
 const armAxes=V.basis(.4+4*Math.PI/3+Math.PI/2-.13),center=V.add(beckfordBench.port,[0,-.32*scale,.42*scale]);
 for(let j=0;j<3;j++)r.mesh('beckford window collector '+j,()=>Landmarks.collectionStation(j),center,scale,armAxes,17);
 r.mesh('Beckford pressure bulkhead',Landmarks.beckfordBulkhead,[0,0,0],1,up,27);
 r.mesh('Beckford collection laboratory',Landmarks.beckfordLab,[0,0,0],1,up,27,'#ffffff',null,beckfordTableLight(travel,v.i>=beckfordTalk.door.length));
 r.mesh('Beckford stage',Landmarks.beckfordStage,stone,1,V.basis(turn*2*Math.PI/beckfordStoneStops),27);
 r.mesh('Beckford task bulb '+lit,()=>Landmarks.beckfordBulb(lit),beckfordBench.lamp,1,up,27);
 if(v.i>=5){
   for(const right of [false,true])r.mesh('Beckford arrest bulletin '+right,()=>Landmarks.beckfordBulletin(right),[0,0,0],1,up,17);
 }
 const alarm=v.i>=beckfordTalk.door.length+beckfordTalk.stone.length+1;
 if(alarm&&v.clock%1.8<.72)r.glow([2.20,1.07,-1.68],'#f49960',.08);
 const visible=v.i>=beckfordTalk.door.length;
 if(visible)r.mesh('Kez stone '+stop+' '+lit,()=>Landmarks.beckfordStone(stop,lit),stone,1,turn===Math.round(turn)?up:V.basis((turn-Math.round(turn))*2*Math.PI/beckfordStoneStops),27);
 // Only the locked views have a stationary room. The people, alarm glow and
 // switchboard keep drawing over it even while a recorded call is playing.
 if(!r.gl&&r.faces&&(travel===0||travel===1)&&Number.isInteger(turn))camera.fixedRoomCount=r.faces.length;
 const look=visible?stone:[-.70,1.44,-.44],speaker=v.call?wardCalls[p.wardLaunch.line][0]:v.speaker;
 if(r.presentingStory)return r.finish(true);
 const scientist=[.49,0,-.62],rook=[-1.16,0,-.40],kade=[-.51,0,-.425];
 const waist=s=>s<0?V.mix([.318,1.087,-.249],[.419,.846,-.087],visible?travel:1):[.66,.846,-.035];
 const people=[
   {role:'van-esch',pos:scientist,yaw:-.30,seated:true,seatLean:-.19,phase:.28,restHands:true,
    look:alarm?[1.82,1.48,-1.72]:look,grips:waist,jaw:speaker==='Van Esch'?mouth:0},
   {role:'rook',pos:rook,yaw:.63,seatLean:-.27,phase:.31,restHands:true,
    look:visible?stone:V.add(scientist,[0,1.25,0]),grips:s=>[-1.04+.17*s,.846,-.045-.095*s],jaw:speaker==='Elias Rook'?mouth:0},
   {role:'kade',pos:kade,yaw:.24,seatLean:-.33,phase:.66,restHands:true,
    grips:s=>[-.53+.18*s,.846,-.070],
    look:alarm?[1.82,1.48,-1.72]:visible?stone:V.add(scientist,[0,1.20,0]),jaw:speaker==='Kade'?mouth:0}
 ];
 for(const actor of people)arrivalActor(actor,v.clock);
 r.finish(true);
}

// The shot is silent. Van Esch's existing performance supplies the timing
// for the jaw rig in the render and the playback clock in the lab.
const beckfordInsert={start:3.89,fps:25,frames:61};
function beckfordFilm(){
 if(typeof HTMLVideoElement==='undefined'||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return null;
 const film=document.createElement('video');
 film.className='beckford-turn';film.setAttribute('aria-hidden','true');
 film.muted=true;film.playsInline=true;film.preload='auto';
 film.src='assets/cast/beckford-turn.mp4';
 return film;
}
function beckfordScreening(v,dt){
 const film=v.insert,{start,frames,fps}=beckfordInsert;
 // A resumed line plays from the top. Never seek from the cumulative
 // room clock, which also includes time on the switchboard.
 const audio=AudioDeck.recordedTime?.(VoiceBank.key(v.line,v.speaker));
 v.elapsed=audio??(v.elapsed+dt);
 const t=v.elapsed-start;
 if(t<0||t>=frames/fps||v.call||p.mission.labBench?.inspecting||document.hidden||film.error||v.declined){
  if(!film.paused)film.pause();
  if(film.isConnected)film.remove();
  return;
 }
 if(film.readyState<2||film.seeking)return;
 if(Math.abs(film.currentTime-t)>.12){film.currentTime=t;return}
 if(!film.isConnected)ui.prepend(film);
 if(film.paused&&!film.ended){
  film.play().catch(()=>{if(film.isConnected){film.remove();v.declined=true}});
 }
}
function beckfordJawAt(index){
 const [speaker,line]=beckfordTalk.stone[1],take=hearthSpeech[VoiceBank.key(line,speaker)];
 if(!take||take.seconds!==11.04)throw Error('Check the new Van Esch recording before rendering the turn');
 const time=beckfordInsert.start+index/beckfordInsert.fps;
 // Anticipate the vowel slightly. The lower face and beard follow the
 // mandible over several samples rather than tracking every glottal pulse.
 const open=offset=>recordedJaw(take,time+offset);
 return .098*(.16*open(-.048)+.33*open(0)+.32*open(.04)+.19*open(.08));
}
