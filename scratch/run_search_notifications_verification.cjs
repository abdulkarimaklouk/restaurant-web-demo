const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const outDir = path.resolve(__dirname, 'compiled_search_notifications_cjs');
fs.rmSync(outDir, { recursive: true, force: true });

// Compile live TypeScript modules to CJS for behavioral verification
execSync(
  `npx.cmd tsc --module commonjs --target ES2020 --esModuleInterop --moduleResolution node --skipLibCheck --jsx react-jsx --outDir "${outDir}" ` +
    'src/features/orders/utils/orderSearch.ts ' +
    'src/features/notifications/utils/notificationsFeed.ts ' +
    'src/data/notificationsStore.ts ' +
    'src/data/seedOrders.ts ' +
    'src/utils/calculateCoins.ts',
  { stdio: 'pipe' }
);

// Mark compiled output directory as CommonJS so Node loads .js files as CJS
fs.writeFileSync(path.join(outDir, 'package.json'), JSON.stringify({ type: 'commonjs' }));

// Mock localStorage & window before importing store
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
  normalizeSearchText,
  searchOrders,
  getSearchTabCounts,
  getOrderViewTab,
} = require(path.join(outDir, 'features/orders/utils/orderSearch.js'));

const {
  buildNotificationsFeed,
  filterNotifications,
  getUnreadNotificationCount,
  areAllNotificationsMuted,
} = require(path.join(outDir, 'features/notifications/utils/notificationsFeed.js'));

const {
  notificationsStore,
  STORAGE_KEY_READ_NOTIFICATIONS,
} = require(path.join(outDir, 'data/notificationsStore.js'));

const { getInitialOrders } = require(path.join(outDir, 'data/seedOrders.js'));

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
console.log('ORDER SEARCH & INTERACTIVE NOTIFICATIONS CENTER: UNIT VERIFICATION');
console.log('========================================================================\n');

const orders = getInitialOrders();
const enStudents = {
  'يوسف أحمد': 'Youssef Ahmed',
  'سارة إبراهيم': 'Sara Ibrahim',
  'علي محمود': 'Ali Mahmoud',
  'منى أحمد': 'Mona Ahmed',
};
const enItems = {
  's-1': 'Chicken Shawarma',
  'm-1': 'Koshari Meal',
  'm-2': 'Grilled Chicken Meal',
};
const resolvers = {
  getStudentName: (o) => enStudents[o.studentName] || o.studentName,
  getItemName: (it) => enItems[it.id] || it.name,
};

// 1. Arabic/Indic digits & Hamza/Ta-Marbuta normalization
assert(
  normalizeSearchText('١٠٤٤') === '1044' &&
    normalizeSearchText('سارة إِبْرَاهِيم') === 'ساره ابراهيم' &&
    normalizeSearchText('يوسف أحمد') === 'يوسف احمد',
  1,
  'normalizeSearchText converts Arabic-Indic digits and normalizes Alef/Ta-Marbuta/diacritics'
);

// 2. Search by order number with and without '#' and Arabic digits
const rByNum1 = searchOrders(orders, '1044', 'all', resolvers);
const rByNum2 = searchOrders(orders, '#1044', 'all', resolvers);
const rByNumAr = searchOrders(orders, '١٠٤٤', 'all', resolvers);
assert(
  rByNum1.length === 1 &&
    rByNum1[0].order.id === '1044' &&
    rByNum1[0].matchedFields.includes('orderNumber') &&
    rByNum2.length === 1 &&
    rByNumAr.length === 1,
  2,
  'Search matches order number with plain digits, # prefix, and Arabic-Indic digits'
);

// 3. Search by InstaPay last 4 digits
const rByRefTail = searchOrders(orders, '9281', 'all', resolvers);
assert(
  rByRefTail.length === 1 &&
    rByRefTail[0].order.id === '1044' &&
    rByRefTail[0].matchedFields.includes('transactionRef'),
  3,
  'Search matches order by last 4 digits of InstaPay transaction reference (9281 -> #1044)'
);

// 4. Search by full InstaPay reference
const rByFullRef = searchOrders(orders, '472019385621', 'all', resolvers);
assert(
  rByFullRef.length === 1 &&
    rByFullRef[0].order.id === '1045' &&
    rByFullRef[0].tab === 'pending',
  4,
  'Search matches order by full 12-digit InstaPay reference (472019385621 -> #1045)'
);

// 5. Search by Arabic student name with normalized Ta-Marbuta ('ساره' -> 'سارة إبراهيم')
const rByArName = searchOrders(orders, 'ساره', 'all', resolvers);
assert(
  rByArName.length === 1 &&
    rByArName[0].order.id === '1045' &&
    rByArName[0].matchedFields.includes('studentName'),
  5,
  'Search matches Arabic student name even with Ta-Marbuta normalization (ساره -> سارة إبراهيم)'
);

// 6. Search by localized English student name ('Youssef' -> #1044)
const rByEnName = searchOrders(orders, 'youssef', 'all', resolvers);
assert(
  rByEnName.length === 1 && rByEnName[0].order.id === '1044',
  6,
  'Search matches localized English student name case-insensitively'
);

// 7. Search by InstaPay sender handle
const rByHandle = searchOrders(orders, 'omar.khaled@instapay', 'all', resolvers);
assert(
  rByHandle.length === 1 &&
    rByHandle[0].order.id === '1047' &&
    rByHandle[0].matchedFields.includes('senderHandle'),
  7,
  'Search matches InstaPay sender handle accurately'
);

