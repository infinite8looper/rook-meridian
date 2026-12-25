// Native recording positions 67 through 75 (24 fps) span exactly
// twenty 60 Hz intervals. Sample 20 is the endpoint still.
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{const x=clamp(t);return x*x*x*(10+x*(-15+6*x))};
export function reactionFrame(poses,k){
 if(!Number.isInteger(k)||k<0||k>20)throw Error('Invalid reaction time');
 const first=poses['listen-67'],last=poses['listen-75'];
 const t=k/20;
 // Accelerate the eyes first, allow the head to catch up, then keep
 // looking at the same world point through the rest of the turn.
 const u=ease(t),gaze=ease(t/.625);
 const mix=(a,b)=>a.map((x,i)=>x+u*(b[i]-x));
 const mark=k===0?first:k===20?last:null;
 return {frame:67+k*.4,clip:true,head:mix(first.head,last.head),body:mix(first.body,last.body),
  tension:t*t*(3-2*t),gaze,guide:mark?.guide??null,source:mark?.source??[],ids:mark?.ids??[]};
}
const bell=x=>Math.exp(-x*x);
export function neckline([x,y,z],t,fixedNeck=false){
 // Let the standing collar fold away from the rotating jaw. Both
 // halves share this deformation, including the seam at the nape.
 const roll=clamp((y-1405)/64)*bell((z+42)/103)*(.29+.71*t);
 const fold=fixedNeck?clamp((y-1375)/70)*18:0;
 return [x,y-26*roll-fold,z-4*roll];
}

// The narrow welt was sewn to the field shirt before the collar was
// turned. Tuck the far side inside the fold. The near side only needs
// a shallow tuck at the nape, well inside the service sling.
export const neckPanel=name=>name.includes('field shirt')||name==='Open neck binding';
export function opening(p,t){
 if(p[1]<=1375||Math.abs(p[0])>=111)return p;
 const far=ease((-p[0]-10)/28)*ease((111+p[0])/28);
 const nape=.14*ease((p[0]-10)/28)*ease((95-p[0])/30)*ease((-p[2]-25)/30);
 const follow=far+nape;
 return neckline(p,t,true).map((q,i)=>p[i]+follow*(q-p[i]));
}

// Expose both handles to the same scene clock. Before and after this
// beat she is holding the two fitted poses. Do not add them to the MP4.
export function withHandles(poses,k){
 if(![-1,21].includes(k))return reactionFrame(poses,k);
 return {...reactionFrame(poses,k<0?0:20),frame:67+k*.4,guide:null,ids:[],source:[]};
}
