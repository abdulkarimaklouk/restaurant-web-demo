import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { MobileAppShell } from '../components/layout/MobileAppShell';
import { TopHeader } from '../components/layout/TopHeader';
import { BottomNavigation, NavTab } from '../components/layout/BottomNavigation';
import { OrdersPage, OrderDeepLinkRequest } from '../features/orders/OrdersPage';
import { OrderSearchDialog } from '../features/orders/components/OrderSearchDialog';
import { NotificationsCenterDialog } from '../features/notifications/components/NotificationsCenterDialog';
import {
  OrderNotificationItem,
  buildNotificationsFeed,
  getUnreadNotificationCount,
} from '../features/notifications/utils/notificationsFeed';
import { MenuPage } from '../features/menu/MenuPage';
import { AnalyticsPage } from '../features/analytics/AnalyticsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { Toast, ToastProps } from '../components/ui/Toast';
import { useOrderStore } from '../data/mockStore';
import { useNotificationsStore } from '../data/notificationsStore';
import { menuSettingsStore } from '../data/menuSettingsStore';
import { Order, OrderViewTab } from '../types/order';
import i18n from '../i18n';
import '../styles/global.css';

export function getNotificationMessage(
  pendingCount: number,
  translate?: (key: string, opts?: any) => string
): string {
  const t = translate || ((key: string, opts?: any) => String(i18n.t(key, opts)));

  if (pendingCount <= 0) {
    return String(t('common:notifications.none'));
  }
  if (pendingCount === 1) {
    return String(t('common:notifications.one'));
  }
  if (pendingCount === 2) {
    return String(t('common:notifications.two'));
  }
  if (pendingCount >= 3 && pendingCount <= 10) {
    return String(t('common:notifications.few', { count: pendingCount }));
  }
  return String(t('common:notifications.many', { count: pendingCount }));
}

export function App() {
  const { t } = useTranslation('common');
  const { orders } = useOrderStore();
  const { preferences, readIds, markAsRead, markAllAsRead } = useNotificationsStore();
  const [activeTab, setActiveTab] = useState<NavTab>('orders');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [orderDeepLink, setOrderDeepLink] = useState<OrderDeepLinkRequest | null>(null);
  const [settingsInitialSection, setSettingsInitialSection] = useState<'notifications' | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type?: ToastProps['type'];
  } | null>(null);

  useEffect(() => {
    // Phase 5: Execute daily automatic availability reset on app startup if enabled
    menuSettingsStore.checkAndExecuteDailyReset();
    if (typeof window !== 'undefined') {
      (window as any).__checkAndExecuteDailyReset = (dateStr?: string) =>
        menuSettingsStore.checkAndExecuteDailyReset(dateStr ? new Date(dateStr) : undefined);
    }
  }, []);

  const notificationsFeed = useMemo(
    () => buildNotificationsFeed(orders, preferences, readIds),
    [orders, preferences, readIds]
  );

  const unreadNotificationsCount = useMemo(
    () => getUnreadNotificationCount(notificationsFeed),
    [notificationsFeed]
  );

  const showToast = useCallback(
    (message: string, type: ToastProps['type'] = 'info') => {
      setToast({ message, type });
    },
    []
  );

  const handleSearchClick = () => {
    setIsNotificationsOpen(false);
    setIsSearchOpen(true);
  };

  const handleNotificationsClick = () => {
    setIsSearchOpen(false);
    setIsNotificationsOpen(true);
  };

  const handleSelectOrderFromSearch = (order: Order, tab: OrderViewTab) => {
    setIsSearchOpen(false);
    setOrderDeepLink({ orderId: order.id, tab });
    setActiveTab('orders');
  };

  const handleSelectNotification = (item: OrderNotificationItem) => {
    markAsRead(item.id);
    setIsNotificationsOpen(false);
    setOrderDeepLink({ orderId: item.orderId, tab: item.targetTab });
    setActiveTab('orders');
  };

  const handleMarkAllNotificationsRead = () => {
    markAllAsRead(notificationsFeed.map((item) => item.id));
    showToast(t('notificationsCenter.markAllReadToast'), 'success');
  };

  const handleOpenNotificationSettings = () => {
    setIsNotificationsOpen(false);
    setSettingsInitialSection('notifications');
    setActiveTab('settings');
  };

  const handleConsumeOrderDeepLink = useCallback(() => {
    setOrderDeepLink(null);
  }, []);

  const handleConsumeSettingsSection = useCallback(() => {
    setSettingsInitialSection(null);
  }, []);

  return (
    <MobileAppShell>
      {/* Top Bar with Restaurant Identity & Actions */}
      <TopHeader
        onSearchClick={handleSearchClick}
        onNotificationsClick={handleNotificationsClick}
        hasNotifications={unreadNotificationsCount > 0}
        unreadCount={unreadNotificationsCount}
      />

      {/* Primary Approved Screens */}
      {activeTab === 'orders' && (
        <OrdersPage
          onShowToast={showToast}
          deepLinkRequest={orderDeepLink}
          onConsumeDeepLink={handleConsumeOrderDeepLink}
        />
      )}
      {activeTab === 'menu' && <MenuPage onShowToast={showToast} />}
      {activeTab === 'analytics' && <AnalyticsPage onShowToast={showToast} />}
      {activeTab === 'settings' && (
        <SettingsPage
          onShowToast={showToast}
          initialSection={settingsInitialSection}
          onConsumeInitialSection={handleConsumeSettingsSection}
        />
      )}

      {/* Full-width Edge-to-Edge Bottom Navigation */}
      <BottomNavigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onShowNotice={(msg) => showToast(msg, 'info')}
      />

      {/* Instant Orders Search Modal */}
      <OrderSearchDialog
        isOpen={isSearchOpen}
        orders={orders}
        onClose={() => setIsSearchOpen(false)}
        onSelectOrder={handleSelectOrderFromSearch}
      />

      {/* Interactive Notifications Center Sheet */}
      <NotificationsCenterDialog
        isOpen={isNotificationsOpen}
        notifications={notificationsFeed}
        preferences={preferences}
        onClose={() => setIsNotificationsOpen(false)}
        onSelectNotification={handleSelectNotification}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onOpenSettings={handleOpenNotificationSettings}
      />

      {/* Floating Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </MobileAppShell>
  );
}

export default App;
