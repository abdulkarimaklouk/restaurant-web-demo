import { MenuItem } from '../../../types/menu';
import { Order, OrderItem } from '../../../types/order';
import { calculateCoins } from '../../../utils/calculateCoins';

export interface SimulatedStudentProfile {
  nameAr: string;
  nameEn: string;
  facultyAr: string;
  senderHandle: string;
}

export const SIMULATED_STUDENTS: SimulatedStudentProfile[] = [
  {
    nameAr: 'أحمد سمير',
    nameEn: 'Ahmed Samir',
    facultyAr: 'هندسة حاسبات',
    senderHandle: 'ahmed.samir@instapay',
  },
  {
    nameAr: 'ندى حسن',
    nameEn: 'Nada Hassan',
    facultyAr: 'طب أسنان',
    senderHandle: 'nada.hassan@instapay',
  },
  {
    nameAr: 'طارق نبيل',
    nameEn: 'Tarek Nabil',
    facultyAr: 'تجارة وإدارة',
    senderHandle: 'tarek.nabil@instapay',
  },
  {
    nameAr: 'مريم عماد',
    nameEn: 'Mariam Emad',
    facultyAr: 'صيدلة',
    senderHandle: 'mariam.emad@instapay',
  },
  {
    nameAr: 'زياد وليد',
    nameEn: 'Ziad Waleed',
    facultyAr: 'علوم حاسب',
    senderHandle: 'ziad.waleed@instapay',
  },
  {
    nameAr: 'ياسمين أشرف',
    nameEn: 'Yasmin Ashraf',
    facultyAr: 'هندسة مدنية',
    senderHandle: 'yasmin.ashraf@instapay',
  },
  {
    nameAr: 'رامي فؤاد',
    nameEn: 'Ramy Fouad',
    facultyAr: 'إعلام واتصال',
    senderHandle: 'ramy.fouad@instapay',
  },
  {
    nameAr: 'دينا شريف',
    nameEn: 'Dina Sherif',
    facultyAr: 'اقتصاد وعلوم سياسية',
    senderHandle: 'dina.sherif@instapay',
  },
];

export const SIMULATED_NOTES: string[] = [
  'الرجاء تسليم الأكل ساخناً',
  'بدون شطة من فضلك',
  'إضافة مناديل وصوص إضافي',
  'بدون بصل من فضلك',
];

export type SimulateOrderFailureReason = 'no_available_items';

export interface SimulateOrderResult {
  success: boolean;
  order?: Order;
  errorCode?: SimulateOrderFailureReason;
}

/**
 * Computes the next sequential order ID number from existing orders (starting >= 1051).
 */
export function getNextOrderSequence(existingOrders: Order[]): number {
  let maxId = 1050;
  for (const order of existingOrders) {
    const parsed = parseInt(String(order.id).replace(/\D/g, ''), 10);
    if (!isNaN(parsed) && parsed > maxId) {
      maxId = parsed;
    }
  }
  return maxId + 1;
}

/**
 * Generates a unique 12-digit numeric mock InstaPay reference that does not collide
 * with any transaction reference already present in existingOrders.
 */
export function generateUniqueTransactionRef(
  existingOrders: Order[],
  randomFn: () => number = Math.random
): string {
  const existingRefs = new Set(existingOrders.map((o) => o.transactionRef));

  for (let attempt = 0; attempt < 50; attempt++) {
    // First digit 1-9 to ensure a crisp 12-digit number with no leading zero ambiguity
    const firstDigit = Math.floor(randomFn() * 9) + 1;
    let ref = String(firstDigit);
    for (let i = 0; i < 11; i++) {
      ref += String(Math.floor(randomFn() * 10));
    }
    if (!existingRefs.has(ref)) {
      return ref;
    }
  }

  // Guaranteed deterministic fallback: 12 digits derived from timestamp + salt
  const fallback = String(Date.now()).slice(-12).padStart(12, '9');
  return existingRefs.has(fallback) ? `${fallback.slice(0, 11)}${(Number(fallback[11]) + 1) % 10}` : fallback;
}

/**
 * Creates a simulated pending-payment order using ONLY currently available menu items.
 * Item names and prices are copied as immutable snapshots into the order.
 */
export function createSimulatedOrder(
  existingOrders: Order[],
  menuItems: MenuItem[],
  now: number = Date.now(),
  randomFn: () => number = Math.random
): SimulateOrderResult {
  const availableItems = menuItems.filter((item) => item.isAvailable);
  if (availableItems.length === 0) {
    return {
      success: false,
      errorCode: 'no_available_items',
    };
  }

  // Pick between 1 and min(4, availableItems.length) distinct items
  const maxDistinct = Math.min(4, availableItems.length);
  const itemCount = Math.floor(randomFn() * maxDistinct) + 1;

  // Fisher-Yates shuffle on shallow copy to pick distinct available items
  const pool = [...availableItems];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const pickedMenuItems = pool.slice(0, itemCount);

  const nextSeq = getNextOrderSequence(existingOrders);
  const orderId = String(nextSeq);
  const orderNumber = `#${nextSeq}`;

  // Build immutable order item snapshots (editing menu later never rewrites these)
  const items: OrderItem[] = pickedMenuItems.map((menuItem, idx) => {
    const quantity = Math.floor(randomFn() * 3) + 1; // 1 to 3
    const unitPrice = menuItem.price;
    return {
      id: `sim-${orderId}-${idx + 1}`,
      name: menuItem.name.ar,
      nameEn: menuItem.name.en,
      quantity,
      unitPrice,
      lineTotal: Math.round(quantity * unitPrice * 100) / 100,
    };
  });

  const total = Math.round(items.reduce((sum, it) => sum + it.lineTotal, 0) * 100) / 100;
  const coins = calculateCoins(total);

  const student =
    SIMULATED_STUDENTS[Math.floor(randomFn() * SIMULATED_STUDENTS.length)];
  const includeNote = randomFn() < 0.4;
  const studentNote = includeNote
    ? SIMULATED_NOTES[Math.floor(randomFn() * SIMULATED_NOTES.length)]
    : undefined;

  const transactionRef = generateUniqueTransactionRef(existingOrders, randomFn);

  const order: Order = {
    id: orderId,
    orderNumber,
    studentName: student.nameAr,
    studentFaculty: student.facultyAr,
    createdAt: now,
    formattedRelativeTime: 'الآن',
    items,
    total,
    coins,
    paymentStatus: 'pendingConfirmation',
    operationalStatus: 'newOrder',
    transactionRef,
    senderHandle: student.senderHandle,
    studentNote,
    hasReceipt: true,
  };

  return {
    success: true,
    order,
  };
}
