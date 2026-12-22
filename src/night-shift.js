'use strict';
// Hand traced graphite strokes, including return strokes and pen lifts.
// The clerk's names will eventually be typeset on page 208.
const nightShiftNames=['Lemi','Sarto','Iyer','Voss','Calder','Neves','Oduya','Maren','Quill'];
function nightShiftHand(g,text,x,y,scale,rnd){
 const letters={
  ' ':[6],'.':[4,[1,14,1.4,14.3]],
  F:[12,[5,0,4,13,0,16],[-1,3,1,0,13,0],[0,8,10,7]],
  L:[12,[0,12,7,8,9,-3,5,0,4,11,0,15,1,11,11,16,13,12],[0,8,7,8]],
  M:[17,[-2,14,2,14,3,-3,5,6,6,16,9,8,14,-2,13,8,14,15,17,12]],
  S:[12,[10,5,13,-2,3,1,0,5,12,10,8,14,-3,15,2,9]],
  I:[10,[0,2,2,0,10,0],[6,0,5,13],[0,14,6,12,11,14]],
  V:[12,[-1,3,1,0,4,2,5,16,10,8,11,0,14,3]],
  C:[12,[11,5,12,-1,4,1,-1,9,2,15,10,13]],
  A:[12,[-2,14,2,11,8,0,9,1,10,15,13,13],[0,10,12,8]],
  N:[14,[-1,14,2,14,2,-2,7,8,11,15,12,-1,16,2]],
  O:[14,[10,3,7,-1,1,4,0,12,5,16,13,11,13,3,8,1]],
  Q:[14,[9,1,3,1,-1,10,4,16,13,11,14,0,7,1],[3,12,6,10,12,16,16,13]],
  a:[9,[7,9,5,6,0,10,1,15,6,13,7,6,7,16,10,12]],
  d:[9,[7,9,4,6,0,11,0,15,6,13,9,-2,6,6,7,16,10,12]],
  e:[8,[0,12,7,10,6,7,2,8,0,14,5,15,9,12]],
  f:[8,[-1,11,8,4,7,0,2,2,2,21,-2,24,4,10,8,12],[0,8,9,8]],
  g:[9,[7,8,3,6,-1,11,1,15,7,12,8,7,6,19,1,24,-2,18,10,12]],
  h:[11,[0,10,5,4,4,0,1,2,0,15,6,6,8,8,6,16,11,12]],
  i:[5,[0,11,2,7,1,15,6,12],[2,4,2.3,3.5]],
  l:[5,[0,11,6,4,3,-1,0,4,1,14,5,13]],
  m:[14,[0,10,1,7,0,15,3,8,5,7,5,15,9,7,11,7,11,16,15,12]],
  n:[10,[0,10,2,7,1,15,5,7,7,8,7,16,11,12]],
  o:[8,[5,8,2,7,0,12,2,15,6,13,6,7,4,8,7,11,9,9]],
  r:[8,[0,11,2,7,1,15,3,8,8,7,7,9]],
  s:[7,[0,12,4,8,4,6,6,14,2,15,0,13,5,15,8,12]],
  t:[6,[0,12,4,2,2,11,3,15,7,12],[0,7,7,7]],
  u:[9,[0,10,2,7,1,15,6,13,7,7,7,16,10,12]],
  v:[8,[0,10,2,6,3,17,7,11,7,7,9,10]],
  y:[9,[0,10,2,7,1,14,5,14,8,7,5,20,0,22,-1,19,10,12]],
  0:[11,[8,2,4,0,-1,10,2,15,9,12,10,1,4,2]],
  1:[8,[0,5,5,0,3,15]],2:[11,[1,5,3,-1,12,2,2,13,0,15,11,13]],
  3:[11,[0,2,8,-1,10,3,4,8,11,7,8,14,1,14]],
  4:[11,[6,0,0,9,10,10],[8,3,6,14]],
  5:[11,[11,0,3,1,2,7,7,5,10,10,5,15,0,13]],
  6:[11,[10,0,2,4,0,12,4,15,10,11,8,7,2,9]],
  7:[10,[0,3,1,0,10,0,3,14]],
  8:[11,[7,7,0,10,3,16,11,11,2,5,3,0,10,0,7,7]]
 };
 g.save();g.translate(x,y);g.scale(scale,scale);g.transform(1,-.04+.046*rnd(),-.18-rnd()*.17,1,0,0);
 g.lineCap=g.lineJoin='round';
 for(const ch of text){
  const [advance,...paths]=letters[ch];
  g.save();g.translate(0,rnd()*.65);g.rotate(.07*rnd()-.035);
  for(const curve of paths){
   g.beginPath();g.moveTo(curve[0],curve[1]);
   for(let i=2;i<curve.length-2;i+=2)
    g.quadraticCurveTo(curve[i],curve[i+1],(curve[i]+curve[i+2])/2,(curve[i+1]+curve[i+3])/2);
   g.lineTo(curve.at(-2),curve.at(-1));
   g.strokeStyle='#4e392856';g.lineWidth=1.83;g.stroke();
   g.strokeStyle='#242122eb';g.lineWidth=.81+.36*rnd();g.stroke();
  }
  g.restore();g.translate(advance+.4*rnd(),0);
 }
 g.restore();
}

