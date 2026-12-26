import { Order, OrderViewTab } from '../../../types/order';
import { NotificationPreferences } from '../../../data/notificationsStore';

export type NotificationKind = 'pending_payment' | 'payment_confirmed' | 'order_ready';

export type NotificationFilter = 'all' | 'unread' | 'payments';

export interface OrderNotificationItem {
  id: string;
  orderId: string;
  orderNumber: string;
  studentName: string;
  transactionRef: string;
  total: number;
  createdAt: number;
  kind: NotificationKind;
  targetTab: OrderViewTab;
  isRead: boolean;
}

const KIND_PRIORITY: Record<NotificationKind, number> = {
  pending_payment: 0,
  payment_confirmed: 1,
  order_ready: 2,
};

/**
 * Returns true if all notification channels are disabled in Settings.
 */
export function areAllNotificationsMuted(preferences: NotificationPreferences): boolean {
  return !preferences.newOrdersEnabled && !preferences.paymentConfirmationsEnabled;
}

/**
 * Derives live, actionable notifications from the current orders pipeline,
 * filtered by active user notification preferences and annotated with read state.
 */
export function buildNotificationsFeed(
  orders: Order[],
  preferences: NotificationPreferences,
  readIds: Iterable<string>
): OrderNotificationItem[] {
  const readSet = readIds instanceof Set ? readIds : new Set(readIds);
  const feed: OrderNotificationItem[] = [];

  for (const order of orders) {
    if (order.paymentStatus === 'pendingConfirmation') {
      if (preferences.newOrdersEnabled) {
        const id = `notif-pending-${order.id}`;
        feed.push({
          id,
          orderId: order.id,
          orderNumber: order.orderNumber,
          studentName: order.studentName,
          transactionRef: order.transactionRef,
          total: order.total,
          createdAt: order.createdAt,
          kind: 'pending_payment',
          targetTab: 'pending',
          isRead: readSet.has(id),
        });
      }
    } else if (order.operationalStatus === 'newOrder') {
      if (preferences.paymentConfirmationsEnabled) {
        const id = `notif-confirmed-${order.id}`;
        feed.push({
          id,
          orderId: order.id,
          orderNumber: order.orderNumber,
          studentName: order.studentName,
          transactionRef: order.transactionRef,
          total: order.total,
          createdAt: order.createdAt,
          kind: 'payment_confirmed',
          targetTab: 'new',
          isRead: readSet.has(id),
        });
      }
    } else if (order.operationalStatus === 'ready') {
      if (preferences.newOrdersEnabled) {
        const id = `notif-ready-${order.id}`;
        feed.push({
          id,
          orderId: order.id,
          orderNumber: order.orderNumber,
          studentName: order.studentName,
          transactionRef: order.transactionRef,
          total: order.total,
          createdAt: order.createdAt,
          kind: 'order_ready',
          targetTab: 'ready',
          isRead: readSet.has(id),
        });
      }
    }
  }

  return feed.sort((a, b) => {
    const priorityDiff = KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind];
    if (priorityDiff !== 0) return priorityDiff;
    return a.createdAt - b.createdAt;
  });
}

/**
 * Filters a notification feed by category chip ('all', 'unread', or 'payments').
 */
export function filterNotifications(
  items: OrderNotificationItem[],
  filter: NotificationFilter
): OrderNotificationItem[] {
  if (filter === 'unread') {
    return items.filter((item) => !item.isRead);
  }
  if (filter === 'payments') {
    return items.filter(
      (item) => item.kind === 'pending_payment' || item.kind === 'payment_confirmed'
    );
  }
  return items;
}

/**
 * Counts unread items in the notification feed.
 */
export function getUnreadNotificationCount(items: OrderNotificationItem[]): number {
  let count = 0;
  for (const item of items) {
    if (!item.isRead) count++;
  }
  return count;
}
