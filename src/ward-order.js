'use strict';

// Flat, top-left origin. The scene supplies the angle, light and paper curl.
let wardOrderPaper;
function wardOrderTexture(){
 if(wardOrderPaper)return wardOrderPaper;
 const paper=document.createElement('canvas'),w=paper.width=1536,h=paper.height=1024;
 const g=paper.getContext('2d'),print='#263f40',carbon='#172e58',seal='#912f20';
 // The same wet case on every viewing. Do not consume the simulation's RNG.
 let seed=7708;
 function roll(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function box(x,y,width,height,color=print){
  g.fillStyle=color;g.fillRect(x,y,width,height);
 }
 function type(text,x,y,font,width,color=print){
  g.fillStyle=color;g.font=font;g.fillText(text,x,y,width);
 }
 box(0,0,w,h,'#ede2c5');
 // Uneven tide marks where the carbon sheet dried, concentrated on the edges.
 function damp(x,y,r){
  g.beginPath();
  let drift=0;
  for(let j=0;j<100;j++){
   const a=j*Math.PI/50;
   drift=drift*.84+roll()-.5;
   const radius=r*(1+.07*drift+.055*Math.sin(a*5));
   g.lineTo(x+Math.cos(a)*radius,y+Math.sin(a)*radius*.77);
  }
  g.closePath();g.fillStyle='#a1632511';g.fill();
  g.lineWidth=r>70?3:1;g.strokeStyle='#8b571d1a';g.stroke();
 }
 damp(1370,1050,315);damp(1400,1060,293);damp(49,54,185);damp(-16,95,113);
 for(let i=0;i<75;i++){
  const far=i%2===0;
  damp((far?1510:22)+(roll()-.5)*352,(far?935:62)+(roll()-.5)*330,2+roll()**4*43);
 }
 // Narrow secondary creases along the main fold, with a flattened ridge.
 for(const [x,width,tint] of [[733,42,'#8845240a'],[753,16,'#bb985a1e'],[764,4,'#81472322'],[768,7,'#fffceb88'],[775,14,'#fff8de55']])box(x,0,width,h,tint);
 for(let j=0;j<3;j++){
  g.beginPath();
  for(let i=0;i<2200;i++){
   const x=w*roll(),y=h*roll(),dx=5+17*roll(),dy=18*(roll()-.5);
   g.moveTo(x,y);g.quadraticCurveTo(x+dx*.6,y+dy*.4+roll(),x+dx,y+dy);
  }
  g.lineWidth=.6+j*.3;g.strokeStyle=['#71441626','#fffeec55','#8f6b4318'][j];g.stroke();
 }

 const sans='Arial, sans-serif',mono='"Courier New", monospace';
 box(75,54,1386,6);box(75,66,1386,2);
 g.beginPath();g.arc(142,148,53,0,Math.PI*2);g.lineWidth=7;g.strokeStyle=print;g.stroke();
 g.beginPath();g.moveTo(77,149);g.lineTo(121,149);g.lineTo(132,121);
 g.lineTo(148,177);g.lineTo(160,149);g.lineTo(206,149);g.stroke();
 type('INFIRMARY LAUNCH',223,150,'bold 72px '+sans,888);
 type('QUARANTINE ANCHORAGE   /   WARD RECORDS',227,196,'bold 29px '+mono,820);
 box(1105,89,2,121);
 type('CARBON COPY',1145,142,'bold 42px '+sans,315,seal);
 type('KEEP WITH CASE',1147,184,'bold 29px '+mono,315);
 box(75,229,1386,5);
 type('TRANSFER ORDER',78,361,'bold 105px '+sans,824);
 box(75,399,853,3);
 type('TO THE CAPTAINS',82,450,'bold 31px '+mono,700);
 type('No.',947,306,'italic bold 51px Georgia, serif',88);
 box(946,621,515,3);
 box(75,668,1386,2);
 type('SIGNED',82,724,'bold 32px '+mono,300);
 box(77,907,718,3);
 type('RETAIN WITH THE MEDICAL RECORDS',80,950,'bold 25px '+mono,660);
 box(75,971,1386,5);

 // A second, pale edge is left by pressure against the backing sheet.
 g.save();g.translate(89,542);g.rotate(-.009);
 for(const [i,line] of ['Take everyone out','before the cutters arrive.'].entries()){
  const font='bold 55px '+mono;
  type(line,3,4+i*70,font,824,'#3b527142');
  type(line,0,i*70,font,824,carbon);
 }
 g.restore();
 // Distinguish the registry handling the bond from the convoy's destination.
 g.save();g.translate(867,725);g.rotate(-.044);g.globalAlpha=.86;
 g.strokeStyle=seal;g.lineWidth=8;g.strokeRect(0,0,575,217);
 g.lineWidth=2;g.strokeRect(11,11,553,195);
 g.textAlign='center';
 type('BEARER BOND',287,79,'bold 66px '+sans,508,seal);
 box(34,95,508,3,seal);
 type('EISENMARK',287,163,'bold 74px '+sans,508,seal);
 type('—  COURIER REGISTRY  —',287,193,'bold 23px '+mono,492,seal);
 g.restore();

 // Each run is one pen contact. Control points follow the pen, including
 // the hooked tops and the separate pair of quick slashes on each seven.
 g.lineCap=g.lineJoin='round';
 function pen(width,x,y,...segments){
  g.beginPath();g.moveTo(x,y);
  for(const curve of segments)g.bezierCurveTo(...curve);
  g.strokeStyle='#34476844';g.lineWidth=width+5;g.stroke();
  g.strokeStyle=carbon;g.lineWidth=width;g.stroke();
 }
 pen(20,1047,346,[1050,321,1048,309,1069,311],[1106,315,1186,304,1226,292],[1183,364,1088,502,1079,584]);
 pen(13,1072,431,[1112,435,1163,423,1209,417]);
 pen(12,1059,479,[1098,480,1140,470,1184,465]);
 pen(19,1269,324,[1271,309,1264,293,1288,294],[1335,297,1397,283,1442,277],[1384,363,1305,489,1290,570]);
 pen(13,1293,415,[1332,420,1397,403,1421,403]);
 pen(12,1277,463,[1322,467,1373,451,1400,449]);

 // Nell. The two looped ascenders run together on the return stroke.
 pen(9,119,873,[172,880,218,736,250,732],[211,755,231,878,247,886],[259,868,314,690,362,705]);
 pen(12,251,735,[228,767,230,873,247,886]);
 pen(8,290,851,[354,852,369,787,330,806],[286,831,300,923,422,789],[484,710,442,658,398,800],
  [356,948,513,803,529,725],[542,666,482,720,464,818],[447,907,535,843,567,830],[593,822,595,847,669,814]);
 pen(5,287,892,[400,872,583,853,728,856]);

 // Grain crosses the printed areas as well. Sparse worn ink leaves the
 // individual fibres visible without a per-frame shader or external asset.
 const image=g.getImageData(0,0,w,h);
 if(image){
  const pixels=image.data;
  let noiseSeed=seed|0;
  for(let i=0;i<pixels.length;i+=4){
   noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)|0;
   const noise=noiseSeed>>>24,grain=noise<4?(227-pixels[i])*.41:(noise>>4)-7;
   pixels[i]+=grain;pixels[i+1]+=grain;pixels[i+2]+=grain;
  }
  g.putImageData(image,0,0);
 }
 return wardOrderPaper=paper;
}

