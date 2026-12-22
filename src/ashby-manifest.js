'use strict';

// Haven Seven boarding copy on the wet service tread. One sheet throughout.
// Its bottom panel is folded up over the marked row until the clerk returns it.
const AshbyPaper=(()=>{
 const width=5.16,height=5.23,hinge=.655,z=10,tread=16.3;
 const step='art/ashby-manifest.webp',stock='art/ashby-paper.webp';
 const origin=[0,0,z],prefix='paper/ashby-manifest/',textures=new Map();
 function texture(path){
  if(textures.has(path))return textures.get(path);
  const side=path.slice(prefix.length),ground=side==='step';
  const image=Art.image(ground?step:stock);
  if(!image)return null;
  const sheet=document.createElement('canvas');
  sheet.width=ground?image.width:side==='back'?1024:1536;
  sheet.height=ground?image.height:sheet.width;
  const g=sheet.getContext('2d');
  g.drawImage(image,0,0,sheet.width,sheet.height);
  if(ground){
   // The fixed sheet casts a soft contact shadow onto the tread.
   const unit=sheet.width/tread;
   g.translate(sheet.width/2,sheet.height/2+unit*height*(hinge-.5));
   g.shadowColor='#120c09';g.shadowBlur=unit*.17;g.shadowOffsetX=unit*.067;
   g.shadowOffsetY=unit*.075;g.fillStyle='#1a110df0';
   g.fillRect(-width/2*unit+6,-height*hinge*unit+7,width*unit-12,height*hinge*unit-10);
  }else{
   g.scale(sheet.width/1024,sheet.height/1024);
   print(g,side);
  }
  textures.set(path,sheet);return sheet;
 }
 function print(g,side){
  const rnd=seeded('Haven Seven / shuttle copy'),ink='#211c1c';
  const rule=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const type=(text,x,y,size,limit)=>{
   g.font='bold '+size+'px "Courier New",monospace';g.fillStyle=ink;
   g.fillText(text,x,y,limit);
  };
  g.globalCompositeOperation='multiply';
  if(side==='back'){
   // Three short dispatch strokes, visible on the folded packet in Lonner's hand.
   g.strokeStyle='#57432d';g.lineWidth=4;
   for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(430+i*48,803+i*5);g.lineTo(499+i*48,899-i*6);g.stroke();
   }
   rule(0,0,1024,1024,'#a88e73');
  }else{
   g.textAlign='center';
   type('HAVEN SEVEN',512,87,56,670);
   type('SHUTTLE MANIFEST',512,149,50,746);
   rule(51,175,922,3,ink);
   g.textAlign='left';
   type('PASSENGER',150,217,26,345);type('STATUS',754,217,26,190);
   const rows=[245,337,408,529,614,714,799,879];
   for(const y of rows)rule(55,y,915,1.7,'#473728ce');
   for(const x of [111,717])rule(x,188,1.5,691,'#473728ba');
   type('LONNER, SILAS',148,303,44,505);type('BOARDED',750,300,35,192);
   if(side==='manifest'){
    const shade=g.createLinearGradient(0,289,0,333);
    shade.addColorStop(0,'#fff');shade.addColorStop(1,'#805f49');
    rule(0,289,1024,44,shade);
   }
   // Only this face of the lower register carries the marked name. The
   // first cue uses separate ink so grazing views cannot leak the reveal.
   if(side==='marked'){
    type('ROOK, ELIAS',150,483,56,494);type('BOARDED',750,479,35,192);
    g.save();g.translate(342,465);g.rotate(-.075);
    g.strokeStyle='#9d1b0d';g.lineCap='round';
    for(let i=0;i<3;i++){
     g.lineWidth=i?3.2:5.6;g.beginPath();
     g.ellipse(4*i,-3*i,245-i*3,61+i,0,.23+i*.22,Math.PI*2+.1*i);
     g.stroke();
    }
    g.restore();
   }
   // Carbon copy broken up by damp, without inventing passengers or seats.
   for(const y of [385,586,692,768,852]){
    for(const x of [151,750])for(let i=0;i<230;i++){
     const u=x+rnd()*(x===151?335:148);
     rule(u,y-23*rnd(),.75+rnd()*6,1+rnd()*5,'#4d443a30');
    }
   }
   g.globalAlpha=.58;
   for(let i=0;i<145;i++)rule(75+i*2.5,931,rnd()*2.6,31+7*rnd(),ink);
   g.globalAlpha=1;
  }
  // Cold spill on the right, a warmer pool under the stair light.
  const pool=g.createLinearGradient(24,690,973,310);
  for(const [at,c] of [[0,'#ffdfc2'],[.44,'#fff5e8'],[1,'#b1c5da']])pool.addColorStop(at,c);
  rule(0,0,1024,1024,pool);
  g.globalCompositeOperation='source-over';
  for(let i=0;i<15500;i++){
   const x=rnd()*1024,y=rnd()*1024;
   rule(x,y,.4+rnd()*2,.5+rnd()*1.8,i%6?'#fbeed625':'#64381028');
  }
  // Light and dark fibres straddle the two physical creases.
  for(const [axis,at] of [[0,512],[1,hinge*1024],[1,386]]){
   g.save();if(axis)g.transform(0,1,1,0,0,0);
   for(let i=0;i<660;i++){
    const y=rnd()*1024,x=at+Math.sin(.021*y)*1.1+rnd()**2*11;
    rule(x,y,1.5,7,'#492b152c');rule(2*at-x-1,y,1,8,'#fff0da78');
   }
   g.restore();
  }
 }
 function corner(u,v,back=false){
  const j=Math.abs(v-hinge),run=Math.min(1,16*j);
  // The two meshes meet along a straight hinge. The pressed-in spine
  // softens near it; at the outer edges the damp corners turn up.
  const tear=Math.max(0,1-Math.abs(u-.738)/.032)*Math.max(0,1-v/.06);
  const end=Math.abs(2*u-1)**7,edge=Math.abs(2*v-1)**8;
  const x=width*(u-.5)+.014*end*Math.sin(621*v)*run;
  const y=(hinge-v)*height-.14*tear+.007*edge*Math.cos(78*u)*run;
  const ridge=.059*Math.exp(-Math.abs(u-.5)*64)+.047*Math.exp(-Math.abs(v-.375)*72);
  const curl=.18*end*edge+.021*end*Math.sin(v*21)+.014*edge*Math.sin(u*36);
  const ripple=.008*Math.sin(14*u+35*v)+.006*Math.sin(31*u-12*v);
  return [x,y,run*(.063-ridge-curl+ripple)+(back?.008:0)];
 }
 function build(side){
  const m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:prefix+(side==='flap'?'manifest':side)};
  const ground=side==='step',back=side==='back',flap=back||side==='flap';
  function tri(a,b,c){
   const normal=V.unit(V.cross(V.sub(b[0],a[0]),V.sub(c[0],a[0])));
   for(const [p,u,v] of [a,b,c]){
    m.p.push(...p);m.uv.push(u,v);m.n.push(...normal);m.c.push(.66,.56,.44);m.e.push(0);
   }
  }
  const nx=ground?1:60,ny=ground?1:flap?22:42;
  let last;
  for(let j=0;j<=ny;j++){
   const row=[];
   const v=ground?j:flap?hinge+(1-hinge)*j/ny:hinge*j/ny;
   for(let i=0;i<=nx;i++){
    const u=i/nx,q=ground?[(u-.5)*tread,(.5-v)*tread*9/16+height*(hinge-.5),.138]:corner(u,v,back);
    row.push([q,u,v]);
    if(i&&j){
     const a=last[i-1],b=last[i],c=row[i],d=row[i-1];
     if(back){tri(a,c,b);tri(a,d,c)}else{tri(a,b,c);tri(a,c,d)}
    }
   }
   last=row;
  }
  return m;
 }
 function pose(mark,t,aspect,still){
  const open=mark?smoothStep(clamp((t-.18)/1.31,0,1)):0;
  const settle=mark?Math.max(0,t-1.49):0;
  const bounce=.055*Math.sin(settle*15)*Math.exp(-3.8*settle);
  const angle=-3.04+3.01*open+bounce;
  const move=1-Math.exp(-t/(mark?2.3:5.2));
  const depth=.12+move*.33;
  const span=Math.max(6.18,8.22/aspect);
  const track=mark?smoothStep(clamp((t-.18)/1.18,0,1)):0;
  const at=V.mix([0,height*(hinge-.17),z],[-.4,height*(hinge-.46),z],track);
  const aim=V.add(at,[0,(-.096+.035*track)*span,0]);
  const eye=V.add(aim,[-.45+.79*move,-.77+.29*move,depth-z]);
  const camera=lookAt(eye,aim,2*Math.atan(.5*span/z),[.037,.999,0]);
  camera.closeupDetail=camera.serviceInspection=true;
  return {camera,flap:V.basis(0,still&&mark?-.03:angle)};
 }
 function render({id,age}){
  const r=renderer,mark=id==='mark';
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const aspect=(r.canvas.clientWidth||r.canvas.width||16)/(r.canvas.clientHeight||r.canvas.height||9);
  const {camera,flap}=pose(mark,still?5:age,aspect,still);
  if(!Art.image(step)||!Art.image(stock))return r.storyFrame(step);
  r.fog=null;r.spaceDust=null;r.canvasBody=null;r.projectorContacts=null;r.projectorContact=null;r.riftDetail=null;
  r.begin(camera,null,'#1c1b18',prefs.quality);
  const draw=(side,basis=V.basis())=>r.mesh('ashby-list-'+side,()=>build(side),origin,1,basis,30);
  draw('step');draw(mark?'marked':'manifest');draw('flap',flap);draw('back',flap);
  r.finish(true);
 }
 return {render,texture,build,corner,pose};
})();
function renderAshbyManifest(cue){AshbyPaper.render(cue)}
function ashbyManifestTexture(path){return AshbyPaper.texture(path)}
