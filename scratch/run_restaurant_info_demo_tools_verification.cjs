const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const outDir = path.resolve(__dirname, 'compiled_demo_info_cjs');
fs.rmSync(outDir, { recursive: true, force: true });

// Compile live TypeScript modules to CJS for behavioral verification
execSync(
  `npx.cmd tsc --module commonjs --target ES2020 --esModuleInterop --resolveJsonModule --moduleResolution node --skipLibCheck --jsx react-jsx --outDir "${outDir}" ` +
    'src/data/restaurantInfoStore.ts ' +
    'src/data/demoToolsStore.ts ' +
    'src/data/menuStore.ts ' +
    'src/data/mockStore.ts ' +
    'src/data/seedOrders.ts ' +
    'src/features/demo-tools/utils/simulateOrder.ts ' +
    'src/features/orders/orderTransitions.ts ' +
    'src/utils/calculateCoins.ts',
  { stdio: 'pipe' }
);

fs.writeFileSync(path.join(outDir, 'package.json'), JSON.stringify({ type: 'commonjs' }));

// Mock localStorage & window before importing stores
const mockStorage = {
  store: {},
  getItem(k) {
    return Object.prototype.hasOwnProperty.call(this.store, k) ? this.store[k] : null;
  },
  setItem(k, v) {
    this.store[k] = String(v);
  },
  removeItem(k) {
    delete this.store[k];
  },
  clear() {
    this.store = {};
  },
};

global.window = { localStorage: mockStorage };

const {
  RestaurantInfoStore,
  STORAGE_KEY_RESTAURANT_INFO,
  validateRestaurantInfo,
} = require(path.join(outDir, 'data/restaurantInfoStore.js'));

const {
  DemoToolsStore,
  STORAGE_KEY_DEMO_TOOLS,
} = require(path.join(outDir, 'data/demoToolsStore.js'));

const { INITIAL_MENU_ITEMS } = require(path.join(outDir, 'data/menuStore.js'));
const { orderStore } = require(path.join(outDir, 'data/mockStore.js'));
const { getInitialOrders } = require(path.join(outDir, 'data/seedOrders.js'));
const {
  createSimulatedOrder,
  generateUniqueTransactionRef,
  getNextOrderSequence,
} = require(path.join(outDir, 'features/demo-tools/utils/simulateOrder.js'));
const { calculateCoins } = require(path.join(outDir, 'utils/calculateCoins.js'));

let passed = 0;
let failed = 0;

function assert(cond, num, label, detail = '') {
  if (cond) {
    passed++;
    console.log(`[PASS] Test ${num}: ${label}`);
  } else {
    failed++;
    console.error(`[FAIL] Test ${num}: ${label}${detail ? ' -> ' + detail : ''}`);
  }
}

console.log('========================================================================');
console.log('RESTAURANT INFO PERSISTENCE & DEMO TOOLS: UNIT VERIFICATION');
console.log('========================================================================\n');

// --- Restaurant Info Store Tests ---
mockStorage.clear();
const infoStore1 = new RestaurantInfoStore();
const defaultInfo = infoStore1.getInfo();
assert(
  !infoStore1.hasCustomInfo() &&
    Boolean(defaultInfo.phone) &&
    Boolean(defaultInfo.address) &&
    Boolean(defaultInfo.whatsapp) &&
    defaultInfo.email === 'contact@goodfood-campus.eg',
  1,
  'RestaurantInfoStore provides valid default contact fields when storage is empty'
);

let infoNotifications = 0;
const unsubInfo = infoStore1.subscribe(() => {
  infoNotifications++;
});

const savedOk = infoStore1.updateInfo({
  phone: ' 0111 999 8888 ',
  address: ' مبنى الهندسة - الدور الأرضي ',
  whatsapp: ' 0111 999 8888 ',
  email: ' campus@goodfood.eg ',
});
const persistedRaw = mockStorage.getItem(STORAGE_KEY_RESTAURANT_INFO);
const infoStoreReloaded = new RestaurantInfoStore();
assert(
  savedOk &&
    infoNotifications === 1 &&
    infoStore1.hasCustomInfo() &&
    persistedRaw !== null &&
    infoStoreReloaded.getInfo().phone === '0111 999 8888' &&
    infoStoreReloaded.getInfo().address === 'مبنى الهندسة - الدور الأرضي' &&
    infoStoreReloaded.getInfo().email === 'campus@goodfood.eg',
  2,
  'RestaurantInfoStore trims, persists to localStorage, notifies subscribers, and restores across reload'
);