// Uneven impressions from the same pad. Broken rings loop up toward
// the core, open or double back at the heel, and lose ink at the edges.
function nightShiftPrint(g,x,y,r,rnd){
 g.save();g.translate(x,y);g.rotate(-.52+1.01*rnd());g.scale(r,r*(.88+.32*rnd()));
 const bias=.36*rnd()-.18,dy=rnd()*.32-.12,tilt=rnd()*.4-.2,phase=rnd()*6;
 g.fillStyle='#3222396d';g.beginPath();g.arc(0,0,.96,0,2*Math.PI);g.fill();
 g.lineCap='round';
 for(let i=1;i<=23;i++){
  const d=i/23;
  g.beginPath();
  let lift=true;
  for(let j=0;j<=98;j++){
   const a=j*.064,hy=Math.sin(a),hx=Math.cos(a);
   const ripple=.014*Math.sin(a*5+phase+d*6)+.024*Math.cos(a*3-d);
   const v=d*hy+dy*(1-d)+ripple;
   const u=d*hx+bias*(1-d)+v*v*tilt+ripple*.28;
   if((hy>.62&&i>7&&i<17&&Math.abs(hx-bias)<.14)||rnd()<(i>18?.11:.022)){lift=true;continue}
   if(lift)g.moveTo(u,v);else g.lineTo(u,v);
   lift=false;
  }
  g.lineWidth=.022+rnd()*.018;g.strokeStyle=i<18?'#18182bf0':'#262037c9';g.stroke();
 }
 for(let i=0;i<75;i++){
  const a=rnd()*6.283,d=.87+rnd()*.23;
  g.beginPath();g.arc(d*Math.cos(a),d*Math.sin(a),rnd()*.038,0,6.283);
  g.fillStyle=i%2?'#39243950':'#f1d6a270';g.fill();
 }
 g.restore();
}

