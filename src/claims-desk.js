'use strict';
// Second Shift, insurance reader. The phosphor, pencil marks and steel
// bench use different regions of one atlas, with no camera-space lettering.
let claimsSheet;
function claimsDeskTexture(){
 if(claimsSheet)return claimsSheet;
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=2048;
 const g=sheet.getContext('2d'),rand=seeded('Second Shift / wheelhouse');
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function label(text,x,y,size,c,width){
  g.font='bold '+size+'px monospace';g.fillStyle=c;g.fillText(text,x,y,width);
 }
 function stroke(x,y,u,v,c,w){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
 }
 function spot(x,y,w,h,start,end){
  g.save();g.translate(x,y);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,start);grad.addColorStop(1,end);
  rect(-1,-1,2,2,grad);g.restore();
 }
 const cyan='#62faff',amber='#ffba31';
 rect(0,0,1410,740,'#021419');
 spot(694,350,685,400,'#103336','#04242800');
 g.shadowColor='#02d8eb';g.shadowBlur=14;
 label('SECOND SHIFT',112,154,110,cyan,1080);
 for(const y of [209,351,490])rect(83,y,1214,6,'#46ebff');
 label('CARGO STATUS',114,311,77,cyan,597);
 label('RIGHTS SOLD',114,449,77,cyan,610);
 label('SIGNATURE  —',114,589,77,cyan,724);
 g.shadowColor='#ff8c00';label('ABANDONED',809,311,84,amber,453);
 g.shadowBlur=0;
 for(let y=0;y<682;y+=6)rect(0,y,1390,2,'#01212b50');
 spot(140,62,510,310,'#91ffff21','#c3ffff00');
 for(let i=0;i<2300;i++)rect(rand()*1390,rand()*720,rand()*2+1,1,'#b1f1ff23');

 rect(1420,0,628,750,'#e7c190');
 for(let i=0;i<6300;i++)rect(1420+rand()*625,rand()*748,rand()*6,.5+rand()*3,i%2?'#a2653c29':'#fff7dd4a');
 spot(1890,212,340,310,'#ffefd68c','#ffd88d00');
 label('CREW CHECKLIST',1510,143,44,'#45362f',460);
 rect(1493,161,481,3,'#554238');
 ['TOW PREP','SALVAGE SURVEY','RIGHTS TRANSFER','CARGO DISPOSITION','RECORDER ARCHIVE','DEPART CLEARANCE'].forEach((str,i)=>{
  const y=220+70*i;
  g.lineWidth=3;g.strokeStyle='#5d4435';g.strokeRect(1501,y-23,29,29);
  label(str,1554,y,34,'#47392c',418);
  if(i<3){
   stroke(1505,y-14,1517,y-2,'#56412f',4);
   stroke(1517,y-2,1546,y-37,'#56412f',4);
  }
  rect(1484,y+27,493,1,'#7a573e');
 });
 for(const y of [354,617]){
  stroke(1441,y,2025,y+18,'#603d2744',6);stroke(1441,y+4,2025,y+22,'#fffcdd8c',3);
 }

 // Tool marks and worn paint on the bench. Cast shadows stay under the
 // fixed feet of the cradle, terminal and clipboard as the camera moves.
 rect(0,753,2048,1295,'#39485b');
 for(let i=0;i<38500;i++){
  const x=rand()*2048,y=759+rand()*1283,size=1+rand()**6*17;
  rect(x,y,size,rand()*4+1,i%2?'#08152330':'#c2d4cc26');
  if(i%90===0){
   for(let j=0;j<44;j++)rect(x+rand()*22,y+rand()*12,rand()*6,rand()*4,j%3?'#291e1c77':'#e7944880');
   stroke(x,y,x+rand()*62,y+rand()*21,'#d89c7166',1.3);
  }
 }
 spot(514,1780,470,465,'#ffb349cc','#ffaf3100');
 spot(1730,1590,522,485,'#3e91b288','#32729500');
 rect(0,762,2048,525,'#0306098a');
 for(const [x,z,w,d] of [[0,0,6.1,5.1],[4.48,.28,1.8,3.63],[-4.36,-.45,2.26,3.78],[-4.88,1.75,.95,1.12]]){
  g.shadowColor='#010407';g.shadowBlur=42;
  for(let k=0;k<2;k++)rect(1024+(x-w/2)*102,766+(6.33-z-d/2)*128,w*102,d*128,'#0c0e12');
  g.shadowBlur=0;
 }
 claimsSheet=sheet;return sheet;
}

