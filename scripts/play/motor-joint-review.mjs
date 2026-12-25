// Project measured joint centres from each take, using the rehearsal
// camera. Refuse a changed lens or framing instead of drawing stale marks.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {markedStage} from './motor-frame-mark.mjs';
import {game} from '../game-vm.mjs';

const rect=[708,566,558,286];
export const shoulderCrop='crop='+rect.join(':');

// A registered joint in a painting is an estimate under the jacket.
// Glance reuses the opening coordinates, so it has no independent marks.
export function paintedJoints(video,el){
 let shown=0;
 const positions=[0,132,159].map(n=>[n,el('estimate'+n)]);
 function update(){
  for(const [n,layer] of positions)
   layer.style.display=video.paused&&!video.seeking&&shown===n?'':'none';
 }
 for(const event of ['play','pause','seeking','seeked'])video.addEventListener(event,update);
 return n=>{shown=n;update()};
}

export function jointReview(before,current,painted=false){
 const run=game(),V=run('V');
 const {eye,yaw,pitch,focal}=JSON.parse(readFileSync('docs/reference/motor-pool/fit.json')).camera;
 const from=V.add([93+5.82,0,3],eye);
 const {basis}=run('lookAt')(from,V.add(from,V.basis(yaw-Math.PI/2,pitch)[2]));
 const [width,height,left,top]=rect;
 const ids=['RUArm','RFArm','RHand'],marks=['kadeRshoulder','kadeRelbow','kadeRwrist'];
 const targets=new Map();
 const traces=[before,current].map((dir,side)=>{
  const read=file=>JSON.parse(readFileSync(join(dir,file)));
  const rows=read('sweep.json');
  if(rows.length!==160)throw Error('Missing frames in '+dir);
  const path=rows.map(({reachMarkers,age},i)=>{
   if(Math.abs(age-i/60)>1e-6)throw Error('Bad clock at '+i);
   return ids.map(name=>{
    const [x,y,z]=basis.map(b=>V.dot(V.sub(reachMarkers[name],from),b));
    const u=836+x*focal/z-left,v=470.5-y*focal/z-top;
    if(!(z>0&&u>=0&&u<width&&v>=0&&v<height))throw Error('Outside inspection view at '+i);
    return [+(u+side*width).toFixed(2),+v.toFixed(2)];
   });
  });
  for(const [frame,folder] of [[0,''],[64,'attention'],[132,'reach'],[159,'slide']]){
   const {measured}=read(folder+'/marks.json');
   if(painted&&frame!==64){
    const guide=marks.map(name=>measured[name].target);
    if(side&&JSON.stringify(guide)!==JSON.stringify(targets.get(frame)))
     throw Error('Different painted joints at '+frame);
    targets.set(frame,guide);
   }
   path[frame].forEach(([x,y],k)=>{
    const [a,b]=measured[marks[k]].actual;
    if(Math.hypot(x-side*width+left-a,y+top-b)>.72)throw Error('Camera mismatch at '+frame);
   });
  }
  return path;
 });
 const overlay=traces.map((_,i)=>'<polyline id="bone'+i+'" fill="none" stroke="#aaf2fe" stroke-width="3"/>'+
  ids.map((name,k)=>'<circle id="'+name+i+'" r="6" fill="'+(k?'#aaf2fe':'#ffc872')+'" stroke="#112234" stroke-width="2"/>').join('')).join('');
 const rings=Array.from(targets,([n,guide])=>
  '<g id="estimate'+n+'" style="display:none" fill="none" stroke="#fff2d7" stroke-width="2" stroke-dasharray="4 3">'+
  [0,width].flatMap(offset=>guide.map(([x,y])=>
   '<circle r="9" cx="'+(offset+x-left)+'" cy="'+(y-top)+'"/>')).join('')+'</g>').join('');
 const stage=markedStage(
  '<svg id="rig" viewBox="0 0 '+2*width+' '+height+'" aria-hidden="true" style="display:none">'+overlay+rings+'</svg>',
  '<button id="joints" aria-pressed="false">Show joints</button>'
 );
 return {...stage,script:stage.script+`
const paths=${JSON.stringify(traces)};
${painted?'const estimates=('+paintedJoints+')(v,el);':''}
function projectJoints(n){
 paintMark(n);
 ${painted?'estimates(n);':''}
 paths.forEach((path,i)=>{
  const points=path[n];
  el('bone'+i).setAttribute('points',points.map(p=>p.join(',')).join(' '));
  points.forEach(([x,y],k)=>{
   const circle=el(['RUArm','RFArm','RHand'][k]+i);
   circle.setAttribute('cx',x);circle.setAttribute('cy',y);
  });
 });
}
el('joints').onclick=()=>{
 const show=el('rig').style.display==='none';
 el('rig').style.display=show?'block':'none';
 el('joints').setAttribute('aria-pressed',String(show));
 el('joints').textContent=show?'Hide joints':'Show joints';
 projectJoints(frame());
};`
 };
}
