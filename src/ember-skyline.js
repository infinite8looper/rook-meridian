'use strict';
// The surveyed waterline of each island sets its depth. Projecting the
// near quay last also completes the relative transform in harborParallax.
function emberSkyline({route,eye}){
 const horizon=portWaterSurveys['ember-rest'].horizon,[x,y,z]=eye;
 function plane(base){
  const depth=route.eye*route.focal/(base-horizon),distance=depth-z;
  if(distance<=1)return {distance,visible:false};
  const k=depth/distance,dx=480*(1-k)-route.focal*x/distance,dy=horizon*(1-k)+route.focal*y/distance;
  return {k,dx,dy,distance,visible:true};
 }
 return {quay:plane(313),west:plane(285),east:plane(282),rise:y,eye,route};
}

// Narrow lenses can crop the hotel out to the left. Use the outer light
// in that case. Carry the range and cage through the same lens crop.
function emberLanternSignal(skyline,plate){
 const {quay,east,eye,route}=skyline;
 if(!plate)return;
 const [u,v,w,h]=plate;
 const offshore=quay.visible&&(672*quay.k+quay.dx)/960<u;
 const [plane,cx,cy,size,name]=offshore?[east,804,230,.29,'Outer beacon']:[quay,672,91,1,'Hotel beacon'];
 if(!plane.visible)return;
 const unit=(plane.distance+eye[2])/route.focal;
 const center=[(cx-480)*unit-eye[0],(278-cy)*unit-eye[1],plane.distance];
 if(center[2]<=11*unit*size)return;
 const rings=[[-11,11],[-7,8],[7,8],[11,11]].map(([dy,r])=>
  Array.from({length:8},(_,i)=>{
   const a=i*Math.PI/4,z=center[2]+unit*size*r*Math.sin(a);
   const f=route.focal/z;
   return {x:((480+(center[0]+unit*size*r*Math.cos(a))*f)/960-u)/w,
    y:((278-(center[1]-unit*size*dy)*f)/540-v)/h,z};
  }));
 if(rings[0][0].y>.83||rings[3][0].y<0)return;
 return {name,fixed:true,range:Math.hypot(...center),rings,outline:[]};
}

// Outlines in the same 960 x 540 survey as harborHotelRows. Keep the
// moving windows, palm leaves, lamps and pier traffic on their own shore.
function emberShoreMasks(){
 const east=new Path2D('M670 282L682 277 716 274 739 273 758 266 773 268 789 277 790 256 777 253 778 250 765 249 765 246 776 245 775 242 785 240 789 236 800 236 803 216 806 235 816 239 814 244 828 247 826 250 817 250 814 254 802 256 803 277 829 271 869 277 873 283Z');
 const west=new Path2D('M280 285L280 255 300 249 309 245 311 225 320 215 332 225 329 236 360 235 382 236 405 243 405 232 416 228 434 238 435 248 429 255 456 252 480 258 499 269 522 266 545 272 563 279 563 286Z');
 const quay=new Path2D(`M0 148L19 150 27 113 58 97 80 105 100 141 95 171
  C168 174 217 174 224 194 Q203 197 193 222 L221 225 230 199 270 193 287 214 279 228
  266 242 284 247 276 255 300 267 318 294 401 300 409 275 411 297 441 301 445 294
  476 294 484 302 501 302 502 271 504 271 505 301 519 303 519 297 540 296 540 289 565 289
  Q593 205 546 211 L496 205 492 220 484 200 496 190 526 184 468 178 469 172 480 166
  516 160 527 154 503 151 Q489 138 567 130 Q595 118 640 118 L662 114 662 78 667 77
  668 42 670 42 671 77 682 78 683 105 693 118 713 130 Q801 138 777 151 L766 154 769 160
  806 171 806 178 757 186 759 200 Q743 208 673 211 Q624 210 653 303
  L678 303 678 298 705 302 706 267 708 267 709 302 720 302 720 290 740 290
  740 282 743 282 744 291 757 291 770 303 782 298 785 302 785 320 960 322
  V540 H0 Z`);
 return {east,west,quay};
}

function paintEmberSkyline(scene,time){
 const {canvas,skyline,bay}=scene,{width,height}=canvas;
 const {east,west,quay,rise}=skyline;
 if(rise<=0)return canvas;
 const layers=scene.bayLayers??={output:motionCanvas(width,height),masks:emberShoreMasks()};
 const g=layers.output.getContext('2d');
 g.setTransform(width/960,0,0,height/540,0,0);
 g.drawImage(bay,0,0,960,540);
 // Broken highlights on the newly exposed channel, with longer, faster
 // crests closer to the pilot. Retain the live vessel wake in the foreground.
 for(let y=279;y<540;y+=2){
  const d=(y-278)/262,phase=y*2.83+time*(1.3+d);
  const shift=(.36+3*d)*(Math.sin(phase)+.46*Math.sin(phase*1.73+y));
  const v=y+(.2+.8*d)*Math.sin(y*.63-time*2);
  g.drawImage(bay,0,v*bay.height/540,bay.width,2*bay.height/540,shift,y,960,2.5);
 }
 function shore(key,plane,waterline){
  if(!plane.visible)return;
  const {k,dx,dy}=plane;
  g.save();g.transform(k,0,0,k,dx,dy);
  const path=layers.masks[key];
  if(waterline){
   // Reflect the island downward in thin strips, losing contrast with
   // distance from the waterline. Both banks move with their reflections.
   g.save();g.translate(0,2*waterline);g.scale(1,-1);g.clip(path);
   for(let i=0;i<26;i+=2){
    const y=waterline-i-2;
    g.globalAlpha=.24*(1-i/26);
    g.drawImage(canvas,0,y*height/540,width,2*height/540,Math.sin(i*21+time*2)*2,y,960,2.3);
   }
   g.restore();
  }
  g.clip(path);g.drawImage(canvas,0,0,960,540);g.restore();
 }
 shore('east',east,282);shore('west',west,285);
 if(quay.visible&&quay.dy+42*quay.k<540)shore('quay',quay);
 if(rise<1){
  g.globalAlpha=1-smoothStep(rise);g.drawImage(canvas,0,0,960,540);g.globalAlpha=1;
 }
 return layers.output;
}
