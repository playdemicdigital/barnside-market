// Level data. Everything that differs between farms lives here: the map, what can be grown and
// sold, and the list of pads (things to build, hire or upgrade) in the order they unlock.
//
// A pad does exactly one thing when it is paid for:
//   field: 'tomato'            plant that crop field
//   stall: 'tomato'            open the stall that sells it
//   station: 'coop'            build an animal pen or a workshop (see `stations`)
//   hire: { kind: 'cashier' } | { kind: 'crop', type } | { kind: 'ranch', pen }
//   up: { bag | speed | stallCap | helperCap | helperSpeed | regrow | price | payCashier: value }
// `req` lists the pads that must be built before this one appears.

const COMMON_MODELS = ['farmer', 'customer_a', 'customer_b', 'customer_c', 'worker', 'stall', 'counter', 'compost', 'tree', 'pine', 'barn', 'scarecrow', 'wheat_plant', 'item_wheat'];
const SHOP = { counter: { x: 0, z: -6.2 }, till: { x: 0, z: -4.75 }, cash: { x: 2.9, z: -4.85 }, compost: { x: 11, z: -1.2 } };

const stallPad = (products, type, cost, req) => ({
  id: type + 'Stall', name: (products[type].one || products[type].name) + ' stall', cost, x: products[type].x, z: products[type].z + 0.2, icon: type, req, stall: type,
});
const hand = (id, name, cost, x, z, hire, req) => ({ id, name, cost, x, z, icon: 'person', req, hire });

