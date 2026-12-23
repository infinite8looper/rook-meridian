/* Original dockside field notes. The equipment readings come from the installed
   Universe records; they describe this flight simulation's balance.
   Research: Digital Anvil / Microsoft, Freelancer pilot manual (2003), pp. 8–12, 27–31;
   Freelancer Wiki, List of flyable Vessels, Guns, Weapons, Commodities;
   Freelancer Guide (fl-guide.de), commodity and missile catalogs. */
globalThis.Codex = (() => {
  'use strict';
  const hulls = {
    Starflier: 'The civilian starter gives a new pilot immediate control of a fight. It turns tight enough to cross a pirate’s tail, but its small hold and thin hull leave little room for a costly mistake.',
    Startracker: 'Moving from a Starflier to a Startracker buys thicker armor, ten more cargo spaces and a higher gun class. The longer turn makes it worth planning your exit before the first pass.',
    Hawk: 'This civilian light fighter fits a respectable salvage haul behind four forward guns. Its quick turn and class-six mounts make it a useful middle ground for an independent pilot who works alone.',
    Falcon: 'The civilian Falcon pairs five forward mounts with a hold big enough for trading between contracts. It carries more armor than a Hawk, though a light fighter can turn inside it.',
    Eagle: 'The Eagle brings class-ten firepower into a surprisingly tight turn. Of the three class-ten fighters it has the liveliest helm, while the Sabre and Titan have more armor to spend in a head-on pass.',
    Patriot: 'A Liberty patrol fighter built to stay with a contact through a sharp change of course. Four forward mounts and a quick helm suit short interceptions close to friendly ports.',
    Defender: 'Liberty’s heavier line fighter puts five guns on the nose. Line them up for a single hard pass, then leave room to reverse course. A Patriot will get around the turn sooner.',
    Rhino: 'Liberty’s entry-level freighter carries four Starflier loads. A modest gun class and a slow turn reward traders who choose their lane exit before a bandit closes.',
    Cavalier: 'Bretonia’s light fighter carries four guns and a small hold. It keeps its nose on nimble targets more readily than the six-gun Crusader, especially at close quarters.',
    Crusader: 'The Crown League’s heavy fighter concentrates six guns forward. It can put a dense volley across a convoy’s attackers, provided its pilot leaves enough space to turn for the next run.',
    Clydesdale: 'Six strapped drums give the Clydesdale its unmistakable profile on the Crown League freight runs. The hold takes 125 units. Line up early at the ring and leave room for the outer tanks on the turn.',
    Drake: 'With the quickest helm in this flight roster, the Kusari Drake excels at crossing an opponent’s firing line. Four class-six guns give it punch, but its modest armor favors short engagements.',
    Dragon: 'Six nose guns distinguish Kusari’s Dragon from the smaller Drake. It still makes good speed, and a precisely timed intercept can put every mount on the same target.',
    Drone: 'The Kusari merchant hull puts 175 units of freight behind a small forward battery. It suits a long high-volume circuit. Reserve a little cargo capacity if you plan to pick up salvage.',
    Banshee: 'Rheinland’s light fighter combines high speed outside cruise with the highest gun rating in its weight class. Its four mounts suit a compact, high-class battery.',
    Valkyrie: 'The Rheinland Valkyrie protects a sturdy hull with a five-gun forward battery. It has the mount rating to fight above its weight, but a close turning contest favors the Banshee.',
    Humpback: 'Rheinland’s armored cargo carrier can take a pounding while moving 250 freight units. Its very slow helm makes a last-second turn at a trade-lane ring an expensive habit.',
    Piranha: 'The Bounty Hunters’ light pursuit ship is an inexpensive way into a four-gun bank. There is room for evidence, salvage or a small shipment after the contract pays out.',
    Barracuda: 'A six-gun Bounty Hunters design for taking heavier contracts. It sacrifices some of the Piranha’s turn rate to put a broader battery and stronger shields into each firing pass.',
    Hammerhead: 'The Bounty Hunters’ largest fighter has six gun mounts rated through class nine and room to bring home a sizable salvage load. Its lower purchase cost leaves credits for a matched battery.',
    Dagger: 'A fast Border Worlds scout with four forward mounts and space for a profitable small load. Its light shields make a changing approach angle more valuable than a prolonged exchange.',
    Stiletto: 'The Border Worlds heavy fighter fills the gap between the Dagger and Sabre. Six class-seven gun positions provide a powerful forward volley while retaining a responsive helm.',
    Sabre: 'The Border Worlds answer to the Eagle carries heavier armor and six class-ten gun mounts. Pilots trade some turning response for the ability to stay on an exposed firing line a little longer.',
    Dromedary: 'Independent haulers prize the Dromedary’s 275-unit hold, the largest of the standard ships. It handles more readily than a Humpback but gives up armor and a class of gun capacity.',
    Legionnaire: 'The Corsairs’ light fighter combines four class-five guns with room for recovered cargo. It can hunt along the frontier without the purchase price or handling demands of a Centurion.',
    Centurion: 'The heavy Corsair design accepts class-nine guns across a six-mount battery. Its armor approaches very heavy fighter territory while its smaller hold puts a limit on the salvage trip home.',
    Titan: 'The Corsairs’ flagship fighter has the strongest stock hull and shields in the roster. It is also the slowest-turning class-ten fighter. Make the approach deliberately and leave space to bring the nose around.',
    Bloodhound: 'A pirate light hull brings a useful cargo bay to short ambushes. Three forward guns are enough for an opening run, but the light shielding gives its pilot a reason to keep moving.',
    Wolfhound: 'The pirates’ larger raider has five forward mounts and room for a captured shipment. It can stand up to a longer engagement than the Bloodhound, at the cost of a slower turn.',
    Mule: 'The pirate freighter makes a convincing salvage boat. Four forward gun positions are unusually generous for a cargo hull, while a 90-unit bay keeps the investment smaller than a Clydesdale.',
    Anubis: 'The Order fields this six-gun fighter from its own support ships. A generous hold and moderate price make it a versatile expedition hull, although its hardpoints stop at class six.'
  };
  const cargo = {
    'Food Rations':'Shelf-stable meals for station crews and isolated settlements. Their modest unit value makes hold size the deciding factor on a long provision run.',
    Water:'Potable water travels in sealed tanks to habitats that cannot recover enough of their own supply. A freighter can turn a narrow price gap into a worthwhile delivery.',
    Oxygen:'Life-support gas for stations with more people than local production capacity. Cheap tanks let a newly licensed pilot fill a hold without committing most of the ship’s funds.',
    'H-Fuel':'Shipyards, stations and passing fleets need this propulsion fuel. Kusari’s ties to the Gas Miners Guild make its depots a natural starting point for a fuel circuit.',
    Pharmaceuticals:'Packed medical supplies bound for clinics and remote crews. A smaller fighter can carry a meaningful order without committing to the bulk cargo trade.',
    'Consumer Goods':'Manufactured everyday articles destined for households across Sirius. Settlements beyond the major factories import these by the pallet.',
    'Scrap Metal':'Salvage yards compact decommissioned hulls into feedstock for industrial ports. Scrap is easy to finance and takes up the same space as much more valuable freight.',
    'Hull Panels':'Finished skins and structural sections for repairs and new construction. Border shipwrights can put them to work without waiting for a local mill.',
    'Engine Components':'Precision drive assemblies ready for the repair dock. Their high unit value helps make a short, lightly loaded run worth the jump.',
    Optronics:'Optical processing assemblies used in everything from avionics to civilian electronics. Finished devices carry more value per cargo slot than a shipment of bare chips.',
    'Mining Machinery':'Crates of extraction gear and replacement assemblies for remote ore operations. A mine can be rich in metal and still have to import every new drill.',
    'Construction Machinery':'Heavy tools and assembly equipment for expanding settlements and station yards. A building boom creates a market before a frontier port develops its own industry.',
    Diamonds:'Hard industrial crystals with a second market in finished jewelry. A small courier can carry expensive stock, but a full hold ties up a great deal of capital.',
    Niobium:'A valuable metal traded from frontier deposits to high-performance alloy producers. Its price per slot suits a fighter that needs to leave room for recovered equipment.',
    Gold:'Refined precious metal bound for electronics works and luxury markets. Start with a small lot when the advertised profit would require most of your cash.',
    Silver:'A precious metal valued by manufacturers as well as jewelers. Compact shipments can pay well on a run from extraction territory to an industrial house.',
    Copper:'Conductive metal destined for cable, machinery and electrical plants. Its modest value favors a large hold and a buyer close to the source.',
    Cobalt:'Metal stock used in demanding industrial alloys. It occupies a middle ground between low-value bulk ores and expensive precious-metal shipments.',
    Beryllium:'A light structural metal valued for high-performance components. A shipment to a manufacturing region can occupy far less working capital than the same volume of diamonds.',
    Boron:'An industrial input for materials, glass and ceramics. Its steady unit value makes it practical to test a new trading route with a modest investment.',
    'Basic Alloy':'General-purpose metal stock for fabrication, repairs and station construction. Strong trade usually depends on moving plenty of it to a market short of local production.',
    'Super Alloy':'Specialized stock for components under heavy mechanical and thermal loads. It commands a premium over basic alloy and needs a customer with the machinery to use it.',
    'High-Temperature Alloy':'Heat-resistant metal for machinery that ordinary plate would not survive. It can fill the return leg from an industrial house to fabrication sites on the frontier.',
    Hydrocarbons:'Chemical feedstock for fuel processing, polymers and industrial plants. A short supply run can be a better use of the hold than a long trip on a small price spread.',
    Superconductors:'Components for high-current power systems. A compact load can supply remote engineering facilities and free up most of a freighter’s remaining capacity.',
    Polymers:'Processed materials destined for seals, housings and everyday manufactured parts. Production centers can supply settlements that lack the infrastructure to make their own.',
    'Optical Chips':'Light-based processing components shipped to electronics manufacturers. The buyer assembles them into finished systems, including the more valuable optronics sold elsewhere.',
    'Gate/Lane Parts':'Specialized parts keep jump gates and trade lanes operational. Frontier engineering crews need the hardware well before the route they are building starts bringing in freight.',
    'Light Arms':'Crated personal weapons for export. Buyers at distant outposts can offer a healthy margin on a relatively small shipment.',
    'Luxury Consumer Goods':'High-end manufactured goods for customers with disposable income. Even a few crates have considerable value, making careful advance price comparisons worthwhile.',
    'Luxury Food':'Fine ingredients and delicacies for wealthy ports. Their premium price allows a small cargo bay to carry a shipment worth taking across a house boundary.',
    Fertilizer:'Concentrated nutrients for farms and newly developed soils. The cost of filling a large hold is relatively low, but making the trip pay takes volume.',
    'Terraforming Gases':'Industrial gas mixtures for atmospheric development projects. A frontier extraction region can supply the raw material for a house-sponsored planetary program.',
    MOX:'Reactor fuel for large vessels and power-intensive manufacturing facilities. Its value per slot can justify a longer route between producer and industrial buyer.',
    'Toxic Waste':'Sealed industrial waste headed for treatment or disposal. The low unit value makes it better suited to filling otherwise empty space on an existing route.',
    'Alien Organisms':'Sirius microorganisms valued by researchers and terraforming teams. An edge-world supplier and a research market can make a small specimen shipment unusually valuable.',
    Artifacts:'Relics that predate human settlement of Sirius. Researchers and private collectors assign a high value to objects whose original purpose often remains uncertain.',
    Cardamine:'A narcotic closely associated with the Outcasts and the planet Malta. Its illicit history and high value have made it one of the best-known cargoes in the border trade.'
  };
  const launchers = {
    Javelin:'The inexpensive standard missile is a practical introduction to guided fire. Its modest turning authority rewards shots at an opponent already headed down the launch line.',
    Slingshot:'A step up from the Javelin in explosive yield. Choose a straight approach before firing so the round can spend its limited steering on the target’s final maneuver.',
    Catapult:'A mid-class standard warhead for a heavy fighter or an escort already committed to a pass. A Moonstalker of the same class can follow a tighter turn.',
    Lancer:'A heavy conventional missile suited to crossing a large target’s path. Lead into the engagement before spending one of these relatively expensive rounds.',
    Cannonball:'The hardest-hitting conventional missile in the rack. It works best on a target with little room to dodge; hard-turning fighters can still spoil the shot.',
    Stalker:'The entry-level homing missile surrenders impact for better steering than a Javelin. It gives a new pilot some tolerance for a target that breaks away at launch.',
    Moonstalker:'A class-five seeker trades part of the Catapult’s impact for stronger tracking. It is a useful choice when a contact changes course between lock and impact.',
    Firestalker:'The top homing missile carries a substantial warhead and follows a harder turn than the Cannonball. Reserve it for a target whose evasive flight makes a cheaper shot unlikely to connect.',
    Starkiller:'A torpedo delivers heavy damage through a slow approach. Close the distance on a large or predictable target before launch to limit its time to turn away.',
    Sunslayer:'This class-ten torpedo carries the largest explosive payload in the rack. Expensive rounds and low travel speed favor capital ships and mission structures.',
    Wasp:'A hit interrupts cruise and prevents the drive from charging for five seconds. The target can still fly on normal engines. A light impact makes this a good choice for taking a courier alive.',
    Hornet:'This disruptor has a wider seeker angle and hits harder than the Wasp. A hit interrupts cruise and prevents the drive from charging for five seconds. Stay close if you need to hail the pilot.',
    Windstalker:'A light homing upgrade for tracking a contact through a turn. Its stronger seeker gives up some impact compared with a Slingshot at the same class.',
    Sunstalker:'A heavy homing round for an agile opponent. It trades some of the Lancer’s single-hit yield for steering authority after launch.',
    Eraser:'A light electromagnetic warhead intended to weaken a target’s shield before gunfire reaches the armor.',
    Sweeper:'A mid-range electromagnetic payload for stripping a stronger shield before your bank of hull-damaging guns opens fire.',
    Neutralizer:'A heavier electromagnetic round for shielded opponents. A conventional missile is better suited to the exposed hull.',
    Paralyzer:'A high-class electromagnetic payload directed at shield systems. Keep another weapon ready to exploit the opening.'
  };
  const weapons = {
    laser:'Laser bolts have the highest muzzle speed among the standard gun families. Their short flight time helps when a fighter cuts across your nose.',
    photon:'Photon rounds travel quickly. They suit close pursuit where a moving target may only cross the gunsight for an instant.',
    plasma:'Slow-moving plasma packets take a large lead against a crossing target. A close-range pass or a predictable approach gives each impact a better chance to land.',
    pulse:'Pulse fire is tailored to shield removal. Pair it with a hull-damaging gun so that stripping a shield also opens a path to a decisive second hit.',
    particle:'Particle guns send a measured stream of solid hits. Their medium bolt speed rewards a deliberate lead through the target’s path.',
    neutron:'Neutron rounds move more slowly than laser fire. Take the extra lead into account when mixing the two types in a gun bank.',
    tachyon:'Tachyon fire reaches farther than the standard short-range families. Start the pass early and let the target fly into your aim.',
    nomad:'These alien class-ten guns draw no energy from the ship’s weapon bank. They can keep firing while energy-hungry companion mounts wait for the reactor.',
    prototype:'A codenamed class-ten weapon built for the heaviest mounts. Each hit is expensive in energy, so an extra reactor upgrade can matter as much as another gun.'
  };
  const gunModels = {
    'Tizona del Cid':'The Corsair pulse gun makes an effective first strike against a shielded opponent.',
    'Nomad Energy Blaster':'The alien blaster can remain active as a steady backing weapon in a mixed battery.',
    'Nomad Energy Cannon':'The alien cannon lets a heavy fighter reserve its reactor output for the rest of the bank.'
  };
  const classes = {ship:'ships',ships:'ships',hull:'ships',hulls:'ships',gun:'guns',guns:'guns',weapon:'guns',weapons:'guns',launcher:'secondaries',launchers:'secondaries',secondary:'secondaries',secondaries:'secondaries',good:'goods',goods:'goods',commodity:'goods',commodities:'goods',cargo:'goods'};
  function resolve(type,item) {
    const table=classes[String(type).toLowerCase()];
    if(!table || item==null) return [null,null];
    const list=globalThis.Universe?.[table] || [];
    if(typeof item==='string') return [table,list.find(row=>row.name.toLowerCase()===item.toLowerCase())];
    return [table,typeof item==='number' ? list[item] : item];
  }
  function describe(type,item) {
    const [table,r]=resolve(type,item); if(!r) return ''; if(r.description)return Registry.text(r.description);
    if(table==='ships') return Registry.text(hulls[r.registry]) || `${r.maker} ${r.role.toLowerCase()} with ${r.mounts} forward mounts and space for ${r.cargo} freight units.`;
    if(table==='goods') return cargo[r.name] || 'Compare the local buy quote against the price a destination port is paying.';
    if(table==='secondaries') return Registry.text(launchers[r.registry]) || 'A guided secondary weapon. Each launch consumes one round from the ship’s stores.';
    const text=weapons[r.kind] || 'A primary weapon powered by the ship’s reactor.';
    if(r.turret)return [text,`Fits a turret hardpoint on a class-${r.tier} or higher hull. Use turret view to aim independently of the ship’s nose.`].join(' ');
    return [gunModels[r.registry],text,`Requires a class-${r.tier} or higher gun mount.`].filter(Boolean).join(' ');
  }
  const text = (label,value) => ({label,value:String(value)});
  const reading = (label,n,max,unit='') => ({label,value:`${+Number(n).toFixed(2)}${unit}`,score:Math.max(0,Math.min(1,n/max))});
  function metrics(type,item,hull=Universe.ships[0]) {
    const [table,r]=resolve(type,item); if(!r) return [];
    if(table==='ships') return [reading('Hull integrity',r.hull,416),reading('Shield capacity',Math.round(ShieldMarkets.kit(r)?.shieldPoints??r.shield),1100),reading('Top speed',r.speed,110,' m/s'),reading('Turn rate',r.turn,2.03,' rad/s'),reading('Cargo capacity',r.cargo,275,' units'),text('Weapon capacitor',ShieldMarkets.reactor(r).toLocaleString('en-US')+' units'),text('Weapon recharge',ShieldMarkets.powerPlant(r).recharge+' units/s'),text('Gun mounts',`${r.mounts} · class ${r.weaponClass}`),text('Nanobots / batteries',`${r.repairCapacity} each`),text('Docking fittings',r.mooring?'Berth and '+r.mooring+' freight moor':'Berth')];
    if(table==='goods') return [text('Reference value',`${r.base} cr / unit`),text('Space per unit','1 hold unit'),text('Supply regions',r.supply.join(', ')),text('Demand regions',r.demand.join(', '))];
    if(table==='secondaries'){
      const hullMax=Math.max(...Universe.secondaries.map(s=>s.damage));
      const shieldMax=Math.max(...Universe.secondaries.map(s=>s.shieldDamage??s.damage));
      const typeName={missile:'Standard',homing:'Enhanced',torpedo:'Low',disruptor:'High',emp:'Standard'};
      return [text('Launcher class',r.tier),reading('Hull per round',r.damage,hullMax),
        reading('Shield per round',r.shieldDamage??r.damage,shieldMax),
        ...(r.blast?[text('Proximity fuse',r.fuse+' m'),text('Blast radius',r.blast+' m')]:[]),
        ...(r.warheadEnergy?[text('Capacitor drain',r.warheadEnergy.toLocaleString('en-US')+' units')]:[]),
        text('Tracking',typeName[r.kind]||r.kind),text('Launch lock range',secondaryLockRange(r).toLocaleString('en-US')+' m'),
        text('Projectile speed',secondarySpeed(r)+' m/s'),text('Price per round',r.ammoPrice+' cr')];
    }
    const draw=pilotGunPowerPercent(r,hull);
    return [reading('Hull per hit',r.damage,130),reading('Shield per hit',r.shieldDamage,190),text('Fire rate',`${+r.rate.toFixed(2)} shots/s`),...(r.turret&&r.turnRate?[text('Traverse',Math.round(r.turnRate*180/Math.PI)+'°/s')]:[]),text('Reactor draw',`${+draw.toFixed(2)}% / shot`),text('Range',`${+r.range.toFixed(1)} m`),text('Projectile speed',`${+r.projectileSpeed.toFixed(1)} m/s`),text('Hull output',`${+(r.damage*r.rate).toFixed(1)} / s`),text('Draw at full fire',`${+(draw*r.rate).toFixed(1)}% / s`)];
  }
  return Object.freeze({describe,metrics});
})();
