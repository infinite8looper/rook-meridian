'use strict';
// Metres in the channel survey used by the boat crews. The still waterline
// projects to v=148+4120/z at Copperfield and v=278+8245/z at Ember Rest.
// The launch circles the crane. The resort ferry passes between
// the two waiting rooms and the apron, on the near side of both pontoons.
const harborPiers={
 industrial:[{center:[24,0,114],width:11,depth:7,turn:.17,kind:'derrick'}],
 'ember-rest':[
  {center:[11,0,161],width:14,depth:10,turn:-.18,kind:'pavilion'},
  {center:[57,0,166],width:12,depth:9,turn:.32,kind:'pavilion',upper:true}
 ]
};
function harborLiftOffset(port,pose){
 if(!pose)return [0,0,0];
 const [x,y,z]=pose.offset,d=port.name==='Baden-Baden'?-1:1;
 return [d*x,y,d*z];
}
// Keep the projection stable for the whole ascent. If the distant
// backdrop misses ignition, finish this flight using the original
// panorama. An image arriving high above the roof would jump the ship
// and the transponder hundreds of pixels in a single frame.
function harborLiftSkyline(camera,lift){
 if(!lift){delete camera.singlePlate;return null}
 if(camera.singlePlate)return null;
 const industrial=lift.route.profile==='industrial';
 if(industrial?camera.atmosphere.works:camera.atmosphere.bay){
  return industrial?copperfieldSkyline(lift):emberSkyline(lift);
 }
 if(lift.eye[1]>.75)camera.singlePlate=true;
 return null;
}
// The tracked camera already pans and zooms the distant buildings. Find
// the translation still to apply to a point at depth z. Projecting from
// this eye leaves the far quay fixed on the painting and converges on the
// full seat motion near the apron. The eye cannot follow a point behind it.
function harborParallax(lift,z){
 if(!lift)return [0,0,0];
 const {route,eye}=lift,water=portAtmospheres[route.profile].waterSurvey;
 const quay=route.eye*route.focal/((route.profile==='industrial'?170:313)-water.horizon);
 if(z>=quay)return [0,0,0];
 const fraction=eye[2]>=z?1:Math.max(0,(quay-z)/Math.max(1,quay-eye[2]));
 return V.mul(eye,fraction);
}
function harborPierModel(site){
 const faces=[],posts=[],lamps=[],{width,depth,turn,center}=site,resort=site.kind==='pavilion';
 const c=Math.cos(turn),s=Math.sin(turn);
 const point=(x,y,z)=>[center[0]+c*x-s*z,y,center[2]+s*x+c*z];
 const face=(ink,...vertices)=>faces.push({ink,vertices});
 function block(x,y,z,w,h,d,front,top,side){
  const row=height=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k])=>point(x+i*w/2,height,z+k*d/2));
  const a=row(y-h/2),b=row(y+h/2);
  face(top,...b);face(side,...a);
  for(let i=0;i<4;i++){const j=(i+1)%4;face(i%2?side:front,a[i],a[j],b[j],b[i])}
 }
 const girder=(ink,r,x,y,z,X,Y,Z)=>faces.push({ink,r,vertices:[point(x,y,z),point(X,Y,Z)]});
 const steel=resort?'#73604e':'#3a3832',sun=resort?'#ffcc8a':'#ae8562',iron='#25282a';
 const rail=(...ends)=>girder(steel,.065,...ends);
 const lamp=(x,y,z)=>lamps.push(point(x,y,z));
 const x=width/2,z=depth/2;
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const u=(i-2)*(x-.38)/2,v=side*(z-.34);
   posts.push(point(u,0,v));
   block(u,.86,v,.43,1.72,.43,steel,sun,iron);
   block(u,.39,v,.48,.58,.48,'#2c3131',steel,iron);
   block(u,1.25,v,.47,.15,.47,sun,sun,steel);
   if(i<4)girder(steel,.15,u,.3,v,u+(x-.38)/2,1.63,v);
  }
 }
 block(0,1.79,0,width,.53,depth,steel,resort?'#bd8967':'#886f54',iron);
 block(0,1.98,0,width+.1,.1,depth+.1,sun,sun,steel);
 for(let i=0;i<=12;i++){
  const u=(i/6-1)*(x-.17);
  rail(u,2,-z+.13,u,3,-z+.13);
  if(i%4===0)lamp(u,3.07,-z+.13);
 }
 for(const h of [2.55,3])rail(-x+.17,h,-z+.13,x-.17,h,-z+.13);
 if(resort){
  // Open verandas, amber transoms, overlapping copper ribs and a vented crown.
  const ring=(i,k,h)=>point(k*x*Math.cos(i*Math.PI/12),h,k*z*Math.sin(i*Math.PI/12));
  for(let i=0;i<24;i++){
   const panel=(a,y,b,Y,ink)=>face(ink,ring(i,a,y),ring(i+1,a,y),ring(i+1,b,Y),ring(i,b,Y));
   panel(.66,2,.66,3.1,'#534836');
   panel(.66,3.1,.66,5.1,['#c27939','#775338','#593a27','#e59b50','#5b4336'][i%5]);
   panel(.67,4.9,.67,5.14,'#ffcd79');
   panel(.7,5.1,1,5.6,'#614231');
   panel(1,5.6,1,5.86,'#f0b97a');
   panel(1,5.86,.33,6.8,site.upper?(i%3?'#99624a':'#b97851'):(i%3?'#526461':'#819189'));
   panel(.33,6.8,0,7.27,'#7e5544');
   faces.push({ink:'#493a32',r:.11,vertices:[ring(i,.67,2),ring(i,.67,5.25)]});
   faces.push({ink:'#d89a66',r:.08,vertices:[ring(i,1,5.86),ring(i,.33,6.8)]});
   if(i%4===0)faces.push({ink:'#d6aa7f',r:.24,vertices:[ring(i,.84,2),ring(i,.9,5.6)]});
  }
  if(site.upper){
   block(0,7.4,0,3,1.8,2.5,'#5f4633','#ae6f50','#372d2c');
   block(0,7.54,-1.27,2.55,.55,.08,'#ffd289',sun,steel);
   block(0,8.46,0,4.5,.27,3.4,'#d89661',sun,steel);
   girder(steel,.14,0,8.6,0,0,12.3,0);lamp(0,12.35,0);
  }else{
   girder(steel,.12,0,7,0,0,9.4,0);lamp(0,9.45,0);
  }
 }else{
  // Riveted gantry, open bays, operator cabin and double lattice jib.
  for(const side of [-1,1]){
   const v=side*1.52;
   for(const sign of [-1,1]){
    girder(iron,.5,sign*3.7,2,v,sign*1.46,9,v);
    girder('#986137',.18,sign*3.7,2,v-.2,sign*1.46,9,v-.2);
   }
   girder(steel,.19,-3.5,2,v,1.5,9,v);girder(steel,.19,3.5,2,v,-1.5,9,v);
   rail(-1.06,10,v,-.38,14.4,v);
   girder(iron,.18,0,9.6,v,-.38,14.4,v);
   girder(iron,.09,-5,10.3,v,-.38,14.4,v);
   girder(iron,.08,-.38,14.4,v,9,12.85,v);
   for(let i=0;i<2;i++){
    girder(iron,.3,-5,9.2+i,v,9,11.85+i,v);
    girder(i?sun:'#b36f35',.12,-5,9.33+i,v-.12,9,11.98+i,v-.12);
   }
   for(let k=0;k<14;k++){
    const h=9.2+k*2.65/14;
    girder(iron,.13,k-5,h+k%2,v,k-4,h+.19+1-k%2,v);
   }
  }
  block(0,8.86,0,5,.7,4,steel,sun,iron);block(-4,9.3,0,2.8,1.85,3.4,'#71462f',sun,steel);
  block(-4,9.24,-1.72,2.59,1.26,.08,iron,sun,steel);
  for(let i=0;i<8;i++)girder(i%3?'#745343':sun,.13,-5.1+i*.31,8.7,-1.8,-5.1+i*.31,9.79,-1.8);
  for(const h of [8.41,10.22])girder(sun,.11,-5.39,h,-1.84,-2.61,h,-1.84);
  block(.56,8.25,-1.84,2.32,2.41,1.4,'#633e30',sun,steel);
  block(.56,9.54,-1.89,2.75,.18,1.9,iron,sun,steel);
  block(.56,8.54,-2.56,2.2,1.16,.08,iron,sun,steel);
  for(let i=-1;i<=1;i++)block(.56+i*.67,8.64,-2.63,.52,.71,.07,i?'#a77246':'#ffce84',sun,steel);
  for(let i=0;i<4;i++)girder(iron,.055,-.5,7.26+i*.14,-2.6,1.56,7.26+i*.14,-2.6);
  for(let i=0;i<13;i++)rail(-1.5,2.4+i*.47,-1.78,-.86,2.4+i*.47,-1.78);
  for(const u of [-1.5,-.86])rail(u,2.1,-1.78,u,8.5,-1.78);
  for(const u of [-4.1,3.6]){
   block(u,2.64,-.78,1.69,1.18,2.1,'#72482e','#9c7141','#403731');
   for(const k of [-.6,.6])girder(iron,.13,u+k,2.08,-1.86,u+k,3.23,-1.86);
   rail(u-.8,2.88,-1.87,u+.8,2.88,-1.87);
  }
  lamp(9,12.9,-1.5);lamp(-.38,14.5,-1.5);
 }
 return {site,faces,posts,lamps,point};
}

