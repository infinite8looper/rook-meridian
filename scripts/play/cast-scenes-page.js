/* Page side of the cast studio. Every scene is played by the game's own render
   call at a given second of a given line, and read back in the same task. */
window.castStudio=(()=>{
 const seconds=(line,speaker)=>hearthSpeech[VoiceBank.key(line,speaker)]?.seconds??Math.max(2.5,(line||'').length*.065);
 const rows=(lines,who)=>lines.map(row=>typeof row==='string'?[who,row]:row);
 // The receiving deck is a cutscene: nineteen seconds beside the trolley, then
 // the talk, all on one saved deck clock.
 function slateLines(){
  const say=Object.entries(slateHandoffTalk).filter(([key])=>!['credit','dispatch'].includes(key)),starts=[];let at=19.25;
  for(const [,[speaker,line]] of say){starts.push(at);at+=seconds(line,speaker)+.5}
  const show=(frame,deckAge,age)=>{
   if(!p.mission?.transferDeck)p.mission={...p.mission,transferDeck:{}};
   const was=cinema,deck=p.mission.transferDeck;deck.leaveAt=frame.shot==='deck'?null:19.25;deck.caseAt=deckAge>starts[2]?starts[2]:null;
   cinema={frames:[frame],index:0,age,shotAge:age,deckAge};
   try{for(let k=deckAge-show.last>.3||deckAge<show.last?10:0;k>=0;k--){cinema.deckAge=deckAge-.1*k;slateDeck.render()}show.last=deckAge}finally{cinema=was}
  };
  return [['','',t=>show({speaker:'',line:'',shot:'deck'},t,t),19.2],...say.map(([deckKey,[speaker,line]],i)=>[speaker,line,t=>show({speaker,line,shot:'receipt',deckKey},starts[i]+t,t)])];
 }
 // A list of [speaker, line, play(t,clock)] per scene.
 const talk=(lines,open)=>lines.map(([speaker,line],i)=>{
  let last;
  return [speaker,line,(t,clock)=>{
   const view=open(speaker,line,lines,i);view.lineAge=t;view.turnAge=t;view.clock=clock;last=view;
   view.scene.render(view,0);
  }];
 });
 const scenes={
  arrival:()=>hearthArrivalLines.slice(1).map(([from,speaker,line],i,all)=>[speaker,line,t=>arrivalTalk.render(Math.max(21,from)+t),(all[i+1]?.[0]??from+9)-from]),
  entrance:()=>[['','',(t,clock)=>barEntrance.render({age:t,clock,lineAge:t,line:barEntrance.line,speaker:'Arrivals bar'}),10]],
  counter:()=>{const [speaker,line]=hearthMeetings.bar[0];return [[speaker,line,(t,clock)=>counterTalk.render({speaker,line,lineAge:t,clock})]]},
  aisle:()=>[['','',(t,clock)=>barAisle.render({age:t,clock}),9]],
  booth:()=>talk(hearthMeetings.bar.slice(1),(a,b)=>windowBooth.open(a,b,hearthMeetings.bar,{clock:0})),
  boothAsk:()=>talk([hearthCounterLines.concern,...Object.values(hearthConcerns).flatMap(c=>c.ask&&c.answer?[['Elias Rook',c.ask],['Kade',c.answer]]:[])],(a,b)=>windowBooth.open(a,b,hearthMeetings.bar,{clock:0})),
  boothCase:()=>talk(ashbyRooms.bar,(a,b,l)=>windowBooth.open(a,b,l,{clock:0})),
  boothReunion:()=>talk(['toast','change','window','neither','wardBar','medal','glance'].map(k=>sphereTalk[k]),(a,b,l)=>windowBooth.open(a,b,l,{clock:0},true)),
  stairsPad:()=>talk(ashbyRooms.pad.filter(([,l])=>stairsTalk.cues[l]),(a,b)=>stairsTalk.open('pad',a,b,{clock:0})),
  stairsAfter:()=>talk(ashbyRooms.after.filter(([,l])=>stairsTalk.cues[l]),(a,b)=>stairsTalk.open('after',a,b,{clock:0})),
  stairsWitness:()=>talk(ashbyRooms.witness.filter(([,l])=>stairsTalk.cues[l]),(a,b)=>stairsTalk.open('witness',a,b,{clock:0})),
  apronOfficer:()=>talk(departureTalk.officer,(a,b)=>stairsTalk.open('officer',a,b,{clock:0})),
  apronKez:()=>talk([...departureTalk.witness,...['ledgerQuestion','ledgerAnswer','buyerQuestion','buyerAnswer','milo'].map(k=>departureTalk[k])],(a,b)=>stairsTalk.open('kez',a,b,{clock:0})),
  copper:()=>talk(Object.keys(copperTalk.cues).map(line=>[whoSays(line),line]),(a,b)=>copperTalk.open(a,b,{clock:0})),
  captain:()=>talk(Object.keys(captainTalk.cues).map(line=>[whoSays(line),line]),(a,b)=>captainTalk.open(a,b,{clock:0})),
  barReturn:()=>talk(Object.keys(barReturn.cues).map(line=>[whoSays(line),line]),(a,b)=>barReturn.open(a,b,{clock:0})),
  delegation:()=>talk(Object.keys(barDelegation.cues).map(line=>[whoSays(line),line]),(a,b)=>barDelegation.open(a,b,{clock:0})),
  // Kade hands over the key to the loaner. She and Rook lean on one bench.
  pool:()=>{let at=0;const pass=hearthMeetings.outfit.length;let passStart;return [...hearthMeetings.outfit,['Kade',hearthConcerns.lonner.returnLine],hearthCounterLines.offer].map(([speaker,line],i)=>{const from=at;if(i===pass)passStart=from;at+=seconds(line,speaker)+.5;return [speaker,line,t=>{
   p.recruitment??={};p.hearthConcern='lonner';Object.assign(p.recruitment,{outfit:i,bayView:i<3?'bench':'pair'});
   motorPoolVisit={speaker,line,age:t,clock:from+t,passStart:i>=pass?passStart:undefined};renderMotorPool(0);
  }]})},
  // Before Kade is asked for a ship, the clerk sends Rook back to the bar.
  clerk:()=>[[...hearthCounterLines.waiting,t=>{
   p.recruitment??={};p.hearthConcern='';Object.assign(p.recruitment,{outfit:0,bayView:'bench'});
   motorPoolVisit={speaker:hearthCounterLines.waiting[0],line:hearthCounterLines.waiting[1],age:t,clock:t,passStart:undefined};renderMotorPool(0);
  },9]],
  // Lantern's traffic desk. Nobody speaks. The book takes ten seconds to fill.
  lookout:()=>[['','',t=>{
   const c=3,def=ClassicStory[c],i=def.steps.findIndex(s=>s.refugeRoom==='lantern'),st=def.steps[i];
   if(p.mission?.step!==i||p.chapter!==c){
    Object.assign(p,{chapter:c,wayfarerSurvey:1,system:st.system||def.system,port:st.targetName||null,mission:{source:'story',index:c,step:i,n:0,system:st.system||def.system}});
    spawnLocal();showOutlawRoom();const click=key=>ui.querySelector('[data-action="refuge:'+key+'"]').click();click('next');click('desk');
   }
   Object.assign(p.mission.seatPress,{deskApproach:1,ledgerTime:Math.min(t,lanternLedgerCycle),ledgerIdle:Math.max(0,t-lanternLedgerCycle),age:t,clock:t});renderLanternWorkshop(0);
  },20]],
  slate:slateLines,
  // Golden Anchor keeps one clock for each room, so play its cues in order.
  golden:()=>{const keys=Object.keys(goldenSetups).filter(key=>quillTalk[key]);let at=0;return keys.flatMap(key=>{const room=["pad","trench"].find(q=>goldenBackdrop(q,key));if(!room)return[];const [speaker,line]=quillTalk[key],from=at;at+=seconds(line,speaker)+.5;return [[speaker,line,t=>{p.mission??={};const s=castStudio.golden??={};if(s.room!==room)Object.assign(s,{room,groundSetup:null,groundRoom:null});s.time=t;for(let k=Math.abs(from+t-(s.groundTime??-9))>.4?8:0;k>=0;k--){s.groundTime=from+t-.1*k;renderGoldenGround(s,key)}}]]})},
  // The professor's table and then the full company, as the chapter opens it.
  pub:()=>{p.mission??={};const keys=expeditionLines('pub');let stage=null;return keys.map(key=>{const [speaker,line]=quillTalk[key];return [speaker,line,(t,clock)=>{
   if(stage?.line!==line)stage=pubTable.open(speaker,line,null);stage.lineAge=stage.turnAge=t;stage.clock=clock;pubTable.render(stage,0)}]})},
  lastBooth:()=>talk(Object.keys(lastBooth.cues).map(line=>[whoSays(line),line]),(a,b)=>lastBooth.open(a,b,{clock:0}))
 };
 // A recorded line knows its own speaker.
 function whoSays(line){const key=Object.keys(VoiceBank.clips).find(k=>k.endsWith('\n'+line));return key?.split('\n')[0]??null}
 const preload={arrival:()=>arrivalTalk.preload(),entrance:()=>barEntrance.preload(),counter:()=>counterTalk.preload(),aisle:()=>barAisle.preload(),
  booth:()=>windowBooth.preload(false),boothAsk:()=>windowBooth.preload(false),boothCase:()=>windowBooth.preload(),boothReunion:()=>windowBooth.preload(),
  stairsPad:()=>stairsTalk.preload('pad'),stairsAfter:()=>stairsTalk.preload('after'),stairsWitness:()=>stairsTalk.preload('witness'),apronOfficer:()=>stairsTalk.preload('officer'),apronKez:()=>stairsTalk.preload('kez'),
  copper:()=>copperTalk.preload(),captain:()=>captainTalk.preload(),barReturn:()=>barReturn.preload(),delegation:()=>barDelegation.preload(),slate:()=>slateDeck.preload(),clerk:()=>{motorCast.preload(['rook','clerk','fitter']);roomShader.prepare(renderer,'hearth')},lookout:()=>motorCast.preload(['lookout']),pool:()=>{hearthSeated.preload();motorCast.preload(['fitter']);roomShader.prepare(renderer,'hearth')},golden:()=>goldenGroundPreload(),pub:()=>pubTable.preload(),lastBooth:()=>lastBooth.preload()};
 const readiness={arrival:()=>arrivalTalk.ready(30),entrance:()=>barEntrance.ready(),counter:()=>counterTalk.ready(),aisle:()=>barAisle.ready(),booth:()=>windowBooth.ready(false),boothAsk:()=>windowBooth.ready(false),
  boothCase:()=>windowBooth.ready(),boothReunion:()=>windowBooth.ready(),stairsPad:()=>stairsTalk.ready('pad'),stairsAfter:()=>stairsTalk.ready('after'),stairsWitness:()=>stairsTalk.ready('witness'),
  apronOfficer:()=>stairsTalk.ready('officer'),apronKez:()=>stairsTalk.ready('kez'),copper:()=>copperTalk.ready(),captain:()=>captainTalk.ready(),barReturn:()=>barReturn.ready(),delegation:()=>barDelegation.ready(),slate:()=>slateDeck.ready(),clerk:()=>['rook','clerk','fitter'].every(motorCast.has),lookout:()=>motorCast.has('lookout'),pool:()=>hearthSeated.ready()&&motorCast.has('fitter'),golden:()=>goldenGroundReady("pad")&&goldenGroundReady("trench"),pub:()=>pubTable.ready({company:true}),lastBooth:()=>lastBooth.ready()};
 // One person in front of a plain wall, for reading a face. `act` holds the
 // expression fields of an actor and `from` is the camera's side, in radians.
 function portrait(role,act={},{from=0,lift=0,far=.62,fov=.5,high=1.62,seated=false,clock=.2,width=640}={}){
  const story=storyCast.roles.includes(role),fitted=seated?hearthSeated.cast()[role]:act.fitted||(motorCast.standing(role)||storyCast.get(role)),at=[0,high,0];
  const eye=[far*Math.sin(from),high+lift,far*Math.cos(from)+.05],camera=lookAt(eye,at,fov),r=renderer;camera.closeupDetail=camera.enclosedWorkroom=true;camera.workLamps=[[.9,2.3,1.0,1.5],[-1.1,1.9,1.1,.8],[0,2.4,-1.2,1.0]];
  const actor={role,fitted,pos:[0,0,0],yaw:0,phase:.5,look:act.look||V.add(eye,[0,0,.3]),eye,jaw:0,brow:0,smile:0,...act,...(seated||story?{restHands:true,marks:{belt:[0,.93,0],chest:[0,0,0],neck:[0,0,0],arms:[{elbow:[-.3,1.1,0],clavicle:[0,0]},{elbow:[.3,1.1,0],clavicle:[0,0]}],head:act.head||[0,0,0]},hands:side=>({wrist:[side*.24,.9,.05],fingers:[0,-1,0],palm:[-side,0,0]})}:{})};
  r.fog=null;r.spaceDust=null;r.begin(camera,'art/hearth-aisle.webp','#a5aeae',prefs.quality,null,{pos:[6000,10500,-4800],directional:true},1,null,0);
  roomShader.around(r,'hearth',()=>{motorCast.draw(actor,clock,r)});r.finish(true);
  const c=renderer.canvas,out=document.createElement('canvas'),side=c.height;out.width=out.height=width;out.getContext('2d').drawImage(c,(c.width-side)/2,0,side,side,0,0,width,width);
  return out.toDataURL('image/jpeg',.93).split(',')[1];
 }
 const cut={};
 const script=name=>cut[name]??=scenes[name]().map(([speaker,line,play,length])=>({speaker,line,play,seconds:length??seconds(line,speaker)}));
 async function ready(name){
  p??=newPilot('classic');
  preload[name]();
  for(let i=0;i<300&&!readiness[name]();i++)await new Promise(r=>setTimeout(r,100));
  if(!readiness[name]())throw Error(name+' did not load');
  return script(name).map(({speaker,line,seconds})=>({speaker,line,seconds}));
 }
 // Crop is [x, y, width, height] as fractions of the picture.
 function frame(name,index,t,{crop,width,quality=.92,clock}={}){
  const rows=script(name),row=rows[index],before=rows.slice(0,index).reduce((s,r)=>s+r.seconds+.6,0);
  row.play(t,clock??before+t);
  const c=renderer.canvas,[x,y,w,h]=crop||[0,0,1,1],out=frame.sheet??=document.createElement('canvas');
  const sw=Math.round(w*c.width),sh=Math.round(h*c.height);out.width=width||sw;out.height=Math.round(out.width*sh/sw/2)*2;
  const g=out.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,x*c.width,y*c.height,sw,sh,0,0,out.width,out.height);
  return out.toDataURL('image/jpeg',quality).split(',')[1];
 }
 // Joint angles, reach and contact read back from the posed skeletons while a
 // scene plays. Limits are ordinary adult ranges, in degrees and metres.
 const range={wristFlex:72,wristSide:33,elbow:148,headTurn:78,spin:900};
 function measure(name,{fps=12,lines}={}){
  const worst={},note=(who,what,value,at)=>{const k=who+' '+what;if(!(k in worst)||value>worst[k][0])worst[k]=[value,at]},last=new Map();
  const draw=motorCast.draw,deg=180/Math.PI;let now='',people=[];
  const point=(m,q)=>[0,1,2].map(i=>m[4*i]*q[0]+m[4*i+1]*q[1]+m[4*i+2]*q[2]+m[4*i+3]);
  const spin=(m,v)=>[0,1,2].map(i=>m[4*i]*v[0]+m[4*i+1]*v[1]+m[4*i+2]*v[2]);
  // Distance between two segments, sampled. Good to a few millimetres here.
  const gap=(a,b,c,d)=>{let best=9;for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)best=Math.min(best,dist(V.mix(a,b,i/6),V.mix(c,d,j/6)));return best};
  motorCast.draw=(a,clock,r)=>{const drawn=draw(a,clock,r),data=a.fitted||motorCast.standing(a.role);if(drawn&&data?.frames)people.push([a,data]);return drawn};
  const limbs=(a,{frames:f,bones})=>{
   const root=a.frame||V.basis(a.yaw),world=q=>V.add(a.pos,V.add(V.add(V.mul(root[0],q[0]),V.mul(root[1],q[1])),V.mul(root[2],q[2])));
   return bones.map(({side,s,e,w,h,k,a:ankle})=>{
    const j=side<0?2:8,at=(m,q)=>world(point(m,q)),arm=f[j],hand=f[j+2];
    return {side:side<0?'left':'right',s:at(arm,s),e:at(arm,e),w:at(hand,w),tip:at(hand,V.add(w,[0,-.16,0])),hip:at(f[j+3],h),knee:at(f[j+3],k),foot:at(f[j+5],ankle),
     chest:[world(point(f[65],[0,1.34,0])),world(point(f[49],[0,1.0,0]))],hand:[0,1,2].map(i=>{const v=spin(hand,[0,1,2].map(n=>+(n===i)));return V.add(V.add(V.mul(root[0],v[0]),V.mul(root[1],v[1])),V.mul(root[2],v[2]))})};
   });
  };
  try{
   script(name).forEach((row,index)=>{
    if(lines&&(index<lines[0]||index>lines[1]))return;last.clear();
    for(let t=0;t<row.seconds;t+=1/fps){
     now=index+':'+t.toFixed(2);people=[];row.play(t,t+index*9);
     const all=people.map(([a,d])=>[a.role,limbs(a,d)]);
     for(const [role,arms] of all)for(const q of arms){
      const who=role+' '+q.side,f=V.unit(V.sub(q.w,q.e)),u=V.unit(V.sub(q.e,q.s)),[x,y,z]=q.hand,a=-V.dot(f,y),b=V.dot(f,x),c=V.dot(f,z);
      note(who,'wristFlex',Math.abs(Math.atan2(b,a))*deg,now);note(who,'wristSide',Math.abs(Math.atan2(c,Math.hypot(a,b)))*deg,now);
      note(who,'elbow',Math.acos(clamp(V.dot(u,f),-1,1))*deg,now);
      const own=.135-gap(V.mix(q.e,q.w,.4),q.tip,...q.chest);if(own>0)note(who,'inOwnChest',own,now);
      const other=arms.find(o=>o!==q);if(q.side==='left'){const cross=.062-gap(q.e,q.w,other.e,other.w);if(cross>0)note(role,'forearmsCross',cross,now)}
      for(const [name2,arms2] of all)if(arms2!==arms){
       const body=.15-gap(q.e,q.tip,...arms2[0].chest);if(body>0)note(who,'in '+name2,body,now);
      }
      const old=last.get(who);if(old&&t){
       note(who,'handSpeed',dist(old.w,q.w)*fps,now);
       const turn=Math.max(...[0,1].map(i=>Math.acos(clamp(V.dot(old.hand[i],q.hand[i]),-1,1))))*deg*fps;note(who,'handTurn',turn,now);
       // A boot carries weight while its ankle is at standing height.
       if(Math.max(old.foot[1],q.foot[1])<.128)note(who,'footSlide',Math.hypot(q.foot[0]-old.foot[0],q.foot[2]-old.foot[2])*fps,now);
      }
      last.set(who,q);
     }
    }
   });
  }finally{motorCast.draw=draw}
  const limit={wristFlex:range.wristFlex,wristSide:range.wristSide,elbow:range.elbow,inOwnChest:.02,forearmsCross:.01,handSpeed:2.2,handTurn:range.spin,footSlide:.15};
  return Object.entries(worst).map(([k,[v,at]])=>{const what=k.split(' ').at(-1),max=limit[what]??.02;return {k,v:+v.toFixed(3),at,over:v/max}}).filter(r=>r.over>1).sort((a,b)=>b.over-a.over).map(r=>r.k+' '+r.v+' @'+r.at);
 }
 return {measure,portrait,scenes:Object.keys(scenes),ready,frame,script,whoSays};
})();