let nightSheet;
function nightShiftTexture(){
 if(nightSheet)return nightSheet;
 const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
 const g=sheet.getContext('2d'),rnd=seeded('Coal run / night shift / RM-4473');
 const ink='#30262b',rule='#4c4038ad',red='#8b3526',mono='"Courier New",monospace';
 const fill=(x,y,w,h,c=rule)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 function text(word,x,y,height,w,color=ink,font=mono,spacing=0){
  g.font='bold '+height+'px '+font;g.fillStyle=color;g.letterSpacing=spacing+'px';g.fillText(word,x,y,w);
 }
 function circle(x,y,r,c,w=0){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);
  if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
 }
 function start(cell){
  // Independent atlas quadrants with a paper-coloured gutter. No writing
  // on an adjacent face can bleed into the margins under mip filtering.
  g.save();g.translate(12+(cell%2)*1024,12+Math.floor(cell/2)*1024);
  g.scale(1000/620,1000/720);
  const field=g.createLinearGradient(0,0,622,228);
  const tint=cell===2?
   ['#906946','#edcc9c','#ddc3a0','#cfb694','#99704a']:
   ['#bd926a','#f3cc9f','#ecc9a7','#e1c4a5','#c7a17d'];
  [.01,.146,.52,.918,1].forEach((k,i)=>field.addColorStop(k,tint[i]));
  fill(-7,-8,634,736,field);
  for(let layer=0;layer<4;layer++){
   g.beginPath();
   for(let i=0;i<1400;i++){
    const x=rnd()*620,y=rnd()*720;
    g.moveTo(x,y);g.lineTo(x+rnd()*13,y+4*rnd()-2);
   }
   g.lineWidth=.37+.164*layer;g.strokeStyle=layer%2?'#73502c12':'#ffffdd32';g.stroke();
  }
  for(let j=0;j<420;j++){
   const x=j%2?620-rnd()**4*100:rnd()**4*100;
   circle(x,rnd()*720,.23+3.7*rnd()**5,'#83441f3f');
  }
  if(cell===0)for(let k=0;k<480;k++){
   const a=6.283*rnd(),d=63+2*Math.sin(8*a)+rnd()*11;
   if(a>1.5&&a<3.4)continue;
   circle(154+d*Math.cos(a),636+.76*d*Math.sin(a),rnd()*4.1,'#8f4c1d6b');
  }
  if(cell===1)return;
  // Torn outer fibres, water blooms and the shadow of the sewn gutter.
  const rim=g.createLinearGradient(0,0,620,0);
  for(const [k,c] of [[0,'#451c0ac3'],[.027,'#59301647'],[.081,'#a1692600'],
   [.89,'#a0693300'],[.966,'#4b241442'],[1,'#2b1407bc']])rim.addColorStop(k,c);
  fill(0,0,620,720,rim);
  for(let i=0;i<380;i++){
   const x=rnd()*620,y=rnd()*720,r=8+45*rnd();
   circle(x,y,r,i%3?'#512c1107':'#fff1cc19');
  }
  for(let i=0;i<1180;i++){
   const z=rnd()**2,side=i%2;
   const x=side?620*rnd():i%4?618:2,y=side?(i%4===1?718:3):720*rnd();
   const u=x+(x<310?1:-1)*z*63,v=y+(y<360?1:-1)*rnd()*46;
   const w=.44+1.6*rnd()**3;
   line(x,y,u,v,w,'#55270927');line(x+1,y+w,u+1,v+w,w,'#fff4da59');
  }
 }
 function finish(){
  const edge=g.createLinearGradient(0,0,0,720);
  for(const [k,c] of [[0,'#63331138'],[.06,'#73402100'],[.95,'#67331800'],[1,'#602d184a']])edge.addColorStop(k,c);
  fill(0,0,620,720,edge);
  for(let j=0;j<2300;j++)fill(620*rnd(),720*rnd(),.4+rnd()*2.3,rnd()*1.54,j%4?'#63381422':'#ffffda5e');
  g.restore();
 }
 function line(x,y,u,v,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
 }
 function score(x,y,w){
  line(x,y,x+w,y-8,1.8,'#332425c7');line(x+w*.17,y+2,x+w,y-13,1.3,'#342520bd');
 }
 start(0);
 for(const y of [42,118,123,178,222,265,378,477])fill(56,y,524,1.45);
 text('PUBLIC FREIGHT',79,98,57,471,ink,mono,2.8);
 text('Voy. No.',66,158,17,86);text('RM-984',171,158,23,148);
 text('Tariff',331,158,17,96);text('Freight',431,158,23,132);
 fill(310,123,1.4,55);fill(148,178,1.5,200);
 for(const [i,field] of ['From','To','Cargo'].entries())text(field,65,206+44*i,17,83);
 text('Workers’ block 14',171,208,21,392);
 text(DisplayNames.text('Leeds')+' / Spur 6',171,252,21,391);
 text('PUMP ASSEMBLIES',166,323,39,398,ink,mono,.3);
 score(177,350,355);
 text('Ships',66,404,19,78);text('28',140,447,78,106);
 score(138,465,115);
 fill(268,378,1.7,99);fill(268,427,312,1.2);
 text('Weight (crates)',287,410,16,171);text('11,360',471,410,21,98);
 text('Priority',287,455,16,140);nightShiftHand(g,'A',429,437,1.55,rnd);
 g.save();g.translate(285,542);g.rotate(-.166);
 for(const inset of [0,5]){
  g.strokeStyle=red;g.lineWidth=inset?1:4;g.strokeRect(inset,inset,284-2*inset,76-2*inset);
 }
 text('HALF FARE',15,55,51,259,red,mono,1.3);g.restore();
 for(let k=0;k<12;k++){
  const x=407+k*10;
  if(k%5===4)line(x-46,652,x,623,2.4,ink);
  else line(x,618+rnd()*8,x-8,652+rnd()*5,1.7,ink);
 }
 finish();
 start(1);
 for(const y of [42,118,123])fill(44,y,532,1.52);
 text('PUBLIC REGISTER',56,98,56,507,ink,mono,2.45);
 text('SHIP',65,178,23,86);
 text('PASSENGER NAME',183,180,34,385,ink,mono,.7);
 fill(160,123,1.6,508);
 for(let i=0;i<=7;i++){
  fill(44,203+i*61,532,1.5);
  if(i===7)break;
  text('RM-'+(71+i),54,244+i*61,25,95);
  text('—',314,244+i*61,33,79);
 }
 text('1 / 4',484,678,18,62);
 finish();
 start(2);
 nightShiftHand(g,'Night Shift',149,23,4.32,rnd);
 score(136,108,376);
 for(const x of [262,431])fill(x,123,1.43,540);
 fill(46,123,526,1.51);
 for(let i=0;i<nightShiftNames.length;i++){
  const y=129+60*i;
  fill(46,y+54,518,1.3);
  nightShiftHand(g,nightShiftNames[i],64+rnd()*16,y+2,2.51+.59*rnd(),rnd);
  nightShiftHand(g,'Fam. '+(610+i),280,y+12,1.84+.14*rnd(),rnd);
  if(i%3===1)score(75,y+52,141);
  g.save();
  if(i===1||i===5||i===7){
   const h=y+16;
   for(let j=0;j<46;j++){
    const v=h+rnd()*24;
    line(477+rnd()*10,v,542+18*rnd(),v-3,rnd()*2,'#30253737');
   }
   g.globalAlpha=i===5?.46:.74;
  }
  nightShiftPrint(g,484+rnd()*27,y+25,24+4*rnd(),rnd);g.restore();
 }
 finish();
 // Last quarter of the sheet, in desk coordinates. Warm light grazes
 // the scratches beside the pad, with cool reflected light from the yard.
 g.save();g.translate(1036,1036);g.scale(1000/36,1000/22);g.translate(18,11);
 const pool=g.createLinearGradient(-9,-2,9,1);
 for(const [k,c] of [[0,'#8f6542'],[.2,'#3d322a'],[.7,'#19242a'],[1,'#233e47']])pool.addColorStop(k,c);
 fill(-18.39,-11.24,36.78,22.48,pool);
 g.beginPath();g.rect(-18,-11,36,22);g.clip();
 for(let i=0;i<4400;i++){
  const x=rnd()*31-15.5,y=14*rnd()-7;
  if(Math.abs(x)<6.47&&Math.abs(y)<3.87)continue;
  const len=.034+.762*rnd()**6,a=6.283*rnd();
  line(x,y,x+len*Math.cos(a),y+.47*len*Math.sin(a),.005+.025*rnd()**6,i%2?'#f4bc6b6a':'#100f133d');
 }
 for(let j=0;j<7;j++){
  const k=.028*j;
  circle(-8.41+k,-3.28+k,1.61+k,'#240e0449');
  fill(-8.99+k,-.18,.988*2+k,1.46+k,'#270f0468');
  fill(-6.59+k,-3.92,13.2+k,7.87+k,'#0a0a103b');
  line(6.984+k*.37,-.074,7.863+k*.37,2.264,.31+k,'#0809023c');
 }
 g.restore();
 // Final graphite, raised paper fibre and abrasions cross the typed ink.
 const layer=g.getImageData(0,0,2048,2048);
 if(layer){
  let seed=4473;
  const p=layer.data;
  for(let i=0;i<p.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)|0;
   const noise=(seed>>>24)-128,grain=noise*.123+(noise< -122?(208-p[i])*.38:0);
   p[i]+=grain;p[i+1]+=grain;p[i+2]+=grain;
  }
  g.putImageData(layer,0,0);
 }
 return nightSheet=sheet;
}

