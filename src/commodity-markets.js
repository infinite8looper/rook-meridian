'use strict';
// Prices and trading permissions from the release goods.ini and market_commodities.ini.
// Each named counter lists sale and purchase multipliers separately.
// Unlisted standard cargo earns the default goods.ini price.
globalThis.CommodityMarkets=(()=>{
 const basePrices=Object.fromEntries(Universe.goods.filter(g=>g.standardCommodity).map(g=>[g.name,g.base]));
 // In goods.ini each commodity has its own low and high price multipliers.
 // The same boundaries apply in opposite directions on the two sides of the counter.
 const priceBands={
  "Food Rations":[0.6,1.5], "Water":[0.47,2.1], "Oxygen":[0.6,2.5],
  "H-Fuel":[0.41,1.04], "Pharmaceuticals":[1,2.55], "Consumer Goods":[2.5,5.1],
  "Scrap Metal":[6,10], "Hull Panels":[2.5,5.1], "Engine Components":[1.66,3.4],
  "Optronics":[1.328,3.4], "Mining Machinery":[1.33,3.4], "Construction Machinery":[3,5.1],
  "Diamonds":[0.67,1.7], "Niobium":[1,2.55], "Gold":[0.84,2.04],
  "Silver":[1,2.55], "Copper":[2.5,5], "Cobalt":[2,5.1],
  "Beryllium":[2,5.1], "Boron":[1.5,4.1], "Basic Alloy":[1.5,4.1],
  "Super Alloy":[1.5,4.1], "High-Temperature Alloy":[2.5,5.1], "Hydrocarbons":[3.1,5],
  "Superconductors":[2,5.1], "Polymers":[2,5.1], "Optical Chips":[2.5,5.1],
  "Gate/Lane Parts":[2,5.1], "Light Arms":[1,2.55], "Luxury Consumer Goods":[2,5.1],
  "Luxury Food":[1.5,5.73], "Fertilizer":[2,5.1], "Terraforming Gases":[3,8],
  "MOX":[1,2.55], "Toxic Waste":[30,51], "Alien Organisms":[5,10],
  "Artifacts":[1,2.48], "Cardamine":[0.8,2.1]
 };
 function rating(good,unitPrice,selling){
  const [low,high]=priceBands[good.name]||[.8,1.2];
  // The finest original multiplier is 1.328. Compare thousandths to keep exact credit boundaries.
  const price=unitPrice*1000;
  if(price<=good.base*Math.round(low*1000))return selling?'poor':'good';
  if(price>=good.base*Math.round(high*1000))return selling?'good':'poor';
  return 'average';
 }
 const counters={
  "Aberdeen Border Station":[
   {"H-Fuel":1.28, "Oxygen":3.5, "Water":0.6},
   {"Food Rations":1.0345, "Light Arms":1.5, "MOX":0.5, "Pharmaceuticals":0.5263}
  ],
  "Ainu Depot":[
   {"Cardamine":0.64, "Consumer Goods":4.5, "Engine Components":2, "Food Rations":2.4138, "H-Fuel":0.3, "Light Arms":3.5, "Oxygen":1.5, "Pharmaceuticals":2.6316, "Water":1.5},
   {"Luxury Consumer Goods":8, "Scrap Metal":2}
  ],
  "Akita Border Station":[
   {"H-Fuel":0.14, "Oxygen":0.7, "Water":0.7},
   {"Cardamine":0.2, "Food Rations":1.4828, "Light Arms":2.6, "Optronics":0.6667, "Pharmaceuticals":0.5263}
  ],
  "Alcatraz Depot":[
   {"Cardamine":1.4, "Consumer Goods":0.9, "Gold":1.68, "Light Arms":0.8},
   {"Engine Components":4, "Food Rations":1.2069, "H-Fuel":1.56, "Pharmaceuticals":1.1579}
  ],
  "Alster Shipyard":[
   {"Scrap Metal":18, "Toxic Waste":85},
   {"Basic Alloy":2.6, "Boron":1.6, "Construction Machinery":4, "Diamonds":0.6667, "Engine Components":1.6667, "Food Rations":0.8621, "Gold":3, "H-Fuel":0.78, "Hull Panels":3, "MOX":0.6, "Mining Machinery":0.6667, "Optical Chips":5, "Optronics":3.3333, "Oxygen":0.6, "Pharmaceuticals":0.5263, "Polymers":7, "Super Alloy":5, "Superconductors":4, "Water":0.6}
  ],
  "Altona Station":[
   {"Cobalt":2.3, "Copper":4.5, "High-Temperature Alloy":3.5, "Mining Machinery":0.8667},
   {"Diamonds":0.6667, "Food Rations":0.8621, "H-Fuel":0.8, "MOX":0.5, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Water":0.7}
  ],
  "Ames Research Station":[
   {"Consumer Goods":1.8, "Engine Components":2.3333, "Food Rations":1.3793, "H-Fuel":0.8, "Oxygen":2, "Pharmaceuticals":0.7895, "Water":2},
   {}
  ],
  "Aomori Station":[
   {"Consumer Goods":3, "Food Rations":1.4828, "H-Fuel":0.12, "Oxygen":0.6, "Pharmaceuticals":1.6316, "Water":0.6},
   {"Cardamine":0.2, "Optronics":0.6667}
  ],
  "Arranmore Base":[
   {"Gold":0.64},
   {"Consumer Goods":7, "Engine Components":6.6667, "Food Rations":1.0345, "H-Fuel":1.6, "Light Arms":2, "Mining Machinery":4, "Oxygen":3.5, "Pharmaceuticals":0.5263, "Scrap Metal":2, "Water":3.5}
  ],
  "Atka Research Station":[
   {"Pharmaceuticals":2.7368},
   {"Alien Organisms":7, "Cardamine":0.6, "Food Rations":2.2414, "H-Fuel":0.5, "Oxygen":4, "Polymers":9.5, "Water":4}
  ],
  "BPA Newgate":[
   {"H-Fuel":1.3, "Oxygen":2, "Water":2},
   {"Food Rations":0.8276, "MOX":0.75, "Pharmaceuticals":1.6316}
  ],
  "Baden-Baden":[
   {"Oxygen":0.5, "Water":0.5},
   {"Consumer Goods":5, "Diamonds":0.4667, "Food Rations":0.2069, "H-Fuel":0.82, "Luxury Consumer Goods":7, "Luxury Food":1.1, "MOX":0.75, "Pharmaceuticals":2.3684}
  ],
  "Baltimore Shipyard":[
   {"Scrap Metal":3.8, "Toxic Waste":5},
   {"Basic Alloy":2.7, "Construction Machinery":1.2, "Engine Components":3.2, "Food Rations":0.931, "Gold":2.04, "H-Fuel":1.2, "Hull Panels":7, "Light Arms":0.5, "MOX":1.9, "Optical Chips":2.7, "Optronics":2.6667, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Polymers":7.3, "Water":0.7}
  ],
  "Barrow Base":[
   {"Light Arms":2.75},
   {"Consumer Goods":3, "Food Rations":1.3793, "H-Fuel":1.3, "Oxygen":3.5, "Pharmaceuticals":1.7368, "Water":4}
  ],
  "Battleship Asahi":[
   {"H-Fuel":0.6, "Oxygen":1, "Toxic Waste":10, "Water":1},
   {"Cardamine":0.2, "Food Rations":0.931, "Light Arms":2.9, "MOX":1.1, "Pharmaceuticals":1.6842}
  ],
  "Battleship Asama":[
   {"H-Fuel":0.6, "Oxygen":1.2, "Toxic Waste":10, "Water":1.2},
   {"Cardamine":0.2, "Food Rations":1.0345, "Light Arms":1.95, "MOX":1.75, "Pharmaceuticals":1.1579}
  ],
  "Battleship Atchafalaya":[
   {"H-Fuel":1.36, "Oxygen":0.6, "Toxic Waste":20, "Water":1.6},
   {"Consumer Goods":0.6, "Food Rations":0.8621, "Light Arms":0.9, "MOX":1.25, "Pharmaceuticals":0.9474}
  ],
  "Battleship Blackwater":[
   {"H-Fuel":1.3, "Oxygen":2.5, "Toxic Waste":55, "Water":2.5},
   {"Food Rations":0.7931, "Gold":0.4, "Light Arms":1.5, "MOX":0.65, "Pharmaceuticals":1.8421}
  ],
  "Battleship Broadland":[
   {"H-Fuel":1.32, "Oxygen":0.6, "Toxic Waste":45, "Water":0.6},
   {"Beryllium":0.5, "Food Rations":0.5172, "Light Arms":1.65, "MOX":1.25, "Pharmaceuticals":0.5789}
  ],
  "Battleship Fens":[
   {"H-Fuel":1.18, "Oxygen":0.6, "Toxic Waste":50, "Water":0.6},
   {"Food Rations":0.6897, "Gold":0.6, "Light Arms":1.25, "MOX":0.5, "Pharmaceuticals":1.4737}
  ],
  "Battleship Koyukuk":[
   {"H-Fuel":1.4, "Oxygen":0.5, "Toxic Waste":1, "Water":0.8},
   {"Food Rations":0.5862, "Light Arms":0.75, "MOX":2, "Pharmaceuticals":0.9474}
  ],
  "Battleship Platte":[
   {"H-Fuel":1.12, "Oxygen":0.9, "Toxic Waste":6, "Water":0.8},
   {"Food Rations":0.8966, "Light Arms":0.65, "MOX":1.75, "Pharmaceuticals":0.8421}
  ],
  "Battleship Red River":[
   {"H-Fuel":0.94, "Oxygen":0.7, "Toxic Waste":1, "Water":0.7},
   {"Food Rations":1.2759, "Light Arms":0.85, "MOX":2.25, "Pharmaceuticals":0.6316}
  ],
  "Battleship Ridings":[
   {"H-Fuel":0.9, "Oxygen":2.5, "Toxic Waste":61, "Water":2.5},
   {"Food Rations":0.8966, "Light Arms":1.4, "MOX":0.3, "Pharmaceuticals":1.6842}
  ],
  "Battleship Suwa":[
   {"H-Fuel":0.4, "MOX":2.75, "Oxygen":3, "Toxic Waste":5, "Water":3},
   {"Cardamine":0.2, "Food Rations":1.7241, "Light Arms":4, "Pharmaceuticals":2.3684, "Scrap Metal":2}
  ],
  "Battleship Wager":[
   {"Consumer Goods":5, "Food Rations":0.8621, "Gold":0.76, "H-Fuel":1.4, "Mining Machinery":3.4667, "Oxygen":2.5, "Water":2.5},
   {"MOX":0.5, "Pharmaceuticals":1.7368}
  ],
  "Battleship Wetterstein":[
   {"H-Fuel":0.84, "Oxygen":0.7, "Toxic Waste":80, "Water":0.7},
   {"Diamonds":0.6667, "Food Rations":0.8621, "Light Arms":1.5, "MOX":0.75, "Mining Machinery":0.6667, "Pharmaceuticals":2.0526}
  ],
  "Bautzen Station":[
   {"Diamonds":0.5},
   {"Food Rations":1.0345, "High-Temperature Alloy":0.5, "MOX":0.75, "Mining Machinery":1.3333, "Oxygen":1.5, "Pharmaceuticals":0.5263, "Water":1.5}
  ],
  "Beaumont Base":[
   {"Cardamine":1.6, "Consumer Goods":0.7, "Diamonds":1.2333, "Engine Components":3, "Food Rations":1.0345, "H-Fuel":1.5, "Light Arms":1, "Oxygen":0.7, "Pharmaceuticals":1.1053, "Scrap Metal":10, "Water":2},
   {}
  ],
  "Beckford Research Station":[
   {},
   {"Alien Organisms":0.01, "Artifacts":0.0019, "Basic Alloy":0.025, "Beryllium":0.0083, "Boron":0.0083, "Cardamine":0.0013, "Cobalt":0.0083, "Construction Machinery":0.01, "Consumer Goods":0.0167, "Copper":0.025, "Diamonds":0.0015, "Engine Components":0.0044, "Fertilizer":0.0333, "Food Rations":0.0172, "Gate/Lane Parts":0.0071, "Gold":0.0024, "H-Fuel":0.0033, "High-Temperature Alloy":0.0125, "Hull Panels":0.0125, "Hydrocarbons":0.025, "Light Arms":0.0036, "Luxury Consumer Goods":0.0056, "Luxury Food":0.0062, "MOX":0.0042, "Mining Machinery":0.0067, "Niobium":0.0031, "Optical Chips":0.0125, "Optronics":0.0048, "Oxygen":0.1, "Pharmaceuticals":0.0066, "Polymers":0.0167, "Scrap Metal":0.2, "Silver":0.0036, "Super Alloy":0.0083, "Superconductors":0.01, "Terraforming Gases":0.2, "Toxic Waste":0.5, "Water":0.05}
  ],
  "Birmingham Station":[
   {"Hydrocarbons":3, "Oxygen":1.5, "Polymers":3, "Terraforming Gases":2, "Water":1.5},
   {"Food Rations":0.8276, "H-Fuel":1.32, "MOX":0.75, "Mining Machinery":3.3333, "Pharmaceuticals":0.5263}
  ],
  "Bonn Station":[
   {"Copper":3.3, "Fertilizer":3.5, "Food Rations":0.4483, "Gate/Lane Parts":5.7, "Silver":1.25},
   {"Diamonds":0.5, "H-Fuel":0.64, "MOX":0.5, "Mining Machinery":0.6667, "Oxygen":0.6, "Pharmaceuticals":0.5263, "Water":0.6}
  ],
  "Brandenburg Border Station":[
   {"H-Fuel":0.56, "Oxygen":0.6, "Water":0.6},
   {"Diamonds":0.5, "Food Rations":0.5517, "Light Arms":1.05, "MOX":0.5, "Mining Machinery":0.6667, "Pharmaceuticals":0.5263}
  ],
  "Briesen Mining Facility":[
   {"Cobalt":1.1, "Copper":2.5},
   {"Artifacts":0.5, "Diamonds":0.3333, "Food Rations":0.3448, "H-Fuel":1.3, "Mining Machinery":2.7333, "Oxygen":2.5, "Pharmaceuticals":0.5263, "Silver":0.5, "Water":2.5}
  ],
  "Bruchsal Base":[
   {"H-Fuel":0.3, "Oxygen":3, "Water":3},
   {"Boron":0.2, "Consumer Goods":5, "Diamonds":0.6667, "Food Rations":1.5517, "Light Arms":1.6, "MOX":0.75, "Pharmaceuticals":2.5263}
  ],
  "Buffalo Base":[
   {"Cardamine":1.64, "Diamonds":1.2667, "Gold":1.76, "Light Arms":0.7, "Scrap Metal":4},
   {"Consumer Goods":0.8, "Engine Components":3.1333, "Food Rations":1.0345, "H-Fuel":1.48, "MOX":2, "Oxygen":1.3, "Pharmaceuticals":1.1053, "Water":1.4}
  ],
  "Cadiz Base":[
   {"Artifacts":0.5, "Engine Components":5.3333, "Pharmaceuticals":2.2105, "Polymers":4},
   {"Consumer Goods":7.5, "Diamonds":0.2667, "Food Rations":2.7586, "H-Fuel":2, "Light Arms":3, "Oxygen":8, "Scrap Metal":2, "Water":7}
  ],
  "Cali Base":[
   {"Cardamine":0.52},
   {"Food Rations":2.069, "H-Fuel":0.6, "Light Arms":2, "Niobium":0.7, "Oxygen":5, "Pharmaceuticals":2.6316, "Water":5}
  ],
  "California Minor":[
   {"H-Fuel":1.42, "Oxygen":0.7, "Water":0.8},
   {"Alien Organisms":20, "Construction Machinery":1.4, "Food Rations":0.5517, "Light Arms":0.7, "Pharmaceuticals":0.9474, "Silver":2.55, "Terraforming Gases":7}
  ],
  "Cambridge":[
   {"Consumer Goods":3.2, "Diamonds":1.3333, "Engine Components":5.6667, "Fertilizer":5, "Food Rations":0.5172, "Gold":1.28, "H-Fuel":1.3, "High-Temperature Alloy":8.5, "Hydrocarbons":2, "Luxury Food":1, "Oxygen":0.5, "Pharmaceuticals":1.1579, "Polymers":3, "Water":0.5},
   {"Basic Alloy":2.5, "Beryllium":0.5, "Construction Machinery":4.6, "Light Arms":1.5, "Luxury Consumer Goods":4.5, "Optical Chips":5.2, "Optronics":6.3333}
  ],
  "Cambridge Research Station":[
   {"Pharmaceuticals":1.1579},
   {"Alien Organisms":20, "Beryllium":0.5, "Food Rations":0.5172, "H-Fuel":1.3, "Hydrocarbons":2, "Oxygen":0.6, "Polymers":3, "Water":0.6}
  ],
  "Canterbury Station":[
   {"Food Rations":0.6552, "Silver":1.3},
   {"Gold":0.6, "H-Fuel":1.16, "MOX":0.5, "Oxygen":0.8, "Pharmaceuticals":0.5263, "Water":0.8}
  ],
  "Cardiff Mining Facility":[
   {"Beryllium":1.2},
   {"Food Rations":0.5172, "H-Fuel":1.3, "Mining Machinery":3.3333, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Water":0.7}
  ],
  "Chugoku Gate Construction Site":[
   {"H-Fuel":0.4, "Oxygen":3, "Water":3},
   {"Cardamine":0.2, "Construction Machinery":7, "Food Rations":1.7241, "Gate/Lane Parts":8, "MOX":2.75, "Pharmaceuticals":0.5263, "Scrap Metal":2}
  ],
  "Crete":[
   {"Artifacts":0.6, "Oxygen":4.5, "Water":6.5},
   {"Construction Machinery":10, "Consumer Goods":9, "Fertilizer":9.5, "Food Rations":3.2759, "Light Arms":4.75, "Niobium":0.5, "Pharmaceuticals":4.4737, "Polymers":9.5}
  ],
  "Curacao":[
   {"Oxygen":0.2, "Water":0.5},
   {"Consumer Goods":2.2, "Food Rations":0.8621, "H-Fuel":1.7, "Luxury Consumer Goods":2.2, "Luxury Food":5, "Pharmaceuticals":1.2632}
  ],
  "Darmstadt Depot":[
   {"Consumer Goods":4, "Diamonds":0.4333, "Engine Components":2, "Food Rations":1.0345, "H-Fuel":1, "Light Arms":1.85, "Oxygen":1.7, "Pharmaceuticals":2.9474, "Water":1.7},
   {"MOX":0.75}
  ],
  "Dawson Base":[
   {"Diamonds":1.0667},
   {"Consumer Goods":3, "Food Rations":1.3793, "H-Fuel":1.3, "Light Arms":2.75, "Oxygen":3.5, "Pharmaceuticals":1.5789, "Water":4}
  ],
  "Denver":[
   {"Engine Components":3.6667, "Fertilizer":2.5, "Food Rations":1.2069, "H-Fuel":0.9, "Luxury Consumer Goods":1.3, "Optronics":2.2, "Oxygen":0.5, "Pharmaceuticals":0.5789, "Super Alloy":1.1, "Superconductors":1.1, "Water":0.5},
   {"Construction Machinery":1.4, "Consumer Goods":1.6, "Hydrocarbons":4.5, "Light Arms":0.85, "Luxury Food":8.5, "Polymers":8.2}
  ],
  "Deshima Station":[
   {"Consumer Goods":1.5, "Engine Components":1.5333, "Food Rations":1, "H-Fuel":0.6, "Light Arms":1.9, "Niobium":1.85, "Optronics":1.3333, "Oxygen":1.2, "Pharmaceuticals":1.1579, "Superconductors":2.2, "Water":1.2},
   {"Basic Alloy":6, "Fertilizer":4, "Optical Chips":1.5, "Polymers":7, "Terraforming Gases":5}
  ],
  "Detroit Munitions":[
   {"Light Arms":0.5},
   {"Basic Alloy":2.9, "Consumer Goods":1.2, "Food Rations":0.931, "H-Fuel":1.3, "Oxygen":0.8, "Pharmaceuticals":0.5263, "Water":0.8}
  ],
  "Dortmund Station":[
   {"Basic Alloy":1.5, "High-Temperature Alloy":2.5, "Hull Panels":2, "MOX":0.5, "Terraforming Gases":1},
   {"Beryllium":9.6, "Boron":1.3, "Cobalt":1.7, "Copper":3.5, "Diamonds":0.5, "Food Rations":0.5517, "H-Fuel":0.56, "Hydrocarbons":5, "Mining Machinery":0.6667, "Niobium":4.3, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Polymers":6, "Scrap Metal":20, "Toxic Waste":100, "Water":0.7}
  ],
  "Douglas Station":[
   {"Hydrocarbons":1, "Polymers":2},
   {"Artifacts":0.5, "Diamonds":0.3333, "Food Rations":1.5517, "H-Fuel":1.5, "Mining Machinery":3.6667, "Oxygen":2, "Pharmaceuticals":0.5263, "Water":2}
  ],
  "Durham Border Station":[
   {"H-Fuel":1.04, "Oxygen":2.2, "Water":2.2},
   {"Food Rations":0.8276, "Light Arms":1.5, "MOX":0.35, "Pharmaceuticals":0.5263}
  ],
  "Elbich Mining Facility":[
   {"Silver":0.55},
   {"Artifacts":0.5, "Diamonds":0.3333, "Food Rations":0.3448, "H-Fuel":1.3, "Mining Machinery":2.7333, "Oxygen":2.5, "Pharmaceuticals":0.5263, "Water":2.5}
  ],
  "Essen Station":[
   {"Mining Machinery":0.8},
   {"Basic Alloy":1.7, "Diamonds":0.6667, "Food Rations":0.5517, "H-Fuel":0.56, "MOX":0.5, "Optical Chips":5.5, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Water":0.7}
  ],
  "Falkland Base":[
   {"Niobium":0.5},
   {"Cardamine":0.4, "Consumer Goods":9.5, "Food Rations":2.4138, "H-Fuel":1.4, "Mining Machinery":6, "Oxygen":5, "Pharmaceuticals":4.7368, "Water":7}
  ],
  "Fort Bush":[
   {"Basic Alloy":2.7, "Boron":1.2, "Cobalt":5, "Construction Machinery":1.2, "Consumer Goods":0.9, "Copper":9, "Food Rations":0.931, "H-Fuel":1.1, "Mining Machinery":2, "Optronics":2.6667, "Oxygen":0.7, "Pharmaceuticals":0.7368, "Scrap Metal":4, "Superconductors":1.2, "Water":0.7},
   {"Light Arms":0.5}
  ],
  "Freeport 1":[
   {"Consumer Goods":5.5, "Engine Components":4.6667, "Fertilizer":5.7, "Food Rations":1.2069, "H-Fuel":1.4, "Hydrocarbons":1.5, "Oxygen":1.5, "Pharmaceuticals":1.6842, "Polymers":2, "Water":1.5},
   {"Artifacts":0.5, "Cobalt":2, "Diamonds":0.3333, "Mining Machinery":3.3333}
  ],
  "Freeport 10":[
   {"Alien Organisms":6, "Basic Alloy":4.5, "Construction Machinery":8.8, "Consumer Goods":9, "Fertilizer":4.5, "Food Rations":2.069, "H-Fuel":1.2, "Hull Panels":6, "Oxygen":4, "Pharmaceuticals":4.2105, "Polymers":6, "Water":6},
   {"Cardamine":0.4, "Gate/Lane Parts":8.5, "Niobium":0.5, "Terraforming Gases":8}
  ],
  "Freeport 2":[
   {"Consumer Goods":2.5, "Food Rations":0.7931, "H-Fuel":1, "Light Arms":1.75, "Oxygen":2, "Pharmaceuticals":1.3158, "Water":2.5},
   {"Fertilizer":1.5}
  ],
  "Freeport 4":[
   {"Consumer Goods":2.2, "Engine Components":6, "Food Rations":0.8621, "H-Fuel":1.4, "Oxygen":0.6, "Pharmaceuticals":1.2632, "Water":0.6},
   {"Mining Machinery":4.3333}
  ],
  "Freeport 5":[
   {"Artifacts":0.75, "Consumer Goods":9, "Engine Components":5.3333, "Fertilizer":8, "Pharmaceuticals":4.4737, "Polymers":8},
   {"Food Rations":3.1034, "Oxygen":6, "Water":8}
  ],
  "Freeport 6":[
   {"Alien Organisms":10, "Basic Alloy":2.2, "Construction Machinery":5, "Consumer Goods":6.5, "Fertilizer":2, "Food Rations":1.3793, "H-Fuel":0.66, "Hull Panels":3.5, "Mining Machinery":4, "Niobium":0.9, "Oxygen":2, "Pharmaceuticals":2.1053, "Polymers":3.2, "Terraforming Gases":3, "Water":2},
   {"Cardamine":0.6, "MOX":0.75}
  ],
  "Freeport 9":[
   {"Alien Organisms":4, "Artifacts":0.7, "Consumer Goods":8, "Engine Components":5, "Fertilizer":8.5, "Food Rations":2.931, "H-Fuel":0.8, "Light Arms":3.75, "Pharmaceuticals":3.5789, "Polymers":9},
   {"Oxygen":6, "Terraforming Gases":16, "Water":8}
  ],
  "Freiburg Station":[
   {"Beryllium":7.5, "Diamonds":0.4667, "Engine Components":1.6667, "Food Rations":0.2069, "Gold":2.4, "H-Fuel":0.8, "Mining Machinery":1, "Niobium":3.9, "Oxygen":0.4, "Water":0.6},
   {"MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Freistadt Base":[
   {"Cobalt":1, "Consumer Goods":6.5, "Copper":2, "Engine Components":3.6667, "Food Rations":0.6897, "H-Fuel":1.1, "Oxygen":2, "Pharmaceuticals":2.1053, "Silver":0.5, "Water":2},
   {"Artifacts":0.5, "Diamonds":0.3333, "Gate/Lane Parts":8, "Mining Machinery":2.6667}
  ],
  "Freital Base":[
   {"Consumer Goods":8, "Diamonds":0.3, "Engine Components":4.6667, "Food Rations":1.7241, "H-Fuel":1.6, "Light Arms":3.5, "Oxygen":4.5, "Pharmaceuticals":2.6316, "Water":5},
   {"Artifacts":0.5}
  ],
  "Fuchu Prison":[
   {"H-Fuel":0.62, "Hydrocarbons":3, "Oxygen":1.5, "Water":1.5},
   {"Food Rations":1.0345, "Light Arms":1.95, "Mining Machinery":6, "Pharmaceuticals":1.1579}
  ],
  "Fulda Border Station":[
   {"H-Fuel":0.26, "Oxygen":1.3, "Water":1.3},
   {"Boron":0.2, "Diamonds":0.6667, "Food Rations":0.8966, "Light Arms":1.5, "MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Gas Miner Naha":[
   {"H-Fuel":0.1, "Oxygen":2.5, "Water":2.5},
   {"Cardamine":0.6, "Consumer Goods":4, "Food Rations":1.5517, "Pharmaceuticals":2.1053}
  ],
  "Gas Miner Ogashawa":[
   {"H-Fuel":0.08, "Oxygen":1, "Water":1},
   {"Cardamine":0.4, "Construction Machinery":5, "Consumer Goods":4.5, "Food Rations":1.5517, "Pharmaceuticals":2.0526}
  ],
  "Glasgow Outpost":[
   {"Alien Organisms":14, "Consumer Goods":4.7, "Engine Components":4.3333, "Fertilizer":3, "H-Fuel":0.9, "Optronics":4.3333, "Pharmaceuticals":1.6842},
   {"Food Rations":0.8966, "MOX":0.35, "Oxygen":2.5, "Water":2.5}
  ],
  "Graves Station":[
   {"Gold":0.8},
   {"Food Rations":0.7931, "H-Fuel":1.3, "MOX":0.5, "Mining Machinery":3.3333, "Oxygen":2.2, "Pharmaceuticals":0.5263, "Water":2.2}
  ],
  "Hamburg":[
   {"Consumer Goods":3.5, "Diamonds":0.7333, "Fertilizer":2.5, "Food Rations":0.5172, "H-Fuel":0.82, "Light Arms":1.4, "Oxygen":0.5, "Pharmaceuticals":1.8947, "Silver":1.5, "Water":0.5},
   {"Boron":2.3, "MOX":0.5, "Mining Machinery":0.6667}
  ],
  "Harris":[
   {"Food Rations":1.5517, "H-Fuel":0.9, "Oxygen":1.5, "Water":1.1},
   {"Alien Organisms":13, "Cardamine":0.72, "Construction Machinery":4, "MOX":0.5, "Mining Machinery":3.1333, "Pharmaceuticals":2.7368, "Silver":2, "Terraforming Gases":5}
  ],
  "Helgoland Station":[
   {"Oxygen":2.5, "Scrap Metal":6, "Toxic Waste":20, "Water":2.5},
   {"Cardamine":0.6, "Food Rations":1.5517, "H-Fuel":0.22, "Pharmaceuticals":0.5263}
  ],
  "Holman Outpost":[
   {"Construction Machinery":4, "Consumer Goods":6, "Food Rations":1.5517, "Gate/Lane Parts":7, "H-Fuel":0.8, "Mining Machinery":3.2, "Niobium":1, "Oxygen":1, "Pharmaceuticals":2.6316, "Water":1},
   {"Cardamine":0.72, "MOX":0.5}
  ],
  "Holstein":[
   {"Boron":0.9, "Oxygen":1, "Water":1},
   {"Construction Machinery":4, "Diamonds":0.6667, "Food Rations":0.8621, "H-Fuel":0.26, "MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Honshu":[
   {"Construction Machinery":4, "Consumer Goods":2.9, "Engine Components":0.6667, "Food Rations":1.4483, "H-Fuel":0.16, "Optronics":0.6667, "Oxygen":0.5, "Pharmaceuticals":1.5789, "Water":0.5},
   {"Basic Alloy":4, "Beryllium":8, "Cardamine":0.2, "Cobalt":8, "Gold":2.8, "High-Temperature Alloy":7, "Hydrocarbons":4, "Light Arms":2.5, "Luxury Consumer Goods":5.5, "Luxury Food":8.5, "Niobium":1.8, "Optical Chips":1.4, "Polymers":7.5, "Superconductors":4.4}
  ],
  "Houston":[
   {"Cobalt":4.6, "Construction Machinery":1, "Consumer Goods":0.6, "Copper":7.5, "Diamonds":1.3, "Engine Components":2.6667, "Fertilizer":1, "Food Rations":0.8621, "H-Fuel":1.36, "High-Temperature Alloy":6.5, "Hull Panels":5.5, "Light Arms":0.9, "Mining Machinery":1.7333, "Optical Chips":2.9, "Oxygen":0.5, "Pharmaceuticals":0.9474, "Silver":2, "Super Alloy":1.8, "Superconductors":1.8, "Water":1.5},
   {"Basic Alloy":2.1, "Cardamine":1.76, "Optronics":3.6667, "Polymers":8}
  ],
  "Islay Base":[
   {"Oxygen":3.5, "Water":0.5},
   {"Consumer Goods":7, "Food Rations":1.1724, "H-Fuel":1.5, "MOX":0.5, "Pharmaceuticals":2.3684}
  ],
  "Ithaca Research Station":[
   {},
   {"Alien Organisms":0.01, "Artifacts":0.0019, "Basic Alloy":0.025, "Beryllium":0.0083, "Boron":0.0083, "Cardamine":0.0013, "Cobalt":0.0083, "Construction Machinery":0.01, "Consumer Goods":0.0167, "Copper":0.025, "Diamonds":0.0015, "Engine Components":0.0044, "Fertilizer":0.0333, "Food Rations":0.0172, "Gate/Lane Parts":0.0071, "Gold":0.0024, "H-Fuel":0.0033, "High-Temperature Alloy":0.0125, "Hull Panels":0.0125, "Hydrocarbons":0.025, "Light Arms":0.0036, "Luxury Consumer Goods":0.0056, "Luxury Food":0.0062, "MOX":0.0042, "Mining Machinery":0.0067, "Niobium":0.0031, "Optical Chips":0.0125, "Optronics":0.0048, "Oxygen":0.1, "Pharmaceuticals":0.0066, "Polymers":0.0167, "Scrap Metal":0.2, "Silver":0.0036, "Super Alloy":0.0083, "Superconductors":0.01, "Terraforming Gases":0.2, "Toxic Waste":0.5, "Water":0.05}
  ],
  "Java Station":[
   {"Mining Machinery":4.8, "Niobium":0.7},
   {"Cardamine":0.4, "Consumer Goods":8, "Food Rations":2.069, "H-Fuel":1.4, "Oxygen":5, "Pharmaceuticals":3.1579, "Water":5}
  ],
  "Junyo":[
   {"Luxury Food":6.5, "Oxygen":1, "Water":1},
   {"Alien Organisms":13, "Construction Machinery":5.2, "Food Rations":0.5172, "H-Fuel":0.54, "Pharmaceuticals":0.5263}
  ],
  "Kabukicho Depot":[
   {"Artifacts":2.5, "Consumer Goods":2.1, "Food Rations":1.1379, "H-Fuel":0.5, "Light Arms":2.4, "Oxygen":0.8, "Pharmaceuticals":1.5263, "Water":0.8},
   {"Cardamine":0.2}
  ],
  "Kagoshima Depot":[
   {"Artifacts":2.65},
   {"Cardamine":0.2, "Consumer Goods":4, "Food Rations":1.2069, "H-Fuel":0.6, "Light Arms":2.45, "Pharmaceuticals":1.5789}
  ],
  "Kansai Research Station":[
   {"H-Fuel":0.18, "Oxygen":0.6, "Water":0.6},
   {"Cardamine":0.2, "Food Rations":1.4828, "High-Temperature Alloy":7.5, "Optronics":0.6667, "Pharmaceuticals":0.5263, "Superconductors":4.4}
  ],
  "Kensington Shipping Platform":[
   {"Beryllium":1.6, "Consumer Goods":3.6, "Food Rations":0.7241, "Gold":1.08, "H-Fuel":1.16, "Mining Machinery":3, "Niobium":2.15, "Oxygen":0.7, "Pharmaceuticals":1.4737, "Silver":1.3, "Water":0.7},
   {"MOX":0.5}
  ],
  "Kingston Border Station":[
   {"H-Fuel":1.36, "Oxygen":1.7, "Water":1.7},
   {"Food Rations":0.7931, "MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Konstanz Border Station":[
   {"H-Fuel":0.84, "Oxygen":0.5, "Water":0.6},
   {"Diamonds":0.4667, "Food Rations":0.2414, "Light Arms":1.85, "MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Kreuzberg Depot":[
   {"Artifacts":2.75, "Cardamine":1.4, "Consumer Goods":3.2, "Diamonds":0.5667, "Engine Components":1.3333, "Food Rations":0.6897, "H-Fuel":0.7, "Light Arms":1.15, "Oxygen":0.8, "Pharmaceuticals":2.2105, "Scrap Metal":18, "Water":0.8},
   {"MOX":0.5, "Mining Machinery":0.6667}
  ],
  "Kurile":[
   {"Alien Organisms":6, "Oxygen":3, "Water":3},
   {"Cardamine":0.6, "Construction Machinery":7, "Consumer Goods":7, "Food Rations":2.4138, "H-Fuel":0.5, "Pharmaceuticals":3.1579}
  ],
  "Kyoto Base":[
   {"H-Fuel":0.8, "Oxygen":0.7, "Water":0.7},
   {"Cardamine":0.2, "Consumer Goods":3.5, "Engine Components":0.8, "Food Rations":1.7241, "Light Arms":2.75, "Pharmaceuticals":1.7895, "Scrap Metal":2}
  ],
  "Kyushu":[
   {"Consumer Goods":2.9, "Engine Components":1.5333, "Food Rations":0.8621, "H-Fuel":0.5, "Niobium":1.3, "Oxygen":0.5, "Pharmaceuticals":1.5789, "Water":0.5},
   {"Cardamine":0.2, "Fertilizer":5, "Light Arms":2.85, "Luxury Consumer Goods":5.5}
  ],
  "LD-14":[
   {"MOX":0.3},
   {"Beryllium":3, "Boron":8, "Food Rations":0.8966, "H-Fuel":0.98, "Hydrocarbons":3.8, "Mining Machinery":2.8667, "Oxygen":2.8, "Pharmaceuticals":1.8421, "Toxic Waste":62, "Water":2.8}
  ],
  "LPI Huntsville":[
   {"H-Fuel":1.38, "Oxygen":0.6, "Water":1.6},
   {"Consumer Goods":0.6, "Food Rations":0.8966, "Light Arms":0.9, "Pharmaceuticals":0.9474}
  ],
  "LPI Sugarland":[
   {"Basic Alloy":2, "Toxic Waste":22},
   {"Boron":1.4, "Consumer Goods":0.6, "Copper":7.5, "Food Rations":0.8621, "H-Fuel":1.38, "Hydrocarbons":7, "MOX":1.25, "Mining Machinery":1.6667, "Oxygen":0.7, "Scrap Metal":14, "Water":2}
  ],
  "Leeds":[
   {"Construction Machinery":3, "Consumer Goods":4.3, "Food Rations":0.8621, "H-Fuel":1, "Light Arms":1.25, "Mining Machinery":2.6667, "Optronics":4.6667, "Oxygen":2, "Pharmaceuticals":1.5789, "Water":2},
   {"Basic Alloy":1.6, "Diamonds":1.9333, "MOX":0.35, "Optical Chips":5.5, "Polymers":4}
  ],
  "Leiden Base":[
   {"Artifacts":4, "Consumer Goods":2.6, "Engine Components":3, "Food Rations":1.7241, "H-Fuel":0.8, "Light Arms":2.5, "Oxygen":3, "Pharmaceuticals":1.0526, "Water":3},
   {"Luxury Food":7.5}
  ],
  "Leipzig Station":[
   {"Cobalt":1.6, "Copper":1, "High-Temperature Alloy":0.5},
   {"Consumer Goods":4.5, "Diamonds":0.3333, "Food Rations":1.2069, "H-Fuel":1.1, "Hydrocarbons":8, "Mining Machinery":1.4667, "Niobium":5, "Oxygen":2, "Pharmaceuticals":3.1579, "Water":2}
  ],
  "Leon Base":[
   {"Artifacts":0.7, "Light Arms":4.5},
   {"Food Rations":3.1034, "Oxygen":4, "Pharmaceuticals":4.7368, "Water":8}
  ],
  "Liverpool Border Station":[
   {"H-Fuel":1.36, "Oxygen":1.6, "Water":1.6},
   {"Food Rations":0.7931, "MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Los Angeles":[
   {"Beryllium":7, "Boron":1.4, "Construction Machinery":1.4, "Consumer Goods":1.6, "Engine Components":4.3333, "Food Rations":0.5172, "Gold":1.8, "H-Fuel":1.4, "Hydrocarbons":4.5, "Luxury Consumer Goods":1.2, "Optical Chips":2, "Oxygen":0.5, "Pharmaceuticals":0.9474, "Polymers":5.5, "Scrap Metal":4, "Silver":2.5, "Superconductors":1.8, "Water":0.8},
   {"Fertilizer":2.5, "Light Arms":0.7, "Luxury Food":6}
  ],
  "Lubeck Border Station":[
   {"H-Fuel":0.74, "Oxygen":0.8, "Water":0.8},
   {"Diamonds":0.6667, "Food Rations":0.7586, "Light Arms":1.45, "MOX":0.5, "Pharmaceuticals":0.5263}
  ],
  "Luxury Liner Fair Isle":[
   {"Consumer Goods":5.6, "Food Rations":1.2069, "Luxury Consumer Goods":5.5, "Luxury Food":2},
   {"H-Fuel":1.4, "MOX":0.5, "Oxygen":4, "Pharmaceuticals":2, "Water":0.7}
  ],
  "Luxury Liner Laniakea":[
   {"Artifacts":1.35},
   {"Cardamine":0.4, "Construction Machinery":5, "Consumer Goods":5, "Food Rations":1.5517, "H-Fuel":0.1, "Luxury Consumer Goods":7, "Luxury Food":10, "Oxygen":1.5, "Pharmaceuticals":2.2105, "Water":1.5}
  ],
  "Mactan Base":[
   {"Cardamine":1.08, "Gold":1.4},
   {"Consumer Goods":2.7, "Engine Components":6.3333, "Food Rations":1.2069, "H-Fuel":1.72, "Oxygen":0.7, "Pharmaceuticals":1.4211, "Water":0.7}
  ],
  "Mainz Storage Facility":[
   {"Basic Alloy":2.5, "Boron":0.9, "Cobalt":2.3, "Consumer Goods":4.8, "Diamonds":0.7667, "Fertilizer":4.5, "Food Rations":0.8621, "H-Fuel":0.24, "High-Temperature Alloy":4, "Hull Panels":3, "Optical Chips":4, "Optronics":1.8, "Oxygen":1.2, "Pharmaceuticals":2.6316, "Silver":1.9, "Terraforming Gases":4, "Water":1.2},
   {"MOX":0.75}
  ],
  "Malta":[
   {"Cardamine":0.4, "Food Rations":1.5517, "Oxygen":3, "Water":5},
   {"Alien Organisms":3, "Basic Alloy":6, "Construction Machinery":10, "Consumer Goods":9.2, "Engine Components":6, "Fertilizer":5.5, "H-Fuel":0.8, "Hull Panels":7, "Light Arms":5, "MOX":4, "Niobium":0.5, "Optronics":5.6667, "Pharmaceuticals":5.2632, "Polymers":9}
  ],
  "Manhattan":[
   {"Boron":1.3, "Consumer Goods":1.1, "Food Rations":0.8621, "H-Fuel":1.2, "Luxury Consumer Goods":1, "Oxygen":0.5, "Pharmaceuticals":0.7895, "Water":0.5},
   {"Artifacts":4.75, "Cardamine":2, "Construction Machinery":1.3, "Diamonds":1.5, "Gold":2, "Light Arms":0.55, "Luxury Food":7.5, "Niobium":2.85, "Silver":2.25}
  ],
  "Mannheim Station":[
   {"H-Fuel":0.3, "Mining Machinery":1, "Oxygen":1, "Water":1},
   {"Boron":0.2, "Diamonds":0.6667, "Food Rations":0.4138, "MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Montezuma Base":[
   {"Cardamine":1.12, "Gold":1.48, "Light Arms":2.5},
   {"Consumer Goods":3, "Engine Components":6.3333, "Food Rations":1.0345, "H-Fuel":1.7, "Pharmaceuticals":1.4211}
  ],
  "Nago Station":[
   {"Hydrocarbons":1, "Polymers":3},
   {"Cardamine":0.6, "Food Rations":1.5517, "H-Fuel":0.58, "MOX":0.75, "Mining Machinery":4, "Niobium":0.9, "Oxygen":2.5, "Pharmaceuticals":0.5263, "Water":2.5}
  ],
  "Nansei Research Complex":[
   {"H-Fuel":0.56, "Oxygen":1, "Water":1},
   {"Cardamine":0.2, "Food Rations":0.9655, "MOX":1.05, "Pharmaceuticals":0.5263, "Superconductors":4.2}
  ],
  "Narita Outpost":[
   {"Beryllium":6.5, "Boron":3.8, "Engine Components":1, "Gold":2.64, "H-Fuel":0.4, "High-Temperature Alloy":7.8, "Niobium":1.6, "Optronics":1, "Silver":2.85},
   {"Cardamine":0.2, "Food Rations":1.1379, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Water":0.7}
  ],
  "New Berlin":[
   {"Consumer Goods":2.5, "Diamonds":0.6, "Engine Components":1, "Food Rations":0.5172, "H-Fuel":0.5, "Light Arms":1, "Luxury Consumer Goods":5, "Mining Machinery":0.8, "Oxygen":0.5, "Pharmaceuticals":2.1053, "Silver":1.3, "Water":0.5},
   {"Artifacts":3.75, "Basic Alloy":1.7, "Cardamine":1.8, "Construction Machinery":2.5, "Gold":2.8, "Luxury Food":2, "MOX":0.5, "Optical Chips":5, "Optronics":2.3333, "Polymers":6}
  ],
  "New London":[
   {"Basic Alloy":1.9, "Construction Machinery":3.5, "Consumer Goods":3.7, "Diamonds":1.6, "Engine Components":5.3333, "Fertilizer":4, "Food Rations":0.6897, "Gold":1.08, "H-Fuel":1.16, "Light Arms":1.25, "Luxury Consumer Goods":3.5, "Luxury Food":1.2, "Optronics":5.7333, "Oxygen":0.5, "Pharmaceuticals":1.4737, "Water":0.5},
   {"Artifacts":4.25, "Cardamine":0.88, "MOX":0.5, "Silver":1.35}
  ],
  "New Tokyo":[
   {"Basic Alloy":5, "Construction Machinery":4.7, "Consumer Goods":1.8, "Engine Components":1, "Food Rations":1.1379, "H-Fuel":0.4, "Light Arms":2.25, "Luxury Consumer Goods":4.5, "Luxury Food":7, "Niobium":1.6, "Optical Chips":1.1, "Oxygen":0.5, "Pharmaceuticals":1.4211, "Water":0.5},
   {"Artifacts":3, "Cardamine":0.6, "Diamonds":2.5, "Gold":2.6, "Polymers":6, "Silver":3}
  ],
  "Newark Station":[
   {"Alien Organisms":18.6, "Beryllium":8, "Boron":1.3, "H-Fuel":1.2, "Hydrocarbons":6, "Polymers":6.9, "Scrap Metal":4},
   {"Consumer Goods":1.1, "Food Rations":0.8621, "Light Arms":0.5, "Oxygen":0.5, "Pharmaceuticals":0.5263, "Water":0.5}
  ],
  "Nome Base":[
   {"Consumer Goods":2.3, "Engine Components":3, "Food Rations":1.7241, "H-Fuel":1, "Oxygen":3, "Pharmaceuticals":1.0526, "Water":3},
   {"Light Arms":2.25}
  ],
  "Norfolk Shipyard":[
   {"Scrap Metal":3.8, "Toxic Waste":5},
   {"Basic Alloy":2.6, "Boron":1.3, "Construction Machinery":1.2, "Consumer Goods":0.8, "Engine Components":3, "Food Rations":0.8966, "Gold":2, "H-Fuel":1.2, "High-Temperature Alloy":7.5, "Light Arms":0.5, "MOX":1.75, "Optical Chips":2.6, "Oxygen":0.9, "Pharmaceuticals":0.5263, "Polymers":7, "Super Alloy":1.5, "Superconductors":1.3, "Water":0.8}
  ],
  "Oder Shipyard":[
   {"MOX":0.75, "Scrap Metal":19, "Toxic Waste":95},
   {"Basic Alloy":1.7, "Boron":1.2, "Construction Machinery":2.5, "Diamonds":0.5, "Food Rations":0.5172, "Gold":2.8, "H-Fuel":0.52, "High-Temperature Alloy":2.1, "Hull Panels":2.2, "Mining Machinery":0.6667, "Optical Chips":5, "Oxygen":0.6, "Pharmaceuticals":0.5263, "Polymers":6, "Super Alloy":8, "Superconductors":7, "Water":0.6}
  ],
  "Ohashi Border Station":[
   {"H-Fuel":0.5, "Oxygen":1.2, "Water":1.2},
   {"Cardamine":0.2, "Food Rations":1.1724, "Light Arms":2.1, "Pharmaceuticals":0.5263}
  ],
  "Osaka Storage Facility":[
   {"H-Fuel":0.14, "Oxygen":0.7, "Water":0.7},
   {"Cardamine":0.2, "Food Rations":1.4828, "Optronics":0.6667, "Pharmaceuticals":0.5263}
  ],
  "Ouray Base":[
   {"Light Arms":0.85},
   {"Consumer Goods":1.8, "Engine Components":3.8667, "Food Rations":1.4483, "H-Fuel":1.06, "Oxygen":0.8, "Pharmaceuticals":0.6842, "Water":0.8}
  ],
  "Pacifica Base":[
   {"Diamonds":1},
   {"Consumer Goods":2.5, "Food Rations":1.2069, "H-Fuel":1.2, "Light Arms":1.85, "Oxygen":3, "Pharmaceuticals":1.6316, "Water":3.5}
  ],
  "Padua Base":[
   {"Artifacts":4.05, "Light Arms":2.35},
   {"Consumer Goods":3.3, "Engine Components":3.0667, "Food Rations":1.7586, "H-Fuel":0.82, "Oxygen":3.1, "Pharmaceuticals":1.0526, "Water":3.1}
  ],
  "Perth Station":[
   {"Oxygen":3.2, "Water":0.5},
   {"Alien Organisms":17, "Construction Machinery":3.8, "Food Rations":1.0345, "H-Fuel":1.3, "MOX":0.5, "Mining Machinery":3, "Pharmaceuticals":0.5263, "Terraforming Gases":5}
  ],
  "Pirna Border Station":[
   {"H-Fuel":1.1, "Oxygen":1.8, "Water":1.8},
   {"Diamonds":0.3333, "Food Rations":1.1379, "High-Temperature Alloy":0.5, "Light Arms":1.75, "MOX":0.75, "Mining Machinery":0.6667, "Pharmaceuticals":0.5263}
  ],
  "Pittsburgh":[
   {"Boron":1},
   {"Construction Machinery":1.3, "Consumer Goods":1.2, "H-Fuel":1.14, "Light Arms":0.5, "Mining Machinery":2.1333, "Oxygen":0.5, "Pharmaceuticals":0.9474}
  ],
  "Pueblo Station":[
   {"Gate/Lane Parts":1, "Super Alloy":1, "Superconductors":1, "Terraforming Gases":1, "Toxic Waste":2},
   {"Basic Alloy":3, "Beryllium":8.5, "Boron":1.4, "Cobalt":5.4, "Copper":10, "Food Rations":1.3793, "Hydrocarbons":5, "Light Arms":0.85, "MOX":2.1, "Niobium":2.5, "Pharmaceuticals":0.5263, "Polymers":7.8}
  ],
  "Rochester Base":[
   {"Artifacts":4.5, "Cardamine":1.88, "Consumer Goods":1.3, "Diamonds":1.4, "Food Rations":1.1034, "Gold":1.88, "H-Fuel":1.2, "Light Arms":0.6, "Niobium":2.75, "Oxygen":0.9, "Pharmaceuticals":0.8947, "Scrap Metal":3.8, "Water":0.9},
   {}
  ],
  "Ronneburg Base":[
   {"Diamonds":0.3},
   {"Artifacts":0.25, "Engine Components":5, "Food Rations":1.8966, "H-Fuel":1.8, "Light Arms":3.65, "Oxygen":6, "Pharmaceuticals":2.8947, "Scrap Metal":2, "Water":5.5}
  ],
  "Roppongi Station":[
   {"Construction Machinery":4.7, "Food Rations":1.1379, "Gate/Lane Parts":4, "Luxury Consumer Goods":4.5, "Super Alloy":3.4, "Superconductors":3},
   {"Cardamine":1.08, "H-Fuel":0.4, "Luxury Food":7, "Oxygen":0.6, "Pharmaceuticals":0.5263, "Water":0.6}
  ],
  "Rugen Station":[
   {"Hydrocarbons":1, "Polymers":1.8},
   {"Artifacts":0.5, "Diamonds":0.3333, "Food Rations":1.3793, "H-Fuel":1.44, "Mining Machinery":3.6667, "Oxygen":2, "Pharmaceuticals":0.5263, "Water":2}
  ],
  "Ruiz Base":[
   {"Alien Organisms":1, "Cardamine":0.44, "Consumer Goods":7.5, "Engine Components":4.3333, "H-Fuel":0.6, "Light Arms":4, "Optronics":5, "Oxygen":6, "Water":6},
   {"Food Rations":1.8966, "Pharmaceuticals":5.2632}
  ],
  "San Diego Border Station":[
   {"H-Fuel":1.48, "Oxygen":0.7, "Water":0.7},
   {"Food Rations":0.6897, "Light Arms":0.8, "Pharmaceuticals":0.5263}
  ],
  "Sapporo Station":[
   {"Construction Machinery":5, "H-Fuel":0.3, "Oxygen":1.5, "Pharmaceuticals":2.1053, "Water":1.5},
   {"Cardamine":0.2, "Food Rations":1.5517, "Light Arms":2.75, "Scrap Metal":2}
  ],
  "Sheffield Station":[
   {"Boron":5, "Consumer Goods":4.2, "Food Rations":0.7931, "H-Fuel":1.34, "Hydrocarbons":3.2, "Light Arms":1, "Optical Chips":3.7, "Oxygen":1.6, "Pharmaceuticals":1.5789, "Polymers":3.1, "Water":1.6},
   {"Gate/Lane Parts":4, "MOX":0.75}
  ],
  "Shinagawa Station":[
   {"Food Rations":1.1379, "H-Fuel":0.36, "Optical Chips":1, "Polymers":6.5},
   {"Cardamine":0.2, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Water":0.7}
  ],
  "Shinjuku Station":[
   {"Alien Organisms":11, "Consumer Goods":2, "Food Rations":1.1379, "H-Fuel":0.4, "Pharmaceuticals":1.4737},
   {"Cardamine":0.2, "Oxygen":0.7, "Water":0.7}
  ],
  "Shinkaku Station":[
   {"Fertilizer":1.5, "Terraforming Gases":2},
   {"Cardamine":0.6, "Food Rations":1.3793, "H-Fuel":0.66, "MOX":0.75, "Mining Machinery":4, "Niobium":0.9, "Oxygen":2.5, "Pharmaceuticals":0.5263, "Water":2.5}
  ],
  "Solarius Station":[
   {"Diamonds":0.3333},
   {"Artifacts":0.5, "Consumer Goods":7.5, "Food Rations":1.5517, "H-Fuel":1.5, "Mining Machinery":3.3333, "Oxygen":5.5, "Pharmaceuticals":3.1579, "Water":6.5}
  ],
  "Southampton Shipyard":[
   {"Scrap Metal":11, "Toxic Waste":55},
   {"Basic Alloy":1.8, "Boron":5.5, "Construction Machinery":3.4, "Engine Components":5.3333, "Food Rations":0.7241, "Gold":1.12, "H-Fuel":1.14, "High-Temperature Alloy":10, "Hull Panels":2, "MOX":0.4, "Optical Chips":4.5, "Optronics":5.6667, "Oxygen":0.6, "Pharmaceuticals":0.5263, "Polymers":4, "Super Alloy":2, "Superconductors":6, "Water":0.6}
  ],
  "Stokes Mining Station":[
   {"Basic Alloy":1.5, "Beryllium":2.5, "Boron":7.5, "Hull Panels":1, "Hydrocarbons":3.5, "Niobium":2, "Super Alloy":1.8, "Terraforming Gases":1, "Toxic Waste":60},
   {"Copper":6, "Food Rations":0.8621, "H-Fuel":0.94, "MOX":0.35, "Mining Machinery":2.7333, "Oxygen":2.5, "Pharmaceuticals":0.5263, "Polymers":4.5, "Scrap Metal":14, "Water":2.5}
  ],
  "Stuttgart":[
   {"Consumer Goods":4.3, "Food Rations":0.1724, "H-Fuel":0.8, "Luxury Food":1.5, "Oxygen":0.3, "Pharmaceuticals":2.5263, "Water":0.5},
   {"Construction Machinery":4, "Diamonds":0.4667, "Fertilizer":4.5, "Light Arms":1.5, "MOX":0.75, "Terraforming Gases":4}
  ],
  "Tau-31 Construction Site":[
   {"Beryllium":2.5},
   {"Cardamine":0.4, "Construction Machinery":6, "Food Rations":1.7241, "Gate/Lane Parts":10, "H-Fuel":1.2, "MOX":1.25, "Mining Machinery":4.1333, "Niobium":0.7, "Oxygen":4, "Pharmaceuticals":0.5263, "Water":4}
  ],
  "Thames Outpost":[
   {"Food Rations":0.6552, "H-Fuel":1.16, "Mining Machinery":3, "Oxygen":0.6, "Water":0.6},
   {"Gold":0.6, "MOX":0.5, "Pharmaceuticals":0.5263}
  ],
  "The Ring":[
   {"Cobalt":1.8, "Construction Machinery":2.5, "Copper":3.5, "Engine Components":1, "High-Temperature Alloy":2.1, "Light Arms":1, "Niobium":4.5, "Polymers":6},
   {"Basic Alloy":1.7, "Beryllium":10, "Diamonds":0.5, "Food Rations":0.5172, "H-Fuel":0.52, "Hydrocarbons":5, "MOX":0.5, "Mining Machinery":0.6667, "Optical Chips":5, "Optronics":2.4667, "Oxygen":0.6, "Pharmaceuticals":0.5263, "Superconductors":7, "Water":0.6}
  ],
  "Trafalgar Base":[
   {"Artifacts":3.5, "Basic Alloy":2.1, "Cardamine":0.8, "Construction Machinery":4.4, "Consumer Goods":4, "Engine Components":5.3333, "Food Rations":0.7931, "Gold":0.96, "H-Fuel":1.2, "Light Arms":1.25, "Oxygen":0.9, "Pharmaceuticals":1.5789, "Scrap Metal":9, "Water":0.9},
   {"MOX":0.6}
  ],
  "Trenton Outpost":[
   {"Basic Alloy":2.8, "Boron":1.3, "Food Rations":0.8621, "Gate/Lane Parts":1.3, "Light Arms":0.55, "Super Alloy":1.4, "Superconductors":1.3},
   {"Consumer Goods":1.1, "Fertilizer":1.5, "H-Fuel":1.2, "Optical Chips":2.5, "Oxygen":0.5, "Pharmaceuticals":0.5263, "Water":0.5}
  ],
  "Tripoli Shipyard":[
   {"H-Fuel":1.1, "Oxygen":5.5, "Water":7.5},
   {"Artifacts":0.6, "Basic Alloy":7, "Construction Machinery":10, "Engine Components":5.3333, "Food Rations":3.4483, "Gold":3.6, "Hull Panels":8, "Light Arms":4.75, "MOX":4, "Optronics":6, "Pharmaceuticals":0.5263, "Polymers":10}
  ],
  "Tsushima Depot":[
   {"Polymers":4.5},
   {"Cardamine":0.2, "Food Rations":0.931, "H-Fuel":0.54, "Hydrocarbons":2.5, "Oxygen":0.8, "Pharmaceuticals":0.5263, "Water":0.8}
  ],
  "Ulm Border Station":[
   {"H-Fuel":0.84, "Oxygen":0.4, "Water":0.6},
   {"Diamonds":0.4667, "Food Rations":0.2414, "Light Arms":1.6, "MOX":0.75, "Pharmaceuticals":0.5263}
  ],
  "Vierlande Prison":[
   {"H-Fuel":0.8, "Oxygen":0.6, "Water":0.6},
   {"Diamonds":0.6667, "Food Rations":0.8966, "Light Arms":1.5, "MOX":0.5, "Mining Machinery":0.6667, "Pharmaceuticals":1.9474}
  ],
  "Vogtland Base":[
   {"Consumer Goods":3.7, "Diamonds":0.4333, "Food Rations":0.9655, "H-Fuel":0.9, "Light Arms":1.7, "Oxygen":1.6, "Pharmaceuticals":2.8947, "Water":1.6},
   {"High-Temperature Alloy":0.5, "Mining Machinery":0.6667}
  ],
  "Waterloo Station":[
   {"Gate/Lane Parts":5},
   {"Food Rations":0.6552, "Gold":0.6, "H-Fuel":1.16, "MOX":0.5, "Oxygen":0.7, "Pharmaceuticals":0.5263, "Water":0.7}
  ],
  "West Point Military Academy":[
   {"Oxygen":0.7, "Water":0.7},
   {"Food Rations":0.7931, "H-Fuel":1.3, "Light Arms":0.6, "Pharmaceuticals":0.9474}
  ],
  "Willard Research Station":[
   {"H-Fuel":1.48, "Oxygen":0.8, "Water":0.8},
   {"Alien Organisms":20, "Food Rations":0.6897, "Light Arms":0.7, "Pharmaceuticals":0.5263}
  ],
  "Yanagi Depot":[
   {"Artifacts":1.3, "Basic Alloy":3.5, "Cardamine":0.68, "Consumer Goods":5.5, "Engine Components":2.3333, "Fertilizer":5.5, "H-Fuel":0.2, "Hull Panels":3.5, "Light Arms":2, "Optronics":3, "Oxygen":2.5, "Scrap Metal":5, "Terraforming Gases":8, "Water":2.5},
   {"Food Rations":1.7241, "Pharmaceuticals":0.5263}
  ],
  "Yokohama Shipyard":[
   {"H-Fuel":0.42, "MOX":1.25, "Oxygen":0.6, "Scrap Metal":3, "Toxic Waste":20, "Water":0.6},
   {"Basic Alloy":5.1, "Boron":4, "Cardamine":0.2, "Construction Machinery":4.9, "Food Rations":1.1379, "Gold":2.6, "High-Temperature Alloy":8, "Hull Panels":5.5, "Optical Chips":1.1, "Optronics":1.0667, "Pharmaceuticals":0.5263, "Polymers":6, "Super Alloy":3.6, "Superconductors":3.2}
  ],
  "Yukawa Shipyard":[
   {"High-Temperature Alloy":7, "Scrap Metal":4, "Superconductors":4.3, "Toxic Waste":10},
   {"Basic Alloy":4, "Boron":2.5, "Cardamine":0.2, "Construction Machinery":4.2, "Food Rations":1.4828, "Gold":2.8, "H-Fuel":0.14, "Hull Panels":6, "MOX":1.5, "Optical Chips":1.3, "Optronics":0.7333, "Oxygen":0.6, "Pharmaceuticals":0.5263, "Polymers":7.2, "Water":0.6}
  ],
  "br_m_beryllium_miner":[
   {"Beryllium":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "br_m_hydrocarbon_miner":[
   {"Hydrocarbons":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "br_m_niobium_miner":[
   {"Niobium":0.05},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "co_khc_cobalt_miner":[
   {"Cobalt":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "co_khc_copper_miner":[
   {"Copper":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "co_kt_hydrocarbon_miner":[
   {"Hydrocarbons":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "co_shi_h-fuel_miner":[
   {"H-Fuel":0.02},
   {"Diamonds":0.8333, "Food Rations":3.4483, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "co_shi_water_miner":[
   {"Water":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Pharmaceuticals":0.5263}
  ],
  "co_ti_water_miner":[
   {"Water":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Pharmaceuticals":0.5263}
  ],
  "gd_gm_h-fuel_miner":[
   {"H-Fuel":0.02},
   {"Diamonds":0.8333, "Food Rations":3.4483, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "gd_im_copper_miner":[
   {"Copper":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "gd_im_oxygen_miner":[
   {"Oxygen":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "gd_im_silver_miner":[
   {"Silver":0.05},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
  "gd_im_water_miner":[
   {"Water":0.1},
   {"Diamonds":0.8333, "Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Pharmaceuticals":0.5263}
  ],
  "rh_m_diamond_miner":[
   {"Diamonds":0.0333},
   {"Food Rations":3.4483, "H-Fuel":2, "High-Temperature Alloy":0.5, "Mining Machinery":6.6667, "Oxygen":10, "Pharmaceuticals":0.5263, "Water":10}
  ],
 };
 const miners={'Union Silver One':'gd_im_silver_miner','Union Silver Four':'gd_im_silver_miner','Union Copper Two':'gd_im_copper_miner','Union Copper Three':'gd_im_copper_miner'};
 function guildGasCounter(system,port){return system==='Sigma-19'&&gasMiners.has(port)||veil13GasCounter(system,port)}
 const gasMiners=new Set(Array.from({length:16},(_,i)=>veil19RigName(i+1)));
 function external(system,port){return !!mineTransferProduct(system,port)||winterGasCounter(system,port)||system==='Omega-7'&&Object.hasOwn(miners,port)||guildGasCounter(system,port)}
 function counter(system,port){
  const ore=mineTransferProduct(system,port);
  if(ore&&system==='Dresden')return counters[ashenwaldSite(port).market];
  if(ore&&system==='Edinburgh')return counters[highfellCutter.market];
  if(ore&&system==='Manchester')return counters.br_m_hydrocarbon_miner;
  if(ore==='Niobium'&&system==='Leeds')return counters.br_m_niobium_miner;
  if(ore&&system==='Tau-31')return counters[drift31Extractors.find(s=>s.name===port).market];
  if(ore)return counters[ore==='Beryllium'?'br_m_beryllium_miner':drift29Markets[ore]];
  if(winterGasCounter(system,port))return counters['co_shi_h-fuel_miner'];
  if(guildGasCounter(system,port))return counters['gd_gm_h-fuel_miner'];
  if(system==='Omega-7'&&Object.hasOwn(miners,port))return counters[miners[port]];
  return Object.hasOwn(counters,port)?counters[port]:null;
 }
 function stock(system,port){const desk=counter(system,port);return desk?Object.keys(desk[0]):null}
 function price(system,port,name){
  const desk=counter(system,port);
  if(!desk||!Object.hasOwn(basePrices,name))return null;
  const factor=desk[0][name]??desk[1][name]??1;
  return Math.max(1,Math.round(basePrices[name]*factor));
 }
 function freight(port){
  const desk=counters[port];if(!desk)return null;
  return {sale:Object.keys(desk[0]),demand:Object.keys({...desk[0],...desk[1]})};
 }
 return {stock,price,rating,external,freight};
})();
