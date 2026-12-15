import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function kitchens(){
 const {run}=game();
 run(`mountViewer=renderPortVista=renderWorld=resizeOverlay=overlayFlight=()=>{};
 const act=doAction,bread=k=>act('bread:'+k),book=()=>p.nightBread;
 const talk=()=>{act('dock:bar');act('talkresident:'+residentRoom().people[0].id)};
 const land=(system,port)=>{arrive(system);dockAt(laneRoutePort(port));talk()};
 const kit=()=>land('Colorado','Pueblo Station'),eli=()=>land('New York','Fort Bush');
 const reload=()=>{save();startPilot(p.slot);talk()};
 const alloy='Super Alloy',rack='Construction Machinery',union='Universal Shipping';
 const buy=()=>bread('buy'),give=()=>bread('give'),start=()=>bread('take');
 const takeOrder=()=>{kit();start();buy();eli();give();buy();kit();give()};`);
 return run;
}

test('both counters require real stock, keep partial deliveries and pay only once',()=>{
 const run=kitchens();
 assert.ok(run("eli();start();!book()&&!breadHost()"));
 assert.ok(run("kit();give();!book()&&ui.innerHTML.includes('bread:take')&&ui.innerHTML.includes('1,140')"));
 assert.ok(run("start();const initial=p.credits;act('dock:market');buy();p.credits===initial&&!p.cargo[alloy]"));
 assert.ok(run("talk();p.credits=360;buy();give();book().given===0&&p.cargo[alloy]===3&&p.credits===0"));
 assert.ok(run("eli();give();give();reload();book().given===3&&!p.cargo[alloy]&&!p.basis[alloy]&&p.credits===0"));
 assert.ok(run("p.credits=initial;buy();!p.cargo[alloy]&&!ui.innerHTML.includes('bread:buy')"));
 assert.ok(run("kit();buy();buy();p.cargo[alloy]===3&&p.credits===initial-360"));
 assert.ok(run("eli();give();give();start();reload();book().leg===1&&p.credits===initial-360+1140"));
 assert.ok(run("buy();give();bread('watch');!book().choice&&p.cargo[rack]===4&&book().leg===1"));
 assert.ok(run("kit();give();give();reload();book().leg===2&&p.credits===initial-360+1140-480+960"));
 assert.ok(run(`const rep=factionStanding(union);bread('watch');bread('watch');bread('tins');reload();
 book().choice==='watch'&&factionStanding(union)===rep+5&&ui.innerHTML.includes(breadLines.kit.watch)`));
 assert.ok(run("eli();ui.innerHTML.includes(breadLines.eli.watch)"));
});

test('a delivery to the local dealer is finite and can supply only part of the lining',()=>{
 const run=kitchens();
 assert.ok(run(`kit();start();arrive('New York');
 p.asterReceipt={system:p.system,port:'Fort Bush',lots:{[alloy]:{count:2,carrier:'Kitchen tender'}}};
 dockAt(laneRoutePort('Fort Bush'));talk();buy();buy();reload();
 p.cargo[alloy]===2&&!p.commodityBuyback&&!ui.innerHTML.includes('bread:buy')`));
 assert.ok(run("give();book().given===2&&book().leg===0&&!p.cargo[alloy]"));
});

test('the tins use perishable cargo with its purchase basis, once per landing at each kitchen',()=>{
 const run=kitchens();
 assert.ok(run(`takeOrder();bread('tins');const bake=()=>bread('bake'),meal='Luxury Food',ration='Food Rations';
 bake();book().choice==='tins'&&!p.cargo[meal]`));
 assert.ok(run(`p.cargo[ration]=6;p.basis[ration]=60;p.cargo[meal]=2;p.basis[meal]=120;p.cargoAge={[meal]:31};
 bake();bake();act('dock:market');talk();bake();reload();bake();
 p.cargo[meal]===4&&p.cargo[ration]===4&&p.basis[meal]===90&&p.cargoAge[meal]===31`));
 assert.ok(run("eli();bake();p.cargo[meal]===6&&p.cargo[ration]===2"));
 assert.ok(run("kit();bake();p.cargo[meal]===8&&!p.cargo[ration]&&!p.basis[ration]"));
 assert.ok(run("decayCargo(p.cargo,p.cargoAge,125);p.cargo[meal]<8"));
});

test('an unregistered signature and a closed menu cannot activate a radio order',()=>{
 const run=kitchens();
 assert.ok(run(`arrive('Colorado');p.asterWaybills=[{carrier:union+' transport 4',port:'Pueblo Station',lines:[]}];
 act('log');bread('radio');!book()&&!breadLog()`));
 assert.ok(run(`p.asterWaybills[0].registration='id';act('back');bread('radio');!book()&&breadInvitation()`));
 assert.ok(run(`act('log');bread('radio');bread('radio');book().leg===0&&breadLog().includes('bread:chart')`));
});
