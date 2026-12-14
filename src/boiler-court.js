'use strict';

// A personal errand left at arrivals after the last flight. The loan and
// the school register are memories, never freight or a paid mission slot.
const schoolModelId='ridge-school-glider';
function schoolParcel(){
 if(p.slot!=='classic'||p.chapter!==13||!p.pardonGranted||!p.juniperRegister)return null;
 const line=p.schoolCall?.line;
 return line==='bunk'||line==='class'?line:null;
}
function schoolBench(){
 const b=p.schoolBench;
 if(!b||!schoolParcel()||!Number.isInteger(b.notch)||Math.abs(b.notch)>2)return null;
 return b;
}
function schoolDoor(){
 return p.port==='Manhattan'&&p.system==='New York'&&p.mission?.source!=='story';
}
function schoolLetter(){
 return schoolParcel()==='bunk'?
  'I can read page nine on my own now. The library let me have the old stamp out of the cover. Dad put it over the hole in the right wing. Now she goes round and round the same chimney.':
  'Everybody in Class Two signed the strip off the back of the roll. We put it under the three stitches on the left wing. We launched her twice. Both times she flew into the wash.';
}
function schoolParcelCard(){
 if(!schoolParcel()||!schoolDoor())return '';
 const b=schoolBench();
 if(b?.sent)return '';
 const ready=b?.level;
 const text=ready?'Mina wants to know where to take the glider for its first flight. There’s wind at the school roof and down at the mail sheds.':
  schoolLetter()+' Could you balance her before Friday? I’ve left my stand in the box.';
 const choice=ready?button('School roof','glider:roof','act primary')+button('Mail sheds','glider:sheds'):'';
 return '<article id="school-parcel" class="leftcard section"><span class="eyebrow">Boiler Court · Door 6</span>'+
  '<h2>'+(ready?'A note for Mina':'A parcel for Elias Rook')+'</h2><p>'+text+'</p><div class="actions">'+choice+
  button(b?'Inspect the glider':'Unpack the glider','glider:open',ready?'act':'act primary')+'</div></article>';
}
function schoolBenchNote(){
 const b=schoolBench();
 if(!b)return '';
 const origin=p.juniperLeaf==='traced'?'Mina laid my pencil copy over the new wing to get the sweep right.':
  'Nami brought Otto’s first page to Boiler Court. Mina used his book to press the fabric flat.';
 const result=b.sent==='roof'?'She went over the laundry and turned back. They’ve taken the washing down for the afternoon.':
  b.sent==='sheds'?'A mail pilot caught her on his way to work. He asked Mina to show him how she tied the knot.':
  b.level?'The tips hang level. I owe Mina an answer at Hearth arrivals.':
  'Mina’s built a small copy of the wind glider we left on Juniper. Four stitches now. I promised to make her fly straight.';
 return origin+' '+result;
}
// The signed moment of the patch is measured in rider notches. The heavy
// stamp and the strip of binding are on opposite sides of the pivot.
function schoolMoment(b){return b.notch+(schoolParcel()==='bunk'?2:-1)}
function schoolBalancePanel(){
 const b=schoolBench();if(!b)return '';
 const moment=schoolMoment(b),tested=b.tested;
 const status=b.level?'Wings level · balanced':!tested?'Goal · balance both wings on the stand':
  (moment>0?'Right wing low. Move the weight left.':'Left wing low. Move the weight right.');
 const notch=b.notch?Math.abs(b.notch)+(b.notch>0?' right':' left'):'center';
 const key=(label,id,disabled=false)=>button(label,'glider:'+id,'act','',disabled);
 const keys=b.level?'':key('Move left','left',b.notch===-2)+key('Release','test')+key('Move right','right',b.notch===2);
 const gauge=[-2,-1,0,1,2].map(i=>'<i'+(i===b.notch?' class="weight"':'')+'></i>').join('');
 return '<output aria-live="polite"><b>'+status+'</b><span>Brass weight · '+notch+'<span class="school-gauge" aria-hidden="true">'+gauge+'</span></span></output>'+
  (keys?'<div class="actions">'+keys+'</div><small>Release the clamp to see which wing drops. Move the brass weight toward the high wing, then release again.</small>':
   !b.sent?'<p>Return to the Hearth concourse to choose a launch site.</p>':'')+
  '<div class="school-views">'+key('Under wing','patch')+key('Tail view','tail')+
  '<details><summary>Mina’s letter</summary><p>'+schoolLetter()+'</p></details></div>';
}
function schoolBalanceModel(r){
 const b=schoolBench(),book=schoolParcel()==='bunk';
 const {plane,rider,stand}=Landmarks.schoolGlider(book);
 const rig={notch:b.notch,start:null};
 const view={mesh:plane,fieldOnly:true,fitOrbit:true,fov:.44,depthTest:true,desk:true,schoolRig:rig};
 view.inspectionParts=add=>add('stand',stand,[0,0,0],1,V.basis());
 view.extra=()=>{
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const t=rig.start===null||reduced?10:Math.max(0,(performance.now()-rig.start)/1000);
  const travel=smoothStep(Math.min(1,t/.32));
  rig.slider=rig.notch+(b.notch-rig.notch)*travel;
  const x=.11*rig.slider;
  const target=b.tested?-.057*schoolMoment(b):0;
  // Small, damped oscillation about the brass pin. The weight shares the
  // wing transform and the two feet stay level on the bench.
  const wave=Math.exp(-3.5*t)*(Math.cos(t*10)+.35*Math.sin(t*10));
  const angle=target+((rig.from??target)-target)*(b.tested?wave:1-travel);
  rig.angle=angle;
  const c=Math.cos(angle),s=Math.sin(angle),axes=[[c,s,0],[-s,c,0],[0,0,1]];
  r.mesh('school balance stand',stand,[0,0,0],1,null,35);
  r.mesh('school wing '+book,plane,[0,0,0],1,axes,39);
  r.mesh('school weight',rider,mountToWorld([x,.134,.022],[0,0,0],axes,1),1,axes,35);
 };
 return view;
}
function schoolBenchAction(k){
 const route=schoolParcel();if(!route)return;
 let b=schoolBench();
 if(mode==='station'&&lastPortTab==='concourse'&&schoolDoor()){
  if(b?.sent)return;
  if(k==='open'){
   if(!b)p.schoolBench={notch:0};
   recordObservation('artifact',schoolModelId,'Mina’s survey glider','Boiler Court · Door 6');
   notebookChoice=JSON.stringify(['artifact',schoolModelId]);notebookGroup='artifact';
   save();openPage('notebook');
   $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  }else if(b?.level&&(k==='roof'||k==='sheds')){
   b.sent=k;log('Boiler Court · '+schoolBenchNote());save();stationPage('concourse');
  }
  return;
 }
 if(!b||page!=='notebook'||mode!=='menu'||notebookChoice!==JSON.stringify(['artifact',schoolModelId]))return;
 const view=counter.view,rig=view?.schoolRig;
 if(!rig)return;
 if(k==='patch'||k==='tail'){
  setModelSpin(false);
  const endTilt=k==='patch'?-1.05:.46;
  if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   delete view.turn;Object.assign(counter,{heading:Math.PI,tilt:endTilt});
  }else view.turn={from:counter.heading,delta:normAngle(Math.PI-counter.heading),time:0,tilt:counter.tilt,endTilt,lift:0};
  return;
 }
 if(b.level||!['left','right','test'].includes(k))return;
 const old=b.notch;
 if(k==='test'){
  b.tested=true;b.level=schoolMoment(b)===0;
  if(b.level)log('Boiler Court · The wings hang level. Leave Mina a note at Hearth arrivals.');
 }else{
  b.notch=clamp(old+(k==='left'?-1:1),-2,2);
  if(old===b.notch)return;
  b.tested=false;
 }
 Object.assign(rig,{start:performance.now(),from:rig.angle??0,notch:rig.slider??old});
 sound('lamp-switch');save();
 const panel=$('#school-balance');
 if(panel){
  panel.innerHTML=schoolBalancePanel();
  $('#school-note').textContent=schoolBenchNote();
  setFocusAction('glider:'+(k==='test'?(schoolMoment(b)>0?'left':'right'):'test'));
 }
}
