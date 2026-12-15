import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the inspection window layers the same local bay and horizon as the apron',()=>{
 const {run}=game();
 run(`const vars={},box={style:{setProperty(key,value){vars[key]=value}}};
  arrive('Colorado');const port=laneRoutePort('Pueblo Station');
  const plan=portVistaPlan(sys(),port);
  inspectionBackdrop(box,plan);`);
 assert.ok(run("vars['--inspection-room'].includes(plan.plate)&&vars['--inspection-view'].includes('sky-'+regionArt()+'.webp')"));
 assert.ok(run("vars['--inspection-side']===(plan.mirror?'-1':'1')"));
 run(`const surface=world.find(q=>q.kind==='planet'&&!q.gasGiant);
  p.port=surface.name;dockVista=null;inspectionBackdrop(box);
  const expected=portVistaPlan(sys(),surface,portVistaRecord(surface.name));`);
 assert.ok(run("vars['--inspection-room'].includes(expected.plate)&&vars['--inspection-view'].includes(expected.horizon)"));
});

test('the initial fitting bearing clears the fitted hull, including recessed guns on Mainspring and Tempest',()=>{
 const {run}=game();
 const blocked=Array.from(run(`(()=>{
  const blocked=[];
  for(const name of ['Mainspring','Tempest Interceptor','Velite','Colossus','Nachtwind','Backsword','Tribune','Sturmkrone']){
   p.ship=U.ships.findIndex(h=>h.name===name);
   const craft={pos:[0,0,0],direction:V.basis(.83)},parts=apronInspectionParts(craft);
   for(const part of parts.slice(1)){
    const cv={el:{clientWidth:390,clientHeight:540},craft,parts,part},view=apronFittingBearing(cv);
    counter.heading=view.heading;counter.tilt=view.tilt;counter.zoom=1;
    const eye=apronInspectionCamera(cv).eye,axis=V.unit(V.sub(part.center,eye));
    if(orientedMeshContact(shipMesh(ship().model),craft.pos,craft.direction,pilotHullScale,eye,axis,dist(part.center,eye)))
     blocked.push(name+' '+part.label);
   }
  }return blocked;
 })()`));
 assert.deepEqual(blocked,[]);
});

test('orbiting with keyboard, dragging, or a turn button updates the spin control when rotation stops',()=>{
 const {run}=game();
 run(`const switchButton={setAttribute(k,v){this[k]=v}},el={querySelector:()=>switchButton};
  counter.view={el};bindModelControls(el);const event={target:{},pointerId:1,clientX:20,clientY:20,preventDefault(){},stopPropagation(){}};
  const off=()=>!counter.spin&&switchButton.textContent==='▷'&&switchButton['aria-pressed']==='false';
  setModelSpin(false);setModelSpin(true);const on=counter.spin&&switchButton.textContent==='Ⅱ'&&switchButton['aria-pressed']==='true';
  el.onkeydown({...event,code:'ArrowRight'});const keyStops=off();
  setModelSpin(true);el.onpointerdown(event);const pointerStops=off();
  setModelSpin(true);checkout('orbit','left');const buttonStops=off();`);
 assert.ok(run('on&&keyStops&&pointerStops&&buttonStops'));
});