// The public return clips into a stiff pivoting file. The arms and the
// print on its face all rotate around one brass shaft along the far edge.
const nightShiftPivot=[3.14,.615,3.795];
function buildNightShift(part,{mesh,box,tube,tri,quad,join,cap,shade,grow}){
 const m=mesh(),rnd=grow(610),tau=2*Math.PI;
 const coal='#181719',navy='#171926',hide='#25312c',paper='#d7b58f',bronze='#734323',
  gold='#e5b36b',copper='#b4723e',brass='#b78953',black='#211d20',wood='#dfac64';
 const block=(x,y,z,w,h,d,c)=>box(m,[x,y,z],[w,h,d],c);
 const rod=(a,b,r,c,n=10,e=0,R=r)=>tube(m,a,b,r,R,c,n,e);
 const disk=(x,y,z,r,h,c,n=18)=>rod([x,y,z],[x,y+h,z],r,c,n);
 const slab=(x,y,z,w,h,d,k,c)=>{
  const row=a=>[[-w/2+k,-d/2],[-w/2,-d/2+k],[-w/2,d/2-k],[-w/2+k,d/2],
   [w/2-k,d/2],[w/2,d/2-k],[w/2,-d/2+k],[w/2-k,-d/2]].map(([s,t])=>[x+s,a,z+t]);
  const a=row(y),b=row(y+h),mid=[x,y+h/2,z];
  join(m,a,b,c);cap(m,a,c,0,mid);cap(m,b,c,0,mid);
 };
 const sides=[-1,1];
 const nx=48,nz=42;
 function page(s,u,v){
  const d=6.076*u,end=Math.pow(2*v-1,12),fore=Math.pow(u,13);
  const crease=.031*Math.sin(1.68*d+s*.92+v*3)+.011*Math.cos(4.23*d+v*7.3);
  const edge=.011*Math.sin(117*u+76*v)+.008*Math.cos(189*v+47*u);
  return [s*(.037+d+fore*(edge-.109*end)),
   .433-.191*Math.exp(-d/.236)+crease+.03*end+fore*(.019+edge),
   3.544-7.088*v+(2*v-1)*(.217*Math.exp(-d/.293)+.75*crease+.046*fore+edge*end)];
 }
 if(part==='freight'||part==='public'||part==='pencil'){
  const cell={freight:0,public:1,pencil:2}[part],s=cell===0?-1:1;
  m.uv=[];m.surfaceAtlas='paper/night-shift';
  const face=(u,v)=>cell===1?
   [.13+6.02*u,.644+.014*Math.sin(u*13+3*v)**2+.018*(2*v-1)**10,3.559-7.14*v]:
   page(s,s<0?1-u:u,v);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const a=i/nx,b=(i+1)/nx,c=j/nz,d=(j+1)/nz;
   const uv=[[a,c],[b,c],[b,d],[a,d]];
   quad(m,...uv.map(v=>face(...v)),paper);
   for(const k of [0,1,2,0,2,3]){
    const [u,v]=uv[k];
    m.uv.push((12+1024*(cell%2)+1000*u)/2048,(12+1024*Math.floor(cell/2)+1000*v)/2048);
   }
  }
 }else if(part==='binding'){
  slab(0,.02,0,13.18,.11,7.85,.172,hide);
  for(const s of sides){
   rod([6.55*s,.11,-3.77],[6.55*s,.11,3.77],.055,hide);
   rod([6.433*s,.137,-3.73],[6.433*s,.137,3.73],.008,brass,6);
   rod([.055*s,.098,-3.86],[.055*s,.098,3.86],.086,bronze);
   for(let i=0;i<280;i++){
    const z=rnd()*7.5-3.75,x=s*(6.25+.296*rnd());
    block(x,.134,z,.006+.026*rnd(),.006,rnd()*.081,shade(brass,.34+.43*rnd()));
   }
   for(const t of sides){
    rod([s*.08,.092,t*3.88],[s*6.43,.092,t*3.88],.06,hide);
    rod([s*.09,.138,t*3.796],[s*6.412,.138,t*3.796],.01,brass,6);
    const row=(h,d)=>[[5.87,3.907],[6.415,3.907],[6.564,3.772],[6.564,3.245],[6.414,3.408],[6.323,3.623]]
     .map(([x,z])=>[s*(x+d),h,t*(z+d)]);
    const a=row(.02,.051),b=row(.178,.043),c=row(.21,.014),mid=[6.416*s,.105,3.706*t];
    join(m,a,b,copper);join(m,b,c,gold);cap(m,c,brass,0,mid);
    disk(s*6.457,.21,t*3.787,.045,.016,bronze,8);
   }
   // Deckled signatures. Match each outer edge to the bowed writing face.
   function contour(u,v,k){
    const [x,y,z]=page(s,u,v),p=k/9;
    const inset=p*(.172+.03*Math.cos(15*u+39*v+5*k)+.028*Math.sin(k+14*u));
    return [x+s*inset*u,y+(.123-y)*p,z+(1-2*v)*inset];
   }
   function edge(u,v,a,b){
    for(let k=0;k<9;k++){
     const c=shade(paper,.44+.41*rnd()+.09*(k%2));
     quad(m,contour(u,v,k),contour(a,b,k),contour(a,b,k+1),contour(u,v,k+1),c,0,[3*s,.215,0]);
    }
   }
   for(let j=0;j<nz;j++)for(const u of [0,1])edge(u,j/nz,u,(j+1)/nz);
   for(let i=0;i<nx;i++)for(const v of [0,1])edge(i/nx,v,(i+1)/nx,v);
  }
 }else if(part==='thread'){
  for(let j=0;j<nz;j++){
   const pin=v=>{const [,y,z]=page(-1,0,v/nz);return [0,y+.059,z]};
   const a=pin(j),b=pin(j+1);
   rod(a,b,.027,bronze,8);
   for(const s of sides)rod([.019*s,a[1]+.02,a[2]],[-.019*s,b[1]+.02,b[2]],.012,s===1?gold:copper,6);
   if(j%3===1)for(const s of sides){
    const [x,y,z]=page(s,.014,j/nz);
    disk(x,y-.012,z,.038,.017,coal,8);rod([x,y,z],[0,a[1]+.064,a[2]],.018,brass,6);
   }
  }
 }else if(part==='return'){
  slab(3.14,.561,-.012,6.213,.075,7.318,.042,bronze);
  slab(3.14,.635,-.012,6.173,.008,7.289,.052,brass);
  slab(3.14,.549,-.013,6.134,.013,7.25,.074,hide);
  for(const x of [.75,5.53]){
   block(x,.618,3.676,.384,.071,.28,copper);
   rod([x-.214,.615,3.795],[x+.214,.615,3.795],.098,gold,16);
   for(let j=-2;j<=2;j++)rod([x+j*.069-.009,.615,3.795],[x+j*.069+.009,.615,3.795],.101,bronze,16);
  }
 }else if(part==='clips'){
  for(const x of [.75,5.53]){
   slab(x,.639,3.518,.436,.057,.458,.042,bronze);
   slab(x,.695,3.512,.406,.027,.448,.053,brass);
   disk(x,.722,3.444,.074,.027,bronze,10);disk(x,.749,3.444,.054,.011,gold,9);
   rod([x-.036,.76,3.427],[x+.036,.76,3.461],.006,black,6);
  }
 }else if(part==='shaft'){
  rod([.177,.615,3.795],[6.099,.615,3.795],.058,bronze,18);
  for(const x of [.324,5.956]){
   slab(x,.003,4.07,.491,.109,.463,.088,coal);
   slab(x,.111,4.09,.373,.412,.212,.042,copper);
   rod([x,.45,4.09],[x,.612,3.795],.113,brass,10);
   rod([x-.16,.615,3.795],[x+.16,.615,3.795],.141,bronze,16);
   for(const s of sides)rod([x+s*.088,.615,3.795],[x+s*.122,.615,3.795],.149,gold,16);
  }
  for(let i=0;i<14;i++){
   const x=5.108+i*.0146;
   rod([x,.615,3.795],[x+.008,.615,3.795],.083,brass,12);
  }
  rod([5.112,.615,3.856],[5.112,.124,4.095],.026,copper,8);
 }else if(part==='patina'){
  m.surfaceAtlas='paper/night-shift';m.uv=[];
  const square=[[0,0],[1,0],[1,1],[0,1]];
  quad(m,...square.map(([x,y])=>[36*x-18,0,11-22*y]),'#263136');
  for(const k of [0,1,2,0,2,3])for(const u of square[k])m.uv.push((1036+1000*u)/2048);
 }else if(part==='steel'){
  block(0,-.31,0,51,.612,27,'#192829');
 }else if(part==='desk'){
  for(let i=0;i<2100;i++){
   const x=23*rnd()-11.5,z=11*rnd()-5.5;
   if(Math.abs(x)<6.53&&Math.abs(z)<3.83)continue;
   const len=.026+.792*rnd()**7,t=tau*rnd();
   tri(m,[x,.001,z],[x+.011,.001,z-.011],[x+len*Math.cos(t),.001,z+len*Math.sin(t)],shade(x<0?brass:hide,.42+.45*rnd()),0,[x,-.1,z]);
  }
  for(const z of [-4.58,-4.51])rod([-15,0,z],[15,0,z],.015,copper,6);
  for(let i=0;i<4;i++)slab(0,.005+i*.003,0,13.623-i*.116,.003,8.261-i*.109,.183,shade(black,1-i*.16));
  disk(-8.41,.001,3.28,1.599,.01,coal,48);
  slab(-8.06,.001,-.486,2.05,.011,1.441,.125,black);
 }else if(part==='lamp'){
  const x=-8.41,z=3.28;
  for(const [a,b,r,c] of [[0,.089,1.578,coal],[.08,.079,1.532,copper],[.15,.072,1.445,gold],[.217,.108,1.417,bronze],
   [.324,.036,1.352,brass],[.35,.064,.391,gold],[.41,.156,.319,copper],[.565,2.886,.216,brass]])
   disk(x,a,z,r,b,c,40);
  for(let i=0;i<6;i++)disk(x+1.128*Math.cos(i*tau/6),.361,z+1.128*Math.sin(i*tau/6),.049,.023,bronze,6);
 }else if(part==='pad'){
  slab(-8.06,.011,-.486,1.982,.241,1.342,.122,bronze);
  slab(-8.06,.25,-.486,1.936,.032,1.292,.102,brass);
  slab(-8.06,.281,-.486,1.817,.029,1.182,.097,coal);
  slab(-8.06,.309,-.486,1.762,.041,1.129,.078,navy);
  for(let j=0;j<84;j++){
   const x=-8.882+1.622*rnd(),z=-.94+.862*rnd();
   tri(m,[x,.351,z],[x+.012,.351,z-.018],[x+.05,.351,z+.023],
    shade('#514151',.53+.39*rnd()),0,[x,0,z]);
  }
  for(const s of sides)for(const k of sides)disk(-8.06+s*.916,.279,-.486+k*.573,.019,.006,bronze,6);
  rod([-9.084,.271,.212],[-7.032,.271,.212],.061,brass);
  const lid=(x,d,h)=>[-8.06+x,.27+.801*d+.598*h,.212+.598*d-.801*h];
  function face(w,d,h,c){
   const front=[lid(-w,.66-d,h),lid(w,.66-d,h),lid(w,.66+d,h),lid(-w,.66+d,h)];
   quad(m,...front,c,0,lid(0,.66,-.16));
  }
  face(.99,.669,0,copper);face(.948,.631,.013,brass);face(.91,.588,.021,black);face(.855,.545,.026,bronze);
  for(let i=0;i<200;i++){
   const a=rnd()*tau,x=.48*rnd()+.23*Math.sin(a),d=.43+.213*Math.cos(a)+.222*rnd();
   const r=.004+.033*rnd();rod(lid(x,d,.027),lid(x,d,.03),r,navy,5);
  }
  for(const x of [-8.723,-7.402])rod([x-.133,.271,.212],[x+.133,.271,.212],.081,black);
  block(-8.06,.141,-1.173,.312,.177,.033,brass);
  for(let i=0;i<44;i++){
   const x=-7.778+(rnd()-.5)*1.08,z=-1.444-rnd()**2*1.41;
   const r=.009+.066*rnd()**4+(i===0?.135:0);
   rod([x,.001,z],[x,.002+r*.39,z],r,navy,10,0,r*.58);
   disk(x-r*.27,.002+r*.39,z+.212*r,r*.115,.004,'#c5ad89',5);
  }
 }else if(part==='graphite'){
  const tip=u=>[6.964+.353*u,.122,.095-.936*u];
  const segment=(a,b,r,R,c)=>tube(m,tip(a),tip(b),r,R,c,6,0,Math.PI/6);
  segment(0,.124,.003,.024,coal);segment(.123,.548,.024,.135,wood);
  segment(.547,1.979,.135,.135,'#e09a39');
  segment(1.978,2.343,.135,.133,copper);segment(2.342,2.527,.13,.111,'#96442a');
  for(const a of [1.996,2.104,2.21,2.299])segment(a,a+.022,.142,.142,gold);
  for(let i=0;i<44;i++){
   const [x,y,z]=tip(.564+1.392*rnd());
   block(x-.052+rnd()*.102,y+.119,z,.016,.007,.023+rnd()*.046,i%3?copper:gold);
  }
  for(let i=0;i<28;i++){
   const x=7.06+rnd()*.73,z=-2.154-rnd()*1.139;
   const r=.02+.112*rnd()**3,a=tau*rnd();
   const pt=(k,b)=>[x+k*Math.sin(a)+b*Math.cos(a),.008+.034*Math.abs(k/r),z+k*Math.cos(a)-b*Math.sin(a)];
   for(const s of sides)quad(m,pt(0,0),pt(s*r,.023),pt(s*r,r),pt(0,r*.69),i%4?wood:copper,0,[x,-.13,z]);
  }
 }else throw Error('Unknown night ledger part '+part);
 return m;
}

function drawNightShift(r,t,index){
 const show=(part,h,mode=42,pos=[0,0,0],axes=V.basis())=>r.mesh('night-shift-'+part,()=>Landmarks.nightShift(part),
  pos,1,axes,mode,'#ffffff',null,null,null,[0,h,0]);
 show('steel',-.31);show('patina',-.01,30);show('desk',0);show('binding',.21);show('freight',.4,30);
 if(index===2)show('pencil',.4,30);
 show('thread',.434);show('shaft',.56);
 const x=index===2?Math.max(0,Math.min(1,(t-.08)/1.52)):0;
 const angle=2.76*x*x*(3-2*x),c=Math.cos(angle),s=Math.sin(angle);
 const axes=[[1,0,0],[0,c,s],[0,-s,c]];
 const offset=V.sub(nightShiftPivot,mountToWorld(nightShiftPivot,[0,0,0],axes,1));
 show('return',.61,42,offset,axes);
 if(c>.01)show('public',.66,30,offset,axes);
 show('clips',.74,42,offset,axes);
 show('lamp',.74);show('pad',.75);show('graphite',.76);
 r.glow([-8.23,.54,3.35],'#ffb859',2.98+.021*Math.sin(t*3));
}
