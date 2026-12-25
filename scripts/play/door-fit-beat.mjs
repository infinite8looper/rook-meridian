// The dialogue supplies a close-camera mark for Rook. Map that mark
// (metres) into the portrait's right-handed camera frame (millimetres).
import {orient} from './door-fit-pose.mjs';

const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const bell=t=>Math.exp(-t*t);
export function lookAt(fit,cam,mark){
 const camera=cam.basis.map((axis,k)=>dot(axis,mark.map((x,i)=>x-cam.eye[i]))*(k===1?1000:-1000));
 const rotate=orient(fit.head);
 const offset=camera.map((v,i)=>v-fit.head[i+3]);
 const listener=[[1,0,0],[0,1,0],[0,0,1]].map((a,i)=>dot(rotate(a),offset)+[0,1452,12][i]);
 return {mark,camera,listener};
}

export function eyes(fit,[x,y,z]){
 const yaw=Math.atan2(790-x,2000-z);
 if(!fit.gaze)return [yaw,-.04];
 const [X,Y,Z]=fit.look.listener;
 const turn=Math.atan2(X-x,Z-z+16);
 const pitch=Math.atan2(Y-y,Math.hypot(X-x,Z-z+16));
 return [yaw+(turn-yaw)*fit.gaze,-.04+(pitch+.04)*fit.gaze];
}

// Move skin, lashes and brow hairs in their original texture space.
// This is a silent lip press. Do not move the corneas or open the jaw.
export function tension([x,y,z],amount){
 if(y<1470||z<56||y>1640)return [x,y,z];
 const u=x+1.3,lateral=Math.abs(u);
 const brow=amount*bell((lateral-16)/18)*bell((y-1598)/11)*bell((z-114)/31);
 const mouth=amount*bell((y-1510)/13)*bell(u/26)*bell((z-120)/26);
 const corner=bell((lateral-23)/6);
 const cheek=amount*bell((y-1562)/13)*bell((lateral-31)/20)*bell((z-99)/22);
 return [x-2.25*brow*Math.tanh(u/10)+1.4*mouth*corner*Math.sign(u),
  y-3.75*brow+1.75*cheek-mouth*(.27*(y-1510)+1.85*corner),
  z+1.1*brow-.94*mouth+.85*cheek];
}

// Check the chin against the complete uniform at camera resolution.
// Signed differences are along the camera axis, not tissue thickness.
export function chinCheck(rig,clothingDepth,joints){
 const q=joints['face-152'].rest;
 const samples=[];
 for(const dx of [-12,-6,0,6,12]){
  const [x,y,d]=rig.project([q[0]+dx,q[1]+.03*dx*dx,q[2]-.02*dx*dx],1);
  const coat=clothingDepth[Math.floor(x)+1672*Math.floor(y)];
  if(coat)samples.push(1/coat-(8000-d));
 }
 return {samples:samples.length,minAxisGap:samples.length?Math.min(...samples):null};
}
