import { Order, OrderItem, OrderViewTab } from '../../../types/order';

export type OrderSearchStatusFilter = 'all' | OrderViewTab;

export type OrderMatchField =
  | 'orderNumber'
  | 'studentName'
  | 'transactionRef'
  | 'senderHandle'
  | 'itemName';

export interface OrderSearchResult {
  order: Order;
  tab: OrderViewTab;
  matchedFields: OrderMatchField[];
  matchedItemName?: string;
}

export interface OrderSearchResolvers {
  getStudentName?: (order: Order) => string;
  getItemName?: (item: OrderItem) => string;
}

/**
 * Maps an Order to its logical dashboard view tab.
 */
export function getOrderViewTab(order: Order): OrderViewTab {
  if (order.paymentStatus === 'pendingConfirmation') {
    return 'pending';
  }
  switch (order.operationalStatus) {
    case 'newOrder':
      return 'new';
    case 'preparing':
      return 'preparing';
    case 'ready':
      return 'ready';
    case 'delivered':
      return 'delivered';
  }
}

const ARABIC_INDIC_ZERO = 0x0660;
const EXTENDED_ARABIC_INDIC_ZERO = 0x06f0;

/**
 * Normalizes Arabic/English search strings and converts Arabic/Eastern digits to ASCII digits.
 */
export function normalizeSearchText(input: string): string {
  if (!input) return '';

  let result = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= ARABIC_INDIC_ZERO && code <= ARABIC_INDIC_ZERO + 9) {
      result += String(code - ARABIC_INDIC_ZERO);
    } else if (
      code >= EXTENDED_ARABIC_INDIC_ZERO &&
      code <= EXTENDED_ARABIC_INDIC_ZERO + 9
    ) {
      result += String(code - EXTENDED_ARABIC_INDIC_ZERO);
    } else {
      result += input[i];
    }
  }

  return result
    .replace(/[\u064B-\u065F\u0670]/g, '') // Strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function evaluateOrderMatch(
  order: Order,
  normalizedQuery: string,
  resolvers?: OrderSearchResolvers
): { matchedFields: OrderMatchField[]; matchedItemName?: string; rank: number } | null {
  const queryWithoutHash = normalizedQuery.replace(/^#/, '');
  const matchedFields: OrderMatchField[] = [];
  let matchedItemName: string | undefined;
  let bestRank = 99;

  // 1. Order Number (with or without #)
  const normOrderNum = normalizeSearchText(order.orderNumber);
  const normOrderDigits = normOrderNum.replace(/^#/, '');
  if (
    normOrderNum.includes(normalizedQuery) ||
    (queryWithoutHash.length > 0 && normOrderDigits.includes(queryWithoutHash))
  ) {
    matchedFields.push('orderNumber');
    bestRank = Math.min(
      bestRank,
      normOrderDigits === queryWithoutHash || normOrderNum === normalizedQuery ? 0 : 1
    );
  }

  // 2. InstaPay Transaction Reference (full, prefix, or last-4 digits)
  const normRef = normalizeSearchText(order.transactionRef);
  if (queryWithoutHash.length > 0 && normRef.includes(queryWithoutHash)) {
    matchedFields.push('transactionRef');
    bestRank = Math.min(
      bestRank,
      normRef === queryWithoutHash || normRef.endsWith(queryWithoutHash) ? 1 : 2
    );
  }

  // 3. Student Name (original Arabic + localized name)
  const rawStudent = normalizeSearchText(order.studentName);
  const localizedStudent = resolvers?.getStudentName
    ? normalizeSearchText(resolvers.getStudentName(order))
    : '';
  if (
    rawStudent.includes(normalizedQuery) ||
    (localizedStudent && localizedStudent.includes(normalizedQuery))
  ) {
    matchedFields.push('studentName');
    const isPrefix =
      rawStudent.startsWith(normalizedQuery) ||
      (localizedStudent ? localizedStudent.startsWith(normalizedQuery) : false);
    bestRank = Math.min(bestRank, isPrefix ? 2 : 3);
  }

  // 4. InstaPay Sender Handle
  const normHandle = normalizeSearchText(order.senderHandle);
  if (normHandle.includes(normalizedQuery)) {
    matchedFields.push('senderHandle');
    bestRank = Math.min(bestRank, 3);
  }

  // 5. Order Item Names (original Arabic + localized item name)
  for (const item of order.items) {
    const rawItem = normalizeSearchText(item.name);
    const localizedItemDisplay = resolvers?.getItemName ? resolvers.getItemName(item) : item.name;
    const localizedItem = normalizeSearchText(localizedItemDisplay);
    if (
      rawItem.includes(normalizedQuery) ||
      (localizedItem && localizedItem.includes(normalizedQuery))
    ) {
      matchedFields.push('itemName');
      matchedItemName = localizedItemDisplay;
      bestRank = Math.min(bestRank, 4);
      break;
    }
  }

  if (matchedFields.length === 0) {
    return null;
  }

  return { matchedFields, matchedItemName, rank: bestRank };
}

/**
 * Searches orders across order number, student name, InstaPay reference,
 * sender handle, and item names, filtered by status tab.
 */
export function searchOrders(
  orders: Order[],
  query: string,
  statusFilter: OrderSearchStatusFilter = 'all',
  resolvers?: OrderSearchResolvers
): OrderSearchResult[] {
  const normalizedQuery = normalizeSearchText(query);

  const candidates = orders.filter((order) => {
    if (statusFilter === 'all') return true;
    return getOrderViewTab(order) === statusFilter;
  });

  if (!normalizedQuery) {
    return [...candidates]
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((order) => ({
        order,
        tab: getOrderViewTab(order),
        matchedFields: [],
      }));
  }

  const scored: Array<{ result: OrderSearchResult; rank: number }> = [];

  for (const order of candidates) {
    const match = evaluateOrderMatch(order, normalizedQuery, resolvers);
    if (match) {
      scored.push({
        rank: match.rank,
        result: {
          order,
          tab: getOrderViewTab(order),
          matchedFields: match.matchedFields,
          matchedItemName: match.matchedItemName,
        },
      });
    }
  }

  return scored
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.result.order.createdAt - b.result.order.createdAt;
    })
    .map((entry) => entry.result);
}

/**
 * Computes live match counts per status filter pill for a given search query.
 */
export function getSearchTabCounts(
  orders: Order[],
  query: string,
  resolvers?: OrderSearchResolvers
): Record<OrderSearchStatusFilter, number> {
  const counts: Record<OrderSearchStatusFilter, number> = {
    all: 0,
    pending: 0,
    new: 0,
    preparing: 0,
    ready: 0,
    delivered: 0,
  };

  const results = searchOrders(orders, query, 'all', resolvers);
  counts.all = results.length;
  for (const r of results) {
    counts[r.tab] += 1;
  }

  return counts;
}
