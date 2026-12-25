'use strict';

// The scene shader lights every material in the game, and a software renderer
// works through all of them for each pixel. An enclosed room uses three. This
// builds the same shader with the other branches known to be false, so the
// compiler drops them and the arithmetic that is left stays exactly the same.
const roomShader=(()=>{
 const modes=[24,27,30];
 // Values that never change inside a room.
 const fixed={
  float:{fogDensity:0,cloudScatter:0,jumpHull:0,siteShadow:0,roomLight:0,interstellarMix:0,surveySurface:0,meshDissolve:0,boothLight:0,
   pressLoad:0,wickAlarm:0,paneTime:0,tinPart:0,wetYardTime:-1,cloudReflection:0,cloudCover:0,portraitFit:0,jawOpen:0,sleeveJoint:0,enclosedWorkroom:1},
  vec4:{fault:0,jointRotation:0,cuffPlane:0,cuffEdge:0,bellSkips:0,blastLight:0,revealPlane:null},
  vec2:{hullFinish:0,caseFinish:0},int:{starCount:0}
 };
 // The renderer sends these only when they change, so each program needs its own copy.
 const sent=['jumpHull','surveySurface','hullFinishActive','caseFinishActive','flexedJoint','cuffContact','sleeveJoint','movingEyes','movingJaw','materialScale',
  'rockUniform','hadCastRig','fittedSpeech','portraitFit','hadSkips','hadSiteShadow','hadSurfaceAtlas'];
 const rooms=new WeakMap();
 const number=v=>Number.isInteger(v)?v+'.':String(v);
 function narrow(source){
  source=source.replace(/\bmode\s*==\s*(\d+)\b/g,(whole,n)=>modes.includes(+n)?whole:'false');
  return source.replace(/\buniform (float|vec2|vec4|int) ([^;]+);/g,(whole,type,list)=>{
   const kept=[],out=[];
   for(const name of list.split(',').map(s=>s.trim())){
    const value=fixed[type][name];
    if(value==null)kept.push(name);
    else out.push('const '+type+' '+name+'='+(type==='int'?value:type==='float'?number(value):type+'('+number(value)+')')+';');
   }
   return (kept.length?'uniform '+type+' '+kept.join(',')+';':'')+out.join('');
  });
 }
 // Compiling starts here and is only waited for by the first frame drawn.
 function prepare(r){
  const gl=r?.gl;
  if(!gl||rooms.has(r.geo))return;
  const program=gl.createProgram();
  for(const shader of gl.getAttachedShaders(r.geo)){
   const copy=gl.createShader(gl.getShaderParameter(shader,gl.SHADER_TYPE));
   gl.shaderSource(copy,narrow(gl.getShaderSource(shader)));gl.compileShader(copy);gl.attachShader(program,copy);
  }
  gl.linkProgram(program);
  rooms.set(r.geo,{program,state:{},linked:null});
 }
 const swap=(r,from,to)=>{for(const name of sent){from[name]=r[name];r[name]=to[name]}};
 // Call after begin(). Everything drawn until leave() must use one of the modes above.
 function enter(r){
  prepare(r);
  const room=rooms.get(r.geo),gl=r.gl;
  if(!room)return false;
  if(room.linked===null){
   room.linked=!!gl.getProgramParameter(room.program,gl.LINK_STATUS);
   if(!room.linked)console.warn('Using the full scene shader indoors',gl.getAttachedShaders(room.program).map(s=>gl.getShaderInfoLog(s)).join('\n')||gl.getProgramInfoLog(room.program));
  }
  if(!room.linked)return false;
  room.scene=r.geo;room.outside={};swap(r,room.outside,room.state);
  r.geo=room.program;rooms.set(room.program,room);
  r.use(r.geo);
  for(const [name,unit] of [['envTex',1],['relief',2],['weatherMap',3],['interstellarMap',4],['cloudShell',5],['surfaceAtlas',6]])gl.uniform1i(r.loc(r.geo,name),unit);
  light(r,r.cam.workLamps);
  return true;
 }
 function light(r,lamps){
  const {eye}=r.cam,rows=lamps.flatMap(([x,y,z,w=1])=>[x-eye[0],y-eye[1],z-eye[2],w]);
  while(rows.length<12)rows.push(0);
  r.gl.uniform4fv(r.loc(r.geo,'workLamps[0]'),rows);
 }
 function leave(r){
  const room=rooms.get(r.geo);
  if(!room||r.geo!==room.program)return;
  r.geo=room.scene;swap(r,room.state,room.outside);r.use(r.geo);
 }
 return {modes,narrow,prepare,enter,leave,light};
})();