// 8. Search by item name (Arabic and English)
const rByItemAr = searchOrders(orders, 'شاورما', 'all', resolvers);
const rByItemEn = searchOrders(orders, 'shawarma', 'all', resolvers);
assert(
  rByItemAr.length === 2 &&
    rByItemEn.length === 2 &&
    rByItemAr.every((r) => r.matchedFields.includes('itemName')),
  8,
  'Search matches order line items in both Arabic and English (شاورما / shawarma -> 2 orders)'
);

// 9. Status filter restricts results and live tab counts are accurate
const countsForShawarma = getSearchTabCounts(orders, 'شاورما', resolvers);
const preparingShawarma = searchOrders(orders, 'شاورما', 'preparing', resolvers);
assert(
  countsForShawarma.all === 2 &&
    countsForShawarma.pending === 1 &&
    countsForShawarma.preparing === 1 &&
    preparingShawarma.length === 1 &&
    preparingShawarma[0].order.id === '1048',
  9,
  'Status filters and live tab counts match expected breakdown across tabs'
);

// 10. Empty query returns all orders sorted oldest-first and respects tab filter
const allPending = searchOrders(orders, '', 'pending', resolvers);
assert(
  allPending.length === 2 &&
    allPending[0].order.createdAt <= allPending[1].order.createdAt &&
    getOrderViewTab(allPending[0].order) === 'pending',
  10,
  'Empty query returns status-filtered orders sorted oldest-first'
);

// 11. Build notifications feed from seed orders with default preferences
const defaultPrefs = { newOrdersEnabled: true, paymentConfirmationsEnabled: true };
const feed = buildNotificationsFeed(orders, defaultPrefs, []);
assert(
  feed.length === 5 &&
    feed.filter((n) => n.kind === 'pending_payment').length === 2 &&
    feed.filter((n) => n.kind === 'payment_confirmed').length === 2 &&
    feed.filter((n) => n.kind === 'order_ready').length === 1 &&
    feed[0].kind === 'pending_payment' &&
    feed[1].kind === 'pending_payment',
  11,
  'Notifications feed derives 5 live actionable alerts prioritized with pending payments first'
);

// 12. Notification preference filtering respects paymentConfirmationsEnabled=false
const feedNoPayConfirm = buildNotificationsFeed(
  orders,
  { newOrdersEnabled: true, paymentConfirmationsEnabled: false },
  []
);
assert(
  feedNoPayConfirm.length === 3 &&
    feedNoPayConfirm.every((n) => n.kind !== 'payment_confirmed'),
  12,
  'Disabling paymentConfirmationsEnabled excludes payment_confirmed alerts from feed'
);

// 13. All muted detection works when both channels are disabled
const mutedPrefs = { newOrdersEnabled: false, paymentConfirmationsEnabled: false };
const mutedFeed = buildNotificationsFeed(orders, mutedPrefs, []);
assert(
  areAllNotificationsMuted(mutedPrefs) === true && mutedFeed.length === 0,
  13,
  'Disabling both notification channels reports muted state and returns empty feed'
);

// 14. Read state tracking persists to localStorage and updates unread count
notificationsStore.clearReadState();
let subCalls = 0;
const unsub = notificationsStore.subscribe(() => {
  subCalls++;
});
notificationsStore.markAsRead('notif-pending-1044');
notificationsStore.markAsRead('notif-pending-1044'); // idempotent check
const feedAfterOneRead = buildNotificationsFeed(
  orders,
  defaultPrefs,
  notificationsStore.getReadIds()
);
const unreadOnly = filterNotifications(feedAfterOneRead, 'unread');
const paymentsOnly = filterNotifications(feedAfterOneRead, 'payments');
assert(
  subCalls === 1 &&
    getUnreadNotificationCount(feedAfterOneRead) === 4 &&
    unreadOnly.length === 4 &&
    paymentsOnly.length === 4 &&
    JSON.parse(mockStorage.getItem(STORAGE_KEY_READ_NOTIFICATIONS)).includes('notif-pending-1044'),
  14,
  'markAsRead is idempotent, persists to localStorage, and updates unread/payments filters accurately'
);

// 15. Mark all as read marks all active feed IDs and clears unread badge
notificationsStore.markAllAsRead(feed.map((n) => n.id));
const feedAllRead = buildNotificationsFeed(
  orders,
  defaultPrefs,
  notificationsStore.getReadIds()
);
unsub();
assert(
  getUnreadNotificationCount(feedAllRead) === 0 &&
    filterNotifications(feedAllRead, 'unread').length === 0,
  15,
  'markAllAsRead marks every active notification read and drops unread count to 0'
);

// 16. Resetting notificationsStore clears read notifications storage cleanly
notificationsStore.resetToDefault();
assert(
  notificationsStore.getReadIds().length === 0 &&
    mockStorage.getItem(STORAGE_KEY_READ_NOTIFICATIONS) === null,
  16,
  'resetToDefault clears both preferences and persisted read notification state'
);

// Cleanup temp compiled folder
fs.rmSync(outDir, { recursive: true, force: true });

console.log('\n========================================================================');
console.log(`VERIFICATION SUMMARY: ${passed} / ${passed + failed} TESTS PASSED`);
console.log('========================================================================');
process.exit(failed === 0 ? 0 : 1);
