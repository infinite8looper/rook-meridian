'use strict';

// Only charted population cylinders with verified faction_weight rows. All zones
// in each listed path share its table, including both factions on Bw03 hessians3.
const patrolMapWeights=new Map();
for(const [weights,paths] of [
 [[['Bounty Hunters Guild',10]],'li04/bounty1 li04/bounty2 li04/bounty3 li04/bounty4 li04/bounty5 li04/bounty6 li04/bounty7 li04/bounty8 bw03/bounty1 bw03/bounty2 bw04/bounty1 bw04/bounty2 bw04/bounty3 bw08/bounty1 hi02/bounty1'],
 [[['Corsairs',10]],'bw03/corsairs1 bw03/corsairs3 bw04/corsairs1 bw04/corsairs2'],
 [[['Red Hessians',10],['Corsairs',10]],'bw03/hessians3'],
 [[['Red Hessians',10]],'bw03/hessians4 bw03/hessians5 bw03/hessians6 bw03/hessians7 bw04/hessians6 bw04/hessians7 bw04/hessians8 bw04/hessians9 bw04/hessians10 bw04/hessians11'],
 [[['Daumann Heavy Construction',10]],'bw03/daumann2 bw04/daumann2 bw04/daumann3'],
 [[['Kruger Minerals',10]],'bw03/kruger2'],
 [[['Independent Miners Guild',10]],'bw03/img3'],
 [[['Outcasts',10]],'bw08/outcasts3 bw08/outcasts4 bw08/outcasts5']
])for(const path of paths.split(' '))patrolMapWeights.set(path,weights);

const patrolMapCache=new WeakMap();
function activePatrolSegments(){
 const routes=activePatrolRoutes();
 if(!routes)return [];
 if(patrolMapCache.has(routes))return patrolMapCache.get(routes);
 const segments=[];
 for(const route of routes){
  const path=routes===saffronPatrolRoutes?'bw03/'+route.key:route.key,weights=patrolMapWeights.get(path);
  if(!weights)continue;
  const seen=new Set();
  route.order.forEach((signed,i)=>{
   const n=Math.abs(signed);
   if(seen.has(n))return;
   seen.add(n);
   segments.push({key:path+'/'+n,line:route.legs[i],weights});
  });
 }
 patrolMapCache.set(routes,segments);return segments;
}
function recordPatrolDiscoveries(){
 if(p.charted?.[p.system])return false;
 let changed=false;
 for(const {key,line} of activePatrolSegments()){
  if(p.patrolDiscoveries?.[p.system]?.[key]||!insideSaffronLeg(line,flight.pos))continue;
  ((p.patrolDiscoveries??={})[p.system]??={})[key]=true;changed=true;
 }
 return changed;
}
function patrolAffiliation(weights){
 let feel=0,total=0;
 for(const [faction,weight] of weights){feel+=weight*factionStanding(faction);total+=weight}
 const mean=feel/total;
 return mean<=-60?'hostile':mean>=60?'friendly':'neutral';
}
function knownPatrolSegments(){
 return activePatrolSegments().filter(s=>p.charted?.[p.system]||p.patrolDiscoveries?.[p.system]?.[s.key]);
}
// The client draws the cylinder wall and a 16-sided end marker at each fix.
const patrolEndRing=Array.from({length:15},(_,i)=>[Math.cos((i+1)*Math.PI/8),Math.sin((i+1)*Math.PI/8)]);
function drawChartPatrols(g,coord,metric){
 const colors={friendly:'#70d79e',neutral:'#b1c0c9',hostile:'#f08379'};
 const ink=colors[chart.patrolBand];
 const magnification=Math.max(1,chart.zoom/chartOverviewZoom());
 const radius=750*metric/(1+(magnification-1)*2*.131578952);
 g.save();g.lineWidth=1;g.strokeStyle=ink;g.fillStyle=ink+'50';
 for(const segment of knownPatrolSegments()){
  if(patrolAffiliation(segment.weights)!==chart.patrolBand)continue;
  const [a,b]=segment.line.map(pos=>coord({pos}));
  const dx=b[0]-a[0],dy=b[1]-a[1],halfWidth=radius/Math.hypot(dx,dy);
  const x=-dy*halfWidth,y=dx*halfWidth;
  g.beginPath();g.moveTo(a[0]+x,a[1]+y);g.lineTo(b[0]+x,b[1]+y);
  g.lineTo(b[0]-x,b[1]-y);g.lineTo(a[0]-x,a[1]-y);g.closePath();g.fill();g.stroke();
  for(const [cx,cy] of [a,b]){
   g.beginPath();g.moveTo(cx+radius,cy);
   for(const [rx,ry] of patrolEndRing)g.lineTo(cx+rx*radius,cy+ry*radius);
   g.closePath();g.fill();
  }
 }
 g.restore();
}
const patrolBands=['neutral','hostile','friendly'];
function patrolMapStatus(){
 if(!activePatrolSegments().length)return 'No patrol routes on this system chart.';
 const known=knownPatrolSegments(),count=known.filter(s=>patrolAffiliation(s.weights)===chart.patrolBand).length;
 return known.length?count+' '+chart.patrolBand+' of '+known.length+' surveyed patrol '+(known.length===1?'segment':'segments'):
  'No patrol segments charted. Fly through a patrol corridor or buy a system survey.';
}