// Build from the actual deck edges. A shallow arch clears the water and
// bends toward the hotel, leaving the ferry channel open on the apron side.
function harborPierModels(profile){
 const models=harborPiers[profile].map(harborPierModel);
 if(profile!=='ember-rest')return models;
 const [west,east]=models;
 const a=west.point(west.site.width/2,2.03,0),b=east.point(-east.site.width/2,2.03,0);
 const point=(u,y,z)=>{
  const rise=4*u*(1-u);
  return [a[0]+u*(b[0]-a[0]),a[1]+1.16*rise+y,a[2]+u*(b[2]-a[2])+6*rise+z];
 };
 const site={kind:'bridge',center:point(.5,0,0),depth:10};
 const faces=[],posts=[],lamps=[],shadows=[];
 const edge=(ink,r,...vertices)=>faces.push({ink,r,vertices});
 for(let i=0;i<16;i++){
  const u=i/16,v=(i+1)/16;
  const deck=[point(u,0,-1.45),point(v,0,-1.45),point(v,0,1.45),point(u,0,1.45)];
  shadows.push(deck);
  edge(i%2?'#be9872':'#ae8261',0,...deck);
  for(const z of [-1.45,1.45]){
   edge('#493832',0,point(u,-.44,z),point(v,-.44,z),point(v,0,z),point(u,0,z));
   edge('#784e38',.09,point(u,0,z),point(u,1.1,z));
   edge('#eeb570',.11,point(u,1.1,z),point(v,1.1,z));
   edge('#ffdd94',.09,point(u,0,z),point(v,0,z));
   if(i&&i%4===0){
    const cap=point(u,-.35,z),foot=[cap[0],0,cap[2]];
    posts.push(foot);edge('#453c37',.38,foot,cap);
    edge('#594d40',.13,point(u,1.1,z),point(u,2.26,z));
    lamps.push(point(u,2.32,z));
   }
  }
 }
 models.unshift({site,faces,posts,lamps,shadows,point});
 return models;
}

