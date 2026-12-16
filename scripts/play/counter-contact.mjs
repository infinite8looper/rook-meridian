// Offline measurements, in millimetres, from Olin's actual counter shot.
// Positive clearance is air. Negative clearance means a surface intersection.
// Do not treat either a single touching thumb or the report as art approval.
import {game} from './seed-chapter.mjs';
const {run}=game({startFree:false});
const cloth=run('Landmarks.hearthBarTowel()');
const top=[];
for(let i=0;i<cloth.p.length;i+=9){
 const [x,y,z,b,h,d,c,k,f]=cloth.p.slice(i,i+9);
 const det=(b-x)*(f-z)-(c-x)*(d-z);
 if(cloth.n[i+1]<=0||Math.abs(det)<1e-11)continue;
 top.push({x,y,z,b,h,d,c,k,f,det});
}
function fabric(X,Z){
 let result=0;
 for(const {x,y,z,b,h,d,c,k,f,det} of top){
  const u=((X-x)*(f-z)-(Z-z)*(c-x))/det;
  const v=((Z-z)*(b-x)-(X-x)*(d-z))/det;
  if(u>=0&&v>=0&&u+v<=1)result=Math.max(result,y+u*(h-y)+v*(k-y));
 }
 return result;
}
// At 110 mm from the wrist the four fingers are disconnected islands.
// The thumb pad is on its own island near the heel of the index finger.
function landmarks(side){
 const points=run('Landmarks.restingCrewHand('+side+',true).p');
 const pads={thumb:[],index:[],middle:[],ring:[],little:[],heel:[],whole:[]};
 const seen=new Set();
 for(let i=0;i<points.length;i+=3){
  const pt=points.slice(i,i+3),[x,y,z]=pt;
  const across=side*x;
  if(y>=0||seen.has(pt.join()))continue;
  seen.add(pt.join());pads.whole.push(pt);
  if(z>.11)pads[across<-.013?'index':across<.015?'middle':across<.040?'ring':'little'].push(pt);
  else if(z>.063&&across<-.045)pads.thumb.push(pt);
  else if(z>=0&&z<.055)pads.heel.push(pt);
 }
 for(const part of Object.values(pads))if(!part.length)throw Error('Recheck hand landmarks');
 return pads;
}
const hands={1:landmarks(1),'-1':landmarks(-1)};
run(`const [counterHost,counterLine]=hearthMeetings.bar[0];
function counterPose(t){
 const room=hearthBarParty('counter',t,counterHost,counterLine,t,t);
 const poses={rag:room.rag};
 renderer.mesh=(key,build,pos,scale,axes)=>{if(key.startsWith('Marr hand '))poses[key.slice('Marr hand '.length)]={pos,scale,axes}};
 arrivalActor(room.cast.find(actor=>actor.role==='bartender'),t);
 return poses;
}`);
const trace=[];
for(let frame=0;frame<=12*12;frame++){
 const pose=run('counterPose('+frame/12+')');
 for(const side of [1,-1]){
  const {pos,scale,axes}=pose[side],row={seconds:frame/12,surface:side===1?'cloth':'oak'};
  for(const [name,part] of Object.entries(hands[side])){
   let nearest=Infinity;
   for(const [x,y,z] of part){
    const coord=j=>pos[j]+scale*(axes[0][j]*x+axes[1][j]*y+axes[2][j]*z);
    const height=side===1?fabric(coord(0)-pose.rag[0],coord(2)-pose.rag[2]):0;
    nearest=Math.min(nearest,coord(1)-1.081-height);
   }
   row[name]=Math.round(nearest*10000)/10;
  }
  trace.push(row);
 }
}
if(process.argv.includes('--check')){
 for(const row of trace){
  for(const name of Object.keys(hands[1])){
   if(!Number.isFinite(row[name])||row[name]<-.85||row[name]>2)throw Error('Check '+name+' · '+JSON.stringify(row));
  }
 }
 const working=trace.filter(row=>row.surface==='cloth').map(row=>row.index);
 if(Math.max(...working)-Math.min(...working)<.3)throw Error('The wiping hand no longer shifts its weight');
}
if(process.argv.includes('--json'))console.log(JSON.stringify(trace));
else for(const surface of ['cloth','oak']){
 const rows=trace.filter(r=>r.surface===surface);
 console.log(surface+' · range of closest distances in mm');
 for(const name of Object.keys(hands[1])){
  const gaps=rows.map(row=>row[name]);
  console.log(name,Math.min(...gaps),Math.max(...gaps));
 }
}
