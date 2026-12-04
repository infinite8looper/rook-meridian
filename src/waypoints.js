'use strict';
const MAX_PLAYER_WAYPOINTS=8;
function waypointRecords(){return Array.isArray(p.waypoints?.[p.system])?p.waypoints[p.system]:[]}
function waypointPositionValid(pos){return Array.isArray(pos)&&pos.length===3&&pos.every(v=>Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER)}
function validWaypoint(w){return w&&Number.isSafeInteger(w.key)&&w.key>0&&waypointPositionValid(w.pos)}
function waypointEntity(w){return add('waypoint','Waypoint '+w.key,w.pos.slice(),{r:5,waypointKey:w.key})}
function restoreWaypoints(){for(const record of waypointRecords().filter(validWaypoint).slice(0,MAX_PLAYER_WAYPOINTS))if(!world.some(e=>e.kind==='waypoint'&&e.waypointKey===record.key))waypointEntity(record)}
function createWaypoint(position){
 if(!p||!waypointPositionValid(position))return null;
 const records=waypointRecords().filter(validWaypoint);if(records.length>=MAX_PLAYER_WAYPOINTS){notify('Waypoint limit reached · remove a marker first');return null;}
 const existing=Object.values(p.waypoints||{}).flat().filter(validWaypoint).map(w=>w.key),used=new Set(existing);let key=1;while(used.has(key))key++;const record={key,pos:position.slice()};
 if(!p.waypoints||typeof p.waypoints!=='object'||Array.isArray(p.waypoints))p.waypoints={};p.waypoints[p.system]=[...records,record];const entity=waypointEntity(record);save();return entity;
}
function removeWaypoint(id){const entity=getE(id);if(entity?.kind!=='waypoint'||!Number.isInteger(entity.waypointKey)||entity.mission)return false;
 if(flight.localCourse?.destination===id||flight.auto===id)manualFlight();
 if(!p.waypoints||typeof p.waypoints!=='object'||Array.isArray(p.waypoints))p.waypoints={};p.waypoints[p.system]=waypointRecords().filter(w=>w.key!==entity.waypointKey);world=world.filter(e=>e!==entity);
 if(focusId===id)focusId=null;if(chart.selected===id)chart.selected=null;if(p.launchTarget===entity.name)p.launchTarget=null;save();return true;
}
function chartWaypointPosition(x,y,width,height){return [(x-width/2-chart.offset[0])*7400/((width-52)*chart.zoom),flight.pos[1],-(y-height/2-chart.offset[1])*7400/((height-78)*chart.zoom)]}
