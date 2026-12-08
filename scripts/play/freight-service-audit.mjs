// Called by freight-service-audit.py. Each run gets a fresh pilot and storage.
// Each row measures the root HpDockMount, HpDockPoint01 and HpDockPoint02 in metres from retail
// mining.cmp, gas_miner_lod.cmp and gas_miner_a_lod.3db, respectively.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {game} from './seed-chapter.mjs';

const couplingFixes={
  roid_miner2:{
    A:[[0.1543,0.5785,115.8527],[0.1543,0.5786,416.8875],[0.1543,0.5786,469.378]],
    B:[[0.1543,130.8849,115.8527],[0.1543,130.885,419.5275],[0.1543,130.885,472.2969]],
  },
  gas_miner_nodock:{
    C:[[-127.1887,0.6709,131.5797],[-325.5548,0.6708,131.5797],[-415.3078,0.6708,131.5797]],
    D:[[127.5577,0.3048,131.5797],[326.1668,0.3048,131.5796],[416.4636,0.3048,131.5796]],
    E:[[128.7848,0.3204,-58.3447],[326.1916,0.3203,-58.3448],[417.1799,0.3203,-58.3448]],
    F:[[-127.1475,0.6791,-58.3447],[-324.1777,0.6792,-58.3447],[-414.3483,0.6792,-58.3447]],
  },
  gas_miner_old:{
    C:[[-115.5595,-100.1271,178.6],[-287.3495,-199.3101,178.6],[-365.0779,-244.1867,178.6]],
    D:[[116.1384,-100.1271,178.6],[288.1389,-199.4316,178.5999],[366.3382,-244.58,178.5999]],
    E:[[45.9567,-158.9371,178.6],[110.226,-345.5889,178.5999],[139.8489,-431.62,178.6]],
    F:[[-45.5958,-159.2268,178.6],[-112.9841,-344.3745,178.6],[-143.8243,-429.1072,178.6]],
    G:[[26.1689,142.6506,-225.1085],[26.1689,142.6506,-527.6139],[26.1689,142.6506,-629.9133]],
  },
};

