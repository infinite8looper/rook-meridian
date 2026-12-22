import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function atValve(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:"Takase's Arch",
  mission:{source:'story',index:8,step:3,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:'corridor'}}});
  mountViewer=()=>{};spawnLocal();stationPage('arch');
  for(let i=0;i<3;i++)archRoomAction('next');
  const reload=()=>{save();startPilot('classic')};
  function readPage(type='station',id=['Tohoku',"Takase's Arch"]){
   notebookGroup=type;notebookChoice=JSON.stringify([type,id]);notebookPage();return ui.innerHTML;
  }`);
 assert.equal(run("archLines('chamber')[p.mission.archLine]"),'cedarMark');
 return run;
}

const noPrint=/cedar-valve-mark|kept the photograph|08·14/;

test('Cedar Spire keeps the complete photograph and its identifying marks only on the station page',()=>{
 const run=atValve();
 for(const page of [run('readPage()'),run('reload();readPage()')]){
  assert.match(page,/old heating pipes/);
  assert.doesNotMatch(page,noPrint);
 }
 run("stationPage('arch');archRoomAction('photograph')");
 for(const page of [run('readPage()'),run('reload();readPage()')]){
  assert.match(page,/kept the photograph for Sumi/);
  const image=page.match(/<img [^>]*src="assets\/art\/cedar-valve-mark\.webp"[^>]*>/)?.[0]||'';
  assert.match(image,/alt="Three uneven holes[^"]*brass valve\."/);
  assert.match(image,/height:auto/);
  assert.match(image,/object-fit:contain/);
  assert.match(page,/<figcaption>.*08·14.*middle punch.*<\/figcaption>/);
 }
 assert.doesNotMatch(run("readPage('ship',p.ship)"),noPrint);
});

test('remembering the valve leaves directions in the notebook without a photograph',()=>{
 const run=atValve();
 run("archRoomAction('remember')");
 for(const page of [run('readPage()'),run('reload();readPage()')]){
  assert.match(page,/Third pipe past the desk/);
  assert.doesNotMatch(page,noPrint);
 }
});

test('a partial or contradictory record cannot unlock the photograph',()=>{
 const run=atValve();
 assert.doesNotMatch(run('p.cedarTagPhoto=true;readPage()'),noPrint);
 assert.doesNotMatch(run("p.cedarTagChoice='remember';readPage()"),noPrint);
 assert.doesNotMatch(run("p.cedarTagChoice='photograph';delete p.cedarTagPhoto;readPage()"),noPrint);
});