// The two page fours have different registry tabs on the backing boards.
// They are made from the same exhibit, right down to the broken rim print.
const registryPapers=new Map();
function registryPaper(guarantee){
 if(registryPapers.has(guarantee))return registryPapers.get(guarantee);
 const page=document.createElement('canvas');page.width=1536;page.height=1024;
 const g=page.getContext('2d'),ink='#183448',rust='#983628';
 const type=(text,x,y,size,color=ink,font='Georgia')=>{
  g.fillStyle=color;g.font='bold '+size+'px '+font;g.fillText(text,x,y,1460-x);
 };
 const rand=seeded('Eisenmark . Registry . four');
 g.fillStyle='#ecddc4';g.fillRect(0,0,1536,1024);
 for(let i=0;i<5600;i++){
  g.fillStyle=i%2?'#7d532814':'#fffada55';
  g.fillRect(rand()*1536,rand()*1024,1+rand()*5,1+rand()*3);
 }
 g.fillStyle=ink;
 for(const y of [54,66,214,378,789,945])g.fillRect(72,y,1392,y===54?7:3);
 type('MERIDIAN SHIPPING REGISTRY',83,157,55);
 type('EISENMARK    /    FREIGHT CLAIMS',87,194,29,ink,'monospace');
 type('RM–4473',1151,150,56,rust);
 type(guarantee?'PERSONAL BOND':"CAPTAIN’S ORDERS",83,332,96);
 type(guarantee?'FILED':'PAGE  4',1190,326,56,rust);
 const text=guarantee?
  ['GUARANTOR','Marta Yarrow','28 vessels outstanding','Security       Auction proceeds']:
  ['ORDERS TO THE WATCH','Hold at the anchorage.','No shore leave.','Await inspection.'];
 text.forEach((s,i)=>type(s,94,470+i*85,i?46:39,ink,'monospace'));
 type(guarantee?'BEARER COPY':'CERTIFIED COPY',86,892,56,rust);
 type(guarantee?'CLAIMS SERVICE':'COURIER REGISTRY',865,891,42);
 if(!guarantee){
  const stain=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()};
  for(let i=0;i<1540;i++){
   const angle=-2.42+rand()*4.76,r=212+rand()*24+3.7*Math.cos(angle*7);
   stain(1131+Math.cos(angle)*r,578+Math.sin(angle)*r,rand()*11+1,'#7539091a');
  }
  for(let i=0;i<125;i++){
   const a=-2.47+rand()*4.9,r=239+rand()**3*85;
   stain(1131+Math.cos(a)*r,578+Math.sin(a)*r,rand()**2*8,'#93501d8c');
  }
 }
 registryPapers.set(guarantee,page);
 return page;
}
