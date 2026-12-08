'use strict';

// PrepareLoot sorts the merged cargo and attached equipment by unsigned retail
// archetype ID before the server packs the wreck. This is that order for the
// transferable retail catalogue, from weapon_equip, select_equip and lootprops.
// The two repair bins use their save keys. New Meridian fittings follow the
// surveyed inventory, retaining the normal gun-class drop rule.
const ironmereDropOrder=new Map(
 [
  "Mining Machinery|Gate/Lane Parts|Adv. Starbeam Turret|Stunpulse Turret|Adv. Debilitator Turret|MOX",
  "Sunfrenzy 1 Turret|Sunfury 1 Turret|Scrambler 2 Turret|Sunrail|Adv. Ripper|Skyrail|Adv. Dissolver",
  "Dissolver Turret|Ripper Turret|Adv. Skyrail Turret|Suncannon C|Suncannon A|Optronics|Flashpoint|Heavy Flashpoint",
  "Debilitator|Adv. Starbeam|Stunpulse|Drake Type B Turret|Sunfury 1|Scrambler 2|Sunfrenzy 1|Disinfector 2",
  "Construction Machinery|Borroco|Angelito Mk II|Tizona del Cid|Salamanca 1|Optical Chips|Cardamine|CERBERUS",
  "WILDFIRE|PROMETHEUS|BLUE BLAZE|DIAMONDBACK|SILVER FIRE|BLOODSTONE|HornViper Mk II|StealthBlade Mk II",
  "Flamecurse Mk I|FireKiss Mk I|Salamanca Turret|Rapier Turret|Angelito Mk I Turret|Tanto|Katana|Luxury Food",
  "Consumer Goods|Reaper Mk I Turret|Buckshot Turret|Gunslinger Mk II Turret|Brave Turret|Reaver Turret",
  "Vampire 1 Turret|Vulture 3|Vulture|Luger Type A Turret|Barrager Mk II Turret|Terraforming Gases|Helios 2|Fury 2",
  "Kraken Turret|Dragoon Type 2 Turret|Pyros Type 1 Turret|Winchester Mk II|Reaver Mk II|Buckshot|Warrior Mk I",
  "Gunslinger Mk II|Brave Mk I|Adv. Tarantula|Adv. Scorpion|Dublin Duster Mk II Turret|Sapiel Turret|Zaphiel Turret",
  "Dublin Duster Mk II|Luxury Consumer Goods|Eliminator|Devastator|Vampire 3|Masterthief 1|Vampire 1|Skyblast A",
  "Sunblast A|Protector Mk III|Protector Mk I|Helios Turret|Fury 2 Turret|Super Alloy|Silver|Drake Type B|Drail",
  "Usiel|Death's Hand Mk I|Reaper Mk II|Water|Pharmaceuticals|Skyblast A Turret|Hellflurry Mk II Turret",
  "Hellflurry Mk II|Engine Components|Toxic Waste|Natter Zwei|Natterturn|Hydrocarbons|Flamecurse Mk I Turret",
  "Stealthblade Mk II Turret|Firekiss Turret|Avenger Type B|Gaia's Savior Type B|Roter Blitz Turret|Scrap Metal",
  "Oxygen|bats|Hull Panels|Pyros Type 1|Dragoon Type 2|Pyros Type 3|Kraken Type 2|Wyrm Type 1|Tanto Turret",
  "Magma Hammer Turret|Justice Mk II Turret|Lavablade Mk I Turret|Luger Type B|Nomad Energy Blaster|Barrager Mk III",
  "Barrager Mk I|Basic Alloy|Lavablade Mk III|Lavablade Mk I|Justice Mk II|Vengeance Mk I|Magma Hammer Mk II",
  "Vengeance Mk III|Beryllium|Flashpoint Turret|Debilitator Turret|Starbeam Turret|Scrambler 1 Turret",
  "Sunfury 2 Turret|Disinfector Turret|Adv. Skyrail|Ripper|Dissolver|Adv. Sunrail|High-Temperature Alloy",
  "Skyrail Turret|Adv. Ripper Turret|Sunrail Turret|Suncannon B|Adv. Flashpoint|Adv. Debilitator|Adv. Stunpulse",
  "Starbeam|Heavy Starbeam|Boron|Drake Type A Turret|Diamonds|Disinfector 1|Scrambler 1|Sunfury 2|Sunfrenzy 2",
  "Angelito Mk III|Angelito Mk I|Rapier|Salamanca Mk II|ARCHANGEL|THOR'S HAMMER|GUARDIAN|DARK BLOSSOM|IRON HAMMER",
  "GOLDEN BLADE|ONYX|JADE|Firekiss Mk II|HornViper Mk I|Flamecurse Mk II|Stealthblade Mk I|Fertilizer|Food Rations",
  "H-Fuel|Gold|Angelito Mk II Turret|Borroco Turret|Gendaito|Wakizashi|Artifacts|Death's Hand Mk I Turret",
  "Warrior Turret|Gunslinger Mk I Turret|Winchester Turret|bots|Vampire 2 Turret|Masterthief Turret|Vulture 2",
  "Luger Type B Turret|Barrager Mk I Turret|Barrager Mk III Turret|Helios|Fury|Fury 3|Pyros Type 2 Turret",
  "Dragoon Type 1 Turret|Wyrm Turret|Niobium|Reaver Mk I|Warrior Mk II|Brave Mk II|Gunslinger Mk I|Winchester Mk I",
  "Scorpion|Tarantula|Alien Organisms|Dublin Duster Mk I Turret|Thoth Turret|Badariel Turret|Dublin Duster Mk I",
  "Dublin Duster Mk III|Adv. Eliminator|Adv. Devastator|Vampire 2|Masterthief 2|Superconductors|Sunblast B",
  "Skyblast B|Protector Mk II|Fury Turret|Drake Type C|Drake Type A|Raphael|Azrael|Vassago|Reaper Mk I",
  "Death's Hand Mk II|Polymers|Light Arms|Sunblast Turret|Skyblast B Turret|Hellflurry Mk I Turret|Hellflurry Mk I",
  "Hellflurry Mk III|RoterBlitz|Natter|Hornviper Turret|Stealthblade Mk I Turret|Flamecurse Mk II Turret|Avenger",
  "Gaia's Savior|Natter Turret|Cobalt|Dragoon Type 3|Dragoon Type 1|Pyros Type 2|Kraken Type 1|Wyrm Type 2",
  "Katana Turret|Lavablade Mk II Turret|Justice Mk I Turret|Vengeance Turret|Luger Type C|Luger Type A",
  "Nomad Energy Cannon|Barrager Mk II|Copper|Justice Mk I|Lavablade Mk II|Justice Mk III|Vengeance Mk II",
  "Magma Hammer Mk III|Magma Hammer Mk I",
 ].join('|').split('|').map((name,i)=>[name,i])
);
// The default trade crate holds 30. These are the smaller source containers.
const ironmereCrateSizes={Boron:20,Gold:20,Diamonds:18,'Engine Components':19,
 'Gate/Lane Parts':18,'Luxury Consumer Goods':19,'Luxury Food':17,'Toxic Waste':5,Artifacts:18,Cardamine:14};

