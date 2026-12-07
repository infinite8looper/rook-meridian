'use strict';

// Common.dll reads each faction row into the map population, regardless of the
// preceding encounter's spawn chance. Combine repeated factions in hundredths.
const texasPoliticalZones=[
 ['Zone_Li04_to_Iw02',[22809,0,86846],'sphere',[4000,4000,4000],0,
  [['Liberty Navy',100],['Interspace Commerce',70],['Universal Shipping',70],['ALG Waste Disposal',20],['Synth Foods',20],['Republican Shipping',20]]],
 ['Zone_Li04_to_Li01',[12771,0,-90152],'sphere',[3000,3000,3000],-159,
  [['Liberty Police, Inc.',200],['Interspace Commerce',50],['Deep Space Engineering',50],['Universal Shipping',50],['ALG Waste Disposal',17],['Synth Foods',17],['Republican Shipping',17],['Orbital Spa and Cruise',100]]],
 ['Zone_Li04_to_Iw01',[82150,0,24589],'sphere',[3000,3000,3000],0,
  [['Liberty Navy',100],['Interspace Commerce',70],['Universal Shipping',70],['ALG Waste Disposal',20],['Synth Foods',20],['Republican Shipping',20]]],
 ['Zone_Li04_Tradelane_1',[26914,0,-53279],'box',[799,799,38299],-159,
  [['Liberty Police, Inc.',100],['Interspace Commerce',50],['Deep Space Engineering',50],['Universal Shipping',50],['ALG Waste Disposal',17],['Synth Foods',17],['Republican Shipping',17]]],
 ['Zone_Li04_Tradelane_2',[61637,0,4417],'box',[799,799,27049],-135,
  [['Interspace Commerce',70],['Universal Shipping',70],['ALG Waste Disposal',20],['Synth Foods',20],['Republican Shipping',20]]],
 ['Zone_Li04_Tradelane_3',[31902,0,34886],'box',[799,799,49549],170,
  [['Interspace Commerce',70],['Universal Shipping',70],['ALG Waste Disposal',20],['Synth Foods',20],['Republican Shipping',20]]],
 ['Zone_Li04_North_Dallas_debris_field',[-2405,0,-53463],'ellipsoid',[20000,10000,30000],0,
  [['Liberty Rogues',100],['Bounty Hunters Guild',100],['Junkers',100]]],
 ['Zone_Li04_South_Dallas_debris_field',[-503,0,59980],'ellipsoid',[20000,10000,30000],0,
  [['Liberty Rogues',33],['Xenos',67],['Bounty Hunters Guild',100]]],
 ['Zone_Li04_East_Dallas_debris_field',[14981,0,22573],'ellipsoid',[8000,3000,8000],0,
  [['Bounty Hunters Guild',100]]],
 ['Zone_Li04_West_Dallas_debris_field',[-41013,0,-4138],'ellipsoid',[15000,10000,18000],0,
  [['Liberty Rogues',44],['Xenos',56],['Bounty Hunters Guild',100],['Junkers',100]]],
 ['zone_pop_houston_planet',[42508,0,-17201],'sphere',[5500,5500,5500],0,
  [['Liberty Navy',50],['Liberty Police, Inc.',150],['Interspace Commerce',50],['Deep Space Engineering',150],['Universal Shipping',150],['ALG Waste Disposal',17],['Synth Foods',17],['Republican Shipping',17],['Orbital Spa and Cruise',100]]],
 ['zone_pop_houston_military',[38201,0,-15781],'sphere',[7000,7000,7000],0,
  [['Liberty Navy',80],['Liberty Police, Inc.',20]]],
 ['zone_pop_houston_police',[44983,0,-26620],'sphere',[15000,15000,15000],0,
  [['Liberty Police, Inc.',100]]],
 ['zone_pop_brazos_planet',[39428,0,19065],'sphere',[4000,4000,4000],0,
  [['Liberty Police, Inc.',200]]],
 ['zone_pop_junker_base',[-2223,0,-48256],'sphere',[4000,4000,4000],0,
  [['Liberty Rogues',300],['Junkers',300],['Bounty Hunters Guild',100]]],
 ['zone_pop_brazos_police',[43632,0,22131],'sphere',[9000,9000,9000],0,
  [['Liberty Police, Inc.',100]]],
 ['zone_pop_aldrin_hole',[-2982,0,71733],'sphere',[5000,5000,5000],0,
  [['Liberty Rogues',233],['Xenos',167],['Bounty Hunters Guild',100]]],
 ['zone_li04_pop_hunters_fields',[-110,0,53908],'ellipsoid',[20000,10000,37000],0,
  [['Bounty Hunters Guild',100]]],
 ['zone_li04_pop_NY_hole',[-4076,0,-65166],'sphere',[3000,3000,3000],0,
  [['Junkers',300],['Liberty Rogues',300],['Bounty Hunters Guild',100]]],
 ['zone_li04_pop_california_hole',[-44109,0,-13174],'sphere',[3000,3000,3000],0,
  [['Junkers',258],['Liberty Rogues',244],['Xenos',98],['Bounty Hunters Guild',100]]],
 ['zone_li04_pop_ambient_nw',[-15417,0,-32936],'ellipsoid',[46146,8000,90840],-45,
  [['Liberty Rogues',100],['Bounty Hunters Guild',100]]],
 ['zone_li04_pop_ambient_sw',[-548,0,46179],'ellipsoid',[31862,8000,67545],-30,
  [['Liberty Rogues',33],['Xenos',67],['Bounty Hunters Guild',100]]],
 ['zone_li04_pop_ambient_e',[61554,0,29394],'ellipsoid',[47300,8000,122170],-10,
  [['Liberty Navy',33],['Liberty Police, Inc.',22],['Liberty Rogues',22],['Xenos',22]]],
].map(([key,pos,shape,axes,yaw,weights])=>{
 const angle=yaw*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 const extent=(u,v)=>shape==='box'?Math.abs(u)+Math.abs(v):Math.hypot(u,v);
 const mapExtent=Math.max(Math.abs(pos[0])+extent(cos*axes[0],sin*axes[2]),Math.abs(pos[2])+extent(sin*axes[0],cos*axes[2]));
 return {key,pos,shape,axes,angle,cos,sin,mapExtent,weights};
});

