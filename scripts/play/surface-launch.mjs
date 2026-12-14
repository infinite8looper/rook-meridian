// Set up a fresh pilot in each surface berth. Use the actual slot and Launch
// buttons, then observe the unskipped lift through return of manual control.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function surfaceLaunch(play){
 const read=play.evaluate;
 for(const [port,key] of [['Stuttgart','quay'],['Baden-Baden','resort']]){
  const pilot=await read("newPilot('free')");
  await play.loadSave({...pilot,system:'Stuttgart',port,copperfieldSurvey:1,copperfieldBerths:1});
  assert.ok(await read('hasCopperfieldLanding(dockVista.port)'),port);
  await play.waitFor("!!dockVista?.camera.atmosphere",12000);
  await play.clickSelector('[data-action="launch"]');
  await play.waitFor("mode==='approach'&&flight.sequence?.surfaceAge!=null",18000);
  const duration=await read('surfacePadDuration(flight.sequence)');
  const check=async tag=>{
   const sample=await read(`[mode,flight.view,flight.sequence?.surfaceAge,flight.sequence?.t,
    simTime-flight.projectorLaunchAt,projectorIgnition()?.labels,projectorLayer?.isConnected,
    projectorLayer?.hidden,document.querySelector('#transitionCover')?.style.opacity,overlay.style.display]`);
   play.note(JSON.stringify(sample));
   assert.equal(sample[1],'cockpit');
   assert.deepEqual(sample.slice(6),[true,false,'0','block']);
   if(tag==='seat'||tag==='power'||tag==='lift')assert.equal(sample[5],0,'early windshield tag');
   if(tag==='power'||tag==='lift'){
    // Labels have not started. A valid clock with the lamp pointing away
    // from the seat can still leave the entire projection transparent.
    const coverage=await read(`(()=>{
     const {width:w,height:h}=projectorLayer;
     const data=projectorLayer.getContext('2d').getImageData(0,0,w,h).data;
     let lit=0;
     for(let i=3;i<data.length;i+=4)if(data[i]>40)lit++;
     return lit/(w*h);
    })()`);
    play.note(key+' '+tag+' illuminated fraction '+coverage);
    assert.ok(coverage>.0001,key+' ignition out of view');
   }
   if(tag==='raster')assert.ok(sample[5]>0&&sample[5]<1,'missing label sweep');
   if(tag==='seat'||tag==='climb'){
    const harbor=await read(`(()=>{
     const a=dockVista.camera.atmosphere,air=a.surfaceFlight;
     let s=air?.returnSignal;
     if(a.skyline&&(!s||!harborSignalBounds(s,overlay.clientWidth,overlay.clientHeight)))
      s=harborLandmarkSignal(a.skyline,renderer.surfacePlateRect);
     const w=overlay.clientWidth,h=overlay.clientHeight,bounds=s&&harborSignalBounds(s,w,h);
     let corners=0,caption=0;
     if(bounds&&canopyProjection&&!projectorIgnition()){
      const {layer,ink}=canopyProjection,sx=layer.width/w,sy=layer.height/h;
      const {x,y,rx,ry}=bounds;
      // Read the actual phosphor after raster and dropout. The transponder
      // can have a valid position even when the entire label is invisible.
      const lit=(u,v,dx,dy)=>{
       const pixels=ink.getImageData((u-dx)*sx,(v-dy)*sy,2*dx*sx,2*dy*sy).data;
       let n=0;
       for(let j=0;j<pixels.length;j+=4){
        if(pixels[j+1]>180&&pixels[j+2]>165&&pixels[j+3]>80)n++;
       }
       return n;
      };
      for(const i of [-1,1])for(const j of [-1,1]){
       if(lit(x+i*rx,y+j*ry,6,6)>2)corners++;
      }
      if(s.fixed){
       // Portrait can only fit the name below the bracket.
       caption=Math.max(lit(x+(x>w*.5?1:-1)*(rx+74),y,65,9),
        lit(Math.min(w-70,Math.max(70,x)),y+ry+12,65,8));
      }else caption=lit(x,y+(y+ry+20<h*.75?ry+12:-ry-13),68,7);
     }
     return {geometry:a.pierViews.map(p=>p.model.site.kind),eye:a.water.lift.eye,
      shared:a.boat.lift===a.water.lift,signal:s&&[s.name,s.range,s.rings.length],
      skyline:a.skyline&&!!(a.bayLayers||a.worksLayers), bounds,corners,caption};
    })()`);
    play.note(JSON.stringify(harbor));
    assert.ok(harbor.shared);
    if(tag==='seat')assert.deepEqual(harbor.geometry,key==='quay'?['derrick']:['bridge','pavilion','pavilion']);
    if(tag==='climb'){
     assert.ok(harbor.eye[1]>40);
     assert.ok(await read('projectorIgnition()===null'));
     if(key==='resort'){
      assert.ok(harbor.skyline,'missing open bay during the lift');
      if(harbor.bounds){
       assert.ok(['Hotel beacon','Outer beacon'].includes(harbor.signal?.[0]));
       assert.ok(harbor.corners===4&&harbor.caption>40,'missing hotel beacon bracket or label');
      }
      if(await read('innerWidth>innerHeight||innerWidth===390'))assert.ok(harbor.bounds);
     }
     if(key==='quay'){
      assert.ok(harbor.skyline,'missing industrial skyline during lift');
      assert.ok(harbor.signal?.[0]&&harbor.signal[1]>40&&harbor.signal[2]>=3);
      if(await read('innerWidth>innerHeight'))assert.ok(harbor.bounds);
      if(harbor.bounds){
       assert.equal(harbor.corners,4,'incomplete contact bracket on the glass');
       assert.ok(harbor.caption>40,'missing ship name and range on the glass');
      }
     }
    }
   }
   await play.shot(key+'-'+tag);
   if(process.env.SURFACE_SURVEY==='1'&&['power','lift','raster','climb','cloud'].includes(tag)){
    const view=await read(`(()=>{
     const life=dockVista.camera.atmosphere,layer=life.worksLayers||life.bayLayers;
     return layer?.output.toDataURL('image/png').split(',')[1];
    })()`);
    if(view)await writeFile(join(play.output,key+'-survey-'+tag+'.png'),Buffer.from(view,'base64'));
   }
  };
  for(const [time,tag] of [[.08,'seat'],[.75,'power'],[1.34,'lift'],[3.1,'raster'],[5.35,'climb'],[duration-1.84,'cloud']]){
   await play.waitFor('flight.sequence.surfaceAge>='+time,15000);
   await check(tag);
  }
  await play.waitFor("flight.sequence?.surfaceAge==null&&flight.sequence?.t>.4",10000);
  assert.ok(await read('projectorIgnition()===null'));
  assert.ok(await read('flight.sequence.launchDelay===0&&shutterOpening(flight.sequence.port)===1&&flight.speed>35&&V.dot(flight.vel,flight.direction[2])>35'));
  await check('ring');
  await play.waitFor("mode==='flight'",15000);await play.wait(450);
  await check('flight');
 }
 play.assertNoErrors();
}
