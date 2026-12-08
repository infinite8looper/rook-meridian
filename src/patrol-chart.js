'use strict';

// For these surveyed cylinders the faction_weight table and the faction rows
// read by Common.dll give identical normalized weights. Bw03 hessians3 has two.
const patrolMapWeights=new Map();
for(const [weights,paths] of [
 [[['Bounty Hunters Guild',10]],'li04/bounty1 li04/bounty2 li04/bounty3 li04/bounty4 li04/bounty5 li04/bounty6 li04/bounty7 li04/bounty8 bw03/bounty1 bw03/bounty2 bw04/bounty1 bw04/bounty2 bw04/bounty3 bw08/bounty1 hi02/bounty1 ew04/bounty1 ew04/bounty2 ew04/bounty3'],
 [[['Corsairs',10]],'bw03/corsairs1 bw03/corsairs3 bw04/corsairs1 bw04/corsairs2 bw07/corsairs1 bw07/corsairs2 ew04/corsairs3 ew04/corsairs4'],
 [[['Corsairs',10],['Zoners',10]],'ew04/corsairs1 ew04/corsairs2'],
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
   segments.push({key:path+'/'+n,line:route.legs[i],weights,radius:route.radii?.[n-1]??750});
  });
 }
 patrolMapCache.set(routes,segments);return segments;
}
function recordPatrolDiscoveries(){
 if(p.charted?.[p.system])return false;
 let changed=false;
 for(const {key,line,radius} of activePatrolSegments()){
  if(p.patrolDiscoveries?.[p.system]?.[key]||!insideSaffronLeg(line,flight.pos,radius))continue;
  ((p.patrolDiscoveries??={})[p.system]??={})[key]=true;changed=true;
 }
 return changed;
}
function chartAffiliation(weights){
 let feel=0,total=0;
 for(const [faction,weight] of weights){feel+=weight*factionStanding(faction);total+=weight}
 const mean=feel/total;
 return mean<=-60?'hostile':mean>=60?'friendly':'neutral';
}
function knownPatrolSegments(){
 return activePatrolSegments().filter(s=>p.charted?.[p.system]||p.patrolDiscoveries?.[p.system]?.[s.key]);
}
// The client draws the cylinder wall and a 16-sided end marker at each fix.
const chartRingVertices=Array.from({length:15},(_,i)=>[Math.cos((i+1)*Math.PI/8),Math.sin((i+1)*Math.PI/8)]);
const chartAffiliationColors={friendly:'#70d79e',neutral:'#b1c0c9',hostile:'#f08379'};
function drawChartPatrols(g,coord,metric){
 const ink=chartAffiliationColors[chart.affiliationBand];
 const magnification=Math.max(1,chart.zoom/chartOverviewZoom());
 g.save();g.lineWidth=1;g.strokeStyle=ink;g.fillStyle=ink+'50';
 for(const segment of knownPatrolSegments()){
  if(chartAffiliation(segment.weights)!==chart.affiliationBand)continue;
  const radius=segment.radius*metric/(1+(magnification-1)*2*.131578952);
  const [a,b]=segment.line.map(pos=>coord({pos}));
  const dx=b[0]-a[0],dy=b[1]-a[1],halfWidth=radius/Math.hypot(dx,dy);
  const x=-dy*halfWidth,y=dx*halfWidth;
  g.beginPath();g.moveTo(a[0]+x,a[1]+y);g.lineTo(b[0]+x,b[1]+y);
  g.lineTo(b[0]-x,b[1]-y);g.lineTo(a[0]-x,a[1]-y);g.closePath();g.fill();g.stroke();
  for(const [cx,cy] of [a,b]){
   g.beginPath();g.moveTo(cx+radius,cy);
   for(const [rx,ry] of chartRingVertices)g.lineTo(cx+rx*radius,cy+ry*radius);
   g.closePath();g.fill();
  }
 }
 g.restore();
}
const chartBands=['neutral','hostile','friendly'];
function chartAffiliationStatus(political){
 const available=political?activePoliticalZones():activePatrolSegments();
 if(!available.length)return political?'No political areas on this system chart.':'No patrol routes on this system chart.';
 const known=political?knownPoliticalZones():knownPatrolSegments(),unit=political?'population area':'patrol segment';
 if(!known.length)return political?'No population areas charted. Fly through one or buy a system survey.':
  'No patrol segments charted. Fly through a patrol corridor or buy a system survey.';
 const count=known.filter(s=>chartAffiliation(s.weights)===chart.affiliationBand).length;
 return count+' '+chart.affiliationBand+' of '+known.length+' surveyed '+unit+(known.length===1?'':'s');
}