function activePoliticalZones(){return chartedTexasFields()?texasPoliticalZones:[]}
function insidePoliticalZone(zone,point){
 const [x,y,z]=V.sub(point,zone.pos),[a,b,c]=zone.axes;
 const u=zone.cos*x-zone.sin*z,v=zone.sin*x+zone.cos*z;
 if(zone.shape==='box')return Math.abs(u)<a&&Math.abs(y)<b&&Math.abs(v)<c;
 if(zone.shape==='sphere')return x*x+y*y+z*z<a*a;
 // The original culls the enclosing sphere first, then includes the
 // ellipsoid's surface on its shorter axes.
 const r=Math.max(a,b,c);
 return x*x+y*y+z*z<r*r&&(u/a)**2+(y/b)**2+(v/c)**2<=1;
}
function recordPoliticalDiscoveries(){
 if(p.charted?.[p.system])return false;
 let changed=false;
 for(const zone of activePoliticalZones()){
  if(p.politicalDiscoveries?.[p.system]?.[zone.key]||!insidePoliticalZone(zone,flight.pos))continue;
  ((p.politicalDiscoveries??={})[p.system]??={})[zone.key]=true;changed=true;
 }
 return changed;
}
function knownPoliticalZones(){
 // The four Dallas resource fields and their populations are the same stock
 // zones. A mining visit already on an older pilot is a visit to that area.
 return activePoliticalZones().filter(z=>p.charted?.[p.system]||p.politicalDiscoveries?.[p.system]?.[z.key]||p.miningDiscoveries?.[p.system]?.[z.key]);
}
function drawChartPolitics(g,coord,metric){
 g.save();const ink=chartAffiliationColors[chart.affiliationBand];g.fillStyle=ink+'24';g.strokeStyle=ink+'a8';g.lineWidth=1;
 for(const zone of knownPoliticalZones()){
  if(chartAffiliation(zone.weights)!==chart.affiliationBand)continue;
  const [x,y]=coord(zone),rx=zone.axes[0]*metric,rz=zone.axes[2]*metric;
  g.save();g.translate(x,y);g.rotate(zone.angle);g.beginPath();
  if(zone.shape==='box')g.rect(-rx,-rz,rx*2,rz*2);
  else{
   g.moveTo(rx,0);
   for(const [u,v] of chartRingVertices)g.lineTo(rx*u,rz*v);
   g.closePath();
  }
  g.fill();g.stroke();g.restore();
 }
 g.restore();
}
