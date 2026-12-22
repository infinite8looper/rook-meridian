import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function greyhaven(){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Leeds',port:'Leeds',chapter:4,rank:8,greyhavenSurvey:1,dispatchVisit:8,contracts:2});
 spawnLocal();stationPage('dispatch');
 const board=terminalJobs(),index=board.length-1,offer=board[index],balance=p.credits;`);
 assert.ok(run('index>0'));
 return run;
}

test('a Greyhaven briefing shows both current standings and the signed fee, without paying on review',()=>{
 const run=greyhaven();
 run(`p.rep[offer.employer]=61.25;p.rep[offer.targetFaction]=-81;
 doAction('readposting:'+index);
 const detail=ui.innerHTML.split('id="posting-detail"')[1].split('</article>')[0];
 const price=num(offer.reward)+' cr';`);
 assert.match(run('detail'),/Standing \+61\.25 · Friendly/);
 assert.match(run('detail'),/Standing -81 · Hostile/);
 assert.ok(run("detail.includes('Level '+offer.difficultyLevel)&&detail.includes('Accept assignment · '+price)"));
 assert.ok(run("detail.includes('data-posting-pay>'+price+'</dd>')&&detail.includes('takeposting:'+index)"));
 assert.ok(run("doAction('postinglist');!p.mission&&inspectedPosting===index&&p.credits===balance"));
 run("doAction('readposting:'+index);doAction('takeposting:'+index);finishApproach()");
 assert.ok(run('p.credits===balance&&p.mission.def.key===offer.key&&p.mission.def.reward===offer.reward'));
});

test('short screens open the briefing and return focus to the selected posting without rerolling',()=>{
 const run=greyhaven();
 run(`const opened=[],closed=[];
 const panel=(log)=>({focus(){log.push('focus')},scrollIntoView({block}){log.push(block)}});
 const detail={...panel(opened),querySelector:()=>({offsetWidth:96})},row=panel(closed);
 const query=ui.querySelector.bind(ui);
 ui.querySelector=s=>s==='.posting-detail'?detail:s==='.posting-row[aria-pressed="true"]'?row:query(s);
 doAction('readposting:'+index);doAction('postinglist')`);
 assert.equal(run('opened.join()'),'focus,start');
 assert.equal(run('closed.join()'),'focus,center');
 assert.ok(run('!p.mission&&terminalJobs()[index].key===offer.key'));
});
