// Project measured joint centres from each take, using the rehearsal
// camera. Refuse a changed lens or framing instead of drawing stale marks.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {frameMark} from './motor-frame-mark.mjs';
import {game} from '../game-vm.mjs';

const rect=[708,566,558,286];
export const shoulderCrop='crop='+rect.join(':');

export function jointReview(before,current){
 const run=game(),V=run('V');
 const {eye,yaw,pitch,focal}=JSON.parse(readFileSync('docs/reference/motor-pool/fit.json')).camera;
 const from=V.add([93+5.82,0,3],eye);
 const {basis}=run('lookAt')(from,V.add(from,V.basis(yaw-Math.PI/2,pitch)[2]));
 const [width,height,left,top]=rect;
 const ids=['RUArm','RFArm','RHand'],marks=['kadeRshoulder','kadeRelbow','kadeRwrist'];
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
   path[frame].forEach(([x,y],k)=>{
    const [a,b]=measured[marks[k]].actual;
    if(Math.hypot(x-side*width+left-a,y+top-b)>.72)throw Error('Camera mismatch at '+frame);
   });
  }
  return path;
 });
 const overlay=traces.map((_,i)=>'<polyline id="bone'+i+'" fill="none" stroke="#aaf2fe" stroke-width="3"/>'+
  ids.map((name,k)=>'<circle id="'+name+i+'" r="6" fill="'+(k?'#aaf2fe':'#ffc872')+'" stroke="#112234" stroke-width="2"/>').join('')).join('');
 return {
  open:'<div class="stage">',
  close:'<svg id="rig" viewBox="0 0 '+2*width+' '+height+'" aria-hidden="true" style="display:none">'+overlay+'</svg><span id="dot" hidden></span><div id="place" hidden></div></div>',
  button:'<button id="joints" aria-pressed="false">Show joints</button><button id="mark" aria-pressed="false">Mark frame</button><a id="marked" hidden></a>',
  style:'.stage{align-self:start;grid-column:2;grid-row:4;position:relative;margin:.4em 0 .8em}.stage video{margin:0}.stage svg{position:absolute;inset:0;width:100%;pointer-events:none;filter:drop-shadow(0 1px 2px #08101a)}#dot{position:absolute;width:19px;height:19px;transform:translate(-50%,-50%);border:2px solid #ffb44e;box-shadow:0 0 0 1px #111,inset 0 0 0 1px #111;border-radius:50%;pointer-events:none}#place{position:absolute;inset:0;cursor:crosshair;box-shadow:inset 0 0 0 2px #ffb44e}#mark[aria-pressed=true],#joints[aria-pressed=true]{background:#286175}',
  script:`
const paintMark=(${frameMark})(v,el,move,last,globalThis,showGuide);
const paths=${JSON.stringify(traces)};
function projectJoints(n){
 paintMark(n);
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