// ------------------------------------------------------------------ level 1
const P1 = {
  wheat: { name: 'Wheat', price: 4, accent: 0xe8a820, x: -8.75, z: -13.2 },
  tomato: { name: 'Tomatoes', one: 'Tomato', price: 7, accent: 0xe5483c, x: -5.25, z: -13.2 },
  egg: { name: 'Eggs', one: 'Egg', price: 12, accent: 0xf2a65a, x: -1.75, z: -13.2 },
  milk: { name: 'Milk', price: 20, accent: 0x4b8fe0, x: 1.75, z: -13.2 },
  corn: { name: 'Corn', price: 15, accent: 0x58b86a, x: 5.25, z: -13.2 },
  berry: { name: 'Berries', one: 'Berry', price: 24, accent: 0xe23a75, x: 8.75, z: -13.2 },
};
const LEVEL1 = {
  id: 1, name: 'Barnside Farm', blurb: 'Grow one wheat field into a busy market.',
  tutorial: true,
  bounds: { xMax: 12.5, zMin: -16.5, zMax: 22.5, marketZ0: -15.2, marketZ1: -3.5, laneZ: -9.5, rows: [3, 11.5, 19] },
  theme: { ground: 0xffffff, floor: ['#efe1cd', '#e7d6be'], curb: 0xd6c0a2 },
  ...SHOP,
  products: P1,
  fields: {
    wheat: { x: -6, z: 3, cols: 6, rows: 6, gap: 0.75, regrow: 5 },
    tomato: { x: 6, z: 3, cols: 4, rows: 4, gap: 1.05, regrow: 7 },
    corn: { x: -6, z: 19, cols: 5, rows: 5, gap: 0.9, regrow: 8 },
    berry: { x: 6, z: 19, cols: 4, rows: 4, gap: 1.05, regrow: 9 },
  },
  stations: {
    coop: { kind: 'pen', x: -6.5, z: 11.5, feed: 'wheat', product: 'egg', n: 3, time: 4, animal: 'chicken', house: 'coop' },
    cow: { kind: 'pen', x: 6.5, z: 11.5, feed: 'wheat', product: 'milk', n: 3, time: 5.5, animal: 'cow', house: 'cowshed' },
  },
  start: { field: 'wheat', stall: 'wheat', basket: 6 },
  orders: { max: 3, second: 0.35, secondMax: 2, third: 0 }, patience: 0, maxCustomers: 12,
  models: [...COMMON_MODELS, 'chicken', 'cow', 'coop', 'cowshed', 'tomato_plant', 'corn_plant', 'berry_plant', 'item_tomato', 'item_egg', 'item_milk', 'item_corn', 'item_berry'],
  pads: [
    { id: 'tomatoPatch', name: 'Tomato patch', cost: 30, x: 6, z: 3, icon: 'tomato', req: [], field: 'tomato' },
    stallPad(P1, 'tomato', 20, ['tomatoPatch']),
    { id: 'bag1', name: 'Bigger basket', cost: 50, x: -8, z: -4.85, icon: 'bag', req: ['tomatoStall'], up: { bag: 9 } },
    { id: 'cashier', name: 'Hire a cashier', cost: 120, x: 6, z: -4.85, icon: 'person', req: ['tomatoStall'], hire: { kind: 'cashier' } },
    { id: 'coop', name: 'Chicken coop', cost: 150, x: -6.5, z: 11.5, icon: 'egg', req: ['tomatoStall'], station: 'coop' },
    stallPad(P1, 'egg', 60, ['coop']),
    hand('handWheat', 'Wheat farmhand', 200, -2.5, 3, { kind: 'crop', type: 'wheat' }, ['coop']),
    { id: 'boots', name: 'Faster boots', cost: 180, x: -5.2, z: -4.85, icon: 'boot', req: ['eggStall'], up: { speed: 6.4 } },
    { id: 'cowPen', name: 'Cow barn', cost: 400, x: 6.5, z: 11.5, icon: 'milk', req: ['eggStall'], station: 'cow' },
    stallPad(P1, 'milk', 120, ['cowPen']),
    hand('handTomato', 'Tomato farmhand', 350, 2.5, 3, { kind: 'crop', type: 'tomato' }, ['cowPen']),
    { id: 'bag2', name: 'Huge basket', cost: 400, x: -8, z: -4.85, icon: 'bag', req: ['milkStall', 'bag1'], up: { bag: 13 } },
    { id: 'cornField', name: 'Corn field', cost: 600, x: -6, z: 19, icon: 'corn', req: ['milkStall'], field: 'corn' },
    stallPad(P1, 'corn', 150, ['cornField']),
    hand('handCoop', 'Coop keeper', 500, -2.6, 11.5, { kind: 'ranch', pen: 'coop' }, ['cornField']),
    { id: 'berryPatch', name: 'Berry patch', cost: 900, x: 6, z: 19, icon: 'berry', req: ['cornStall'], field: 'berry' },
    stallPad(P1, 'berry', 250, ['berryPatch']),
    hand('handCow', 'Barn keeper', 700, 2.6, 11.5, { kind: 'ranch', pen: 'cow' }, ['berryPatch']),
    hand('handCorn', 'Corn farmhand', 800, -2.5, 19, { kind: 'crop', type: 'corn' }, ['berryStall']),
    hand('handBerry', 'Berry farmhand', 1000, 2.5, 19, { kind: 'crop', type: 'berry' }, ['berryStall']),
  ],
};

