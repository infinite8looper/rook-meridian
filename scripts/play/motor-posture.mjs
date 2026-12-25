// Alternative blocking for the motor pool two-shot. Work in metres and
// radians on the rehearsal's own copies of the calibrated keys.
export function fitPosture(camera,basis,portraits,groom){
 // Back up along the optical axis. Keep magnification at the shoulder
 // plane and tilt down just enough to retain the contact on the counter.
 const distance=.29;
 camera.eye=camera.eye.map((x,k)=>x-distance*basis[2][k]+.027*basis[1][k]);
 camera.pitch-=.016;
 camera.focal*=1+distance/1.43;
 for(const role of ['rook','kade']){
  // Reduce the extra loft fitted for the earlier lens, not skull size.
  groom[role]=groom[role].map(x=>.77*x);
 }
 for(const key of ['opening','attention','reach','slide']){
  const r=portraits.rook[key],k=portraits.kade[key];
  r[3]-=.025;r[4]-=.011;r[5]-=.010;
  // Ease into the push. The old lateral offset took the skull almost
  // 36 mm off centre just as the head rolled away from the clavicle.
  const turn=key==='slide'?1:key==='reach'?.45:0;
  k[0]-=.074*turn;k[1]-=.058*turn;k[2]-=.085*turn;
  k[3]-=.012;k[4]-=.012;k[5]+=key==='slide'?.025:key==='opening'?.013:.003;
 }
}

// Apply to all three bind shapes before skinning. Otherwise a seek or
// the grip blend can undo the correction partway through the gesture.
export function fitSilhouette(m,name,j,ease){
 const {xyz,role,press,meta}=m;
 const x=xyz[j],a=Math.abs(x),y=xyz[j+1],z=xyz[j+2];
 if(role==='kade'&&(name==='head'||name==='liner')){
  // Keep the cheek clear of the eyelid, mouth corners and piercing.
  const lip=meta.joints['face-13'][1];
  const cheek=name==='head'?.0054*ease((a-.019)/.025)*ease((.084-a)/.030)*
   ease((z-.006)/.049)*ease((.096-z)/.023)*ease((y-lip+.033)/.037)*ease((lip+.061-y)/.047):0;
  // Carry the same nape profile across both sides of the skin seam.
  const nape=ease((y-1.464)/.040)*ease((1.568-y)/.044)*ease((.038-z)/.034)*
   ease((z+.084)/.036)*ease((a-.012)/.026);
  for(const v of [xyz,press.rest,press.end]){
   v[j]+=Math.sign(x)*(cheek+.006*nape);
   v[j+2]+=.32*cheek-.005*nape;
  }
 }
 if(role==='rook'&&(name==='jacket'||name==='sleeve')){
  // Loft the shoulder and taper it into the upper sleeve, leaving
  // elbows and the fitted wrist contact undisturbed.
  const t=ease((y-1.229)/.102)*ease((1.54-y)/.11);
  const outer=ease((a-.051)/.12);
  const raised=ease((y-1.3)/.106)*ease((1.55-y)/.062);
  for(const v of [xyz,press.rest,press.end]){
   v[j]+=Math.sign(x)*t*outer*.021;
   v[j+1]+=t*(.008+.016*outer*(1-.55*ease((a-.139)/.079)))+.010*raised;
   v[j+2]+=.009*t*ease((z+.02)/.05);
  }
 }
}
