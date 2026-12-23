'use strict';

// The ferry office runs a model of the crossing, not a second mission clock.
// Depth is recorded in decimetres. The west reading is taken at departure,
// the east reading one interval later, even when the strip starts on the hour.
function tideTrial(rows,index){
 if(!Number.isInteger(index)||!rows[index]||!rows[index+1])return null;
 const west=rows[index],east=rows[index+1],draft=24;
 const failure=west.west<draft?'west':east.east<draft?'east':null;
 return {west:west.west,east:east.east,start:west.time,end:east.time,draft,failure,
  margin:Math.min(west.west,east.east)-draft,short:failure?draft-(failure==='west'?west.west:east.east):0};
}
// Neri verifies the next crossing from the recovered recorder. Older
// pilots may have already chosen a safe sailing or tried an unsafe one.
function schoolFerrySailing(m){
 const rows=m.def.tideBoard,prior=m.fieldSurvey.sailing;
 if(tideTrial(rows,prior)?.failure===null)return prior;
 return rows.findIndex((_,i)=>tideTrial(rows,i)?.failure===null);
}
function tideTrialPose(trial,fraction,time){
 // A double-ended ferry. Both ends settle on the same waves as the reflected
 // house lights. Idle and a failed departure produce no propulsive wake.
 const idle=!trial||trial.failure==='west',stop=trial?.failure==='east'?14.3:17.5;
 // Reserve the first and last minutes for the hinged bridges. Never
 // start moving with a bridge down or deploy it at an unsafe landing.
 const phase=idle?0:clamp(fraction,0,1),u=clamp((phase-.06)/.88,0,1),advance=u*u*(3-2*u);
 const bridge=idle?0:trial.failure!=='east'&&phase>.94?clamp((phase-.94)/.06,0,1):Math.min(0,phase/.06-1);
 const x=-17.5+(stop+17.5)*advance;
 const speed=idle?0:4*u*(1-u);
 const surface=(trial?trial.west+(trial.east-trial.west)*phase:24)/10-2.4;
 const wave=q=>.043*Math.sin(time*2.84+q*.59)+.03*Math.sin(q*1.32-time*1.87);
 const a=wave(x-4.5),b=wave(x+4.5);
 return {x,speed,bridge,surface,heave:(a+b)*.5,pitch:(b-a)/9,roll:.012*Math.sin(x+.98*time)};
}
function tideTablePanel(m){
 const t=tideTrial(m.def.tideBoard,schoolFerrySailing(m));
 const status=!t?'Neri is waiting for a clear tide.':
  t.failure==='west'?'The west ramp is too shallow at departure. Short by '+(t.short/10).toFixed(1)+' m.':
  t.failure==='east'?'The boat would ground on arrival. The east ramp is '+(t.short/10).toFixed(1)+' m too shallow.':
  'Both ramps clear. The school ferry can sail at '+t.start+'.';
 const reading=(name,when,n)=>'<div class="'+(t&&n<t.draft?'shoal':'')+'"><span>'+name+'</span><b>'+
  (t?when+' · '+(n/10).toFixed(1)+' m':'—')+'</b></div>';
 return '<section id="tide-trial" aria-label="School ferry harbour model">'+
  '<div class="tide-label"><span class="eyebrow">Ferry model · West to east</span><span>20 min</span></div>'+
  '<canvas width="1200" height="430" aria-label="School ferry between the west and east ramps"></canvas>'+
  '<div class="tide-readings">'+reading('West · Departure',t?.start,t?.west)+reading('East · Arrival',t?.end,t?.east)+'</div>'+
  '<p role="status">'+status+'</p>'+
  (t&&t.failure!=='west'?'<div class="tide-drive"><button type="button" class="smallBtn">Pause</button>'+
   '<input aria-label="Minutes into the crossing" type="range" min="0" max="20" step=".1" value="0">'+
   '<output>0 min</output></div>':'')+'</section>';
}
function mountTideTable(m){
 if(typeof window==='undefined')return;
 const panel=$('#tide-trial'),canvas=panel?.querySelector?.('canvas');
 if(!canvas?.getContext||!panel.isConnected)return;
 const g=canvas.getContext('2d');if(!g)return;
 const trial=tideTrial(m.def.tideBoard,schoolFerrySailing(m));
 const button=panel.querySelector('button'),slider=panel.querySelector('input'),read=panel.querySelector('output');
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let playing=!!button&&!reduced,paused=reduced,fraction=reduced?1:0,clock=0,prev=0,frame=0;
 const paint=ferryHarbour(g);
 function draw(){
  const pose=tideTrialPose(trial,fraction,clock);
  paint(pose,clock,fraction,trial);
  if(slider){
   slider.value=(20*fraction).toFixed(1);
   read.textContent=Math.round(20*fraction)+' min';
   const label=playing?'Pause':fraction>=1?'Replay':'Play';
   if(button.textContent!==label)button.textContent=label;
  }
 }
 function tick(now){
  frame=0;
  if(!panel.isConnected||paused)return;
  if(!prev)prev=now;
  if(now-prev>=32){
   const dt=Math.min(.1,(now-prev)/1000);prev=now;
   clock+=dt;
   if(playing){fraction=Math.min(1,fraction+dt/8);if(fraction>=1)playing=false}
   draw();
  }
  if(playing||!reduced)frame=requestAnimationFrame(tick);
 }
 function start(){if(!frame){prev=0;frame=requestAnimationFrame(tick)}}
 if(button){
  button.onclick=()=>{
   if(fraction>=1)fraction=0;
   playing=!playing;paused=!playing;draw();if(playing)start();
  };
  slider.oninput=()=>{playing=false;paused=true;fraction=Number(slider.value)/20;clock=8*fraction;draw()};
 }
 draw();if(playing||!reduced&&!button)start();
}