function survivingScavengerKits(count,worth,random){
 const eligible=Math.max(0,Math.min(count,1000,Math.trunc(worth)));
 const expected=Math.fround(eligible*Math.fround(.33)),whole=Math.floor(expected);
 return whole+Number(Math.floor(random()*32768)/32768<expected-whole);
}
function dropIronmereWreck(e,earned,random=Math.random){
 if(e.cargoReleased)return;
 const stock=e.ironmereRecovered||{},freight=npcCargo(e);
 e.cargoReleased=true;e.cargo={};delete e.ironmereRecovered;
 if(!earned)return;
 const worth=e.salvageWorth??nearbyPilotWorth(e),items=new Map();
 // Use the mounted case position when part of a matching type survives.
 const mounts=npcWeaponMounts(e);
 function includeGun(index,mount){
  const gun=U.guns[index];
  if(!gun||gun.npcOnly)return;
  const previous=items.get(gun.registry);
  if(previous){previous.count++;return}
  // These two actual Order fittings use the zero-chance default equipment row.
  if(gun.registry==="Death's Hand Mk III"||gun.registry==='Reaper Mk III')return;
  items.set(gun.registry,{index,count:1,mount});
 }
 for(const mount of mounts)includeGun(mount.index,mount);
 for(const gun of stock.guns||[])includeGun(gun.index);
 for(const key of ['bots','bats'])if(stock[key]>0)items.set(key,{kit:key,count:stock[key]});
 for(const [good,count] of Object.entries(freight))if(count>0)items.set(good,{good,count});
 const ordered=Array.from(items.keys()).sort((a,b)=>(ironmereDropOrder.get(a)??ironmereDropOrder.size)-(ironmereDropOrder.get(b)??ironmereDropOrder.size));
 let emitted=0;
 for(const key of ordered){
  if(emitted>=6)break;
  const item=items.get(key);
  if(item.index!==undefined){
   const pos=item.mount?npcMountPose(e,item.mount,mounts).center:e.pos;
   if(survivingGun(item.index,item.count,worth,random,pos))emitted++;
   continue;
  }
  let count=item.kit?survivingScavengerKits(item.count,worth,random):survivingFreight(item.good,item.count,worth);
  const size=item.kit?15:ironmereCrateSizes[item.good]||30;
  // The server checks six before starting a type; one type may itself fill up to six crates.
  for(let i=0;i<6&&count>0;i++){
   const n=Math.min(size,count),pos=V.add(e.pos,[emitted*6,0,0]);
   if(item.kit)repairSupplyCanister(item.kit,n,pos);
   else add('salvage',item.good+' canister',pos,{good:item.good,amount:n,r:3,scale:2,cargoAge:e.cargoAge?.[item.good]||0});
   emitted++;count-=n;
  }
 }
 // Rank-generated gear is appended separately, even for a kit already in the hold.
 dropPhantomLoot(e,random,Math.max(0,6-emitted));
}