// The trolley dwells at both ends. Its empty spreader comes up before
// the traverse, and a small angular lag follows acceleration of the carriage.
function harborTrolley(time){
 const t=((time%54)+54)%54,run=clamp((t-7)/15,0,1)-clamp((t-34)/15,0,1);
 const x=1.9+6.4*smoothStep(run),h=9.2+(x+5)*2.65/14;
 const length=2.4+3.6*(1-smoothStep(clamp((t-1)/6,0,1))+smoothStep(clamp((t-49)/5,0,1)));
 return {x,h,hook:x+.09*Math.sin(t*1.8)-.13*Math.sin(2*Math.PI*run),bottom:h-length};
}
function harborPierView(model,route,lift,time){
 const eye=harborParallax(lift,model.site.center[2]);
 const {center,kind}=model.site,z=center[2]-eye[2];
 if(z<=12||eye[1]-(kind==='derrick'?15:10)>z*.48)return null;
 const faces=model.faces.slice(),point=model.point;
 if(kind==='derrick'){
  const {x,h,hook,bottom}=harborTrolley(time);
  for(const side of [-1,1]){
   faces.push({ink:'#211f1d',r:.082,vertices:[point(x+side*.42,h,0),point(hook+side*.42,bottom,0)]});
  }
  for(const [u,y] of [[x,h],[hook,bottom]])faces.push({ink:'#bb7534',r:.51,
   vertices:[point(u-.8,y,0),point(u+.8,y,0)]});
 }
 const project=([x,y,z],reflection=false)=>{
  const eye=harborParallax(lift,z);
  const d=z-eye[2],x0=x-eye[0];
  const [u,v]=harborAirPhoto(route,[x0,(reflection?-y:y)-eye[1],d]);
  return [u,v,d];
 };
 return {model,route,project,faces,range:z};
}
function drawHarborPier(g,view,mirror,time){
 const {project,faces,route,model,range}=view;
 const paths=[];
 for(const face of faces){
  const p=face.vertices.map(v=>project(v,mirror));
  paths.push({p,face,depth:p.reduce((a,b)=>a+b[2],0)/p.length});
 }
 paths.sort((a,b)=>b.depth-a.depth);
 g.save();g.lineCap='round';g.lineJoin='round';
 // At channel distance a little of the evening sky comes through.
 g.globalAlpha=1-clamp(range*.00068,0,.2);
 for(const {p,face,depth} of paths){
  g.beginPath();g.moveTo(p[0][0],p[0][1]);
  for(let j=1;j<p.length;j++)g.lineTo(p[j][0],p[j][1]);
  if(face.r){
   g.strokeStyle=face.ink;g.lineWidth=Math.max(.29,face.r*route.focal/depth);g.stroke();
  }else{
   g.fillStyle=face.ink;g.closePath();g.fill();
  }
 }
 for(const [i,lamp] of model.lamps.entries()){
  const [u,v]=project(lamp,mirror),beacon=lamp[1]>8;
  if(beacon&&Math.cos(time*3.3+i)<.18)continue;
  g.fillStyle=beacon?'#f75726':'#ffb95b';g.globalAlpha=.26;
  g.beginPath();g.arc(u,v,1.9,0,2*Math.PI);g.fill();
  g.fillStyle=beacon?'#ff8756':'#fff1b5';g.globalAlpha=.95;
  g.beginPath();g.arc(u,v,.75,0,2*Math.PI);g.fill();
 }
 g.restore();
}
function paintPierWater(g,view,water,time){
 const {model,project,route}=view;
 const posts=model.posts.map(p=>project(p));
 const footprint=model.shadows?model.shadows.flat().map(([x,,z])=>project([x,0,z])):posts;
 const bottom=(water.y+water.height)/water.sy,top=Math.min(...footprint.map(p=>p[1]));
 if(top>bottom)return;
 const {width,depth,kind}=model.site,z=depth/2,roof=kind==='derrick'?2:6;
 // The module and the open boom cast distinct shadows. The water mask
 // holds both off the shoreline and the fixed boats.
 const shadow=points=>paintHarborCastShadow(g,water,points.map(p=>{
  const [u,v]=project(p);return [u,v,project([p[0],0,p[2]])[1]];
 }));
 if(model.shadows)model.shadows.forEach(shadow);
 else{
  const x=width/2;
  shadow([[-x,roof,-z],[x,roof,-z],[x,roof,z],[-x,roof,z],[-x,0,z],[-x,0,-z]].map(v=>model.point(...v)));
 }
 if(kind==='derrick')shadow([[-5,9,0],[9,11.85,0],[9,12.85,0],[-5,10,0]].map(v=>model.point(...v)));
 const bounds=footprint.concat(model.lamps.map(p=>project(p))).map(p=>p[0]);
 const left=Math.floor(Math.min(...bounds))-8;
 const right=Math.ceil(Math.max(...bounds))+8;
 const span=right-left,height=Math.ceil((roof+15)*route.focal/(view.range-depth)+8);
 const mirror=model.mirror??=motionCanvas(1,1);
 if(mirror.width<2*span||mirror.height<2*height){
  mirror.width=Math.max(mirror.width,2*span+24);mirror.height=Math.max(mirror.height,2*height+24);
 }
 const ctx=mirror.getContext('2d');
 ctx.clearRect(0,0,mirror.width,mirror.height);ctx.save();ctx.scale(2,2);ctx.translate(-left,-top);
 drawHarborPier(ctx,view,true,time);ctx.restore();
 const wave=[0,0,0];
 g.save();
 for(let i=0;i<height&&top+i<bottom;i++){
  const u=(left+right)*.5,v=top+i;
  portWaterWave(u,v,time,water.survey,water.pw*.5,water.phase,wave);
  sampleHarborWake(water,u*water.sx-water.x,v*water.sy-water.y,wave);
  const spread=clamp(i/12,0,1),src=i+spread*wave[1]*1.32;
  g.globalAlpha=(.43-.22*spread)*(.8+.24*wave[2]);
  g.drawImage(mirror,0,2*src,span*2,2,left+spread*wave[0],v,span,1.08);
 }
 g.fillStyle='#1b2529';g.globalAlpha=.52;
 for(const [x,y] of posts){g.beginPath();g.ellipse(x,y,2,.53,0,0,2*Math.PI);g.fill()}
 g.restore();
}
