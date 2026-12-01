'use strict';
function cameraQuaternion(b){const m00=b[0][0],m01=b[1][0],m02=b[2][0],m10=b[0][1],m11=b[1][1],m12=b[2][1],m20=b[0][2],m21=b[1][2],m22=b[2][2],trace=m00+m11+m22;let q,s;
 if(trace>0){s=Math.sqrt(trace+1)*2;q=[(m21-m12)/s,(m02-m20)/s,(m10-m01)/s,s/4]}
 else if(m00>m11&&m00>m22){s=Math.sqrt(1+m00-m11-m22)*2;q=[s/4,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s]}
 else if(m11>m22){s=Math.sqrt(1+m11-m00-m22)*2;q=[(m01+m10)/s,s/4,(m12+m21)/s,(m02-m20)/s]}
 else{s=Math.sqrt(1+m22-m00-m11)*2;q=[(m02+m20)/s,(m12+m21)/s,s/4,(m10-m01)/s]}
 const n=Math.hypot(...q);return q.map(v=>v/n);
}
function cameraBasis(q){const [x,y,z,w]=q;return [[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]}
function blendCamera(a,b,t){if(t<=0)return {eye:a.eye.slice(),basis:a.basis.map(v=>v.slice()),fov:a.fov};if(t>=1)return {eye:b.eye.slice(),basis:b.basis.map(v=>v.slice()),fov:b.fov};
 const qa=cameraQuaternion(a.basis);let qb=cameraQuaternion(b.basis),dot=qa.reduce((sum,v,i)=>sum+v*qb[i],0);if(dot<0){qb=qb.map(v=>-v);dot=-dot}
 let q;if(dot>.9995)q=qa.map((v,i)=>v+(qb[i]-v)*t);else{const angle=Math.acos(clamp(dot,-1,1)),den=Math.sin(angle),wa=Math.sin((1-t)*angle)/den,wb=Math.sin(t*angle)/den;q=qa.map((v,i)=>v*wa+qb[i]*wb)}
 const n=Math.hypot(...q);return {eye:V.mix(a.eye,b.eye,t),basis:cameraBasis(q.map(v=>v/n)),fov:a.fov+(b.fov-a.fov)*t};
}
