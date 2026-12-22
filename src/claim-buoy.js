'use strict';

// Under Seal. This is the same recorder family as the orange spare in
// the wheelhouse, still housed in its impact rails for a vacuum recovery.
const claimPulseLamps=[[-1.03,1.36,-4.15],[1.03,1.36,-4.15]];
function buildClaimBuoy(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}){
 const m=mesh(),tau=2*Math.PI,signs=[-1,1],wreck=part==='body',stamp=part==='stamp';
 const rnd=grow(wreck?7032:stamp?7033:7034);
 const orange='#de5a14',oxide='#9e3911',hot='#f48128',cream='#ead2a1',ochre='#ce902d',
  black='#13161b',rubber='#232329',iron='#424450',steel='#747680',alloy='#acaaa1',rust='#803b22',
  brass='#ab6931',gold='#ffb840',ice='#bdf2f9';
 if(part==='foil'){
  const a=[-.9,0,-.35],b=[.75,.06,-.48],c=[.45,0,.58],d=[-.66,.32,.26];
  quad(m,a,b,c,d,orange,.16);
  quad(m,a,d,c,b,alloy,.08);
  return m;
 }
 const slab=(x,y,z,w,h,d,c,e=0)=>box(m,[x,y,z],[w,h,d],c,e);
 const bar=(a,b,r,c,n=8,e=0)=>tube(m,a,b,r,r,c,n,e);
 const axial=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
 const drum=(a,r,y)=>[-r*Math.sin(a),y,-r*Math.cos(a)];
 const socket=x=>(a,r,z)=>[x+r*Math.cos(a),r*Math.sin(a),z];
 // Trace a lathe profile. Traversing a segment backwards also turns
 // the normals inward for the bore of a bay or the back of a torn plate.
 function turn(coord,rows,n=32,first=0,end=n){
  for(let i=first;i<end;i++){
   const a=tau*i/n,b=tau*(i+1)/n;
   for(let j=1;j<rows.length;j++){
    const [z,r]=rows[j-1],[Z,R,col,smooth=false,e=0]=rows[j];
    const k=m.n.length;
    quad(m,coord(a,r,z),coord(b,r,z),coord(b,R,Z),coord(a,R,Z),col,e);
    if(!smooth)continue;
    const dz=Z-z,dr=r-R,h=Math.hypot(dz,dr);
    for(const [index,t] of [a,b,b,a,b,a].entries()){
     const normal=V.sub(coord(t,dz/h,dr/h),coord(t,0,0));
     for(let c=0;c<3;c++)m.n[k+index*3+c]=normal[c];
    }
   }
  }
 }
 // Chips sit just above individual flat facets. Avoid both floating
 // marks on the silhouette and flicker when viewed along the cylinder.
 function chips(coord,r,n,count,start,end,first=0,last=n){
  for(let i=0;i<count;i++){
   const facet=first+Math.floor(rnd()*(last-first)),a=tau*facet/n;
   const p=(u,y)=>V.mix(coord(a,r,y),coord(a+tau/n,r,y),u);
   const u=.02+.67*rnd(),w=.026+.28*rnd()**3,y=start+(end-start)*rnd(),h=(end-start)*(.002+.027*rnd()**4);
   tri(m,p(u,y),p(u+w,y+.08*h),p(u+.15*w,y+h),rnd()<.65?rust:rnd()<.7?steel:black);
  }
 }
 if(!wreck){
  // Ceramic inner jacket, paper seal band and four steel lock rings.
  turn(axial,[[-1.14,.41],[-.89,.484,oxide],[-.75,.484,orange,true],
   [-.733,.485,brass],[-.31,.484,orange,true],[-.302,.487,alloy],
   [.043,.487,cream,true],[.05,.484,brass],[.96,.484,orange,true],[1.15,.413,oxide]],40);
  chips(axial,.487,40,520,-.74,.769);
  for(const s of signs){
   const z=1.106*s;
   turn(axial,[[z-.207,.452],[z-.182,.562,steel],[z-.148,.562,alloy],
    [z-.135,.544,iron],[z+.135,.544,rubber],[z+.148,.562,iron],[z+.182,.562,steel],
    [z+.207,.452,iron]],32);
   for(let i=0;i<26;i++){
    const a=tau*i/26;
    bar(axial(a,.543,z-.141),axial(a,.543,z+.141),.042,i%4?iron:steel,5);
   }
   for(const d of [.796,.859])bar([0,0,d*s-.019],[0,0,d*s+.019],.503,d>.8?steel:iron,32);
   bar([0,0,1.29*s],[0,0,1.355*s],.454,iron,32);
   bar([0,0,1.353*s],[0,0,1.367*s],.411,black,32);
   // Two stand-off rings tied by four long diagonal skids.
   const seat=1.314*s;
   turn(axial,[[seat-.072,.44],[seat-.072,.713,steel],[seat-.044,.742,alloy],
    [seat+.054,.742,iron],[seat+.072,.703,rubber],[seat+.072,.442,steel],[seat-.072,.44,iron]],24);
   for(let i=0;i<12;i++){
    const a=tau*i/12;
    bar(axial(a,.626,1.38*s),axial(a,.626,1.397*s),.039,brass,6);
   }
   for(const k of signs)bar([k*.199,.212,s*1.36],[k*.199,.212,s*1.389],.054,alloy,6);
  }
  for(let i=0;i<4;i++){
   const a=tau*(i+.5)/4;
   const guard=(u,r,z)=>[r*Math.cos(a)-u*Math.sin(a),r*Math.sin(a)+u*Math.cos(a),z];
   const ring=(z,w,r)=>[guard(w,r,z),guard(-w,r,z),guard(-w,.613,z),guard(w,.613,z)];
   const shoulders=[ring(-1.29,.156,.747),ring(-.76,.156,.747),ring(-.57,.081,.698),ring(.57,.081,.698),ring(.76,.156,.747),ring(1.29,.156,.747)];
   for(let j=1;j<shoulders.length;j++)join(m,shoulders[j-1],shoulders[j],j===3?iron:steel);
   for(const z of [-1.23,-.83,.83,1.23])bar(guard(0,.721,z),guard(0,.773,z),.042,rubber,6);
   for(const s of signs)bar(guard(.147,.701,.776*s),guard(.147,.701,1.242*s),.048,ochre);
  }
  slab(0,-.082,-1.372,.684,.33,.029,alloy);
  slab(0,-.082,-1.389,.638,.279,.011,rubber);
  for(let i=0;i<6;i++)slab((i-2.5)*.096,-.082,-1.397,.056,.186,.006,gold,.17);
  // Rear seal tab, single for the stamp and double for the time cell.
  for(const x of stamp?[0]:[-.124,.124])slab(x,-.05,1.382,.131,.35,.036,cream);
  // The scrap dealer can tell them apart without reading a serial.
  // The seal tab sits on a rectangular shield, the other bears a timer.
  const stud=(x,h,z,r,c)=>bar([x,h,z],[x,h+.018,z],r,c,10);
  for(const x of [-.31,.31]){
   const end=z=>[x,.386,z];
   bar(end(-.59),V.add(end(-.59),[0,.027,0]),.047,rubber);
   bar(end(.692),V.add(end(.692),[0,.027,0]),.047,steel);
  }
  if(stamp){
   slab(0,.462,.447,.422,.093,.448,iron);
   slab(0,.511,.447,.393,.018,.412,orange);
   const seal=[[0,.604],[.139,.39],[.079,.298],[-.081,.298],[-.135,.39],[0,.604]];
   for(let j=1;j<seal.length;j++){
    const p=([x,z])=>[x,.524,z];
    bar(p(seal[j-1]),p(seal[j]),.014,black,6);
   }
   slab(0,.528,.399,.178,.021,.026,black);
   slab(0,.528,.452,.025,.021,.11,black);
  }else{
   bar([0,.443,.454],[0,.515,.454],.23,iron,24);
   bar([0,.514,.454],[0,.535,.454],.212,alloy,24);
   bar([0,.534,.454],[0,.542,.454],.178,black,24);
   for(let i=0;i<12;i++)stud(.153*Math.cos(tau*i/12),.538,.454+.153*Math.sin(tau*i/12),.008,cream);
   bar([-.054,.549,.452],[.107,.549,.527],.009,cream);
   bar([0,.55,.454],[.026,.55,.313],.008,orange);
   stud(0,.543,.454,.018,gold);
  }
 }else{
  // Two true bores in the front of the buoy. Connect a round aperture
  // to each corner of the square cassette. No false fronts across the bays.
  for(const s of signs){
   const x=1.03*s,port=socket(x);
   const corner=a=>port(a,1.03/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),-4.04);
   for(let i=0;i<32;i++){
    const a=tau*i/32,b=tau*(i+1)/32;
    quad(m,corner(a),port(a,.961,-4.04),port(b,.961,-4.04),corner(b),iron,0,[x,0,-3.6]);
   }
   turn(port,[[-1.2,.821],[-3.82,.829,black,true],[-3.86,.85,iron],[-3.93,.85,rubber],
    [-3.95,.818,steel],[-3.98,.818,iron],[-4.12,.825,steel],[-4.14,.88,rubber],
    [-4.124,.946,alloy],[-4.04,.961,steel]],32);
   // A slotted pressure sleeve with a hard seat for the impact frame.
   for(let j=0;j<5;j++){
    const z=-1.51-.41*j;
    turn(port,[[z,.83],[z,.819,iron],[z-.041,.819,rubber],[z-.067,.831,iron]],32);
   }
   for(const k of signs){
    slab(x,.943*k,-4.064,.427,.216,.195,iron);
    slab(x,.917*k,-4.176,.328,.129,.044,brass);
    for(let j=-1;j<=1;j++)slab(x+.092*j,.917*k,-4.213,.061,.088,.038,alloy);
   }
   bar([x,0,-1.2],[x,0,-1.071],.93,rubber,32);
   for(let i=0;i<16;i++){
    const a=tau*(i+.5)/16;
    bar(port(a,.915,-4.101),port(a,.915,-4.157),.035,i%3?iron:brass,6);
   }
   for(let i=0;i<4;i++){
    const a=tau*i/4;
    bar(port(a,.826,-3.69),port(a,.826,-1.19),.034,brass);
    const b=tau*(i+.5)/4;
    bar(port(b,1.26,-4.013),port(b,1.26,-4.094),.093,steel,6);
    bar(port(b,1.26,-4.086),port(b,1.26,-4.107),.053,black,6);
   }
   slab(x,0,-1.27,.84,.43,.19,iron);
   for(let i=0;i<6;i++)slab(x+(i-2.5)*.107,0,-1.383,.061,.22,.037,gold,.34);
   // Insulated pulse indicators, one above each receptacle.
   bar([x,1.36,-3.92],[x,1.36,-4.07],.239,black,12);
   bar([x,1.36,-4.056],[x,1.36,-4.11],.192,alloy,12);
   bar([x,1.36,-4.105],[x,1.36,-4.15],.144,ice,12,.6);
   slab(s*2.12,0,-3.04,.14,2.08,2.01,iron);
   if(s>0)for(const k of signs){
    for(const x of [-2.06,-1.61,-.55,0,.55,1.61,2.06]){
     bar([x,k*1.243,-4.056],[x,k*1.243,-4.105],.073,iron,6);
     bar([x,k*1.243,-4.102],[x,k*1.243,-4.128],.039,rubber,6);
    }
    slab(0,k*1.35,-2.47,4.38,.646,3.092,iron);
    slab(0,k*1.36,-4.024,4.42,.603,.086,steel);
   }
  }
  // Leave a 72 degree gap in the rotating drum for the cassette. The
  // shell below it has split along rivet lines and peeled outwards.
  const n=60;
  turn(drum,[[-2.94,3.55],[3.17,3.55,orange,true]],n,6,54);
  for(const [a,b] of [[-2.94,-1.52],[1.58,3.17]])turn(drum,[[a,3.55],[b,3.55,orange,true]],n,-6,6);
  chips(drum,3.557,n,1205,-2.8,3.04,6,54);
  chips(drum,3.559,n,213,1.68,2.83,-6,6);
  chips(drum,3.559,n,218,-2.89,-1.74,-6,6);
  // Smoke stain on the fractured panel above the vacant slots.
  for(let i=0;i<120;i++){
   const a=(rnd()-.5)*1.39,h=2.68-.86*rnd()**3,r=3.571;
   tri(m,drum(a,r,h),drum(a+.031*rnd(),r,h+.043),drum(a,r,h+.22*rnd()),rust,0,[0,h,0]);
  }
  slab(0,2.22,-3.553,.638,.425,.073,iron);
  for(let i=0;i<5;i++)slab(0,2.083+.066*i,-3.587,.543,.036,.044,rubber);
  const band=(y,r,width,col)=>{
   turn(drum,[[y,3.49],[y,r-.034,rubber],[y+.035,r,steel],[y+width-.034,r,col],
    [y+width,r-.034,alloy],[y+width,3.47,iron]],n);
  };
  band(-2.27,3.677,.317,steel);band(2.79,3.686,.405,steel);
  for(const y of [-1.33,.98,2.19])turn(drum,[[y,3.558],[y+.026,3.558,rust]],n,6,54);
  const tether=(path,r,col,k=6)=>{
   for(let i=1;i<path.length;i++)bar(path[i-1],path[i],r,col,k);
  };
  for(let j=0;j<n;j+=3){
   const a=tau*j/n;
   if(j<6||j>54)continue;
   const start=drum(a,3.548,-2.89),end=drum(a,3.548,3.13);
   bar(start,end,.018,rust,5);
   for(const y of [-2.64,-1.72,.81,1.58,2.62])bar(drum(a,3.53,y),drum(a,3.6,y),.05,iron,6);
   if(j%6)continue;
   for(const y of [-2.09,2.99]){
    bar(drum(a,3.64,y-.38),drum(a,3.64,y+.39),.139,iron,4);
    for(const h of [-.25,.25])bar(drum(a,3.69,y+h),drum(a,3.807,y+h),.061,alloy,6);
   }
   if(j===6||j===54)continue;
   for(let i=0;i<9;i++){
    const angle=a-.012+.044*rnd(),h=-2.42+rnd()*5.11;
    tri(m,drum(angle,3.57,h),drum(angle+.02,3.57,h+.025),drum(angle+.011,3.57,h+.36*rnd()),oxide,0,[0,h,0]);
   }
  }
  // A cutter skipped diagonally down the casing. Reflect the peeled
  // metal on one edge of the cut and leave the charred undercoat in it.
  const flake=grow(15803);
  function gouge(angle,y,length,width,slope){
   const sections=18;
   let previous;
   for(let i=0;i<=sections;i++){
    const t=i/sections,a=angle+slope*(t-.5),v=y-length*t;
    const w=width*(.31+.69*flake())*(.11+Math.sin(t*Math.PI));
    const row=[drum(a-w,3.566,v),drum(a-.67*w,3.58,v),drum(a+w*.21,3.56,v),
     drum(a+w*.55,3.59,v),drum(a+w*.72,3.59+.8*w*flake(),v),drum(a+w,3.563,v)];
    if(previous){
     const paint=[rust,rubber,iron,i%3?alloy:cream,oxide];
     for(let j=0;j<5;j++)quad(m,previous[j],previous[j+1],row[j+1],row[j],paint[j],0,[0,v,0]);
    }
    previous=row;
   }
  }
  gouge(.914,1.81,3.43,.102,.39);
  gouge(1.66,-.31,.78,.047,-.13);
  gouge(2.86,.92,1.89,.092,-.49);
  gouge(4.56,2.16,2.32,.163,.58);
  gouge(5.31,-.58,1.74,.095,.21);
  // Split skirt. Triangulate both sides of the curled sheets and give
  // the broken edge some thickness. Retain an exposed inner crash cage.
  const edge=Array.from({length:n},(_,i)=>{
   const a=i*tau/n;
   const h=-3.87+.392*Math.sin(a*4)+.48*(rnd()-.49)+1.08*Math.max(0,Math.cos(a*3))**4;
   return [3.47+rnd()*.32,Math.min(-3.037,h),h-.74*rnd()**4];
  });
  const foot=(i,q,k)=>drum(i*tau/n,edge[i%n][0]-q,edge[i%n][k]);
  for(let i=0;i<n;i++){
   const a=i*tau/n,b=(i+1)*tau/n,p=drum(a,3.55,-2.94),q=drum(b,3.55,-2.94);
   const u=foot(i,0,1),v=foot(i+1,0,2),U=foot(i,.062,1),W=foot(i+1,.062,2);
   quad(m,u,v,q,p,i%7?shade(orange,.65+.42*rnd()):cream,0,[0,-3.21,0]);
   quad(m,p,q,W,U,rust);quad(m,U,W,v,u,alloy);
   const tip=foot(i,0,2);
   tri(m,p,u,tip,steel,0,[0,-3.21,0]);
   if(i%4===0)tri(m,u,v,drum(a+.056,edge[i][0]+.19,edge[i][1]-.49*rnd()),iron,0,[0,-3.21,0]);
  }
  for(const [y,r] of [[-3.14,3.06],[-4.32,2.65],[-5.25,1.48],[-5.91,.96]]){
   turn(drum,[[y,r-.18],[y,r,iron],[y+.13,r,steel],[y+.13,r-.18,iron],[y,r-.18,rubber]],32);
  }
  // Positive radial ties keep the lower cage attached where the
  // fractured cladding no longer reaches it.
  for(let i=0;i<12;i++){
   const a=tau*i/12;
   bar(drum(a,3.06,-2.62),drum(a,3.57,-2.62),.107,steel,6);
   if(i%2===0)bar(drum(a,.76,-5.74),drum(a,1.42,-5.12),.064,steel);
   tether([drum(a,3.08,-2.49),drum(a,2.55,-4.24),drum(a,1.41,-5.16),drum(a,.88,-5.85)],.107,iron,5);
   bar(drum(a,2.56,-4.21),drum(a,2.72,-4.21),.054,ochre,6);
  }
  tube(m,[0,-5.78,0],[0,-2.31,0],.82,1.44,rubber,24);
  bar([0,-6.31,0],[0,-5.68,0],.597,iron,16);
  tube(m,[0,-6.7,0],[0,-6.3,0],.35,.751,steel,12);
  bar([0,-6.93,0],[0,-6.5,0],.16,rubber);
  for(let i=0;i<3;i++)bar([0,-6.17+.162*i,0],[0,-6.11+.162*i,0],.72,brass,16);
  // A scorched, white refractory hood. The opening below the bent
  // support reveals ribs and a blackened core rather than open sky.
  tube(m,[0,3.04,0],[0,4.68,0],3.32,2.35,rubber,32);
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n;
   const broken=i<4||i>55;
   const h=broken?3.34+.72*rnd():4.66;
   const r=3.55-.45*(h-3.19);
   turn(drum,[[3.19,3.55],[h,r,shade(cream,broken?.52+.34*rnd():.9+.12*rnd())],
    [h,r-.085,steel],[3.18,3.44,iron]],n,i,i+1);
   if(broken){
    bar(drum(a,3.29,3.16),drum(a,2.47,4.64),.042,steel,5);
    tri(m,drum(a,2.91,4.66),drum(b,2.91,4.66),drum(a,3.08,4.51-.16*rnd()),iron,0,[0,3.61,0]);
   }
   if(i%5===0)bar(drum(a,3.55,3.18),drum(a,r,h),.023,iron,5);
  }
  for(let j=0;j<6;j++){
   const a=(j-2.5)*.125;
   tether([drum(a,3.23,3.47),drum(a+.044,3.38,3.84),drum(a-.041,3.17,4.16),
    drum(a+.049,3.18,4.44),drum(a,2.88,4.69)],.022,j%2?brass:iron,5);
  }
  bar([0,4.62,0],[0,4.76,0],2.92,iron,40);
  bar([0,4.73,0],[0,4.87,0],2.59,steel,40);
  bar([0,4.84,0],[0,5.11,0],1.37,rubber,24);
  const mast=t=>[.55*t,4.91+t,-.32*t];
  bar(mast(0),mast(2.21),.411,iron,16);
  for(const s of signs)tether([[.47*s,5.07,-.5],[.56*s+.28,5.43,-.59],[.91+.46*s,6.67,-1.02],
    [1.18+.36*s,7.06,-.98]],.038,brass);
  for(let i=0;i<5;i++)bar(mast(.21+.43*i),mast(.296+.43*i),.607,steel,14);
  for(const s of signs){
   bar([.4*s,4.94,-.22],[1.629*s,4.69,.12],.126,steel);
   const tip=[2.61*s,5.56,.02];
   bar([s*.61,5.03,0],[s*.61,5.25,0],.094,alloy);
   bar([s*1.92,4.82,0],[s*2.33,5.518,.02],.047,iron);
   tether([[s*.61,5.21,0],[1.47*s,5.34,0],tip],.071,iron);
   if(s>0){
    // Dish and feed arm are bent in the same plane as the support.
    const normal=V.unit([.41,.21,.04]);
    const up=V.unit(V.cross(normal,[0,0,1])),across=V.cross(normal,up);
    const dish=(a,r,d)=>V.add(tip,V.add(V.mul(normal,d),
     V.add(V.mul(up,r*Math.cos(a)),V.mul(across,r*Math.sin(a)))));
    turn(dish,[[.13,.016],[.17,.26,iron],[.34,.597,steel],[.39,.622,iron],
     [.412,.615,alloy],[.198,.26,alloy,true],[.175,.014,steel]],24);
    bar(tip,dish(0,0,.728),.047,iron);
    bar(dish(0,0,.633),dish(0,0,.74),.11,brass);
   }
   else tether([tip,[-2.77,5.9,-.07],[-2.62,6.45,-.31]],.032,steel);
  }
  tube(m,mast(2.04),mast(2.29),.554,.446,cream,16);
  // Scored cover, still held by a hinge on the starboard edge.
  const door=(u,v,w=0)=>[2.18+.51*u+.86*w,v,-4.11-.86*u+.51*w];
  const doorCore=door(1.32,0);
  for(const k of signs){
   const w=k*.074;
   quad(m,door(0,-1.4,w),door(2.93,-1.4,w),door(2.93,1.4,w),door(0,1.4,w),k<0?iron:oxide,0,doorCore);
   bar(door(0,1.41*k),door(2.94,1.41*k),.111,steel,6);
   bar(door(0,.72*k,-.106),door(2.88,.72*k,-.106),.052,steel,6);
   for(let j=0;j<9;j++)bar(door(.19+.296*j,1.26*k,-.07),door(.19+.296*j,1.26*k,-.11),.041,brass,6);
   bar(door(0,k*.42),door(0,k*1.08),.169,alloy,10);
   bar(door(2.79,k*.25,-.118),door(2.79,k*1.32,-.118),.124,orange,5);
  }
  for(const x of [.09,2.39])bar(door(x,-1.39,-.088),door(x,1.39,-.088),.071,iron);
  for(let i=0;i<120;i++){
   const u=.086+2.62*rnd(),v=(rnd()-.5)*2.54;
   tri(m,door(u,v,-.081),door(u+.045,v+.032,-.081),door(u+.019,v+.077,-.081),i%3?rust:steel,0,doorCore);
  }
  bar(door(0,-1.44),door(0,1.44),.097,iron);
  bar(door(2.94,-1.45),door(2.94,1.46),.102,oxide);
  // Ceramic insulation has failed outside the pressure doors, exposing
  // separate copper wires where the salvage tool cut through the loom.
  for(let i=0;i<2;i++){
   const x=-1+i,lead=[[x,-1.03,-3.92],[x,-1.14,-4.35],[x+.22,-1.67,-4.49],
    [x+.62,-2.21,-4.28],[1.37,-2.32-i*.27,-4.13],[2.19,-2.52-i*.28,-4.06],[2.63,-2.63-i*.21,-3.96]];
   for(let j=1;j<lead.length;j++){
    const a=lead[j-1],b=lead[j];
    bar(a,b,.117,i?brass:iron);
    bar(a,V.mix(a,b,.23),.138,i?steel:alloy);
   }
   for(let j=0;j<7;j++){
    const p=lead.at(-1),mid=V.add(p,[rnd()*.46,.4*(rnd()-.5),rnd()*.37]);
    tether([p,mid,V.add(mid,[rnd()*.49,.95*(rnd()-.65),rnd()*.43])],.022,j%2?brass:steel,5);
   }
  }
  for(const s of signs){
   for(const k of [0,.42]){
    tether([[-3.1*s,2.62,-.76+k],[-3.91*s,1.84,-.87+k],[-4.13*s,-.22,-.51+k],[-3.81*s,-2.41,-.79+k],[-2.95*s,-3.3,-1.04+k]],.071,k?iron:brass);
   }
   bar([s*3.73,.12,-.69],[s*3.73,1.37,-.69],.294,iron,12);
   for(const y of [.26,1.22])bar([3.26*s,y,-.69],[4.014*s,y,-.69],.124,steel,8);
  }
 }
 for(let i=0;i<m.p.length;i+=3){
  if(m.e[i/3]>0)continue;
  const deep=wreck&&m.p[i+2]>-3.99&&m.p[i+2]<-1&&Math.abs(m.p[i])<1.95&&Math.abs(m.p[i+1])<.984;
  const factor=deep?.27:.89;
  for(let k=0;k<3;k++)m.c[i+k]*=factor;
 }
 m.canvasDepth=true;
 m.surfaceTexture='art/material-hull.webp';
 m.materialScale=wreck?.34:.89;
 return m;
}

function drawClaimBuoy(r,pos,basis,part='body'){
 // Canvas uses its local depth buffer for torn edges and the open bores.
 r.mesh('claim-buoy-'+part,()=>Landmarks.claimBuoy(part),pos,1,basis,r.gl?0:8);
}