// ------------------------------------------------------------------ level 2
// Bigger and harder: eight products in two rows of stalls (with an aisle up the middle), workshops that turn one product into
// another, customers who order more and give up if a stall stays empty, and a longer upgrade list.
const FRONT = -13.2, BACK = -19.0;
const P2 = {
  wheat: { name: 'Wheat', price: 5, accent: 0xe8a820, x: -6.4, z: FRONT },
  carrot: { name: 'Carrots', one: 'Carrot', price: 9, accent: 0xf08a2e, x: -2.9, z: FRONT },
  bread: { name: 'Bread', price: 18, accent: 0xb9773a, x: 2.9, z: FRONT },
  pumpkin: { name: 'Pumpkins', one: 'Pumpkin', price: 14, accent: 0xe8792b, x: 6.4, z: FRONT },
  wool: { name: 'Wool', price: 22, accent: 0x7f9fd0, x: -6.4, z: BACK },
  sunflower: { name: 'Sunflowers', one: 'Sunflower', price: 12, accent: 0xf4c430, x: -2.9, z: BACK },
  honey: { name: 'Honey', price: 30, accent: 0xe0a020, x: 2.9, z: BACK },
  pie: { name: 'Pies', one: 'Pie', price: 36, accent: 0xd9603a, x: 6.4, z: BACK },
};
const UP = -4.85; // the row of upgrade pads along the front of the market
const LEVEL2 = {
  id: 2, name: 'Sunny Hill', blurb: 'A bigger farm with a bakery, bees and impatient shoppers.',
  tutorial: false,
  intro: 'Shoppers here give up if a stall stays empty!',
  bounds: { xMax: 12.5, zMin: -22.6, zMax: 32.5, marketZ0: -21.2, marketZ1: -3.5, laneZ: -9.5, rows: [3, 11.5, 20, 28.5] },
  theme: { ground: 0xfff3c4, floor: ['#dfe9ee', '#cfdde6'], curb: 0xa9bccb },
  ...SHOP,
  products: P2,
  fields: {
    wheat: { x: -6, z: 3, cols: 6, rows: 6, gap: 0.75, regrow: 5 },
    carrot: { x: 6, z: 3, cols: 5, rows: 5, gap: 0.9, regrow: 6.5 },
    pumpkin: { x: 6, z: 11.5, cols: 4, rows: 4, gap: 1.1, regrow: 9 },
    sunflower: { x: 6, z: 20, cols: 5, rows: 4, gap: 0.95, regrow: 8 },
  },
  stations: {
    bakery: { kind: 'workshop', x: -6.5, z: 11.5, feed: 'wheat', product: 'bread', n: 2, time: 4.5, building: 'bakery', w: 3.6 },
    sheep: { kind: 'pen', x: -6.5, z: 20, feed: 'wheat', product: 'wool', n: 3, time: 6, animal: 'sheep', house: 'cowshed' },
    hive: { kind: 'workshop', x: -6.5, z: 28.5, feed: 'sunflower', product: 'honey', n: 2, time: 6.5, building: 'beehive', w: 3.4 },
    kitchen: { kind: 'workshop', x: 6.5, z: 28.5, feed: 'pumpkin', product: 'pie', n: 2, time: 7, building: 'pie_kitchen', w: 3.6 },
  },
  start: { field: 'wheat', stall: 'wheat', basket: 6 },
  orders: { max: 4, second: 0.5, secondMax: 3, third: 0.2 }, patience: 26, maxCustomers: 14,
  models: [...COMMON_MODELS, 'sheep', 'cowshed', 'beehive', 'bakery', 'pie_kitchen', 'carrot_plant', 'pumpkin_plant', 'sunflower_plant',
    'item_carrot', 'item_pumpkin', 'item_sunflower', 'item_wool', 'item_honey', 'item_bread', 'item_pie'],
  pads: [
    { id: 'carrotPatch', name: 'Carrot patch', cost: 60, x: 6, z: 3, icon: 'carrot', req: [], field: 'carrot' },
    stallPad(P2, 'carrot', 40, ['carrotPatch']),
    { id: 'bag1', name: 'Bigger basket', cost: 90, x: -9.6, z: UP, icon: 'bag', req: ['carrotStall'], up: { bag: 9 } },
    { id: 'cashier', name: 'Hire a cashier', cost: 200, x: 5.4, z: UP, icon: 'person', req: ['carrotStall'], hire: { kind: 'cashier' } },
    { id: 'bakery', name: 'Bakery', cost: 280, x: -6.5, z: 11.5, icon: 'bread', req: ['carrotStall'], station: 'bakery', tip: 'Bring it wheat and it bakes bread' },
    stallPad(P2, 'bread', 100, ['bakery']),
    hand('handWheat', 'Wheat farmhand', 320, -2.5, 3, { kind: 'crop', type: 'wheat' }, ['bakery']),
    { id: 'boots1', name: 'Faster boots', cost: 260, x: -7.2, z: UP, icon: 'boot', req: ['breadStall'], up: { speed: 6.2 } },
    { id: 'pumpkinPatch', name: 'Pumpkin patch', cost: 520, x: 6, z: 11.5, icon: 'pumpkin', req: ['breadStall'], field: 'pumpkin' },
    stallPad(P2, 'pumpkin', 160, ['pumpkinPatch']),
    { id: 'stallSize', name: 'Bigger stalls', cost: 450, x: -4.8, z: UP, icon: 'crate', req: ['pumpkinStall'], up: { stallCap: 16 }, done: 'Stalls now hold 16!' },
    hand('handCarrot', 'Carrot farmhand', 480, 2.5, 3, { kind: 'crop', type: 'carrot' }, ['pumpkinPatch']),
    { id: 'sheepPen', name: 'Sheep pen', cost: 800, x: -6.5, z: 20, icon: 'wool', req: ['pumpkinStall'], station: 'sheep', tip: 'Sheep eat wheat and give wool' },
    stallPad(P2, 'wool', 220, ['sheepPen']),
    { id: 'bag2', name: 'Huge basket', cost: 600, x: -9.6, z: UP, icon: 'bag', req: ['woolStall', 'bag1'], up: { bag: 13 } },
    hand('handBakery', 'Baker', 700, -2.6, 11.5, { kind: 'ranch', pen: 'bakery' }, ['woolStall']),
    { id: 'sunflowerField', name: 'Sunflower field', cost: 1100, x: 6, z: 20, icon: 'sunflower', req: ['woolStall'], field: 'sunflower' },
    stallPad(P2, 'sunflower', 280, ['sunflowerField']),
    hand('handPumpkin', 'Pumpkin farmhand', 800, 2.5, 11.5, { kind: 'crop', type: 'pumpkin' }, ['sunflowerField']),
    { id: 'helperBags', name: 'Helper baskets', cost: 900, x: 7.8, z: UP, icon: 'bag', req: ['sunflowerStall'], up: { helperCap: 7 }, done: 'Helpers now carry 7!' },
    { id: 'beehive', name: 'Beehives', cost: 1500, x: -6.5, z: 28.5, icon: 'honey', req: ['sunflowerStall'], station: 'hive', tip: 'Bees turn sunflowers into honey' },
    stallPad(P2, 'honey', 350, ['beehive']),
    hand('handSheep', 'Shepherd', 1000, -2.6, 20, { kind: 'ranch', pen: 'sheep' }, ['beehive']),
    { id: 'fastTill', name: 'Faster checkout', cost: 900, x: 5.4, z: UP, icon: 'clock', req: ['honeyStall', 'cashier'], up: { payCashier: 0.3 }, done: 'Checkout is twice as fast!' },
    { id: 'pieKitchen', name: 'Pie kitchen', cost: 2000, x: 6.5, z: 28.5, icon: 'pie', req: ['honeyStall'], station: 'kitchen', tip: 'Bring it pumpkins and it bakes pies' },
    stallPad(P2, 'pie', 450, ['pieKitchen']),
    hand('handSunflower', 'Sunflower farmhand', 1200, 2.5, 20, { kind: 'crop', type: 'sunflower' }, ['pieKitchen']),
    { id: 'boots2', name: 'Racing boots', cost: 1100, x: -7.2, z: UP, icon: 'boot', req: ['pieStall', 'boots1'], up: { speed: 7.2 } },
    { id: 'fertilizer', name: 'Rich soil', cost: 1400, x: 10.2, z: UP, icon: 'sprout', req: ['pieStall'], up: { regrow: 0.6 }, done: 'Crops grow much faster!' },
    hand('handHive', 'Beekeeper', 1500, -2.6, 28.5, { kind: 'ranch', pen: 'hive' }, ['pieStall']),
    hand('handKitchen', 'Pie cook', 1700, 2.6, 28.5, { kind: 'ranch', pen: 'kitchen' }, ['pieStall']),
    { id: 'bag3', name: 'Giant basket', cost: 1800, x: -9.6, z: UP, icon: 'bag', req: ['pieStall', 'bag2'], up: { bag: 18 } },
    { id: 'helperBoots', name: 'Helper boots', cost: 1600, x: 7.8, z: UP, icon: 'boot', req: ['pieStall', 'helperBags'], up: { helperSpeed: 5 }, done: 'Helpers walk faster!' },
    { id: 'prices', name: 'Fancy labels', cost: 2500, x: -4.8, z: UP, icon: 'tag', req: ['pieStall', 'stallSize'], up: { price: 1.25 }, done: 'Everything sells for 25% more!' },
  ],
};

export const LEVELS = [LEVEL1, LEVEL2];
/** How many numbered stops the level map shows; the ones past LEVELS.length are "coming soon". */
export const MAP_STOPS = 12;
