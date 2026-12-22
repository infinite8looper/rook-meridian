'use strict';
// Willow Reach, municipal salvage counter. The case is sized around the
// skids and end contacts of the very same cells recovered in the field.
const witnessSockets=[{part:'stamp',x:-1.54},{part:'clock',x:1.54}];
const witnessCellScale=.716;
let witnessSheet;
function witnessReaderTexture(){
 if(witnessSheet)return witnessSheet;
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=2048;
 const g=sheet.getContext('2d'),random=seeded('Willow Reach / seals');
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 function pool(x,y,w,h,c){
  g.save();g.translate(x,y);g.scale(w,h);
  const a=g.createRadialGradient(0,0,0,0,0,1);
  a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');
  fill(-1,-1,2,2,a);g.restore();
 }
 // Two independent regions prevent a late page from persisting on replay.
 const ice='#75fff1',gold='#ffc15a';
 for(const reveal of [false,true]){
  const y=reveal?686:0;
  fill(0,y,1614,682,'#051a1b');
  pool(808,y+344,836,390,'#0b393b');
  pool(388,y+182,605,296,'#3ee4c21b');
  function line(text,row,size,w,col=ice){
   g.fillStyle=col;g.shadowColor=col===gold?'#e68a12':'#00dcca';g.shadowBlur=17;
   g.font='bold '+size+'px monospace';g.textAlign='center';g.letterSpacing='4px';
   g.fillText(text,806,y+row,w);
  }
  line('WITNESS READER',154,102,1264);
  line(DisplayNames.text('New London').toUpperCase(),298,96,900,gold);
  line('28 SHIPS    ONE LOT',435,93,1320);
  if(reveal)line('SOLD  6 H BEFORE DEPARTURE',581,83,1384);
  else{
   // Stamp carrier and issue carrier, phase-locked at the index tick.
   for(const s of [-1,1]){
    const color=s<0?ice:gold;
    g.strokeStyle=color;g.shadowColor=color;g.lineWidth=5;g.beginPath();
    for(let i=0;i<=260;i++){
     const f=i/260,u=806+s*(41+606*f);
     const v=y+559+(11+36*Math.sin(f*6.283)**8)*Math.sin(f*102+s*.4)*Math.cos(f*18.61);
     if(i)g.lineTo(u,v);else g.moveTo(u,v);
    }
    g.stroke();
    fill(806+19*s,y+511,4,96,color);
   }
  }
  g.shadowBlur=0;
  for(const h of [196,338,477])fill(114,y+h,1384,6,ice);
  for(let k=0;k<678;k+=5)fill(0,y+k,1611,1.8,'#000e193e');
  for(let i=0;i<3100;i++)fill(12+random()*1582,y+18+random()*650,1+random()*2,1,'#7cdeec13');
 }
 // Worn oiled counter, work lamp pool and foot shadows. Atlas spans
 // x = -12 .. 12, z = 6 .. -4. The platen and paper sit on top.
 fill(0,1374,2048,674,'#322522');
 for(let k=0;k<34800;k++){
  const x=random()*2048,y=1377+random()*666;
  fill(x,y,random()**4*72+1,1+random(),k%3?'#d3aa7336':'#0f151a6d');
 }
 pool(613,1676,320,332,'#ffc051c7');
 pool(1662,1583,538,499,'#2a577883');
 pool(1024,1800,506,328,'#020509f0');
 pool(1454,1807,136,151,'#030303ef');
 pool(637,1814,94,67,'#070404fa');
 pool(531,1696,103,75,'#070404fa');
 for(let k=0;k<23000;k++){
  const x=random()*2047,y=1379+random()*660;
  fill(x,y,random()*2.9,random()*1.84,k%3?'#120e0466':'#e5be7059');
 }
 witnessSheet=sheet;return sheet;
}

