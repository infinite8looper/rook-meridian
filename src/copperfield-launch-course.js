'use strict';

// Metres across and away from the apron, measured at the middle of the hull.
// The first knot is the painted pose. The return crosses open water ahead
// of the warehouses. Both outer bends remain continuous in a wider camera.
const copperfieldLaunchStern=[14.303797468354432,130.37974683544306];
const copperfieldLaunchHeading=[.8650047113104631,.5017637386367236];
const copperfieldLaunchLength=11.15;
const copperfieldLaunchSpeed=1.70; // Open-channel service speed in metres per second.
const copperfieldLaunchCoursePoints=[
 copperfieldLaunchStern.map((p,i)=>p+copperfieldLaunchLength*.5*copperfieldLaunchHeading[i]),
 [32.7,140.1],[41.5,139.8],[46.3,129.6],[45.9,107.0],[47.1,94.1],[52,87],
 [59,85.25],[69.29,86.63],[72.38,88.2],[74.23,91.14],[74.3,94.6],
 [72.58,97.61],[69.56,99.31],[66.09,99.21],[57,95],[46,90],[24,92],
 [4,87],[-11.5,84],[-21.825,79.095],[-24.351,75.801],[-24.368,71.65],
 [-21.87,68.335],[-17.875,67.208],[-14.013,68.729],[-11.858,72.276],
 [-10.8,83],[-10.1,98.1],[2.4,122.3]
];

function makeCopperfieldLaunchCourse(){
 const knots=copperfieldLaunchCoursePoints,n=knots.length;
 const tangents=knots.map(([x,z],i)=>{
  const [ax,az]=knots[(i+n-1)%n],[bx,bz]=knots[(i+1)%n];
  const incoming=Math.hypot(x-ax,z-az),outgoing=Math.hypot(bx-x,bz-z);
  const dx=(x-ax)/incoming+(bx-x)/outgoing,dz=(z-az)/incoming+(bz-z)/outgoing;
  return i?[dx/Math.hypot(dx,dz),dz/Math.hypot(dx,dz)]:copperfieldLaunchHeading;
 });
 const curves=knots.map((a,i)=>{
  const j=(i+1)%n,b=knots[j],handle=Math.hypot(b[0]-a[0],b[1]-a[1])/3;
  return [a,a.map((p,k)=>p+tangents[i][k]*handle),b.map((p,k)=>p-tangents[j][k]*handle),b];
 });
 // Keep the length table in metres. The spline supplies the exact tangent
 // to steering, including at the wrap between the last and first curves.
 const divisions=64,distances=[0],bearings=[];let length=0,previous=knots[0];
 for(const curve of curves){
  for(let sample=1;sample<=divisions;sample++){
   const u=sample/divisions,v=1-u;
   const p=curve[0].map((_,k)=>v*v*v*curve[0][k]+3*v*v*u*curve[1][k]+3*v*u*u*curve[2][k]+u*u*u*curve[3][k]);
   const dx=p[0]-previous[0],dz=p[1]-previous[1];
   length+=Math.hypot(dx,dz);distances.push(length);bearings.push(Math.atan2(dx,dz));previous=p;
  }
 }
 const count=bearings.length;
 const segment=i=>distances[i+1]-distances[i];
 const curvature=bearings.map((angle,i)=>{
  const before=(i+count-1)%count,turn=angle-bearings[before];
  return 2*Math.atan2(Math.sin(turn),Math.cos(turn))/(segment(before)+segment(i));
 });
 // Crew eases back ahead of a bend. Limit lateral acceleration to .16 m/s²,
 // then work back from the slowest point to leave enough distance to brake.
 const speeds=curvature.map(k=>Math.min(copperfieldLaunchSpeed,Math.sqrt(.16/Math.max(.0001,Math.abs(k)))));
 const slowest=speeds.indexOf(Math.min(...speeds));
 for(let step=1;step<count;step++){
  const i=(slowest-step+count)%count,next=(i+1)%count;
  speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[next]**2+2*.12*segment(i)));
 }
 for(let step=1;step<count;step++){
  const i=(slowest+step)%count,before=(i+count-1)%count;
  speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[before]**2+2*.09*segment(before)));
 }
 speeds.push(speeds[0]);curvature.push(curvature[0]);
 const times=[0];
 for(let i=0;i<count;i++)times.push(times[i]+2*segment(i)/(speeds[i]+speeds[i+1]));
 return {curves,distances,divisions,times,speeds,curvature,period:times[count]};
}

let copperfieldLaunchCourse;
function copperfieldLaunchTrack(time){
 const course=copperfieldLaunchCourse??=makeCopperfieldLaunchCourse();
 const {curves,distances,divisions,times,speeds,curvature,period}=course;
 const clock=((time-6)%period+period)%period;
 let lo=0,hi=times.length-1;
 while(hi-lo>1){
  const mid=(hi+lo)>>1;
  if(times[mid]<=clock)lo=mid;else hi=mid;
 }
 const index=Math.floor(lo/divisions),[a,b,c,d]=curves[index];
 const dt=clock-times[lo],acceleration=(speeds[hi]-speeds[lo])/(times[hi]-times[lo]);
 const speed=speeds[lo]+acceleration*dt;
 const fraction=dt*(speeds[lo]+speed)*.5/(distances[hi]-distances[lo]);
 const u=(lo%divisions+fraction)/divisions,v=1-u;
 const coord=k=>v*v*v*a[k]+3*v*v*u*b[k]+3*v*u*u*c[k]+u*u*u*d[k];
 const tangent=k=>v*v*(b[k]-a[k])+2*v*u*(c[k]-b[k])+u*u*(d[k]-c[k]);
 const dx=tangent(0),dz=tangent(1),magnitude=Math.hypot(dx,dz),x=dx/magnitude,z=dz/magnitude;
 return {stern:[coord(0)-copperfieldLaunchLength*.5*x,0,coord(1)-copperfieldLaunchLength*.5*z],
  forward:[x,0,z],right:[z,0,-x],speed,acceleration,
  curvature:curvature[lo]+fraction*(curvature[hi]-curvature[lo])};
}
