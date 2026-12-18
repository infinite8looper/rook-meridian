'use strict';
const chart={level:'sector',zoom:1,offset:[0,0],filter:'all',labels:true,mining:false,patrol:false,political:false,affiliationBand:'neutral',selected:null,query:'',listOpen:false,basesOpen:false,prepared:false,placingWaypoint:false};
function passage(a,b){return PassageDetails[[a,b].sort().join('|')]}
function localLabels(k){return ({installation:'Installation',brokenRelay:'Relay sleeve',waypoint:'Waypoint',gate:'Jump gate',hole:'Jump hole',lane:'Trade lane',planet:'Planet',station:'Station',traffic:'Civilian',escort:'Convoy',enemy:'Armed ship',rock:'Asteroid',wreck:'Derelict',hazard:'Environmental hazard',mine:'Proximity mine',beacon:'Beacon',ring:'Race ring',salvage:'Cargo'})[k]||k}
function contactKind(e){return e?.companyPlatform||e?.cityGun!=null||fieldGasRefinery(e)?'installation':e?.kind}
function contactClass(e){return e?.cargoDepot?'Cargo depot':longMeasureClass(e)||e?.vesselClass||(e?.physicalPod?'Life sign':e?.patrol?'Patrol':localLabels(contactKind(e)||'Sensor'))}
function chartSelectedContact(){
 return [getE(chart.selected),target()].find(chartContactVisible)||world.find(chartContactVisible);
}
function chartBaseEntries(){
 // Older docked pilots can enter the chart before opening their notebook.
 if(p.port)observeContact(world.find(e=>e.name===p.port),'Landing clearance');
 return Object.entries(p.notebook||{}).filter(([,e])=>e&&typeof e.name==='string'&&systemByName(e.system)&&
  (e.type==='station'||e.type==='planet'&&!e.uninhabited&&!e.gasGiant&&!e.neutronStar&&!e.texasSun))
  .sort(([,a],[,b])=>DisplayNames.text(a.system).localeCompare(DisplayNames.text(b.system))||DisplayNames.text(a.name).localeCompare(DisplayNames.text(b.name)));
}
function chartBaseDirectory(){
 const bases=chartBaseEntries(),groups=[];
 let previous=null;
 for(const [key,base] of bases){
  if(base.system!==previous){groups.push('<h3>'+esc(base.system)+'</h3>');previous=base.system}
  groups.push(button(base.name,'navbase:'+encodeURIComponent(key),'listitem'));
 }
 return '<details id="chartBases" '+(chart.basesOpen?'open':'')+'><summary>Discovered bases</summary>'+
  (groups.length?'<div class="listbox navlist">'+groups.join('')+'</div>':'<p>No bases recorded yet.</p>')+'</details>';
}
function isChartPort(e){return !!e&&(surveyedOreMoor(e)||e.kind==='planet'||e.kind==='station')}
// Both the selected route and the active helm use the exit named in the plan.
// A relay's default mate can be at the opposite end of the lane.
function chartCourseSegments(course,origin=flight.pos){
 const legs=[];
 let cursor=origin;
 for(const [i,id] of course.itinerary.entries()){
  const entry=getE(id),exit=getE(course.exits?.[i]??entry?.mate);
  if(!entry||!exit)return [];
  const riding=transit?.e?.id===id;
  if(!riding)legs.push({from:cursor,to:entry.pos});
  legs.push({from:riding?cursor:entry.pos,to:exit.pos,lane:true});
  cursor=exit.pos;
 }
 const goal=getE(course.destination);
 if(goal)legs.push({from:cursor,to:navigationPoint(goal)});
 return legs;
}
// Forecast the straight parts of the proposed course. The actual approach
// can leave this line during docking or avoidance. Never advance exposure
// timers or assume the current shield level will hold for the whole trip.
function chartExposure(legs){
 const bands=[];let peak=0,distance=0,heat=false;
 for(const leg of legs){
  const length=dist(leg.from,leg.to);
  if(leg.lane||!length)continue;
  const n=Math.min(192,Math.ceil(length/350));
  let active=null;
  for(let i=0;i<n;i++){
   const point=V.mix(leg.from,leg.to,(i+.5)/n);
   const reading=radiationReading(environmentAt(point));
   if(!reading.band||reading.loss<=0){active=null;continue}
   if(reading.loss>peak){peak=reading.loss;heat=reading.band===3}
   if(!active){
    active={from:V.mix(leg.from,leg.to,i/n)};
    bands.push(active);
   }
   active.to=V.mix(leg.from,leg.to,(i+1)/n);
   distance+=length/n;
  }
 }
 return {bands,peak,distance,heat};
}
function chartBestPath(local){
 chart.preview=null;
 if(!canRouteToBerth(local)||transit||warp||flight.localCourse)return '';
 const plan=npcLanePlan({pos:flight.pos},{pos:navigationPoint(local)},true);
 chart.preview={destination:local.id,itinerary:plan.entries,exits:plan.exits};
 const legs=chartCourseSegments(chart.preview);
 const risk=chart.preview.exposure=chartExposure(legs);
 const warning=risk.peak?'<span style="color:#ffab91">'+(risk.heat?'Heat risk':'Radiation')+'</span>'+
  '<b title="Estimated exposure off lane at current shields. Detours can change the reading.">'+
  displayDistance(risk.distance)+' · ~'+radiationRate(risk.peak)+' hull/min peak</b>':'';
 const gap=legs.reduce((sum,l)=>sum+(l.lane?0:dist(l.from,l.to)),0);
 const count=plan.entries.length;
 return '<span>Best path</span><b>'+(count?count+(count===1?' lane':' lanes')+' · '+displayDistance(gap)+' off lane':'Direct')+'</b>'+warning;
}
function chartControl(local){
 if(local?.wreckLead)return wreckLeadChart(local);
 if(wardSearchMarker(local))return '<span>Last transmission</span><b>Medical launch</b><span>At the marker</span><b>Find the launch on the target display. Tractor its spool into a free cargo space.</b>';
 if(!isChartPort(local)||local.gasGiant||local.uninhabited)return '<span>System authority</span><b>'+esc(Regions.profile(sys()).faction)+'</b>';
 const owner=portOwner(local),value=factionStanding(owner);
 let access=dockingAllowed(local)?'Eligible':'Refused';
 if(isGasRefinery(local)&&!veil19MinerAdmits(local,ship().mooring))access=local.winterRig?'Freighter only':local.veil19Miner?'Medium only':'No large mooring';
 else if(isFragmentDock(local)&&!local.rift5Docks&&!local.winterRig&&ship().mooring==='large')access='No large mooring';
 else if(guildMoor(local)&&!ship().mooring)access='Freighter only';
 return '<span>Port operator</span><b>'+esc(owner)+' · '+standingText(value)+'</b><span>Docking</span><b>'+access+'</b>';
}
function chartPanel(){const known=knownSystems();if(!known.has(mapChoice))mapChoice=p.system;let s=systemByName(mapChoice)||sys(),isSector=chart.level==='sector',p0=isSector?s:sys(),local=chartSelectedContact(),path=chartedPath(p.system,s.name),profile=Regions.profile(p0);
 let localList=world.filter(e=>chartContactVisible(e)&&['waypoint','installation','wreck','gate','hole','lane','planet','station','beacon','ring','traffic','escort','salvage','enemy'].includes(e.kind)&&(chart.filter==='all'||(chart.filter==='ports'?isChartPort(e):chart.filter==='transit'?['gate','hole','lane'].includes(e.kind):e.mission)));
 let list=isSector?systems.filter(s=>known.has(s.name)).sort((a,b)=>a.name.localeCompare(b.name)).map(s=>button(s.name,'navsystem:'+s.name,'listitem '+(s.name===mapChoice?'selected':''))).join(''):localList.map(e=>button(e.name,'navcontact:'+e.id,'listitem '+(local?.id===e.id?'selected':''))).join('');
 const contactId=local?.id||0,dockable=!local?.uninhabited&&!local?.gasGiant&&(isChartPort(local)||['gate','hole','lane'].includes(local?.kind)),friendly=!local?.companyPlatform&&!surveyedOreMoor(local)&&['traffic','escort','racer'].includes(local?.kind);
 let localActions=p.port?button('Set launch target','chartgoto:'+contactId,'act primary','',!local):button('Go To','goto:'+contactId,'act primary','Approach and hold range',!local);
 if(!p.port&&local&&['station','planet','gate','hole','beacon','installation','wreck','waypoint'].includes(local.kind))localActions+=button('Plot best path','localcourse:'+contactId,'smallBtn','Follow useful trade lanes, then approach the destination');
 if(!p.port&&dockable)localActions+=button(surveyedOreMoor(local)?'Request freight mooring':isChartPort(local)?'Dock':'Enter transit','contactdock:'+contactId,'act','',surveyedOreMoor(local)&&!dockingAllowed(local));
 if(dockable&&canRouteToBerth(local))localActions+=button(local.destination?'Best path + jump':'Best path + dock','lanedock:'+contactId,'smallBtn','Take useful trade lanes, then request clearance');
 if(local?.kind==='waypoint'&&Number.isInteger(local.waypointKey)&&!local.mission)localActions+=button('Remove waypoint','waypointremove:'+local.id,'smallBtn');
 if(!p.port&&friendly)localActions+=button('Join formation','contactwing:'+contactId);
 const details=isSector?'<div class="eyebrow">'+esc(s.house)+'</div><h2>'+esc(s.name)+'</h2><p>'+esc(systemSurveyed(s.name)?s.description:'Transit beacon only. Visit this system or purchase a survey to reveal its local resources and hazards.')+'</p><div class="navdata"><span>Authority</span><b>'+esc(profile.faction)+'</b><span>Industry</span><b>'+esc(systemSurveyed(s.name)?profile.industry:'Unsurveyed')+'</b><span>Resources</span><b>'+esc(systemSurveyed(s.name)?profile.ores.slice(0,3).join(', '):'Unsurveyed')+'</b><span>Transit</span><b>'+Math.max(0,path.length-1)+' jumps</b><span>Survey</span><b>'+esc(systemSurveyed(s.name)?(NavigationSurvey.landmarks[s.name]||[]).slice(0,3).join(' · '):'Unsurveyed')+'</b>'+(systemSurveyed(s.name)&&(NavigationSurvey.hazards[s.name]||[]).length?'<span>Hazards</span><b>'+esc(NavigationSurvey.hazards[s.name].map(h=>h[0]+' / '+h[1]).join(' · '))+'</b>':'')+'</div>'+button(s.name===p.system?'Current system':'Plot course','route','act primary','',s.name===p.system||!path.length)+fennChartAction():'<div class="eyebrow">'+esc(contactClass(local))+'</div><h2>'+esc(local?.name||'No contact')+'</h2><p>'+esc(local?displayDistance(dist(contactFix(local),flight.pos))+' from your ship':'No sensor returns.')+'</p><div class="navdata"><span>Location</span><b>'+esc(p.system)+'</b>'+chartControl(local)+watchAtDestination(local)+chartBestPath(local)+(local?.controlled?'<span>Clearance</span><b>Authorized passage</b>':'')+'</div>'+'<div class="actions">'+localActions+'</div>';
 let opts='<div class="tabs">'+button('Sector chart','navlevel:sector','tab '+(isSector?'active':''))+button('Local system','navlevel:local','tab '+(!isSector?'active':''))+'</div>';
 if(!isSector)opts+='<div class="tabs"><button type="button" class="smallBtn" data-action="navmining" aria-pressed="'+chart.mining+'">Mineable zones</button><button type="button" class="smallBtn" data-action="navpatrol" aria-pressed="'+chart.patrol+'">Patrol paths</button><button type="button" class="smallBtn" data-action="navpolitical" aria-pressed="'+chart.political+'">Political map</button>'+button(chart.placingWaypoint?'Click map to place · cancel':'Set waypoint','waypointplace','smallBtn '+(chart.placingWaypoint?'active':''),'Place a marker at your current flight altitude')+'</div>';
 const count=isSector?0:knownMiningFields().length;
 const survey=isSector?'':'<p id="chartMiningStatus" role="status" '+(chart.mining?'':'hidden')+'>'+
  (count?count+' surveyed mining '+(count===1?'field':'fields'):'No mining fields charted. Fly through a field or buy a system survey.')+'</p>';
 const affiliationControls=isSector?'':'<div id="chartAffiliationFilters" '+(chart.patrol||chart.political?'':'hidden')+'><div class="tabs" role="group" aria-label="Zone affiliation">'+
  chartBands.map(band=>'<button type="button" class="smallBtn" data-action="navaffiliation:'+band+'" aria-pressed="'+(band===chart.affiliationBand)+'">'+band[0].toUpperCase()+band.slice(1)+'</button>').join('')+'</div><p id="chartAffiliationStatus" role="status">'+chartAffiliationStatus(chart.political)+'</p></div>';
 const sidebar='<aside class="navside">'+arrivalWatchPanel()+affiliationControls+details+survey+'<details id="chartDirectory" '+(chart.listOpen?'open':'')+'><summary>'+ (isSector?'System directory':'Contact directory')+'</summary><input type="search" id="navfilter" class="navsearch" placeholder="Find '+(isSector?'system':'contact')+'" value="'+esc(chart.query)+'" aria-label="Find '+(isSector?'system':'contact')+'"><div class="listbox navlist">'+list+'</div></details>'+chartBaseDirectory()+'</aside>';
 let bars='<div class="chartTools">'+button('−','navzoom:-','smallBtn','Zoom out')+button('+','navzoom:+','smallBtn','Zoom in')+button('Center','navzoom:reset','smallBtn')+'<button type="button" data-action="navlabels" class="smallBtn" aria-pressed="'+chart.labels+'">Labels</button>'+button('Your ship','navship','smallBtn','Center the local chart on your ship')+'</div>';
 let legends=isSector?'<span class="legend"><i></i> Gate</span><span class="legend hole"><i></i> Jump hole</span><span class="legend course"><i></i> Course</span>':[['all','All'],['ports','Ports'],['transit','Transit'],['objectives','Objectives']].map(([k,n])=>button(n,'navfilter:'+k,'smallBtn '+(chart.filter===k?'active':''))).join('');
 let foot=isSector?'<span class="small">'+(path.length>1?'COURSE &nbsp; '+esc(path.join(' › ')):p.visited.length+' / '+systems.length+' systems visited')+'</span>':'<span class="small">SYSTEM CONTACTS &nbsp; '+localList.length+'</span>';
 if(!isSector&&transit?.arrivalOrder)foot='<span class="small">After exit · '+esc(DisplayNames.text(transit.arrivalOrder.target.name))+'</span>';
 shell('Navigation computer / '+p.system,isSector?'Sirius sector':p.system,opts+'<div class="starplot"><div class="navsurface"><canvas id="chart" aria-label="'+(isSector?'Sector star chart':'Local system chart')+'"></canvas>'+bars+'<div class="chartlegend">'+legends+'</div></div>'+sidebar+'</div>',foot+button('Clear course','clearroute','smallBtn','',!(isSector?routeEnd||p.fennClaim?.course:flight.localCourse||transit?.arrivalOrder)));
 const d=$('#chartDirectory'),bases=$('#chartBases');
 if(d)d.ontoggle=()=>chart.listOpen=d.open;
 if(bases)bases.ontoggle=()=>chart.basesOpen=bases.open;
 const input=$('#navfilter');
 if(input){
  // Keep all entries through a contact selection so clearing the search
  // can restore the directory. Names may still await the display observer.
  input.oninput=()=>{
   chart.query=input.value;
   const query=chart.query.trim().toLowerCase();
   for(const row of ui.querySelectorAll('#chartDirectory .navlist button')){
    row.style.display=DisplayNames.text(row.textContent).toLowerCase().includes(query)?'':'none';
   }
  };
  if(chart.query)input.oninput();
 }
 requestAnimationFrame(paintChart)
}
let projectedNodes=[];
function chartPixelsPerMetre(width,height){return Math.max(1,Math.min(width-52,height-78))*chart.zoom/7400}
function drawChartScale(g,w,h,scale){
 const max=Math.min(110,w*.27)/scale,decade=10**Math.floor(Math.log10(max));
 const metres=[5,2,1].find(n=>n*decade<=max)*decade,length=metres*scale;
 const label=metres>=1000?metres/1000+' km':metres+' m';
 g.save();g.translate(14,h-12);g.lineWidth=1.5;g.font='11px ui-monospace,monospace';
 g.strokeStyle='#c3dbe2';g.fillStyle='#c3dbe2';g.shadowColor='#07121e';g.shadowBlur=3;
 g.fillText(label,0,-6);g.beginPath();g.moveTo(0,-3);g.lineTo(0,0);g.lineTo(length,0);g.lineTo(length,-3);g.stroke();g.restore();
}
// All map symbols use CSS pixels. Keep names near their marks as the pilot
// pans and zooms, and leave room for labels that have already been placed.
function drawChartLabel(g,label,occupied,w,h){
 const {text,x,y,font,color}=label;
 if(x<0||x>w||y<0||y>h)return;
 g.font=font;
 const width=g.measureText(text).width;
 const right=x+9,left=x-9-width;
 for(const [tx,ty] of [[right,y-7],[left,y-7],[right,y+16],[left,y+16],[right,y-21],[left,y-21],[right,y+30],[left,y+30]]){
  const box=[tx-2,ty-11,tx+width+2,ty+3];
  if(box[0]<1||box[1]<1||box[2]>w-1||box[3]>h-1)continue;
  if(occupied.some(b=>b[0]<box[2]&&b[2]>box[0]&&b[1]<box[3]&&b[3]>box[1]))continue;
  occupied.push(box);
  g.strokeStyle='#07121eee';g.lineWidth=3;g.strokeText(text,tx,ty);
  g.fillStyle=color;g.fillText(text,tx,ty);return box;
 }
}
function pickChartNode(nodes,x,y,touch){
 const label=nodes.find(({labelBox:b})=>b&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]);
 if(label)return label;
 let nearest=null,limit=22,gate=null,gateDistance=10;
 for(const n of nodes){
  const distance=Math.hypot(x-n.pt[0],y-n.pt[1]);
  if(distance<limit){nearest=n;limit=distance}
  if(touch&&n.e.kind==='gate'&&distance<gateDistance){gate=n;gateDistance=distance}
 }
 // At system scale the final freight relay can be only one pixel from
 // the gate. Keep the ring selectable by zooming or using the directory.
 return nearest?.e.kind==='lane'&&gate?gate:nearest;
}
function paintChart(){
 const known=knownSystems();
 const canvas=$('#chart');if(!canvas)return;
 const frame=canvas.getBoundingClientRect(),{width:w,height:h}=frame;if(w<1||h<1)return;
 const density=Math.min(devicePixelRatio||1,4096/w,4096/h);
 const width=Math.max(1,Math.round(w*density)),height=Math.max(1,Math.round(h*density));
 if(canvas.width!==width)canvas.width=width;
 if(canvas.height!==height)canvas.height=height;
 const g=canvas.getContext('2d');
 g.save();g.setTransform(width/w,0,0,height/h,0,0);
 const local=chart.level==='local',cx=w/2+chart.offset[0],cy=h/2+chart.offset[1],zoom=chart.zoom,rand=seeded('chart '+(local?p.system:'all'));
 g.fillStyle='#07121e';g.fillRect(0,0,w,h);const neb=Art.image('art/sky-'+regionArt()+'.webp');if(neb){g.globalAlpha=.18;g.drawImage(neb,0,0,w,h);g.globalAlpha=1}
 for(let i=0;i<115;i++){g.fillStyle=i%8?'#8eb0d345':'#cbe8f395';g.fillRect(rand()*w,rand()*h,i%12?1:1.5,1)}
 const X=systems.map(s=>s.x),Y=systems.map(s=>s.y),minX=Math.min(...X),maxX=Math.max(...X),minY=Math.min(...Y),maxY=Math.max(...Y);
 const metric=chartPixelsPerMetre(w,h);
 const coord=local?(o=>[cx+o.pos[0]*metric,cy-o.pos[2]*metric]):(o=>[cx+((o.x-minX)/(maxX-minX)-.5)*(w-80)*zoom,cy+((o.y-minY)/(maxY-minY)-.5)*(h-98)*zoom]);
 g.save();g.strokeStyle='#61819b26';g.lineWidth=.8;let grid=Math.max(32,56*zoom);for(let i=cx%grid;i<w;i+=grid){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke()}for(let j=cy%grid;j<h;j+=grid){g.beginPath();g.moveTo(0,j);g.lineTo(w,j);g.stroke()}g.restore();
 function line(a,b,color,dash=[],width=1){g.save();g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.restore()}
 const path=chartedPath(p.system,mapChoice),selectedLinks=new Set(path.slice(1).map((q,i)=>[path[i],q].sort().join('|')));let nodes=[];
 const zoneLabels=[],contactLabels=[],occupied=[];
 const labelZone=(text,x,y,color='#eed8bc')=>zoneLabels.push({text,x,y,color,font:'10px ui-monospace,monospace'});
 let scaleBottom=h;
 for(const control of canvas.parentElement?.querySelectorAll('.chartTools,.chartlegend')||[]){
  const r=control.getBoundingClientRect();
  occupied.push([r.left-frame.left-2,r.top-frame.top-2,r.right-frame.left+2,r.bottom-frame.top+2]);
  if(control.classList.contains('chartlegend'))scaleBottom=r.top-frame.top+4;
 }
 if(!local){for(let hname of ['Liberty','Bretonia','Kusari','Rheinland']){const ss=systems.filter(t=>t.house===hname),points=ss.map(coord),ax=points.reduce((n,p)=>n+p[0],0)/ss.length,ay=points.reduce((n,p)=>n+p[1],0)/ss.length,rad=Math.min(h,w)*.24*zoom,color=ss[0].color;const gr=g.createRadialGradient(ax,ay,0,ax,ay,rad);gr.addColorStop(0,color+'2a');gr.addColorStop(1,color+'00');g.fillStyle=gr;g.fillRect(ax-rad,ay-rad,2*rad,2*rad)}
 for(let s of systems)for(let n of s.links){let o=systemByName(n);if(!o||s.name>n||!known.has(s.name)||!known.has(n)||!knownPassage(s.name,n))continue;const selected=selectedLinks.has([s.name,n].sort().join('|')),detail=passage(s.name,n),from=coord(s),to=coord(o),hole=detail.physical==='hole';
 const base=selected?'#ffc279':hole?'#bca1d89c':'#95c9dc8a';line(from,to,base,hole?[3,3]:[],selected?2.8:1.1);
 if(detail.physical==='both'){let dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1,ox=-dy/len*3,oy=dx/len*3;line([from[0]+ox,from[1]+oy],[to[0]+ox,to[1]+oy],selected?'#ffddae':'#bca1d8a4',[3,3],1)}
 }
 nodes=systems.filter(s=>known.has(s.name)).map(s=>({e:s,pt:coord(s),color:systemSurveyed(s.name)?s.color||'#d4e4ee':'#75818f',major:['New York','New London','New Tokyo','New Berlin','Omicron Alpha','Omicron Gamma'].includes(s.name),selected:s.name===mapChoice,self:s.name===p.system}));
 }else{for(const z of hazardZones){if(z.hiddenChart)continue;if(z.newgate){drawNewgateChart(g,coord,metric,labelZone);continue}if(z.veil19){drawVeil19CloudChart(g,coord,metric,z,labelZone);continue}if(z.rift5Field){drawRift5Chart(g,coord,metric,z,labelZone);continue}if(z.frostline){drawFrostlineChart(g,coord,w,h,labelZone);continue}const [x,y]=coord(z),rx=(z.axes?.[0]??z.r)*metric,ry=(z.axes?.[2]??z.r)*metric;g.save();g.fillStyle=z.kind==='radiation'?'#e9a94b20':z.kind==='minefield'?'#ed685820':'#769e9a20';g.strokeStyle=z.kind==='radiation'?'#e9a94b88':z.kind==='minefield'?'#ed685888':'#769e9a88';g.setLineDash([4,4]);g.beginPath();if(z.axes){
  g.save();g.translate(x,y);g.scale(metric,metric);g.rotate(-Math.atan2(z.sin,z.cos));g.ellipse(0,0,z.axes[0],z.axes[2],0,0,Math.PI*2);g.restore();
 }else g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();g.stroke();
  if(!chart.mining||!z.miningField&&!z.mineableGood){
   const caption=z.name.toLowerCase().endsWith(z.kind.toLowerCase())?z.name:z.name+' · '+z.kind;
   labelZone(caption,x-rx,y-ry);
  }
  g.restore()}
 if(chart.political)drawChartPolitics(g,coord,metric);
 if(chart.patrol)drawChartPatrols(g,coord,metric);
 for(const entry of world.filter(e=>e.kind==='lane'&&!e.dead)){const exit=getE(entry.mate);if(exit&&entry.id<exit.id)line(coord(entry),coord(exit),laneOffline(entry)?'#ed6858aa':'#66dfe0aa',[7,3],2)}
 const course=flight.localCourse||chart.preview;
 if(course){
  const color=flight.localCourse?'#c99aff':'#ffbd7c';
  for(const leg of chartCourseSegments(course)){
   line(coord({pos:leg.from}),coord({pos:leg.to}),color,leg.lane?[]:[3,4],leg.lane?3:1.6);
  }
  for(const band of course.exposure?.bands||[]){
   const a=coord({pos:band.from}),b=coord({pos:band.to});
   line(a,b,'#3b1721',[],6);
   line(a,b,'#ff866b',[4,2],3.5);
   // Reserve the narrow tape, not the whole enclosing rectangle.
   const steps=Math.max(1,Math.min(256,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/7)));
   for(let i=0;i<=steps;i++){
    const x=a[0]+(b[0]-a[0])*i/steps,y=a[1]+(b[1]-a[1])*i/steps;
    occupied.push([x-4,y-4,x+4,y+4]);
   }
  }
 }
 if(chart.mining){
  const miningLabels=[];
  drawChartMining(g,coord,metric,(text,x,y,color)=>miningLabels.push({text,x,y,color,font:'11px ui-monospace,monospace'}));
  zoneLabels.unshift(...miningLabels);
 }
 const selected=chartSelectedContact();
 if(selected?.wreckLead&&selected.sweep){
  const search=wreckLead(selected.wreckLead)?.search;
  if(search){
   const [a,b]=[search.start,search.end].map(pos=>coord({pos:nativeWreckPoint(p.system,pos)}));
   line(a,b,'#63e6d624',[],Math.max(3,1800*metric));
   line(a,b,'#83eadd',[6,4],1.6);
  }
 }
 nodes=world.filter(e=>chartContactVisible(e)&&(['waypoint','installation','wreck','station','planet','gate','hole','lane','enemy','beacon','ring','traffic','escort','salvage'].includes(e.kind))).filter(e=>chart.filter==='all'||(chart.filter==='ports'?isChartPort(e):chart.filter==='transit'?['gate','hole','lane'].includes(e.kind):e.mission||e.id===objectiveId)).map(e=>({e,pt:coord(e),color:isHostile(e)?'#f78376':e.id===objectiveId?'#ffc67e':e.kind==='waypoint'?'#c99aff':e.kind==='planet'?'#78b4d8':e.kind==='hole'?'#c8a5fa':'#8bd1d1',major:e.kind==='planet'||e.id===objectiveId,selected:e===selected}));
 let [x,y]=coord({pos:flight.pos});g.save();g.translate(x,y);g.rotate(flight.yaw);g.fillStyle='#ffbd7c';g.beginPath();g.moveTo(0,-8);g.lineTo(5,5);g.lineTo(0,3);g.lineTo(-5,5);g.fill();g.restore()}
 nodes.sort((a,b)=>(b.selected*4+(b.major?1:0))-(a.selected*4+(a.major?1:0)));projectedNodes=nodes;
 const phone=phoneDisplay();
 for(let n of nodes){let [x,y]=n.pt,sel=n.selected,rad=sel?5.1:n.major?4.3:3.2;g.strokeStyle=n.color;g.fillStyle=n.color;
 if(local&&n.e.kind==='waypoint'){g.beginPath();g.moveTo(x,y-rad-3);g.lineTo(x+rad+3,y);g.lineTo(x,y+rad+3);g.lineTo(x-rad-3,y);g.closePath();g.stroke()}else if(local&&['gate','hole','ring'].includes(n.e.kind)){g.beginPath();g.arc(x,y,rad+2,0,2*Math.PI);g.stroke()}else if(local&&n.e.kind==='station'){g.fillRect(x-rad,y-rad,rad*2,rad*2)}else{g.beginPath();g.arc(x,y,rad,0,2*Math.PI);g.fill()}
 if(sel||n.self){g.strokeStyle=sel?'#ffba70':'#f2f4ed';g.lineWidth=1.4;g.beginPath();g.arc(x,y,rad+4,0,Math.PI*2);g.stroke()}
 const passage=local&&phone&&['gate','hole'].includes(n.e.kind);
 if(local&&phone&&(passage||n.e.kind==='lane'))occupied.push([x-rad,y-rad,x+rad,y+rad]);
 if(sel||n.major||zoom>=1.2||passage){
  const hole=passage&&n.e.kind==='hole';
  contactLabels.push({node:n,text:DisplayNames.text(n.e.name.replace(/ jump (gate|hole)$/,''))+(hole?' · hole':''),x,y,
   font:(sel?'600 ':'')+'11px ui-monospace,monospace',color:sel?'#ffcb91':hole?'#d4b6ff':'#cbd9df'});
 }
 }
 if(local){g.save();g.font='600 11px ui-monospace,monospace';g.textAlign='center';g.textBaseline='middle';for(const guide of localCourseGuides()){const [x,y]=coord(guide.point?{pos:guide.point}:guide.entity),bx=x-15,by=y+16;if(bx<12||bx>w-12||by<12||by>h-12)continue;occupied.push([bx-12,by-12,bx+12,by+12]);g.fillStyle='#101126';g.strokeStyle='#c99aff';g.lineWidth=1.5;g.beginPath();g.moveTo(bx,by-11);g.lineTo(bx+11,by);g.lineTo(bx,by+11);g.lineTo(bx-11,by);g.closePath();g.fill();g.stroke();g.fillStyle='#e1caff';g.fillText(String(guide.number),bx,by);}g.restore();}
 if(local){
  drawChartScale(g,w,scaleBottom,metric);
  occupied.push([10,scaleBottom-31,128,scaleBottom-8]);
  const [x,y]=coord({pos:flight.pos});
  occupied.push([x-7,y-8,x+7,y+8]);
 }
 if(chart.labels){
  if(phone){
   for(const control of canvas.parentElement.querySelectorAll('.chartTools,.chartlegend')){
    const r=control.getBoundingClientRect();
    occupied.push([r.left-frame.left,r.top-frame.top,r.right-frame.left,r.bottom-frame.top]);
   }
  }
  for(const label of contactLabels)label.node.labelBox=drawChartLabel(g,label,occupied,w,h);
  for(const label of zoneLabels)drawChartLabel(g,label,occupied,w,h);
 }
 g.restore();
 // A resize repaints the map and replaces this pointer session. Drop
 // the temporary pan even when the platform omits the final pointerup.
 let drag=null;
 canvas.style.transform='';
 canvas.onpointerdown=e=>{
  if(drag||turningPhone)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
  canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;
  canvas.style.transform='translate('+drag.dx+'px,'+drag.dy+'px)';
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  drag=null;canvas.style.transform='';
 };
 canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {dx,dy}=drag;drag=null;canvas.style.transform='';
  if(turningPhone)return;
  if(Math.abs(dx)+Math.abs(dy)>7){
   chart.offset[0]+=dx;chart.offset[1]+=dy;paintChart();return;
  }
  const bounds=canvas.getBoundingClientRect(),mx=e.clientX-bounds.left,my=e.clientY-bounds.top;
  if(local&&chart.placingWaypoint){
   const waypoint=createWaypoint(chartWaypointPosition(mx,my,w,h));
   if(waypoint){chart.selected=waypoint.id;chart.placingWaypoint=false}
   chartPanel();return;
  }
  const pick=pickChartNode(projectedNodes,mx,my,e.pointerType==='touch');
  if(pick){if(local)chart.selected=pick.e.id;else mapChoice=pick.e.name;chartPanel()}
 };
 canvas.onwheel=e=>{e.preventDefault();chart.zoom=clamp(chart.zoom*(e.deltaY<0?1.16:.86),Math.min(.7,chartOverviewZoom()),3.5);paintChart()}
}
function navigationAction(a,k){switch(a){case 'navlabels':
  chart.labels=!chart.labels;
  ui.querySelector('[data-action="navlabels"]')?.setAttribute('aria-pressed',String(chart.labels));
  paintChart();return true;
 case 'navaffiliation':case 'navpatrol':case 'navpolitical':case 'navmining':{
  if(a==='navaffiliation'){
   if(!chartBands.includes(k))return true;
   chart.affiliationBand=k;
  }else{
   const atOverview=chart.level==='local'&&!chart.offset[0]&&!chart.offset[1]&&Math.abs(chart.zoom-chartOverviewZoom())<1e-7;
   for(const layer of ['mining','patrol','political'])chart[layer]=a==='nav'+layer&&!chart[layer];
   if(atOverview)chart.zoom=chartOverviewZoom();
  }
  for(const [key,value] of [['navmining',chart.mining],['navpatrol',chart.patrol],['navpolitical',chart.political],...chartBands.map(b=>['navaffiliation:'+b,b===chart.affiliationBand])])
   ui.querySelector('[data-action="'+key+'"]')?.setAttribute('aria-pressed',String(value));
  const status=ui.querySelector('#chartMiningStatus'),filters=ui.querySelector('#chartAffiliationFilters'),areaStatus=ui.querySelector('#chartAffiliationStatus');
  if(status)status.hidden=!chart.mining;
  if(filters)filters.hidden=!chart.patrol&&!chart.political;
  if(areaStatus)areaStatus.textContent=chartAffiliationStatus(chart.political);
  paintChart();return true;
 }case 'navbase':{
  const key=decodeURIComponent(k),base=chartBaseEntries().find(([id])=>id===key)?.[1];
  if(base){notebookGroup=base.type;notebookChoice=key;openPage('notebook')}
  return true;
 }case 'navship':{
  const restore=padActive||document.activeElement?.dataset?.action==='navship';
  if(chart.level!=='local'){mapChoice=p.system;chart.level='local';chart.zoom=1;chart.placingWaypoint=false;chartPanel()}
  const r=$('#chart')?.getBoundingClientRect();
  if(r){chart.zoom=Math.max(chart.zoom,1);chart.offset=chartShipOffset(r.width,r.height);paintChart()}
  setFocusAction('navship',restore);return true;
 }case 'waypointplace':chart.placingWaypoint=!chart.placingWaypoint;chartPanel();return true;case 'waypointremove':removeWaypoint(+k);chartPanel();return true;case 'navlevel':chart.placingWaypoint=false;chart.level=k;chart.zoom=chartOverviewZoom();chart.offset=[0,0];chart.query='';chart.selected=target()?.id;chartPanel();return true;case 'navzoom':chart.zoom=k==='reset'?chartOverviewZoom():clamp(chart.zoom*(k==='+'?1.3:1/1.3),Math.min(.7,chartOverviewZoom()),3.5);if(k==='reset')chart.offset=[0,0];paintChart();return true;case 'navfilter':{
  const action='navfilter:'+k,restore=padActive||document.activeElement?.dataset?.action===action;
  chart.filter=k;chartPanel();setFocusAction(action,restore);return true;
 }case 'navsystem':case 'navcontact':{
  if(a==='navsystem'){
   if(!knownSystems().has(k))return true;
   mapChoice=k;
  }else chart.selected=+k;
  // A short landscape directory can fill the entire destination pane.
  // Return touch pilots to the selected contact and its course commands.
  if(!padActive&&phoneDisplay())chart.listOpen=false;
  chartPanel();setFocusAction(a+':'+k);return true;
 }case 'chartgoto':{let e=getE(+k);if(!chartContactVisible(e))return true;if(p.port){cancelMailCourses();p.launchTarget=e.name;save();back();notify('Launch target · '+e.name)}else{stack.length=0;enterFlight();navigate(e)}return true}default:return false}}

function chartOverviewZoom(){
 if(chart.level!=='local')return 1;
 let extent=Math.max(Math.abs(flight.pos[0]),Math.abs(flight.pos[2]));
 for(const e of world){
  if(e.dead)continue;
  const infrastructure=['station','planet','gate','lane'].includes(e.kind);
  const fix=e.strikeResult||e.id===objectiveId||['hole','wreck','waypoint','beacon','installation'].includes(e.kind);
  if(infrastructure||fix&&chartContactVisible(e))extent=Math.max(extent,Math.abs(e.pos[0]),Math.abs(e.pos[2]));
 }
 if(chart.political)for(const z of knownPoliticalZones())extent=Math.max(extent,z.mapExtent);
 return extent>3500?3400/extent:1;
}
function chartShipOffset(width,height){const scale=chartPixelsPerMetre(width,height);return [-flight.pos[0]*scale,flight.pos[2]*scale]}