const badEmailSaved = infoStore1.updateInfo({
  phone: '0111 999 8888',
  address: 'Valid Address',
  whatsapp: '0111 999 8888',
  email: 'invalid-email',
});
const emptyFieldSaved = infoStore1.updateInfo({
  phone: '   ',
  address: 'Valid Address',
  whatsapp: '0111 999 8888',
  email: 'valid@example.com',
});
assert(
  !badEmailSaved &&
    !emptyFieldSaved &&
    infoStore1.getInfo().email === 'campus@goodfood.eg' &&
    validateRestaurantInfo({ phone: '123', address: 'a', whatsapp: '123', email: 'bad' }) === null,
  3,
  'RestaurantInfoStore rejects invalid email or empty fields without mutating saved data'
);

mockStorage.setItem(STORAGE_KEY_RESTAURANT_INFO, '{corrupted-json');
const infoStoreCorrupt = new RestaurantInfoStore();
assert(
  !infoStoreCorrupt.hasCustomInfo() &&
    infoStoreCorrupt.getInfo().email === 'contact@goodfood-campus.eg',
  4,
  'RestaurantInfoStore recovers safely from corrupted JSON in localStorage'
);

mockStorage.clear();
infoStore1.updateInfo({
  phone: '0122 333 4444',
  address: 'Counter 9',
  whatsapp: '0122 333 4444',
  email: 'test@campus.eg',
});
infoStore1.resetToDefault();
unsubInfo();
assert(
  !infoStore1.hasCustomInfo() &&
    mockStorage.getItem(STORAGE_KEY_RESTAURANT_INFO) === null &&
    infoStore1.getInfo().email === 'contact@goodfood-campus.eg',
  5,
  'RestaurantInfoStore resetToDefault removes localStorage entry and restores defaults'
);

// --- Demo Tools Store Tests ---
mockStorage.clear();
const demoStore1 = new DemoToolsStore();
assert(
  demoStore1.getSettings().soundEnabled === true,
  6,
  'DemoToolsStore defaults soundEnabled to true'
);

let demoSubCalls = 0;
const unsubDemo = demoStore1.subscribe(() => {
  demoSubCalls++;
});
demoStore1.setSoundEnabled(false);
const demoStoreReloaded = new DemoToolsStore();
assert(
  demoSubCalls === 1 &&
    demoStoreReloaded.getSettings().soundEnabled === false &&
    JSON.parse(mockStorage.getItem(STORAGE_KEY_DEMO_TOOLS)).soundEnabled === false,
  7,
  'DemoToolsStore persists soundEnabled toggle to localStorage and restores across reload'
);

mockStorage.setItem(STORAGE_KEY_DEMO_TOOLS, 'not-valid-json');
const demoStoreCorrupt = new DemoToolsStore();
assert(
  demoStoreCorrupt.getSettings().soundEnabled === true,
  8,
  'DemoToolsStore falls back cleanly to soundEnabled=true on corrupted storage'
);

demoStore1.resetToDefault();
unsubDemo();
assert(
  demoStore1.getSettings().soundEnabled === true &&
    mockStorage.getItem(STORAGE_KEY_DEMO_TOOLS) === null,
  9,
  'DemoToolsStore resetToDefault clears storage and restores soundEnabled=true'
);

// --- Order Simulation Tests ---
const seedOrders = getInitialOrders();
assert(
  getNextOrderSequence(seedOrders) === 1051,
  10,
  'getNextOrderSequence produces 1051 after initial seed orders (#1041..#1050)'
);

const unavailableMenu = INITIAL_MENU_ITEMS.map((item) => ({
  ...item,
  isAvailable: false,
}));
const blockedResult = createSimulatedOrder(seedOrders, unavailableMenu);
assert(
  !blockedResult.success && blockedResult.errorCode === 'no_available_items',
  11,
  'createSimulatedOrder cleanly returns no_available_items when zero menu items are available'
);

// Run 50 simulated orders against INITIAL_MENU_ITEMS (where menu-item-5 Caesar Salad is unavailable)
let allValidStructure = true;
let usedUnavailable = false;
let duplicateItemsInSingleOrder = false;
const generatedRefs = new Set(seedOrders.map((o) => o.transactionRef));
let refCollision = false;
let rollingOrders = [...seedOrders];

