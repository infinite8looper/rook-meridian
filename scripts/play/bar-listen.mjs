// Two quiet beats under a locked camera. Eyes lead the head. The hand
// and forearm marks remain fixed while the weight stays on the table.
const ease=(t,a,b)=>{
 const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return u*u*u*(10+u*(-15+6*u));
};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

export function response(a,end,t){
 const rook=a.role==='rook';
 const turn=rook?ease(t,.043,.847):ease(t,.193,.995);
 const gaze=rook?ease(t,0,.203):ease(t,.109,.322);
 const cue=rook?ease(t,0,.572):ease(t,.275,.926);
 const breath=.0008*Math.sin(t*Math.PI);
 a.marks.head=mix(a.marks.head,end.head,turn);
 a.marks.neck=mix(a.marks.neck,end.neck,turn);
 // Remove the measured residual of the two rendered head centres.
 // Leave the shoulder line and the registration of the camera intact.
 a.marks.neck[1]+=breath+(rook?.0044*turn:-.0033);
 a.marks.neck[2]+=rook?.0039-.0024*turn:.0015;
 const eye=rook?[-14.315,1.214,19.928]:[-14.265,1.145,20.525];
 const target=rook?[-14.319,.913,20.424]:[-14.351,1.158,20.489];
 a.look=mix(eye,target,gaze);
 if(!rook)a.look[1]-=.114*(1-gaze);
 a.jaw=0;
 a.brow=rook?.12-.33*cue:.38*cue;
 a.smile=rook?.45*(1-cue)+.018:0;
 a.speech={press:rook?.335-.325*cue:0};
}

// Give the right forearm a continuous turned cuff at this deep bend.
// Keep the sleeve on the outside of the skin and sweep the folded
// facing towards the wrist. Carry all attached seams with the cloth.
export function rollEdge(m,p,frames,hem){
 const {e,w}=m.bones[1];
 const joint=(a,b)=>[0,4,8].map(k=>a[k]*b[0]+a[k+1]*b[1]+a[k+2]*b[2]+a[k+3]);
 const elbow=joint(frames[8],e),wrist=joint(frames[10],w);
 const upper=joint(frames[8],m.bones[1].s).map((v,i)=>v-elbow[i]);
 const direction=upper.map(v=>v/Math.hypot(...upper));
 const axis=wrist.map((v,k)=>v-elbow[k]),length=Math.hypot(...axis),n=axis.map(v=>v/length);
 const width=Math.hypot(n[0],n[2]),lateral=[n[2]/width,0,-n[0]/width];
 const up=[-n[0]*n[1]/width,width,-n[2]*n[1]/width];
 for(const j of hem){
  if(m.xyz[j-1]<0)continue;
  const h=m.xyz[j],x=m.xyz[j-1]-.218,z=m.xyz[j+1]+.034;
  const r=Math.hypot(x,z);
  // Leave space around the inner elbow crease. The folded sleeve
  // touches the shirt here, so the bicep must stay underneath.
  if(h>1.133&&h<1.325){
   const d=elbow.map((v,k)=>p[j-1+k]-v);
   const u=d.reduce((sum,v,k)=>sum+v*direction[k],0);
   const lift=.18*ease(h,1.133,1.168)*(1-ease(h,1.265,1.325));
   for(let k=0;k<3;k++)p[j-1+k]+=lift*(d[k]-u*direction[k]);
  }
  if(r<.006||h>1.203)continue;
  const s=x/r,c=z/r,cut=h-(1.093+.011*s+.008*c);
  const grain=.22*(r-.066);
  const radius=.063+grain+.004*Math.exp(-((cut-.013)**2)/.000061);
  const reach=.058-.96*cut+.008*c;
  const amount=1-ease(cut,.028,.092);
  for(let k=0;k<3;k++){
   const target=elbow[k]+n[k]*reach+radius*(lateral[k]*s+up[k]*c);
   p[j-1+k]+=amount*(target-p[j-1+k]);
  }
  if(p[j]<1.005){
   const edge=p[j]-.979;
   p[j]=.979+.5*(edge+Math.hypot(edge,.004));
  }
 }
}
