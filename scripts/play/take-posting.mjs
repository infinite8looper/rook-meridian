// Take the posting named in PICK from Dispatch with real clicks and keep the save.
export default async function r(play){
 const fs=await import('node:fs');
 await play.loadSave(JSON.parse(fs.readFileSync(process.env.SAVE)).pilot);await play.waitFor("mode==='station'",20000);await play.wait(1500);
 await play.clickSelector('[data-action="dock:dispatch"]');await play.wait(1200);await play.shot('board');
 const pick=await play.evaluate("(()=>{const b=[...document.querySelectorAll('.posting-scroll button,.posting-scroll [data-action]')];const i=b.findIndex(x=>new RegExp("+JSON.stringify(process.env.PICK||'.')+").test(x.textContent));b.forEach(x=>x.removeAttribute('data-pick'));if(i>=0)b[i].setAttribute('data-pick','1');return JSON.stringify([i,b.map(x=>x.textContent.replace(/\\s+/g,' ').slice(0,70)+'#'+x.dataset.action)])})()");
 play.note(pick);
 await play.clickSelector('[data-pick]');await play.wait(900);await play.shot('chosen');
 await play.clickSelector('[data-action^="takeposting"]');await play.wait(2500);await play.shot('taken');
 play.note(await play.evaluate("JSON.stringify([p.mission?.def?.title,p.mission?.def?.steps?.map(s=>s.kind+': '+s.text),portTask()])"));
 await play.evaluate('save()');fs.writeFileSync(process.env.OUT,JSON.stringify({format:JSON.parse(fs.readFileSync(process.env.SAVE)).format,pilot:JSON.parse(await play.evaluate('JSON.stringify(p)'))}));
 play.assertNoErrors();
}