// Orthogonal quay faces, a travelling hull and its virtual image below
// the tide plane. Use the same projection on both flight renderers.
function ferryHarbour(screen){
 const layer=()=>{
  const c=document.createElement('canvas');c.width=1200;c.height=430;
  return c.getContext('2d');
 };
 const coast=layer(),mirror=layer(),rand=seeded('Neri / first crossing');
 let g=coast;
 function wash(y,h,top,bottom){
  const grad=g.createLinearGradient(0,y,0,y+h);
  grad.addColorStop(0,top);grad.addColorStop(1,bottom);
  g.fillStyle=grad;g.fillRect(0,y,1200,h);
 }
 function stroke(points,color,width){
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
  else {g.fillStyle=color;g.fill()}
 }
 function light(x,y,r,glow='#ff9b47'){
  const l=g.createRadialGradient(x,y,0,x,y,r);
  l.addColorStop(0,'#fff9db');l.addColorStop(.1,glow+'bd');
  l.addColorStop(.34,glow+'48');l.addColorStop(1,glow+'00');
  g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r);
 }
 // Beyond the breakwater. Mist separates the cranes, stacked sheds
 // and hills. Keep distant window positions stable when the strip changes.
 const lamps=[];
 wash(0,150,'#475165','#c7c1b6');
 for(let i=0;i<3;i++){
  const points=[[0,150]];
  for(let x=0;x<=1200;x+=4)points.push([x,39+i*25+25*Math.sin(x*.009+2*i)+13*Math.cos(x*.023)+rand()*5]);
  stroke([...points,[1200,150]],['#657183','#515f73','#364358'][i]);
  for(let x=0;x<1200;){
   const w=6+rand()*48,y=60+30*i-rand()**3*81;
   g.fillStyle=['#627082','#4e596c','#384254'][i];g.fillRect(x,y,w,150-y);
   g.fillStyle='#121a292e';g.fillRect(x,y,w*.3,150-y);g.fillRect(x+3,y-6,w*.42,8);
   g.fillStyle='#d0d8ec55';g.fillRect(x,y,w,.8);
   for(let b=y+4;b<146;b+=5)for(let a=x+2;a<x+w-1;a+=4){
    if(rand()<.72)continue;
    g.fillStyle=rand()<.7?'#ffcf8eaa':'#c4e9ff9e';g.fillRect(a,b,1+rand()*2,1.4);
    if(i===2&&rand()<.04)lamps.push([a,b]);
   }
   x+=w+rand()*11;
  }
  wash(0,150,'#b8cde000','#b1c6da69');
 }
 for(const [x,y,d] of [[171,10,1],[423,55,-1],[838,28,1],[1020,61,-1]]){
  for(const a of [-1,1]){
   stroke([[x+17*a,145],[x+4*a,y+34],[x+3*a,y],[x+a*14,y+40],[x+a*22,145]],'#2b3545');
   stroke([[x+4*a,y],[x+d*89,y+19],[x-d*39,y+22],[x+a*4,y]],'#374158',1);
  }
  stroke([[x-d*39,y+24],[x+d*91,y+19]],'#242e40',4);
  stroke([[x+d*79,y+20],[x+d*79,y+59],[x+d*74,y+61],[x+d*74,y+20]],'#2e384b',1);
  g.fillStyle='#313949';g.fillRect(x-11,y+22,23,12);
  light(x,y,9,'#fa5e34');light(x+4,y+25,13);
 }
 wash(70,81,'#a2b9d000','#abb8cc98');
 wash(149,281,'#77879a','#142536');
 for(let x=0;x<1200;x+=4){
  const y=139+rand()*4;
  g.fillStyle='#2d394a';g.fillRect(x,y,5,150-y);
  if(rand()>.85){
   light(x,y,5+rand()*10);g.fillStyle='#ffe7aa';g.fillRect(x-2,y,4,1.4);
   lamps.push([x,y]);
  }
 }
 // Grain on the distant sheds, wet stone and channel under the ripples.
 const base=coast.getImageData(0,0,1200,430);
 for(let i=0;i<base.data.length;i+=4){
  const grain=12*(rand()+rand()-1);
  for(let c=0;c<3;c++)base.data[i+c]+=grain;
 }
 coast.putImageData(base,0,0);
 const waves=Array.from({length:4800},()=>[rand()*1200,rand(),rand()*6.28]);
 const rain=waves.slice(0,240);
 // Materials are wound from the far rail toward the viewer.
 let pose,reflected=false,aboard=false;
 function project([x,y,z]){
  if(aboard){
   y+=pose.surface+pose.heave+x*pose.pitch+z*pose.roll;
   x+=pose.x;
  }
  if(reflected)y=2*pose.surface-y;
  const f=1180/(60+z);
  return [600+x*f,36+(13-y)*f];
 }
 const face=(points,color,width)=>stroke(points.map(project),color,width);
 function wall(x,y,z,w,h,c){
  face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c);
 }
 function lid(x,y,z,w,d,c){
  face([[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]],c);
 }
 function lamp(x,y,z,r,color){
  light(...project([x,y,z]),r,color);
 }
 function quay(d,alert,t){
  const side=(x,y,z,h,l,c)=>face([[x*d,y,z],[x*d,y,z+l],[x*d,y+h,z+l],[x*d,y+h,z]],c);
  // Fender piles and the steel returns under the slip.
  for(let j=8;j>=-4;j-=3){
   wall(22.8*d,-1.6,j,d*.65,3.2,'#13202a');
   wall(22.8*d,-1.6,j,d*.12,3.2,'#61717a');
  }
  side(22.65,.8,-4.1,1,13,'#4a4141');
  wall(22.65*d,.8,-4.1,d*14,1,'#101c29');
  lid(22.65*d,1.8,-4.1,d*14,13,'#777578');
  for(let i=0;i<32;i++)lid(22.65*d,1.806,i*.4-4,d*14,.045,'#424652');
  for(let i=0;i<12;i++)wall((22.8+i*.86)*d,.4,-4.15,.5*d,1.42,'#1a232e');
  for(let j=8;j>=-4;j-=2){
   side(22.56,-1,j,2.94,.42,'#17202b');
   side(22.55,1.55,j,.3,.42,'#ce8c51');
   lid(22.55*d,1.94,j,.48*d,.42,'#aeb5b2');
  }
  // Waiting shed under deep eaves with a sodium strip light.
  side(23.7,1.8,3.1,4.6,5,'#293143');
  for(let i=0;i<9;i++)side(23.68,2.78,3.22+.53*i,2.25,.39,i%3?'#ad7752':'#ffd79b');
  wall(23.7*d,1.8,3.1,d*12,4.6,'#242a32');
  for(let i=0;i<8;i++){
   const a=(24+i*1.13)*d;
   wall(a,2.3,3,.98*d,3.4,'#563e37');
   wall(a,3.2,2.95,.91*d,2.34,i%4?'#dc9961':'#845f50');
   wall(a,4.83,2.94,d, .08,'#302c32');
   wall(a+.41*d,3.2,2.93,.06*d,2.5,'#302c32');
   lamp(a+.45*d,5.35,2.9,33);
  }
  lid(22.9*d,6.52,1.2,13*d,7,'#455261');
  wall(22.9*d,6.12,1.2,13*d,.42,'#1c2836');
  wall(22.9*d,6.48,1.18,13*d,.07,'#b7c0c5');
  wall(23.2*d,5.98,1.17,10*d,.09,'#ffd487');
  for(let i=0;i<4;i++){
   const x=(23.4+i*2.6)*d;
   wall(x,1.8,1.25,.18*d,4.3,'#162230');
   face([[x,5,1.25],[x+d,6,1.25]],'#162230',4);
   lid(x,1.82,-3.8,.1*d,5,'#d4995a');
  }
  for(const z of [2.3,-3.3]){
   const x=22.85*d;
   wall(x,1.8,z,.18*d,2.8,'#172331');
   wall(x,3.8,z,.18*d,.32,'#e7aa5d');
   wall(x-.15*d,4.53,z,.49*d,.83,'#15202a');
   const c=alert?'#ff492a':'#7affd0';
   wall(x-.09*d,4.69,z,.37*d,.47,c);
   lamp(x+.08*d,4.89,z,alert?32+12*Math.sin(5*t):22,c);
  }
 }
 function ferry(){
  aboard=true;
  const dark='#13202b',metal='#a9b8b9',cream='#f2dfb5';
  // Hull lines narrow at the loading gates. Repeat the same sections
  // for the rub rail, boot stripe, deck and mirror.
  const deck=[[-4.85,.92],[-4.42,1.47],[-3.6,1.82],[-3,1.92],[3,1.92],[3.6,1.82],[4.42,1.47],[4.85,.92]];
  const section=([x,z],y)=>[x*(.94+.06*y),y,-z*(.87+.13*y)];
  for(let i=1;i<deck.length;i++){
   const a=deck[i-1],b=deck[i];
   for(const [lo,hi,c] of [[-.08,.27,'#9d3f29'],[.27,.68,'#17404b'],[.68,.78,'#d6b068'],[.78,1.1,dark],[1.1,1.17,metal]]){
    face([section(a,lo),section(b,lo),section(b,hi),section(a,hi)],c);
   }
   face([section(a,0),section(b,0),section(b,1.08),section(a,1.08)],i===4?'#05152333':i<4?'#9eb7cc3a':'#0000004d');
  }
  const polygon=deck.concat([...deck].reverse().map(([x,z])=>[x,-z]));
  face(polygon.map(v=>section(v,1.17)),'#74645b');
  for(const d of [-1,1]){
   for(let i=0;i<6;i++)lid((3.54+i*.22)*d,1.185,-.9,.09*d,1.8,i%2?'#332f2c':'#e7b967');
   const lower=Math.max(0,d*pose.bridge),base=4.66*d;
   const slope=Math.asin(clamp((1.82-1.2-pose.surface-pose.heave-base*pose.pitch)/1.26,-1,1));
   const angle=Math.PI/2+(slope-Math.PI/2)*lower*lower*(3-2*lower);
   const tip=(l,z)=>[base+d*l*Math.cos(angle),1.2+l*Math.sin(angle),z];
   face([tip(0,-.86),tip(0,.86),tip(1.26,.86),tip(1.26,-.86)],'#36434c');
   for(let i=1;i<=7;i++)face([tip(.18*i,-.86),tip(.18*i,.86)],i===7?cream:'#859499',i===7?2:1);
   for(const z of [-.86,.86])face([tip(0,z),tip(1.26,z)],'#ffb45d',2);
   for(const z of [1.6,-1.6])wall(d*3.68,1.15,z,d*.1,1.14,metal);
  }
  wall(-3.37,1.2,-1.49,6.74,2.15,'#38555b');
  wall(-3.37,1.4,-1.5,6.74,1.75,cream);
  for(let i=0;i<10;i++){
   const x=-3.28+i*.659;
   wall(x,1.72,-1.51,.59,1.33,dark);
   wall(x+.045,1.82,-1.52,.49,1.13,i%3?'#d59757':'#84604a');
   wall(x+.045,2.68,-1.53,.49,.23,'#ffe5ad');
   wall(x+.06,1.83,-1.54,.19,.49,'#423235');
   if(i%2)lamp(x+.27,2.72,-1.55,15);
  }
  wall(-.4,1.19,-1.56,.8,1.95,'#783d2d');
  wall(-.29,1.91,-1.57,.58,1,'#ffce83');
  wall(-3.54,3.08,-1.68,7.08,.27,'#172e38');
  lid(-3.54,3.35,-1.68,7.08,3.36,'#9badaf');
  for(let i=0;i<17;i++)lid(-3.45+i*.42,3.36,-1.66,.045,3.3,'#cad3cf');
  wall(-3.54,3.28,-1.68,7.08,.06,cream);
  for(const d of [-1,1]){
   wall(2.06*d,3.35,0,.83*d,.85,'#344754');
   wall(2.02*d,3.99,0,.91*d,.19,'#b65731');
   lid(2.02*d,4.18,0,.91*d,.47,dark);
   lamp(d*2.98,3.18,-1.7,19);
  }
  wall(-1.33,3.35,-.83,2.66,1.36,cream);
  wall(-1.4,3.6,-.86,2.8,.87,dark);
  for(let i=0;i<4;i++){
   const x=-1.3+i*.68;
   wall(x,3.7,-.87,.57,.68,i===2?'#f4be78':'#698999');
   face([[x,3.73,-.89],[x+.52,4.3,-.89]],'#fae7c266',2);
  }
  lid(-1.56,4.71,-1,3.12,2.4,'#c5cecb');wall(-1.56,4.52,-1,3.12,.2,'#2f4653');
  for(const [y,w,h] of [[4.71,.13,1.54],[5.58,1.32,.08],[6.1,.22,.23]])wall(-w/2,y,0,w,h,dark);
  lamp(0,6.27,0,13,'#ff7559');
  for(const y of [1.57,2])face(deck.map(v=>[v[0],y,-v[1]]),metal,1.6);
  for(const [x,z] of deck)wall(x-.04,1.12,-z,.08,.91,dark);
  for(const d of [-1,1]){
   for(const x of [1.08,2.87,3.26]){
    const a=d*x;
    wall(a-.12,.43,-1.95,.24,.88,dark);wall(a-.08,.5,-1.97,.045,.75,'#53616b');
   }
   const [x,y]=project([2.33*d,1.75,-1.97]);
   for(let i=0;i<8;i++){
    g.strokeStyle=i%2?'#db5727':'#fff2c7';g.lineWidth=3;
    g.beginPath();g.arc(x,y,6.7,i*Math.PI/4,(i+1)*Math.PI/4);g.stroke();
   }
   lamp(4.19*d,1.93,-1.54,14,d<0?'#fc5637':'#ffdfa0');
  }
  aboard=false;
 }
 function scene(t,trial){
  quay(-1,trial?.failure==='west',t);quay(1,trial?.failure==='east',t);ferry();
 }
 function ripples(t){
  const level=project([0,pose.surface,0])[1];
  for(const [x,y] of lamps){
   if(Math.sin(.7*t+x)>-.65)light(x,y,7);
   if(y<135)continue;
   for(let i=0;i<25;i++){
    const a=1.2*i+t+x;
    g.fillStyle='rgba(255,188,114,'+(.32-i*.013)+')';
    g.fillRect(x+Math.sin(a)*i*.31,151+i**1.39+Math.cos(a),3+.38*i,1+i*.05);
   }
  }
  // The mirror is re-rendered from the moving hull. Break up its
  // specular return with short capillary waves and longer wind waves.
  for(let y=153;y<430;y+=2){
   const d=(y-153)/150,phase=y*.47+2.1*t;
   const dx=d*(Math.sin(phase)*5+3*Math.sin(y*1.37-t*4));
   const dy=d*(3*Math.sin(phase*2)+2*Math.sin(.15*y-t));
   g.globalAlpha=.64/(1+Math.abs(y-level)*.009);
   g.drawImage(mirror.canvas,0,y+dy,1200,2,dx,y,1200,2);
  }
  g.globalAlpha=1;
  const x=project([pose.x,0,0])[0];
  g.fillStyle='#061322a8';g.beginPath();g.ellipse(x+3,level+5,104,13,0,0,7);g.fill();
  for(const [px,v,a] of waves){
   const y=151+289*v**1.67,q=px*.031+.18*y+a+t*1.92;
   const h=Math.sin(q)+.55*Math.cos(q*.45+t);
   g.fillStyle=h>1.2?'#d6eafa68':h>.7?'#a1cce543':'#0b192825';
   g.fillRect(px+Math.sin(q)*v*9,y+h*v*2,1+(1.7+h)*v*5,.48+v);
  }
 }
 function foam(t,trial,u){
  if(!trial||trial.failure==='west'||u<=.06)return;
  for(let i=0;i<72;i++){
   const past=u-i*.0025;if(past<0)break;
   const at=tideTrialPose(trial,past,t-i*.02);
   if(!at.speed)continue;
   const k=i/72;
   g.globalAlpha=(1-k)*at.speed*.72;
   for(const d of [-1,1]){
    const phase=i*.41+d*t*6;
    for(let j=0;j<4;j++){
     const z=d*(1.18+4*k+.29*Math.sin(phase+j)+.5*j*Math.cos(i*32+j));
     const a=at.x-4.03+.35*Math.sin(i*7+j+phase);
     face([[a,pose.surface,z],[a-.18-.19*Math.cos(phase),pose.surface,z+d*.08]],j%2?'#adcedc':'#f0fcff',1.5);
    }
    if(i<26){
     const z=d*(1+i*.085+.19*Math.sin(phase));
     face([[pose.x+4.72-i*.12,pose.surface,z],[pose.x+4.42-i*.12,pose.surface,z+.22*d]],'#dff6ff',1.7);
    }
   }
  }
  g.globalAlpha=1;
 }
 return (state,t,u,trial)=>{
  pose=state;
  g=mirror;reflected=true;g.clearRect(0,0,1200,430);scene(t,trial);
  g=screen;reflected=false;g.drawImage(coast.canvas,0,0);
  ripples(t);foam(t,trial,u);scene(t,trial);
  g.beginPath();
  for(const [x,v,a] of rain){
   const y=(v*450+220*t*(.7+a*.09))%450-10;
   g.moveTo(x,y);g.lineTo(x-1,y+3+a);
  }
  g.strokeStyle='#cce3e93a';g.lineWidth=.92;g.stroke();
 };
}