function buildWitnessReader(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}){
 const m=mesh(),rnd=grow(26882),tau=2*Math.PI,sign=[-1,1];
 const enamel='#cdbd98',highlight='#fff1c9',shadow='#9f8865',steel='#514a41',iron='#2d2928',
  black='#100f12',rubber='#202025',gold='#dfa452',bronze='#966235',edge='#786550',
  ash='#252628',wax='#74141b',scarlet='#a62a2c';
 const flat=(x,z,y)=>[x,y,z],face=(x,y,d)=>[x,2+.8*y+.6*d,.84+.6*y-.8*d];
 const deck=(x,z,h)=>[x,.88+.20*z+h,z];
 const front=(x,y,h)=>[x,y,-2.95-h];
 const paper=(a,b,h)=>[5.063+.976*a+.218*b,h,-.492+.976*b-.218*a];
 const rod=(a,b,r,c,n=8,e=0,R=r)=>tube(m,a,b,r,R,c,n,e);
 const block=(x,y,z,w,h,d,c)=>box(m,[x,y,z],[w,h,d],c);
 const disk=(p,x,y,h,r,d,c,n=14,e=0,R=r)=>rod(p(x,y,h),p(x,y,h+d),r,c,n,e,R);
 const ring=(p,x,y,h,w,d,k)=>[[-w/2+k,-d/2],[-w/2,-d/2+k],[-w/2,d/2-k],[-w/2+k,d/2],
  [w/2-k,d/2],[w/2,d/2-k],[w/2,-d/2+k],[w/2-k,-d/2]].map(([a,b])=>p(x+a,y+b,h));
 function slab(p,x,y,h,w,d,b,k,c,bevel=0){
  const a=ring(p,x,y,h,w,d,k),z=ring(p,x,y,h+b,w-bevel*2,d-bevel*2,k),inside=p(x,y,h+.5*b);
  join(m,a,z,c);cap(m,z,c,0,inside);cap(m,a,c,0,inside);
 }
 function frame(p,x,y,h,w,d,k,b,c){
  const a=ring(p,x,y,h,w,d,k),z=ring(p,x,y,h,w-2*b,d-2*b,k*.82);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   quad(m,a[i],a[j],z[j],z[i],c,0,p(x,y,h-.12));
  }
 }
 function screw(p,x,y,h,r=.049){
  disk(p,x,y,h,r,.21*r,black,10);
  disk(p,x,y,h+.2*r,r*.83,.31*r,gold,10,0,r*.78);
  const a=rnd()*tau,l=.506*r;
  rod(p(x+l*Math.cos(a),y+l*Math.sin(a),h+.52*r),p(x-l*Math.cos(a),y-l*Math.sin(a),h+.52*r),r*.114,black,5);
 }
 function line(path,r,c,n=7){
  for(let i=1;i<path.length;i++)rod(path[i-1],path[i],r,c,n);
 }
 function mapped(w,h,p,x,y,a,b){
  m.surfaceAtlas='paper/witness-reader';m.uv=[];
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]];
   quad(m,...q.map(([u,v])=>p(u/w,v/h)),'#e2dfd3');
   for(const k of [0,1,2,0,2,3]){
    const [u,v]=q[k];
    m.uv.push((x+a*u/w)/2048,(y+b*(1-v/h))/2048);
   }
  }
 }
 if(part==='signals'||part==='sale'){
  // Convex glass with rounded corners sunk into the brass lip.
  mapped(36,24,(u,v)=>{
   const x=2*u-1,y=2*v-1,k=Math.max(0,(Math.abs(y)-.65)/.35);
   return face(2.378*x*(1-.052*k*k),1.051*y,.164+.078*(1-x*x)*(1-y*y));
  },12,part==='sale'?698:12,1588,658);
 }else if(part==='counter'){
  mapped(24,12,(u,v)=>flat(24*u-12,v*10-4,0),4,1378,2040,665);
 }else if(part==='casing'){
  slab(flat,0,-.043,.001,7.58,5.844,.121,.196,bronze,.041);
  slab(flat,0,-.043,.119,7.48,5.75,.038,.184,black);
  // Inclined rear of the machine, with a rolled return on both sides.
  const profile=[[-.061,.153],[-.061,.86],[1.64,3.067],[2.60,3.067],[2.72,2.927],[2.72,.153]];
  const layer=side=>profile.map(([z,y])=>[side*3.22,y,z]);
  const left=layer(-1),right=layer(1);
  join(m,left,right,enamel);
  for(const s of sign){
   const edgeLayer=profile.map(([z,y])=>[(3.705-.076*y)*s,.17+(y-.15)*.87,z]);
   join(m,s<0?left:right,edgeLayer,enamel);
   cap(m,edgeLayer,shadow,0,[0,1,1]);
   slab(face,3.06*s,.018,.052,.161,2.33,.026,.038,shadow);
   for(const v of sign)screw(face,3.049*s,v*.99,.077,.054);
  }
  slab(face,0,0,-.06,5.998,2.775,.125,.398,enamel,.05);
  slab(face,0,0,.064,5.602,2.512,.073,.294,iron,.012);
  frame(face,0,0,.138,5.534,2.47,.281,.023,edge);
  frame(face,0,0,.141,5.008,2.258,.286,.066,gold);
  slab(face,0,0,.137,4.89,2.175,.025,.286,black);
  frame(face,0,0,.164,4.814,2.136,.241,.04,bronze);
  for(const s of sign){
   rod(face(2.928*s,-1.12,.064),face(2.928*s,1.12,.064),.017,highlight);
   rod(deck(3.613*s,-2.784,.016),deck(3.613*s,-.159,.016),.024,highlight);
   rod(deck(3.541*s,-2.699,.016),deck(3.541*s,-.223,.016),.014,bronze);
  }
  for(const s of sign)for(const a of sign)screw(face,s*2.593,a*1.042,.139,.111);
  slab(flat,0,2.128,3.067,2.651,.825,.052,.073,iron,.025);
  frame(flat,0,2.128,3.121,2.564,.763,.054,.015,bronze);
  for(const s of sign){
   for(let i=0;i<5;i++)slab(flat,.50*s,1.85+i*.134,3.118,.908,.083,.013,.023,black);
   for(const t of sign){
    screw(flat,s*1.151,2.13+.257*t,3.122);
    screw(flat,s*2.75,2.13+.327*t,3.069,.107);
   }
  }
  // The metal key bed has two open wells. No solid slab crosses a cell.
  const strips=[[-2.95,-2.287],[-1.028,-.059]];
  function wedge(x0,x1,z0,z1){
   const end=x=>[[z0,.147],[z0,.88+.20*z0],[z1,.88+.20*z1],[z1,.147]].map(([z,y])=>[x,y,z]);
   const a=end(x0),b=end(x1),mid=[(x0+x1)/2,.203,(z0+z1)/2];
   join(m,a,b,enamel);cap(m,a,shadow,0,mid);cap(m,b,shadow,0,mid);
  }
  for(const [a,b] of strips)wedge(-3.699,3.699,a,b);
  wedge(-.412,.412,-2.287,-1.028);
  for(const s of sign)wedge(2.668*s,3.699*s,-2.287,-1.028);
  for(const s of sign){
   frame(deck,s*1.54,-1.658,.016,2.872,1.735,.138,.025,bronze);
   frame(deck,s*1.54,-1.658,.013,2.818,1.688,.138,.173,iron);
   for(const j of sign)for(const k of sign)screw(deck,s*1.54+1.287*j,-1.657+.693*k,.017,.057);
   for(const z of [-2.63,-.64])screw(deck,s*3.447,z,.004,.064);
   slab(deck,3.167*s,-1.663,.008,.552,1.141,.062,.121,iron);
   for(const [h,r,depth,c,e] of [[.069,.201,.059,bronze,0],[.125,.166,.051,'#f19b0e',.5],[.174,.105,.052,'#ffdc52',.95]])
    disk(deck,3.167*s,-1.663,h,r,depth,c,20,e);
  }
 }else if(part==='controls'){
  for(const [x,w] of [[-1.921,2.11],[.09,1.43],[1.973,1.606]]){
   slab(deck,x,-.54,.004,w,.716,.063,.099,iron,.027);
   frame(deck,x,-.54,.069,w-.112,.613,.059,.015,bronze);
   for(const s of sign)for(const k of sign)screw(deck,x+s*(w*.5-.164),-.54+k*.223,.071,.035);
  }
  for(let i=0;i<4;i++){
   const x=-2.567+i*.437;
   slab(deck,x,-.54,.065,.393,.464,.056,.038,black);
   slab(deck,x,-.54,.121,.338,.397,.163,.034,'#edbf80',.029);
   slab(deck,x,-.54,.282,.28,.337,.023,.031,'#ffe1ac',.012);
  }
  for(const s of sign){
   const x=.09+s*.306;
   for(const [h,r,d,c] of [[.066,.158,.045,black],[.11,.127,.038,gold],[.147,.089,.058,steel]]){
    disk(deck,x,-.54,h,r,d,c);
   }
   const lever=deck(x,-.54,.19),tip=deck(x+.015,-.485,.518);
   rod(lever,tip,.04,bronze,12);
   rod(V.mix(lever,tip,.808),tip,.05,steel,12,0,.069);
   disk(flat,tip[0],tip[2],tip[1]-.016,.069,.055,highlight,14,0,.037);
   const u=1.973+s*.323;
   slab(deck,u,-.54,.061,.448,.361,.154,.031,black,.014);
   slab(deck,u,-.54,.214,.417,.325,.024,.031,bronze);
   slab(deck,u,-.54,.237,.324,.222,.024,.024,'#ffb538');
   block(u,1.038,-.54,.203,.033,.12,'#ffd983');
  }
 }else if(part==='sockets'){
  for(const {x} of witnessSockets){
   block(x,.167,-1.657,2.247,.024,1.248,black);
   for(const s of sign){
    // Each sprung end stop meets a conductive pad. Two felt strips
    // support the lower edges of the transport hoops at y=.213.
    block(x+s*.943,.195,-1.657,.134,.039,.54,rubber);
    block(x+s*1.067,.509,-1.657,.116,.665,.454,iron);
    rod([x+s*1.032,.744,-1.657],[x+s*.999,.744,-1.657],.286,bronze,18);
    for(const k of sign){
     // Clamp shoes run down to the bed and into the wall of each well,
     // clear of the projecting skids even on the forward edge.
     const a=x+s*.532,z=-1.657+k*.582;
     slab(flat,a,z,.176,.294,.153,k===1?.783:.72,.036,bronze,.018);
     slab(flat,a,z,k===1?.956:.89,.251,.111,.026,.023,gold);
    }
   }
   slab(deck,x,-2.467,.01,.794,.352,.132,.04,edge);
   for(const k of sign){
    const a=x+k*.182;
    for(const [z,r,d,c] of [[-2.609,.137,.068,gold],[-2.677,.113,.042,black],[-2.719,.089,.086,edge]])
     rod([a,.468,z],[a,.468,z-d],r,c,14);
    const path=[];
    for(let j=0;j<=12;j++){
     const a=j/12*Math.PI*.5;
     path.push([x+k*.182,.468-.291*(1-Math.cos(a)),-2.789-.268*Math.sin(a)]);
    }
    for(let j=1;j<=11;j++){
     const a=j/11;
     path.push([x+k*.182+Math.sign(x)*(.51-k*.182*Math.sign(x))*a,.177,-3.057-.057*Math.sin(a*Math.PI)]);
    }
    line(path,.063,black,9);
    for(let j=2;j<path.length;j+=2)rod(path[j-1],path[j],.067,steel,8);
   }
   slab(front,x+Math.sign(x)*.53,.176,-.01,.273,.259,.23,.037,bronze,.014);
   screw(front,x+Math.sign(x)*.53,.176,.22,.069);
  }
 }else if(part==='notary'){
  // Turned seal press and its impression on the folded witness copy.
  const press=(h,r,c,d,R=r)=>disk(flat,-4.533,-.56,h,r,d,c,36,0,R);
  for(const [h,r,c,d,R] of [[.001,.618,iron,.091],[.09,.605,bronze,.246],[.333,.574,gold,.043],
   [.373,.427,bronze,.043],[.415,.35,gold,.069],[.477,.293,bronze,.435,.195],[.655,.318,gold,.05],
   [.908,.2,bronze,.379,.281],[1.28,.281,bronze,.235,.432],[1.5,.432,bronze,.133,.445],
   [1.62,.446,gold,.102,.385],[1.719,.385,bronze,.087,.236],[1.805,.236,gold,.046,.094]])press(h,r,c,d,R);
  for(const [h,r] of [[.087,.627],[.37,.516],[.486,.375],[.7,.305],[.978,.245],[1.464,.444]])
   press(h,r,edge,.029);
  slab(paper,0,0,.001,1.879,2.683,.047,.007,'#b99458');
  slab(paper,-.025,.077,.047,1.796,2.604,.042,.012,'#dcbc87');
  for(let i=0;i<148;i++){
   const x=rnd()*1.71-.844,y=rnd()*2.45-1.143;
   tri(m,paper(x,y,.09),paper(x-.014,y+.005,.09),paper(x+.071,y+.009,.09),shade(shadow,.75+rnd()*.57));
  }
  disk(paper,0,0,.088,.675,.083,wax,48);
  for(let i=0;i<38;i++){
   const a=tau*i/38;
   disk(paper,.621*Math.cos(a),.621*Math.sin(a),.09,.085+.052*rnd(),.041+.033*rnd(),shade(wax,.74+.4*rnd()),8);
  }
  disk(paper,0,0,.166,.55,.031,scarlet,44);
  disk(paper,0,0,.195,.513,.018,wax,44);
  function emboss(pairs,w){
   line(pairs.map(([u,v])=>paper(u,v,.225)),w,'#e37465');
  }
  emboss([[-.205,.11],[.205,.11]],.027);
  emboss([[0,.224],[0,-.337]],.031);
  disk(paper,0,.19,.216,.059,.035,'#db776a');
  for(const s of sign){
   emboss([[0,-.35],[s*.117,-.314],[s*.265,-.18],[s*.158,-.196]],.031);
   emboss([[s*.082,-.4],[s*.28,-.314],[s*.401,-.155],[s*.43,.043],[s*.381,.225]],.018);
   for(let k=0;k<4;k++)emboss([[s*(.24+.043*k),-.32+.109*k],[s*(.24+.044*k),-.225+.109*k]],.016);
  }
  emboss([[-.117,.276],[-.156,.383],[-.05,.335],[0,.422],[.05,.335],[.156,.383],[.117,.276],[-.117,.276]],.018);
 }else if(part==='room'){
  block(0,-2.016,1,28,4.018,10,steel);
  block(0,3.32,4.79,26,6.71,.17,black);
  rod([-13,-.04,-4],[13,-.04,-4],.066,bronze);
  for(const s of sign){
   const x=s<0?-7.622:6.475;
   slab(flat,x,2.493,.001,2.578,2.493,.208,.103,iron);
   slab(flat,x,2.493,.207,2.426,2.32,2.134,.125,ash,.085);
   slab(flat,x,2.493,2.339,2.208,2.124,.146,.113,steel);
   const vent=(a,b,h)=>[x+a,b,1.331-h];
   slab(vent,0,1.289,-.047,1.763,1.476,.133,.084,steel);
   for(let j=0;j<7;j++)slab(vent,0,.749+.163*j,.085,1.268,.083,.032,.022,black);
   for(const k of sign)for(const u of sign)screw(vent,k*.741,1.289+u*.599,.117,.071);
   for(let j=0;j<4;j++){
    const h=.293+.365*j,u=s*(4.551-.391*j),c=j%2?steel:iron;
    const path=[[0,h,3.87],[u,h,3.87]];
    for(let i=1;i<=8;i++){
     const a=i/8*Math.PI*.5;
     path.push([u+s*.464*Math.sin(a),h+.464*(1-Math.cos(a)),3.87]);
    }
    path.push([u+s*.464,5,3.87]);
    line(path,.151,c,10);
    for(const y of [2.123,2.62,3.33])rod([u+s*.464,y,3.87],[u+s*.464,y+.116,3.87],.178,bronze,12);
    rod([s*2.986,h,3.87],[s*3.185,h,3.87],.184,bronze);
   }
  }
 }else if(part==='lamp'){
  disk(flat,-5.793,1.258,0,.571,.198,bronze,20);
  disk(flat,-5.793,1.258,.193,.436,.218,steel,20);
  const foot=[-5.793,.306,1.258],joint=[-5.28,2.489,1.654],head=[-4.476,3.312,1.021];
  for(const s of sign){
   const p=joint.map((v,i)=>i===0?v+.112*s:v);
   rod(foot,p,.085,bronze);rod(p,head,.078,steel);
  }
  rod([-5.28,2.489,1.262],[-5.28,2.489,1.91],.286,bronze,24);
  rod([-5.28,2.489,1.245],[-5.28,2.489,1.343],.211,iron,6);
  const point=d=>[head[0]+.319*d,head[1]-.706*d,head[2]-.631*d];
  for(const [a,b,r,R,c,e] of [[-.294,.12,.198,.221,iron],[.105,.28,.266,.599,bronze],
   [.279,.576,.598,.849,steel],[.574,.668,.851,.861,gold],[.667,.688,.819,.79,'#ffc769',.68],
   [.686,.766,.372,.267,'#fff4bf',1]])rod(point(a),point(b),r,c,32,e,R);
 }else throw Error('Unknown witness reader part '+part);
 return m;
}

function drawWitnessReader(r,t,index){
 const put=(part,at,mode=42)=>r.mesh('witness-reader-'+part,()=>Landmarks.witnessReader(part),
  [0,0,0],1,V.basis(),mode,'#ffffff',null,null,null,at);
 put('room',[0,0,4]);
 put('counter',[0,0,0],30);
 put('notary',[0,.244,-.41]);
 put('lamp',[-4.76,2.654,.42]);
 put('casing',[0,1,.9]);
 put('controls',[0,.91,-.54]);
 put(index===2?'sale':'signals',[0,2.139,.663],30);
 for(const {part,x} of witnessSockets){
  r.mesh('claim-buoy-'+part,()=>Landmarks.claimBuoy(part),[x,.744,-1.657],witnessCellScale,V.basis(Math.PI/2),42);
 }
 put('sockets',[0,.65,-2.21]);
 r.glow([-4.236,2.783,.552],'#ffd279',1.197);
 for(const s of [-1,1]){
  const pulse=.5+.5*Math.sin(t*7+(index===2?0:s*1.55));
  r.glow([s*3.167,.762,-1.663],'#ff990d',.196+.173*pulse);
  r.glow([1.973+s*.323,1.061,-.54],'#ffc823',.158+.108*pulse);
 }
}
