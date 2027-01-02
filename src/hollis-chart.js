'use strict';

const hollisChartNames=['Ore lane','Ore tip','Channel light','Bellwether Mine'];
const hollisChartKey=JSON.stringify(['station',['Dublin','Bellwether Mine']]);

function hollisChartFixes(route=p.oreApproach,survey=p.bellSurvey){
 const sites=survey?surveyedOreSites(laneRoutePort('Battleship Wager')):outerOreSites;
 if(survey&&route!=='outer')return [sites.entry,sites.tip,sites.lamp,sites.mine];
 return [world.find(e=>e.oreFrame===0).pos,outerOreSites.tip,outerOreSites.lamp,sites.mine].map(pos=>pos.slice());
}
function copyHollisChart(){
 // The handoff is the safe point for adopting the surveyed geography. A pilot
 // already underway keeps every location in the chart they originally copied.
 const route=p.mission.oreChoice||'survey';
 p.oreApproach=route;
 if(!p.bellSurvey){p.bellSurvey=true;spawnLocal()}
 recordObservation('station',['Dublin','Bellwether Mine'],'Bellwether Mine','Denny Hollis’s shift map',{bellStation:true});
 const entry=p.notebook[hollisChartKey];entry.bellStation=true;entry.oreChart=hollisChartFixes();entry.oreApproach=route;
}
function hollisPassageChoice(){
 const outer=p.mission.oreChoice==='outer',route=outer?'outer':'survey';
 return '<details><summary>Read the four fixes · '+(outer?'Outer ore lane':'Surveyed approach')+'</summary>'+hollisChartPlot(hollisChartFixes(route,true))+
  '<div class="actions">'+button(outer?'Plot the surveyed approach':'Plot the outer five-ring lane','wager:chartRoute','smallBtn')+'</div></details>';
}
function hollisChartPlot(fixes,pins=false){
 if(!Array.isArray(fixes)||fixes.length!==4||!fixes.every(waypointPositionValid))return '';
 const xs=fixes.map(v=>v[0]),zs=fixes.map(v=>v[2]),left=Math.min(...xs),top=Math.max(...zs);
 const scale=Math.min(390/Math.max(1,Math.max(...xs)-left),118/Math.max(1,top-Math.min(...zs)));
 const points=fixes.map(([x,,z])=>[32+(x-left)*scale,27+(top-z)*scale]);
 const line=points.map(pos=>pos.join(',')).join(' ');
 // Keep the long mine label below both branches. The outer route
 // doubles back, leaving too little paper to label the last point on its left.
 const marks=points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="5"/><text x="'+(i===3?32:x+13)+'" y="'+(i===3?181:y+2)+'">'+hollisChartNames[i]+'</text>').join('');
 const range=fixes.slice(1).reduce((sum,pos,i)=>sum+dist(pos,fixes[i]),0);
 return '<figure class="hollis-chart"><figcaption>Bellwether approach <small>'+ (range/1000).toFixed(1)+' km</small></figcaption>'+
  '<svg viewBox="0 0 460 191" role="img" aria-label="Ore lane to ore tip, channel light and Bellwether Mine"><polyline points="'+line+'"/>'+marks+'</svg>'+
  (pins&&p.system==='Dublin'?'<nav aria-label="Mark a fix on the navigation map">'+hollisChartNames.map((name,i)=>button('Mark '+name,'hollispin:'+i,'smallBtn')).join('')+'</nav>':'')+'</figure>';
}
function markHollisFix(index){
 if(page!=='notebook'||p.system!=='Dublin'||notebookChoice!==hollisChartKey)return;
 const pos=p.notebook[hollisChartKey]?.oreChart?.[index];if(!waypointPositionValid(pos))return;
 const existing=waypointRecords().find(w=>validWaypoint(w)&&dist(w.pos,pos)<1);
 const mark=existing?world.find(e=>e.waypointKey===existing.key):createWaypoint(pos);
 if(!mark)return;
 chart.selected=focusId=mark.id;if(p.port)p.launchTarget=mark.name;
 save();notify(hollisChartNames[index]+' marked on your navigation map.');
}
function fitHollisChart(){
 const camera=backdrop.querySelector('.story-camera'),sheet=camera?.querySelector('.hollis-ink');
 if(!sheet||!globalThis.getComputedStyle)return;
 // Fractional pixels matter when the chart is fit to a phone column.
 const {width:w,height:h}=camera.getBoundingClientRect(),scale=Math.max(w/1672,h/941);
 const align=parseFloat(getComputedStyle(camera).backgroundPositionX)/100;
 const ox=(w-1672*scale)*align,oy=(h-941*scale)*.5;
 // Plane of the old chart. The painted ore-tip bend sits under Hollis’s fingertip.
 const corners=[[865,512],[1217,427],[1213,581],[868,672]].map(([x,y])=>[ox+x*scale,oy+y*scale]);
 sheet.style.transform='matrix3d('+deckProjection(corners,450,174).join(',')+')';
}
function showHollisPayout(speaker,key){
 const chart=key==='fix',last=key==='parting',visit=p.mission;
 mode='station';page='station';lastPortTab='wager';setStoryBackdrop('wager-payout');
 backdrop.classList.add('golden-ground-art');
 const camera=backdrop.querySelector('.story-camera');
 const focus=chart?63:speaker==='Elias Rook'?28:64;
 camera?.style.setProperty('--subject',focus+'%');camera?.style.setProperty('--framing',chart?1.23:key==='private'||last?1.025:1.16);
 camera?.style.setProperty('transform-origin',focus+'% '+(chart?'78%':'44%'));
 camera?.querySelector('.hollis-ink')?.remove();
 const plot=chart?hollisPassageChoice():'';
 if(chart&&camera){
  const marks=[[87,149],[272,101],[337,74],[387,44]];
  const ink=document.createElement('div');ink.className='hollis-ink';ink.setAttribute('aria-hidden','true');
  ink.innerHTML='<svg viewBox="0 0 450 174">'+marks.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="3"/><text x="'+(x+5)+'" y="'+(y+12)+'">'+hollisChartNames[i]+'</text>').join('')+'</svg>';
  camera.appendChild(ink);
 }
 ui.className='hearth-meeting golden-visit hollis-payout story-illustration'+(chart?' hollis-route':'');
 const task=chart?'Read the four fixes to choose an approach. Copy the route before leaving.':last?controlText(wagerBrief(step())):'';
 const place='<header class="hearth-top hearth-brief"><div><span class="eyebrow">Battleship Wager · Greenwater</span><h1>Landing deck</h1>'+(task?'<p>'+esc(task)+'</p>':'')+'</div>'+button('Flight menu','pause','smallBtn')+'</header>';
 ui.innerHTML=place+'<section class="hearth-dialogue"><div class="hollis-line"><span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(wagerTalk[key][1])+'</p></div>'+plot+'<div class="actions">'+button(chart?'Copy the route into Rook’s notebook':last?'Return to the landing deck':'Continue','wager:next','act primary')+'</div></section>';
 // The layout changes camera width on a phone. Project only after the
 // chart controls and their column have reached the DOM.
 if(chart)fitHollisChart();
 visit.wagerLine??=0;visit.payoutAge=0;ensurePadFocus();AudioDeck.speak(wagerTalk[key][1],speaker);save();
}
function updateHollisPayout(dt){
 const m=p.mission,key=wagerLines('winner')[m.wagerLine||0];
 if(key==='fix'){fitHollisChart();return}if(key==='parting')return;
 m.payoutAge=(m.payoutAge||0)+dt;
 if(m.payoutAge>=Math.max(3.5,wagerTalk[key][1].length*.065)&&!AudioDeck.isSpeaking())wagerRoomAction('next');
}