for (let i = 0; i < 50; i++) {
  const res = createSimulatedOrder(rollingOrders, INITIAL_MENU_ITEMS, 1700000000000 + i * 1000);
  if (!res.success || !res.order) {
    allValidStructure = false;
    break;
  }
  const o = res.order;
  if (
    o.paymentStatus !== 'pendingConfirmation' ||
    o.operationalStatus !== 'newOrder' ||
    !/^\d{12}$/.test(o.transactionRef) ||
    o.items.length < 1 ||
    o.items.length > 4
  ) {
    allValidStructure = false;
  }
  if (generatedRefs.has(o.transactionRef)) {
    refCollision = true;
  }
  generatedRefs.add(o.transactionRef);

  const itemNamesSeen = new Set();
  let sumTotal = 0;
  for (const it of o.items) {
    if (it.name === 'سلطة سيزر' || it.nameEn === 'Caesar Salad') {
      usedUnavailable = true;
    }
    if (itemNamesSeen.has(it.name)) {
      duplicateItemsInSingleOrder = true;
    }
    itemNamesSeen.add(it.name);
    if (it.quantity < 1 || it.quantity > 3 || it.lineTotal !== it.quantity * it.unitPrice) {
      allValidStructure = false;
    }
    sumTotal += it.lineTotal;
  }
  if (o.total !== sumTotal || o.coins !== calculateCoins(o.total)) {
    allValidStructure = false;
  }

  rollingOrders.push(o);
}

assert(
  allValidStructure && !usedUnavailable && !duplicateItemsInSingleOrder && !refCollision,
  12,
  '50 simulated orders use only available distinct items (1-4), qty 1-3, valid totals/coins, pendingConfirmation, and unique 12-digit refs'
);

// Snapshot immutability test: mutating menu after simulating order must NOT mutate simulated order items
const mutableMenu = INITIAL_MENU_ITEMS.map((item) => ({
  ...item,
  name: { ...item.name },
}));
const snapRes = createSimulatedOrder(seedOrders, mutableMenu);
const originalSnapName = snapRes.order.items[0].name;
const originalSnapPrice = snapRes.order.items[0].unitPrice;
mutableMenu.forEach((m) => {
  m.name.ar = 'اسم معدل';
  m.price = 9999;
});
assert(
  snapRes.order.items[0].name === originalSnapName &&
    snapRes.order.items[0].unitPrice === originalSnapPrice,
  13,
  'Simulated order preserves immutable item name and unitPrice snapshots independent of later menu edits'
);

// Unique transaction ref collision avoidance test
const fakeRef = generateUniqueTransactionRef(seedOrders, () => 0.5);
assert(
  /^\d{12}$/.test(fakeRef) && !seedOrders.some((o) => o.transactionRef === fakeRef),
  14,
  'generateUniqueTransactionRef always produces a unique 12-digit numeric string'
);

// MockOrderStore addOrder & resetToSeed integration test
orderStore.resetToSeed();
const initialCount = orderStore.getOrders().length;
const initialPending = orderStore.getCounts().pending;
const addedSim = createSimulatedOrder(orderStore.getOrders(), INITIAL_MENU_ITEMS);
orderStore.addOrder(addedSim.order);
const afterAddCount = orderStore.getOrders().length;
const afterAddPending = orderStore.getCounts().pending;
orderStore.resetToSeed();
const afterResetCounts = orderStore.getCounts();
assert(
  initialCount === 10 &&
    initialPending === 2 &&
    afterAddCount === 11 &&
    afterAddPending === 3 &&
    orderStore.getOrders().length === 10 &&
    afterResetCounts.pending === 2 &&
    afterResetCounts.new === 2 &&
    afterResetCounts.preparing === 2 &&
    afterResetCounts.ready === 1 &&
    afterResetCounts.delivered === 3,
  15,
  'orderStore.addOrder increments pending count (2 -> 3) and resetToSeed restores exact 10 initial seed orders'
);

fs.rmSync(outDir, { recursive: true, force: true });

console.log('\n========================================================================');
console.log(`VERIFICATION SUMMARY: ${passed} / ${passed + failed} TESTS PASSED`);
console.log('========================================================================');
process.exit(failed === 0 ? 0 : 1);
