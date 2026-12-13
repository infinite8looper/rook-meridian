// Model a slow image decode without slowing the simulation clock. Only the
// distant plate is withheld. All nearer scenery and both launches run live.
import assert from 'node:assert/strict';

export default async function lateSkyline(play){
 const read=play.evaluate;
 for(const [port,key,image] of [
  ['Stuttgart','works','art/copperfield-works.webp'],
  ['Baden-Baden','bay','art/ember-open-bay.webp']
 ]){
  const pilot={...await read("newPilot('free')"),system:'Stuttgart',port,copperfieldSurvey:1,copperfieldBerths:1};
  await play.waitFor("!!Art.image('"+image+"')",15000);
  const launch=async()=>{
   await play.loadSave(pilot);
   await play.waitFor("!!dockVista?.camera.atmosphere",12000);
   await play.clickSelector('[data-action="launch"]');
   await play.waitFor("flight.sequence?.surfaceAge>=2.4",15000);
  };
  const sample=async()=>{
   const data=await read(`(()=>{
    const camera=dockVista.camera,a=camera.atmosphere;
    return {height:a.water.lift.eye[1],ready:!!a.${key},held:!!camera.singlePlate,
     layered:!!a.skyline,seat:flight.view,age:flight.sequence.surfaceAge};
   })()`);
   play.note(port+' '+JSON.stringify(data));
   assert.equal(data.seat,'cockpit');
   assert.ok(data.height>.75);
   return data;
  };
  await read(`(()=>{
   const decoded=Art.images.get('${image}');
   Art.images.set('${image}',new Image());
   window.releaseImage=()=>Art.images.set('${image}',decoded);
  })()`);
  try{
   await launch();
   const early=await sample();
   assert.ok(early.held&&!early.ready&&!early.layered);
   await play.shot(key+'-delayed');
  }finally{
   await read('window.releaseImage();delete window.releaseImage');
  }
  await play.waitFor('flight.sequence.surfaceAge>=5.35',12000);
  const late=await sample();
  assert.ok(late.ready&&late.held&&!late.layered,'projection changed in midair');
  await play.shot(key+'-loaded');
  await play.waitFor("mode==='flight'",30000);
  await launch();
  const next=await sample();
  assert.ok(next.ready&&!next.held&&next.layered,'next launch failed to use the decoded skyline');
  await play.shot(key+'-next');
  await play.waitFor("mode==='flight'",30000);
 }
 play.assertNoErrors();
}