// This body runs inside the actual shipped game's JS context.
function flyFreightCase(site,modeName,size,socket,measured){
  const failures=[];
  const check=(ok,why)=>{if(!ok)failures.push(why)};
  const completeApproach=()=>{
    const sequence=flight.sequence;
    for(let t=0;mode==='approach'&&t<sequence.duration+1;t+=.25)approachFrame(.25);
  };
  const result={id:site.id,system:site.system,mode:modeName,size,socket:socket?.socket,failures};
  try{
    p=newPilot(modeName);
    if(modeName==='classic')p.chapter=13;
    p.ship=size==='fighter'?0:U.ships.findIndex(s=>s.mooring===size);
    p.credits=100000;
    const imports=Object.keys(site.quotes).filter(name=>!site.quotes[name].export);
    for(const name of imports)p.cargo[name]=1;
    arrive(site.system);
    // Three chart registrations translate every object using their surveyed anchor.
    const chartPos=site.system==='Sigma-19'?veil19Point(site.position):
      ['Dresden','Hokkaido'].includes(site.system)?nativeWreckPoint(site.system,site.position):site.position;
    const findPort=()=>world.find(e=>(guildMoor(e)||fieldGasRefinery(e))&&dist(chartPos,e.pos)<.01);
    let port=findPort();
    if(!port)throw Error('No freight installation at '+chartPos.join(','));
    result.port=port.name;
    check(isChartPort(port)&&chartContactVisible(port),'Missing from local Ports chart');
    p.rep[port.faction]=0;
    const allowed=dockingAllowed(port);
    check(allowed===!!socket,'Clearance '+allowed);
    if(!socket){
      flight.pos=V.add(port.pos,[0,0,450]);focusId=port.id;keyFlight('F3',{});
      check(mode==='flight'&&!flight.sequence&&!flight.auto,'Rejected hull received a dock order');
      return result;
    }
    const siteBasis=V.basis(site.rotation[1]*Math.PI/180,site.rotation[0]*Math.PI/180,site.rotation[2]*Math.PI/180);
    const [expected,inner,outer]=measured.map(local=>mountToWorld(local,chartPos,siteBasis,1));
    const letter=socket.socket.slice(-1),slot=letter.charCodeAt(0)-65;
    const frame=isGasRefinery(port)?cobaltDockFrame(port,slot):berthFrame(port);
    flight.pos=frame.exit.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;
    focusId=port.id;keyFlight('F3',{});
    if(mode!=='approach'||flight.sequence?.port!==port)throw Error('F3 failed at approach fix');
    approachFrame(.2);
    const position=flight.pos.slice(),time=flight.sequence.t;
    save();startPilot(modeName);port=findPort();
    check(mode==='approach'&&flight.sequence?.port===port&&time===flight.sequence.t&&dist(flight.pos,position)<1e-6,'Continue lost incoming approach');
    if(mode!=='approach'){
      // A failed restore must not hide independent counter and geometry failures.
      flight.pos=frame.exit.slice();focusId=port.id;keyFlight('F3',{});
      if(mode!=='approach')throw Error('Cannot reissue interrupted dock order');
    }
    completeApproach();
    if(mode!=='station'||p.port!==port.name)throw Error('Wrong transfer counter');
    // The incoming pilot bow fitting should meet the independently measured solar hardpoint.
    const nose=freightSocket(ship()),tip=mountToWorld([nose.seat[0],nose.seat[1],nose.reach],flight.pos,flight.direction,1);
    result.contactError=dist(tip,expected);
    const observedOffset=isGasRefinery(port)?V.sub(flight.pos,tip):[0,0,0];
    const expectedExit=V.add(outer,observedOffset);
    result.approachError=frame.entry?dist(frame.entry,V.add(inner,observedOffset)):null;
    check(result.approachError!==null&&result.approachError<.01,'Inner approach misses source point 01');
    check(result.contactError<.01,'Fitted bow misses retail '+socket.socket+' by '+result.contactError.toFixed(3)+' m');
    check((frame.trigger??frame.bound)===socket.radius,'Contact radius differs from retail '+socket.radius+' m');
    if(isGasRefinery(port))check(p.cobaltBay===slot,'Incorrect coupling '+p.cobaltBay);
    const stock=dealerStock('goods').map(i=>U.goods[i].name).sort();
    const exports=Object.keys(site.quotes).filter(name=>site.quotes[name].export).sort();
    check(stock.join('|')===exports.join('|'),'Dealer stock differs: '+stock.join(','));
    result.purchases={};result.sales={};
    for(const [name,quote] of Object.entries(site.quotes)){
      const idx=U.goods.findIndex(g=>g.name===name);
      if(idx<0){failures.push('Missing good '+name);continue}
      const pair=quoteAt(U.goods[idx]);
      check((quote.export?pair.buy:pair.sell)===quote.price,'Wrong quote for '+name);
      doAction('stock:'+(quote.export?'dealer':'hold'));doAction('pickware:'+idx);
      const credits=p.credits,units=p.cargo[name]||0;
      doAction('transact');
      const delta=quote.export?1:-1;
      check((p.cargo[name]||0)===units+delta&&p.credits===credits-delta*quote.price,'Wrong settlement for '+name);
      if(quote.export)result.purchases[name]=credits-p.credits;
      else result.sales[name]=p.credits-credits;
    }
    const balance=p.credits,hold=JSON.stringify(p.cargo);
    save();startPilot(modeName);port=findPort();
    check(mode==='station'&&p.port===port.name&&p.credits===balance&&JSON.stringify(p.cargo)===hold,'Docked Continue lost counter, credit or hold');
    doAction('launch');
    if(mode!=='approach'||flight.sequence?.port!==port)throw Error('Missing release from selected station');
    completeApproach();
    result.releaseDistance=dist(port.pos,flight.pos);
    check(mode==='flight'&&!p.port&&JSON.stringify(p.cargo)===hold&&p.credits===balance,'Launch lost cargo, credit or control');
    result.departureError=dist(expectedExit,flight.pos);
    check(result.departureError<.01,'Release misses source point 02 by '+result.departureError.toFixed(3)+' m');
  }catch(error){failures.push(error.message)}
  return result;
}

const repo=new URL('../../',import.meta.url);
const html=readFileSync(new URL('index.html',repo),'utf8'),gameHash=createHash('sha256').update(html);
for(const match of html.matchAll(/<script[^>]+src=["']([^"']+\.js)["']/g)){
  gameHash.update(match[1]).update(readFileSync(new URL(match[1],repo)));
}
const runtimeSha256=gameHash.digest('hex');
const {source,sites}=JSON.parse(readFileSync(0,'utf8')),results=[];
for(const site of sites){
  for(const mode of ['free','classic']){
    const admitted=site.sockets.map(socket=>[socket.size,socket]);
    const rejected=['fighter','medium','large'].filter(size=>!site.sockets.some(socket=>socket.size===size));
    for(const [size,socket] of [...admitted,...rejected.map(size=>[size,null])]){
      const {run}=game();
      // The headless player fixture has no display or WebGL context. Keep the
      // camera and dock pose, skip the world render and dealer preview.
      run('renderWorld=()=>{};mountViewer=()=>{};');
      const measured=socket?couplingFixes[site.archetype]?.[socket.socket.slice(-1)]:null;
      const args=[site,mode,size,socket,measured].map(arg=>JSON.stringify(arg)).join(',');
      const row=JSON.parse(run('JSON.stringify(('+flyFreightCase.toString()+')('+args+'))'));
      results.push(row);
      if(row.failures.length)console.error(site.id,mode,socket?.socket||size,row.failures.join(' / '));
    }
  }
  console.error('Checked',site.id);
}
const report={source,runtimeSha256,catalog:sites,sites:sites.length,chartModes:['free','classic'],mooringFlights:results.filter(row=>row.socket).length,
  rejectedHullTrials:results.filter(row=>!row.socket).length,failedTrials:results.filter(row=>row.failures.length).length,results};
writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log(report.sites+' sites, '+report.mooringFlights+' moorings, '+report.rejectedHullTrials+' hull exclusions, '+report.failedTrials+' failed trials.');
if(report.failedTrials)process.exitCode=1;