function buildClaimsDesk(part,{mesh,tube,box,tri,quad,join,cap,shade,grow}){
 const m=mesh(),rnd=grow(719926),tau=2*Math.PI;
 const black='#12141a',iron='#302e32',rim='#59504a',steel='#86817c',brass='#a16b37',ochre='#d78a23',
  gold='#ffb02a',cream='#efd09c',ink='#101b25',blue='#304154',rust='#834a2d',paper='#cbaa81';
 // Local coordinates on each plane are right, up the slope, out.
 const deck=(x,v,h)=>[x,.346+.1*(v+2.55)+.995*h,v-.1*h];
 const slope=(x,v,h)=>[x,1.536+.64*v+.768375*h,.34+.768375*v-.64*h];
 const top=(x,v,h)=>[x,2.56+h,v];
 const flat=(x,v,h)=>[x,h,v];
 const clip=(x,v,h)=>[-4.34+.997*x+.077*v,h,-.5+.997*v-.077*x];
 const panel=(x,v,h)=>[4.48+x,.82+v,-1.47-h];
 function rod(a,b,r,c,n=8,e=0,R=r){tube(m,a,b,r,R,c,n,e)}
 function block(x,y,z,w,h,d,c,e=0){box(m,[x,y,z],[w,h,d],c,e)}
 function corners(project,x,v,h,w,d,k){
  const l=w/2,s=d/2;
  return [[-l+k,-s],[-l,-s+k],[-l,s-k],[-l+k,s],[l-k,s],[l,s-k],[l,-s+k],[l-k,-s]]
   .map(([a,b])=>project(x+a,v+b,h));
 }
 function slab(project,x,v,h,w,d,b,k,c,lip=0){
  const a=corners(project,x,v,h,w,d,k),end=corners(project,x,v,h+b,w-2*lip,d-2*lip,k);
  const mid=project(x,v,h+b/2);
  join(m,a,end,c);cap(m,a,c,0,mid);cap(m,end,c,0,mid);
 }
 function disk(project,x,v,h,r,len,c,n=12,e=0,R=r){
  rod(project(x,v,h),project(x,v,h+len),r,c,n,e,R);
 }
 function screw(project,x,v,h,r,bolt=false){
  disk(project,x,v,h,r,.24*r,black);
  disk(project,x,v,h+.23*r,.89*r,.18*r,rim);
  if(bolt){
   disk(project,x,v,h+.4*r,.75*r,.48*r,steel,6);
   disk(project,x,v,h+.87*r,.75*r,.14*r,rim,6,0,.64*r);
  }else{
   disk(project,x,v,h+.4*r,.63*r,.12*r,brass,10);
   rod(project(x-r*.39,v-r*.17,h+.53*r),project(x+r*.39,v+r*.17,h+.53*r),r*.125,black,5);
  }
 }
 function wear(project,x,v,h,w,d,count,c){
  for(let i=0;i<count;i++){
   const a=x+w*(rnd()-.5),b=v+d*(rnd()-.5),r=.003+rnd()**4*.021;
   tri(m,project(a-r,b,h),project(a,b+r*.7,h),project(a+r*1.6,b-r*.4,h),shade(c,.54+rnd()));
   if(r>.018)tri(m,project(a,b,h+.001),project(a+r*.55,b+.3*r,h+.001),project(a+r*.9,b-r*.5,h+.001),steel);
  }
 }
 function curve(points,r,c,n=6){
  for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,c,n);
 }
 function tiles(cols,rows,map,u,v,w,d){
  m.uv??=[];m.surfaceAtlas='paper/claims-desk';
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const uv=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]];
   quad(m,...uv.map(([x,y])=>map(x/cols,y/rows)),'#cee8dd');
   for(const k of [0,1,2,0,2,3]){
    const [x,y]=uv[k];
    m.uv.push((u+w*x/cols)/2048,(v+d*(1-y/rows))/2048);
   }
  }
 }
 if(part==='bench'){
  tiles(16,12,(x,v)=>flat(x*20-10,v*9.98-3.65,0),4,766,2040,1278);
  // Keep the original spacing of the grain past both seams. Only the
  // outermost strip of the steel atlas is free of cast shadows.
  for(const side of [-1,1])for(let i=0;i<3;i++)
   tiles(2,12,(x,v)=>flat(side*(11+2*i)+2*x-1,v*9.98-3.65,0),4,766,204,1278);
 }else if(part==='crt'){
  tiles(36,20,(x,y)=>{
   const u=2*x-1,v=2*y-1;
   const corner=Math.max(0,(Math.abs(v)-.66)/.34);
   return slope(2.32*u*(1-.047*corner*corner),1.064*v,.125+.083*(1-u*u)*(1-v*v));
  },16,16,1356,650);
 }else if(part==='list'){
  tiles(13,25,(x,y)=>{
   const v=3.3*(y-.5),ridge=Math.exp(-Math.abs(v)*11)+Math.exp(-Math.abs(v+1.28)*9)*.6;
   return clip(1.89*(x-.5),v,.138+.024*ridge+.115*(1-y)**15*(1-x));
  },1450,18,565,707);
 }else if(part==='wheelhouse'){
  // The ends of the bench are visible beyond the lamp and cradle on a
  // landscape phone. Run the steel return down to the cabinet doors.
  block(0,-2.64,1.35,32,5.27,10,blue);
  rod([-16,-.056,-3.62],[16,-.056,-3.62],.069,steel,10);
  block(0,3.18,5.26,33,6.7,.2,ink);
  for(let x=-15;x<16;x+=1.62){
   slab((a,b,h)=>[a,b,5.17-h],x,3,0,1.57,5.86,.09,.18,black);
   block(x-.54,3,5.04,.05,5.48,.07,iron);
  }
  for(let x=-14;x<=14;x+=4){
   slab((a,b,h)=>[a,b,-3.65-h],x,-2.56,0,3.94,4.59,.02,.062,ink);
   slab((a,b,h)=>[a,b,-3.67-h],x,-2.56,0,3.83,4.48,.07,.061,blue,.046);
   block(x,-.65,-3.752,1.53,.133,.109,iron);
   rod([x-.68,-.644,-3.851],[x+.68,-.644,-3.851],.068,steel);
  }
  for(const s of [-1,1]){
   for(let j=0;j<5;j++){
    const h=.26+j*.355,k=4.86-j*.148;
    const path=[[s*1.5,h,4.64],[s*k,h,4.64]];
    for(let i=1;i<=10;i++){
     const a=i*Math.PI/20;
     path.push([s*(k+.45*Math.sin(a)),h+.45*(1-Math.cos(a)),4.64]);
    }
    path.push([s*(k+.45),5,4.64]);
    curve(path,.155,j%2?rim:black,10);
    for(let i=0;i<4;i++)rod([s*(k+.45),2.55+i*.63,4.64],[s*(k+.45),2.72+i*.63,4.64],.186,j%2?brass:steel);
    rod([s*4,h,4.64],[s*3.83,h,4.64],.169,brass);
   }
   const x=s*6.5;
   block(x,.94,3.2,2.3,1.88,2.8,iron);
   block(x,1,1.75,2.19,1.56,.19,blue);
   for(let j=0;j<11;j++)block(x-.81+j*.16,1.07,1.64,.071,.92,.05,black);
   for(const a of [-1,1])for(const b of [-1,1])rod([x+a*.94,1+b*.64,1.66],[x+a*.94,1+b*.64,1.6],.055,steel);
  }
 }else if(part==='console'){
  // Folded case follows the key bed, inclined CRT and vented return.
  const outline=[[-2.55,.055],[-2.55,.346],[-.89,.512],[1.57,2.56],[2.46,2.56],[2.55,2.46],[2.55,.055]];
  const layer=(x,k)=>outline.map(([z,y])=>[x,y+(1.3-y)*k,z*(1-k)]);
  const mid=[0,1,0],left=layer(-2.91,0),right=layer(2.91,0);
  join(m,left,right,ochre);
  for(const s of [-1,1]){
   const b=layer(3.024*s,.071);
   join(m,s<0?left:right,b,'#b06c1d');cap(m,b,ochre,0,mid);
   const side=(a,v,h)=>[s*(3.022+h),v,a];
   slab(side,1.27,.82,0,1.65,1.17,.042,.13,brass);
   for(let j=0;j<5;j++){
    slab(side,1.27,.45+.186*j,.04,1.46,.132,.032,.041,black);
    slab(side,1.27,.5+.186*j,.072,1.42,.036,.044,.008,rim);
   }
   for(const v of [-1,1])screw(slope,2.612*s,1.29*v,.014,.202,true);
   screw(deck,2.63*s,-2.201,.005,.205,true);
  }
  block(0,.031,.0,5.85,.067,4.98,black);
  block(0,.215,-2.552,1.55,.249,.026,iron);
  for(const s of [-1,1])rod([s*.668,.216,-2.56],[s*.668,.216,-2.612],.057,black);
  slab(top,0,2.043,0,2.645,.708,.049,.082,iron);
  for(let i=0;i<4;i++)slab(top,0,1.83+.139*i,.047,2.05,.084,.021,.035,black);
  for(const s of [-1,1])for(const v of [-1,1])screw(top,1.177*s,2.043+v*.242,.049,.044);
  wear(top,0,2.05,.002,5.68,.83,550,iron);
  // Screen seat and raised steel surround, open through the centre.
  slab(slope,0,0,-.027,5.226,2.656,.143,.34,black);
  const bezel=[[5.218,2.647,.119,.332,iron],[5.14,2.576,.171,.306,rim],[4.89,2.365,.174,.238,iron],[4.712,2.218,.163,.212,black],[4.57,2.075,.118,.22,black]];
  let last;
  for(const [w,d,h,k,c] of bezel){
   const a=corners(slope,0,0,h,w,d,k);
   if(last)for(let i=0;i<8;i++){
    const j=(i+1)%8;
    quad(m,last[i],last[j],a[j],a[i],c,0,slope(0,0,-.01));
   }
   last=a;
  }
  for(const s of [-1,1]){
   for(const k of [-1,1])screw(slope,2.522*s,k*.849,.169,.056);
   wear(slope,s*2.765,0,.016,.24,3.07,334,iron);
   wear(slope,0,s*1.46,.017,5.61,.22,336,rust);
  }
  wear(deck,0,-1.72,.006,5.72,1.45,656,iron);
 }else if(part==='keys'){
  slab(deck,0,-1.711,-.016,4.991,1.277,.064,.135,black);
  slab(deck,0,-1.711,.045,4.891,1.183,.036,.115,rim);
  slab(deck,-1.048,-1.68,.074,2.545,.792,.025,.081,black);
  for(let i=0;i<6;i++){
   const x=-2.08+i*.412;
   slab(deck,x,-1.7,.088,.392,.582,.26,.034,shade(cream,.8+.17*rnd()),.035);
   slab(deck,x,-1.7,.347,.322,.512,.025,.022,cream,.018);
   wear(deck,x,-1.7,.374,.221,.419,12,brass);
  }
  for(let i=0;i<2;i++){
   const x=.634+.56*i;
   slab(deck,x,-1.711,.081,.464,.937,.084,.051,black);
   slab(deck,x,-1.751,.163,.374,.746,.071,.039,iron);
   for(const s of [-1,1]){
    slab(deck,x+s*.17,-1.55,.162,.046,.468,.51,.009,'#a22417');
    rod(deck(x+s*.17,-1.333,.674),deck(x+s*.17,-1.772,.674),.02,'#ff7e4a');
   }
   slab(deck,x,-1.549,.668,.383,.467,.051,.027,'#c23a25');
   wear(deck,x,-1.549,.721,.35,.42,32,rust);
   disk(deck,x,-1.94,.229,.111,.046,brass);
   disk(deck,x,-1.94,.273,.091,.037,black);
   rod(deck(x,-1.94,.307),deck(x+.034,-1.85,.595),.049,steel,10);
   disk(deck,x+.034,-1.85,.552,.055,.076,'#c0b9a9');
   const l=1.756+.438*i;
   disk(deck,l,-1.746,.076,.219,.082,black,24);
   disk(deck,l,-1.746,.154,.195,.049,brass,24);
   disk(deck,l,-1.746,.202,.167,.064,'#a5560e',24,.36,.147);
   disk(deck,l,-1.746,.264,.133,.029,'#ff830c',24,.74);
   disk(deck,l,-1.746,.291,.083,.014,'#ffe066',18,1);
  }
  for(const v of [-2.175,-1.24])for(const x of [-2.272,.244,1.544,2.28])screw(deck,x,v,.08,.057);
  wear(deck,0,-1.711,.083,4.578,1.11,439,iron);
 }else if(part==='holder'){
  slab(flat,4.48,.33,.001,1.81,3.66,.153,.119,rim);
  slab(flat,4.48,.33,.149,1.651,3.41,.046,.086,black);
  for(const s of [-1,1]){
   const x=4.48+s*.706;
   slab(flat,x,.336,.154,.192,3.056,.283,.03,iron);
   for(const z of [-1.01,.302,1.66]){
    slab(flat,x,z,.411,.193,.391,.515,.03,steel,.036);
    slab(flat,x,z,.918,.113,.305,.024,.018,z===.302?gold:rim);
   }
   for(const z of [-1.345,2.007])screw(flat,x,z,.155,.093);
  }
  for(const z of [-.65,1.195]){
   slab(flat,4.48,z,.194,1.152,.316,.182,.045,black);
   for(const s of [-1,1]){
    const a=[4.48+s*.37,.315,z],b=[4.48+s*.575,.592,z];
    rod(a,b,.094,iron);
   }
  }
  slab(panel,0,-.498,-.32,1.349,.461,.258,.04,iron);
  slab(panel,0,-.498,-.072,1.19,.391,.034,.062,rim);
  for(const s of [-1,1]){
   const x=s*.245;
   disk(panel,x,-.493,-.059,.16,.056,black);
   disk(panel,x,-.493,-.004,.136,.146,brass,18);
   disk(panel,x,-.493,.137,.115,.105,iron);
   for(let i=0;i<6;i++)disk(panel,x,-.493,.011+.027*i,.143,.012,steel,18);
   const path=[];
   for(let j=0;j<=32;j++){
    const a=j/32,angle=a*2.74;
    path.push([4.48+x-(1.22+x*.65)*(1-Math.cos(angle)),
     .329-.244*Math.sin(a*Math.PI*.5),-1.7-(1.029+x)*Math.sin(angle)-.93*a*a]);
   }
   curve(path,.071,black,9);
   for(let j=3;j<=25;j+=5)rod(path[j-1],path[j],.078,j===13?brass:iron,10);
   const end=path.at(-1);
   disk(flat,end[0],end[2],.001,.101,.029,iron,12);
   rod(end,[end[0],.023,end[2]],.073,black);
  }
  slab(flat,3.147,-3.061,0,.208,.839,.2,.022,rim);
  for(const s of [-1,1])screw(flat,3.147,-3.061+s*.334,.202,.049);
 }else if(part==='spare'){
  const body=(z,r,l,c,n=40)=>disk(panel,0,0,z,r,l,c,n);
  body(-3.17,.503,2.916,'#c55816');
  body(-1.776,.508,.389,'#dfbb84');
  for(const z of [-3.199,-.661]){
   body(z,.578,.417,black);
   body(z+.041,.585,.062,steel);
   body(z+.348,.585,.057,rim);
   for(let i=0;i<26;i++){
    const a=tau*i/26;
    const x=.574*Math.cos(a),v=.574*Math.sin(a);
    disk(panel,x,v,z+.052,.04,.286,i%4?iron:rim,6);
   }
  }
  for(const z of [-2.774,-2.701,-.806,-.724])body(z,.517,.043,steel);
  body(-.245,.474,.029,rim);
  body(-.217,.43,.036,black);
  slab(panel,0,-.073,-.188,.738,.339,.061,.048,rim);
  slab(panel,0,-.073,-.129,.652,.275,.031,.048,black);
  for(let i=0;i<6;i++)slab(panel,(i-2.5)*.103,-.069,-.097,.055,.193,.027,.008,gold);
  for(const s of [-1,1])screw(panel,.207*s,.2,-.18,.048);
  const chip=(a,z)=>panel(.505*Math.cos(a),.505*Math.sin(a),z);
  for(let i=0;i<530;i++){
   const a=rnd()*Math.PI,z=-.85-rnd()*1.78,k=.005+.018*rnd()**3;
   tri(m,chip(a,z),chip(a+k,z-k),chip(a-k,z-1.5*k),rnd()>.2?iron:gold);
  }
 }else if(part==='clipboard'){
  slab(clip,0,0,.001,2.148,3.811,.064,.105,rim);
  slab(clip,0,-.06,.065,1.973,3.443,.041,.018,paper);
  slab(clip,0,-.012,.104,1.944,3.315,.031,.012,cream);
  for(const x of [-.974,.974])for(const z of [-1.748,1.748])screw(clip,x,z,.067,.049);
  slab(clip,0,1.738,.071,.839,.247,.217,.068,iron);
  slab(clip,0,1.608,.19,1.02,.388,.109,.038,brass);
  for(const x of [-.38,.38])screw(clip,x,1.542,.302,.049);
  slab(clip,0,1.748,.279,.376,.156,.415,.022,brass);
  disk((x,v,h)=>clip(x,1.671-h,v),0,.524,-.002,.104,.012,iron);
 }else if(part==='lamp'){
  const pivot=[-5.11,2.89,1.54],neck=[-3.96,3.121,.742];
  disk(flat,-5.07,1.84,.003,.494,.309,black,20);
  disk(flat,-5.07,1.84,.308,.381,.193,brass,20);
  rod([-5.07,.41,1.84],pivot,.143,iron);
  for(const s of [-1,1])rod([pivot[0],pivot[1]+s*.113,pivot[2]],[neck[0],neck[1]+s*.113,neck[2]],.101,brass);
  rod([-5.11,2.89,1.21],[-5.11,2.89,1.78],.319,black,20);
  rod([-5.11,2.89,1.18],[-5.11,2.89,1.27],.18,brass,6);
  const socket=d=>[neck[0]+.48*d,neck[1]-.612*d,neck[2]-.628*d];
  rod(socket(-.33),socket(.19),.221,iron,18);
  rod(socket(.15),socket(.38),.304,brass,28,0,.651);
  rod(socket(.361),socket(.646),.651,ochre,28,0,.811);
  rod(socket(.627),socket(.699),.821,brass,28);
  rod(socket(.692),socket(.706),.758,'#ffa43e',28,.8);
  rod(socket(.703),socket(.778),.448,'#fff4ad',28,1,.31);
 }else throw Error('Unknown wheelhouse part '+part);
 return m;
}
function drawClaimsDesk(r,t,signed){
 const put=(name,mode,at)=>r.mesh('claims-desk-'+name,()=>Landmarks.claimsDesk(name),[0,0,0],1,V.basis(),mode,'#ffffff',null,null,null,at);
 put('wheelhouse',42,[0,0,4]);
 put('bench',30,[0,0,0]);
 put('console',42,[0,1.36,.44]);
 put('keys',42,[0,.73,-1.63]);
 put('crt',30,[0,1.686,.223]);
 put('holder',42,[4.48,.504,-.11]);
 put('spare',42,[4.48,.914,-.25]);
 put('clipboard',42,[-4.34,.043,-.5]);
 put('list',30,[-4.34,.165,-.5]);
 put('lamp',42,[-4,2.86,.51]);
 r.glow([-3.55,2.602,.211],'#ffbf65',1.184);
 // The second bulb pulses during the signature lookup. The name stays blank.
 for(let i=0;i<2;i++){
  const size=i&&signed?.149+.078*Math.cos(6.4*t):.172;
  r.glow([1.756+.438*i,.733,-1.778],'#ff970e',size);
 }
}
