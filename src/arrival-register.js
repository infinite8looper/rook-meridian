'use strict';
// Juneau, page 208. Typeset against the 1240 by 720 unfolded paper,
// independently of the camera. All wear and ink follow its deformation.
let arrivalRegisterPaper;
function arrivalRegisterTexture(){
 if(arrivalRegisterPaper)return arrivalRegisterPaper;
 const sheet=document.createElement('canvas');
 sheet.width=2976;sheet.height=1728;
 const g=sheet.getContext('2d'),rand=seeded('Juneau / RM-4473'),tau=2*Math.PI;
 const print='#252432',seal='#813123',ink='#173b71',rule='#334359c4';
 g.scale(2.4,2.4);
 function rect(x,y,w,h,c=rule){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function text(word,x,y,size,width,font='Georgia, serif',c=print,spacing=0){
  g.letterSpacing=spacing+'px';g.font='bold '+size+'px '+font;g.fillStyle=c;g.fillText(word,x,y,width);
 }
 function circ(x,y,r,c,w){
  g.beginPath();g.arc(x,y,r,0,tau);
  if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
 }
 function line(x,y,u,v,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
 }
 // Warm lamp across the left side, with reflected yard light on the right.
 const wash=g.createLinearGradient(0,180,1240,440);
 for(const [u,c] of [[0,'#e9b77e'],[.15,'#f2dac1'],[.398,'#dfc6a4'],[.51,'#e0bd92'],[.61,'#ecd7b6'],[1,'#b7a994']])wash.addColorStop(u,c);
 rect(0,0,1240,720,wash);
 for(let i=0;i<5700;i++){
  const x=rand()*1240,y=rand()*720;
  line(x,y,x+rand()*17,y+rand()*4-2,.33+rand()*.62,i%2?'#6a3b2119':'#ffffdf2d');
 }
 // Frayed, dark edges and old water damage concentrate at the fore-edge.
 for(let i=0;i<1600;i++){
  const far=i%2?1240:0,dx=rand()**4*168;
  circ(Math.abs(far-dx),rand()*720,.45+rand()**5*5,i%7?'#55281916':'#7b421d40');
 }
 // Broken ridges in the paper where the ends of a page have been
 // turned and pressed flat. Vary the length and direction of each fold.
 for(let i=0;i<1940;i++){
  const x=i%2?rand()*1240:i%4?1238:2,y=i%2?(i%3?717:3):720*rand();
  const dx=(x<620?1:-1)*rand()**2*76,dy=(y<360?1:-1)*rand()**3*61;
  const w=.4+rand()**3*2.5;
  line(x,y,x+dx,y+dy,w,'#58260b15');line(x,y+w,x+dx,y+dy+w,w,'#fff9d932');
 }
 for(let k=0;k<3;k++)for(let i=0;i<310;i++){
  const x=rand()*1240,y=k?681+rand()*31:rand()*28;
  line(x,y,x+12+rand()*44,y+10*(rand()-.5),.82,'#a5764332');
 }
 g.beginPath();g.moveTo(0,72);g.lineTo(53,0);g.lineTo(0,0);g.closePath();
 g.fillStyle='#d89b64';g.fill();
 line(0,73,53,0,2.4,'#653625be');line(0,70,51,0,2.2,'#ffefc8');
 for(let i=0;i<860;i++){
  const a=rand()*tau,r=75+rand()**2*12+2.7*Math.sin(6*a);
  if(a>.96&&a<3.37&&i%15)continue;
  circ(141+r*Math.cos(a),643+r*.78*Math.sin(a),.6+rand()**2*3,'#8c471844');
 }
 for(const s of [-1,1])for(let i=2;i<48;i+=4){
  const x=620+s*8.65,y=i*15;
  circ(x,y,4.76,'#60381680');circ(x,y,2.82,'#2a2019');
 }
 const mono='"Courier New",monospace',serif='Georgia,serif';
 function compass(x,y){
  circ(x,y,27,print,1.55);circ(x,y,6,print,1);
  for(let j=0;j<8;j++){
   g.save();g.translate(x,y);g.rotate(j*tau/8);
   const r=j%2?14:24;
   g.beginPath();g.moveTo(0,0);g.lineTo(-4,4);g.lineTo(0,r);g.fillStyle=print;g.fill();
   line(0,r,4,4,.85,print);if(!(j%2))rect(-.76,27,1.52,7,print);g.restore();
  }
 }
 for(const x of [30,665]){
  const right=x>620;
  for(const y of [47,52,117,122,198,202,236,240])rect(x,y,545,y%2?.99:1.34);
  compass(x+46,85);
  text('MERIDIAN SHIPPING REGISTRY',x+97,82,16.6,309,serif,print,1.16);
  text('INTERSYSTEM MARITIME  •  CREW DIRECTIVES',x+97,103,11,309,mono,print,.86);
  rect(x+433,63,1.3,47);
  text('REG. No.',x+453,75,12,83,mono,'#58251e',.87);
  text('RM-4473',x+445,96,16.4,91,serif,'#5f251d',.66);
  text(right?'SECOND REGISTER':'FREIGHT REGISTER',x+34,170,27,396,serif,print,3.07);
  rect(x+436,140,1.52,37);text('PG. 208',x+460,166,16,81,serif,print,.86);
  for(const [col,label] of right?[[32,'NO.'],[135,'NAME']]:[[22,'NO.'],[93,'VOY.'],[184,'CARGO'],[470,'COUNT']]){
   text(label,x+col,225,12,77,serif,print,1.27);
  }
  for(let j=0;j<10;j++)rect(x,239+j*33.66,right&&j===9?397:545,1.05);
  if(right)rect(x,596,364,1.28);
  for(const col of right?[96]:[62,151,436])rect(x+col,202,1.18,right?395:343);
 }
 const names=['Lemi, T.','Sarto, M.','Iyer, K.','Voss, E.','Calder, R.','Neves, A.','Oduya, P.','Maren, L.','Quill, J.'];
 const rows=[['Rations (crates)',428],['Medical (cases)',96],['Machinery (units)',12],
  ['Habitats (modules)',6],['Personal Effects (crates)',287],['Housing (kits)',34],
  ['Passengers (manifest)',618],['Refugees (provisional)','—']];
 for(const [i,name] of names.entries()){
  const y=262+i*33.66;
  text(String(610+i),698,y,18,57,mono,print,.9);
  text(name,795,y,18,292,mono,print,.62);
  if(!rows[i])continue;
  const [cargo,count]=rows[i],c='#30282adf';
  text(String(611+i),45,y,17.6,48,mono,c);
  text(i===7?'RM-77A':'RM-'+(71+i),107,y,17.4,68,mono,c);
  text(cargo,202,y,16.5,253,mono,c,.26);
  text(String(count),544-10*String(count).length,y,17,47,mono,c);
 }
 function wornBorder(w,h){
  g.strokeStyle=seal;g.lineWidth=2;g.strokeRect(0,0,w,h);
  g.lineWidth=.76;g.strokeRect(3,3,w-6,h-6);
 }
 g.save();g.translate(307,539);g.rotate(-.144);g.globalAlpha=.83;
 wornBorder(191,44);
 text('REOPENED',17,31,27,163,serif,seal,2.58);g.restore();

 // Elliptical port mark with an anchor, two laurel sprays and a shallow
 // impression left where the rubber didn't touch the buckled paper.
 g.save();g.translate(1135,580);g.rotate(-.12);g.scale(1,.77);g.globalAlpha=.87;
 circ(0,0,78,seal,2.3);circ(0,0,74.5,seal,.88);
 for(let i=0;i<7;i++){
  g.save();g.rotate((i-3)*.243);text('ARRIVAL'[i],-6,-49,16,16,serif,seal);g.restore();
 }
 text('RM–77A',-41,56,21,92,serif,seal,1.7);
 circ(0,-33,3.4,print,1.8);line(-11,-24,11,-24,3.1,print);rect(-2,-30,4,43,print);
 for(const s of [-1,1]){
  g.save();g.scale(s,1);g.fillStyle=print;
  g.beginPath();g.moveTo(-1,17);g.quadraticCurveTo(16,6,18,-4);
  g.lineTo(22,-2);g.lineTo(20,-13);g.lineTo(12,-4);g.lineTo(16,-6);
  g.quadraticCurveTo(10,6,-1,6);g.fill();
  for(let i=0;i<8;i++){
   g.save();g.rotate(1.3-i*.18);g.translate(36,0);
   for(const side of [-1,1]){
    g.beginPath();g.moveTo(0,5);g.quadraticCurveTo(side*6,2,side*6,-5);g.fill();
   }
   g.restore();
  }
  g.restore();
 }
 g.restore();
 // Fountain pen. Trace each contact separately to retain the open loop
 // of the six, the long downstroke of the B and the descending y.
 g.lineJoin=g.lineCap='round';
 function pen(w,x,y,...curves){
  g.beginPath();g.moveTo(x,y);
  for(const c of curves)g.bezierCurveTo(...c);
  g.lineWidth=w+2.1;g.strokeStyle='#20386138';g.stroke();
  g.lineWidth=w;g.strokeStyle=ink;g.stroke();
 }
 pen(1.95,706,558,[696,563,689,584,698,581],[707,578,710,563,696,574]);
 pen(1.9,715,569,[719,567,723,562,725,560],[721,569,717,575,713,581]);
 pen(1.94,743,559,[737,553,725,573,734,570],[740,569,744,560,744,558],[741,571,735,583,726,583]);
 pen(2.15,799,555,[786,562,798,546,824,544],[850,541,827,558,811,564],
  [846,553,820,584,788,584],[779,584,782,578,787,580]);
 pen(2.87,817,549,[805,561,799,580,787,583]);
 pen(1.96,843,569,[839,560,820,578,830,577],[835,577,843,570,845,568],[836,580,845,578,855,571],
  [869,561,883,534,866,551],[859,558,844,581,858,577],[873,572,867,565,861,570],[864,574,873,573,880,568]);
 pen(2.19,880,568,[866,586,888,571,891,567],[883,582,872,599,863,596],[851,590,897,566,923,572]);

 // The leaves shade each other across the sewn gutter. Diffuse grain
 // and flecks cross the ink too, including the outer edge of both stamps.
 const image=g.getImageData(0,0,sheet.width,sheet.height);
 if(image){
  const pixels=image.data,w=sheet.width,h=sheet.height;
  const shade=new Float32Array(w);
  for(let x=0;x<w;x++){
   const d=Math.abs(x-w/2)/2.4;
   shade[x]=1-.67*Math.exp(-d/23)-.33*Math.exp((d-620)/19)-.044*Math.cos(d/36);
  }
  let n=318;
  const fibres=new Float32Array(w);
  for(let k=0,j=0;k<pixels.length;k+=4,j++){
   n=(Math.imul(n,1664525)+1013904223)|0;
   const x=j%w,y=j/w,a=shade[x]*Math.min(1,.7+Math.min(y,h-y)*.006);
   const noise=(n>>>24)-128;
   fibres[x]=.69*fibres[Math.max(0,x-1)]+.21*fibres[x]+noise*.036;
   const grain=noise*.105+fibres[x]+(noise< -124?(212-pixels[k])*.35:0);
   for(let i=0;i<3;i++)pixels[k+i]=pixels[k+i]*a+grain;
  }
  g.putImageData(image,0,0);
 }
 return arrivalRegisterPaper=sheet;
}

function buildArrivalRegister(part,{mesh,tube,box,tri,quad,shade,grow}){
 const m=mesh(),rand=grow(208),tau=Math.PI*2;
 const brass='#be8c4b',gold='#ecbd72',rust='#73502a',coal='#221f20',linen='#26322b',paper='#d6b48c';
 const block=(x,y,z,w,h,d,c)=>box(m,[x,y,z],[w,h,d],c);
 const rod=(a,b,r,c,n=10,e=0)=>tube(m,a,b,r,r,c,n,e);
 const disc=(x,y,z,r,h,c,n=48,e=0)=>rod([x,y,z],[x,y+h,z],r,c,n,e);
 // Shared edge function keeps the loose signatures, the top paper
 // and the thread on the same profile at the root of each page.
 function page(s,u,v){
  const d=u*6.14,fore=Math.pow(u,18),end=Math.pow(2*v-1,12);
  const wave=Math.sin(d*1.67+v*2.35+s)+.24*Math.cos(d*4.04+7*v);
  const deckle=.009*Math.cos(152*u+104*v)+.006*Math.sin(67*u+52*v);
  return [s*(.035+d+fore*(deckle-.065*end)),
   .426-.218*Math.exp(-d/.223)+.036*wave+.045*Math.cos(1.9*d-v)
    +end*(.015+deckle)+fore*(.035+deckle),
   3.57-7.14*v+(2*v-1)*(.29*Math.exp(-d/.403)+.062*wave+deckle*end)];
 }
 const nx=104,nz=48;
 if(part==='paper'){
  m.uv=[];m.surfaceAtlas='paper/arrival-register';
  for(const s of [-1,1])for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const x=s<0?i+1:i;
   const uv=[[x,j],[x+s,j],[x+s,j+1],[x,j+1]];
   quad(m,...uv.map(([a,b])=>page(s,a/nx,b/nz)),paper);
   for(const k of [0,1,2,0,2,3]){
    const [a,b]=uv[k];
    m.uv.push(.5+s*(.001+.498*a/nx),.001+.998*b/nz);
   }
  }
 }else if(part==='binding'){
  block(0,.063,0,13.32,.107,7.891,linen);
  for(const s of [-1,1]){
   // Cloth roll and gold remnants of the original embossed double rule.
   for(const end of [-1,1]){
    rod([.06*s,.08,end*3.9],[6.57*s,.08,end*3.9],.065,linen);
    rod([.14*s,.126,end*3.824],[6.55*s,.126,end*3.824],.008,rust,5);
   }
   rod([s*6.59,.08,-3.89],[s*6.59,.08,3.89],.07,linen);
   rod([s*6.496,.126,-3.81],[s*6.496,.126,3.81],.009,rust,5);
   for(let i=0;i<320;i++){
    const z=7.74*(rand()-.5);
    block(s*(6.34+.25*rand()),.12,z,.017+rand()*.019,.012,rand()*.035,rand()<.6?rust:'#615943');
   }
   // The exposed cut edges are separate narrow courses, all meeting
   // the top leaf. Lower signatures splay slightly toward the boards.
   function edge(u,v,k){
    const [x,y,z]=page(s,u,v),h=k/11;
    const trim=h*(.17+.014*Math.sin(k*12.3+17*u+5*v)+.019*Math.cos(k*5.1));
    return [x+trim*s*u,y*(1-h)+.11*h,z+trim*(.87-1.74*v)];
   }
   function side(a,b,c,d){
    for(let i=0;i<11;i++){
     const color=shade(paper,.55+.20*rand()+.11*(i%2));
     quad(m,edge(a,b,i),edge(c,d,i),edge(c,d,i+1),edge(a,b,i+1),color,0,[s*3,.2,0]);
    }
   }
   for(let i=0;i<nx;i++)for(const v of [0,1])side(i/nx,v,(i+1)/nx,v);
   for(let j=0;j<nz;j++)for(const u of [0,1])side(u,j/nz,u,(j+1)/nz);
  }
 }else if(part==='thread'){
  for(let j=0;j<nz;j++){
   const mid=i=>{
    const [x,y,z]=page(1,0,i/nz);
    return [0,y+.043,z];
   };
   const a=mid(j),b=mid(j+1);
   rod(a,b,.031,rust,8);
   for(const s of [-1,1]){
    const start=[s*.015,a[1]+.021,a[2]],end=[-s*.015,b[1]+.021,b[2]];
    rod(start,end,.011,s>0?gold:brass,6);
   }
   if(j%4===2){
    const c=[0,a[1]+.089,a[2]];
    for(const s of [-1,1])rod(page(s,.012,j/nz),c,.018,rust,8);
    rod([-.034,c[1],c[2]],[.034,c[1],c[2]-.026],.019,brass);
   }
  }
 }else if(part==='desk'){
  // The outboard edge falls away toward the water. Wear is concentrated
  // around the lamp, under the clip and along the brass lip at the front.
  const point=(i,j)=>{const x=i*.5;return [x,0,4.77-.09*x-j*.52]};
  for(let i=-26;i<26;i++)for(let j=0;j<24;j++){
   const mix=.5+.5*Math.tanh(i/12);
   const color=[60-37*mix,48-8*mix,39+10*mix].map(c=>c/255);
   quad(m,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),shade(color,.972+.056*rand()));
  }
  for(let i=0;i<2500;i++){
   const x=(rand()<.5?1:-1)*(6.58+2.73*rand()),z=8.6*rand()-4.5;
   if(z>4.23-.09*x)continue;
   const l=rand()**6*.48+.016,t=rand()*tau;
   tri(m,[x,.003,z],[x+.009,.003,z+.006],[x+l*Math.cos(t),.004,z+l*Math.sin(t)],shade(i%2?brass:coal,.3+.64*rand()),0,[x,0,z]);
  }
  for(const x of [-.08,.08])block(0,.016,-4.53+x,24,.04,.025,brass);
  for(let i=0;i<5;i++)block(0,.011+i*.001,0,13.84-i*.061,.007,8.34-.061*i,shade('#172029',1-i*.16));
  // Narrow contact shadows settle the stem, pencil, clip and seal.
  for(let i=0;i<4;i++){
   const h=.008+.002*i,c=shade('#151d1e',1-.18*i);
   box(m,[7.48,h,-.758],[.422-i*.036,.002,3.045-i*.052],c,0,-.268);
   box(m,[7.79,h,1.338],[1.189-i*.077,.002,.82-i*.052],c,0,.437);
   disc(-8.2,h,-2.07,1.33-i*.046,.002,c,8);
   disc(-8.45,h,3.18,1.46-i*.027,.002,c);
  }
 }else if(part==='fittings'){
  // Brass lamp foot, stepped ferrule and stem, upper left.
  const lx=-8.61,lz=3.33;
  for(const [y,r,h,c] of [[0,1.32,.081,coal],[.08,1.37,.088,brass],[.167,1.29,.08,rust],
   [.24,1.285,.038,gold],[.275,1.21,.045,brass],[.32,.37,.082,rust],[.40,.33,.055,gold],[.45,.224,2.84,brass]])
   disc(lx,y,lz,r,h,c);
  for(let j=0;j<6;j++)disc(lx+.91*Math.cos(j*tau/6),.315,lz+.91*Math.sin(j*tau/6),.037,.016,rust,6);
  // The same three diagonal cuts as the register's detachable seal.
  const sx=-8.33,sz=-1.98;
  for(const [y,r,h,c,n] of [[0,1.21,.18,rust,8],[.17,1.19,.066,brass,8],
   [.235,1.03,.037,coal,48],[.27,.935,.031,brass,48],[.3,.858,.043,rust,48],[.34,.773,.036,'#126568',48]])
   disc(sx,y,sz,r,h,c,n);
  for(let i=0;i<8;i++){
   const a=tau*i/8,x=sx+1.092*Math.cos(a),z=sz+1.092*Math.sin(a);
   disc(x,.23,z,.067,.048,gold,8);disc(x,.277,z,.045,.02,coal,6);
  }
  for(let i=0;i<88;i++){
   const a=tau*i/88;
   rod([sx+.824*Math.cos(a),.35,sz+.824*Math.sin(a)],[sx+.915*Math.cos(a),.35,sz+.915*Math.sin(a)],.011,coal,5);
  }
  for(const x of [-.195,0,.195])rod([sx+x-.132,.392,sz-.32],[sx+x+.132,.392,sz+.32],.048,gold,8,.54);
  // Cedar, exposed graphite, six varnished flats and a chipped ferrule.
  const tip=i=>[6.982+.264*i,.13,.71-i*.965];
  function segment(a,b,r,t,c){tube(m,tip(a),tip(b),r,t,c,6,0,Math.PI/6)}
  segment(0,.139,.004,.025,coal);segment(.138,.593,.025,.139,'#deaf79');
  segment(.592,2.58,.139,.139,'#e6a638');segment(2.579,2.86,.139,.136,rust);
  segment(2.86,2.93,.136,.098,'#a27048');
  for(const a of [.614,2.57,2.82])segment(a,a+.031,.143,.143,brass);
  for(let i=0;i<57;i++){
   const [x,y,z]=tip(.6+rand()*2.265);
   block(x+.102*rand()-.05,y+.122,z,.012+rand()*.032,.009,.013+rand()*.052,i%3?rust:gold);
  }
  // Folded spring clip. Two real wire loops, rolling around the jaw.
  const clip=(a,b,h)=>[7.671+.906*a+.423*b,h,1.47-.423*a+.906*b];
  for(const s of [-1,1]){
   box(m,clip(0,0,s===1?.21:.039),[.94,.047,.526],rust,0,.437);
   rod(clip(-.48,-.261,.136+s*.081),clip(.48,-.261,.136+s*.081),.048,brass);
   let prev;
   const link=(x,z)=>{const p=clip(x,z,s>0?.282:.03);if(prev)rod(prev,p,.027,brass,8);prev=p};
   link(-.259,-.269);link(-.112,.408);link(-.232,.537);
   for(let j=0;j<=16;j++)link(-.232*Math.cos(j*Math.PI/16),.537+.168*Math.sin(j*Math.PI/16));
   link(.112,.408);link(.259,-.269);
  }
  box(m,clip(0,.256,.131),[.94,.204,.042],brass,0,.437);
 }else throw Error('No arrival-register part '+part);
 m.materialScale=part==='desk'?1.28:2.26;
 return m;
}

function drawArrivalRegister(r,t){
 // The software rasterizer defaults to hull plating on mode 7. Keep
 // the cut edges and linen free of metal panels on that path.
 const show=(part,height,mode=r.gl?7:40)=>r.mesh('arrival-register-'+part,()=>Landmarks.arrivalRegister(part),
  [0,0,0],1,V.basis(),mode,'#ffffff',null,null,null,[0,height,0]);
 show('desk',0,40);
 show('binding',.18);
 show('paper',.37,30);
 show('thread',.48);
 show('fittings',.52,40);
 r.glow([-8.39,.46,3.25],'#ffad40',3.11);
 // Yard lamps sit beyond the outboard edge, entirely below desk level.
 for(const [x,z,size] of [[3.2,5.02,1.6],[5.36,4.91,1.13],[6.07,5.36,2.23],[8.27,4.94,1.63],[8.72,5.4,2.81],[9.14,4.86,1.16]]){
  r.glow([x,-.36,z],'#246565',size*(1+.053*Math.sin(t*1.4+x)));
 }
}
