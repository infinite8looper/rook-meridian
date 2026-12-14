// Use shop-manifest.json, deck-copies.json or ticket-refit.json after
// mailing the key. The last save opens the concourse after Ward's briefing.
import assert from 'node:assert/strict';

export default async function pressWatch(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 if(await read("p.chapter===10&&p.amberKey==='mail'")){
  await play.clickSelector('[data-action="dock:news"]');
  const article='[data-action="readnews:amber-shift"]';
  await read(`ui.querySelector('${article}').scrollIntoView({block:'center'})`);
  await play.clickSelector(article);
  const report=await read("ui.querySelector('.port-news article').textContent");
  assert.match(report,/Thursday at last/);
  assert.ok(await read(`!p.amberWatches.aboard.length?ui.querySelector('.port-news article').textContent.includes('any of the five'):pressFlightNames.every((name,i)=>{
   const body=ui.querySelector('.port-news article').textContent;
   const part=body.split('still taking calls about ')[p.amberWatches.aboard.includes(i)?0:1];
   return part?.includes(Registry.text(name));
  })`));
  const clip='[data-action="clipnews:amber-shift"]';
  await read(`ui.querySelector('${clip}').scrollIntoView({block:'center'})`);
  await play.shot('paper');
  await play.clickSelector(clip);
  assert.ok(await read("p.newsClips.includes('amber-shift')"));
  play.assertNoErrors();return;
 }
 await play.clickSelector('[data-action="dock:kessel"]');
 await play.waitFor("!!ui.querySelector('.press-sheet')");
 await play.wait(800);
 if(await read("p.mission.kesselLine==='copies'")){
  assert.ok(await read(`[...ui.querySelectorAll('.press-sheet li')].every((row,i)=>
   row.textContent.includes(Registry.text(pressFlightNames[i]))&&
   row.querySelector('b').textContent===(p.amberWatches.aboard.includes(i)?'Sick bay':'No reply'))`));
  assert.equal(await read("ui.querySelectorAll('.press-sheet li').length"),5);
  await play.shot('register');play.assertNoErrors();return;
 }
 const view=await read(`(()=>{
  const sheet=ui.querySelector('.press-sheet'),action=ui.querySelector('[data-action="kessel:next"]');
  const bounds=el=>{const b=el.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)};
  return {sheet:bounds(sheet),action:bounds(action),w:innerWidth,h:innerHeight,
   rows:sheet.querySelectorAll('li').length,tug:sheet.querySelector('.tug-order').textContent,
   missing:amberWatch().missing};
 })()`);
 play.note(JSON.stringify(view));
 await play.shot('manifest');
 assert.equal(view.rows,6);
 assert.match(view.tug,view.missing.length?/No reply/:/All five/);
 assert.ok(view.sheet[0]>=0&&view.sheet[2]<=view.w&&view.sheet[3]<view.action[1]);
 await read("ui.querySelector('[data-action=\"kessel:next\"]').scrollIntoView({block:'center'})");
 await play.clickSelector('[data-action="kessel:next"]');
 await play.waitFor("p.mission.kesselLine==='plot'");
 assert.deepEqual(await read('p.amberWatches.missing'),view.missing);
 await play.clickSelector('[data-action="pause"]');
 await play.clickSelector('[data-action="log"]');
 await play.waitFor("page==='log'");
 const card=`[...ui.querySelectorAll('summary')].find(el=>el.textContent==='Amber Rest · Change of watch').parentElement`;
 const visible=await read(`(()=>{const el=${card};el.open=true;el.scrollIntoView({block:'center'});
  return {width:el.scrollWidth-el.clientWidth,rows:el.querySelectorAll('.veil-pilot').length,
   order:el.textContent.includes(amberOrderText())};
 })()`);
 assert.deepEqual(visible,{width:0,rows:5,order:true});
 await play.wait(280);await play.shot('log');
 play.assertNoErrors();
}
