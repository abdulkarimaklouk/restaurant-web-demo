import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Order, OrderViewTab } from '../../types/order';
import { useOrderStore } from '../../data/mockStore';
import { useNotificationsStore } from '../../data/notificationsStore';
import { OrderTabs } from './components/OrderTabs';
import { OrderCard } from './components/OrderCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { SummaryModal } from '../../components/ui/SummaryModal';
import { Info, Clock } from 'lucide-react';
import { useMenuSettingsStore } from '../../data/menuSettingsStore';
import { useWorkingHoursStore } from '../../data/workingHoursStore';
import { useRestaurantProfileStore } from '../../data/restaurantProfileStore';
import './OrdersPage.css';

export interface OrderDeepLinkRequest {
  orderId: string;
  tab: OrderViewTab;
}

interface OrdersPageProps {
  onShowToast: (message: string, type?: 'info' | 'success' | 'warning') => void;
  deepLinkRequest?: OrderDeepLinkRequest | null;
  onConsumeDeepLink?: () => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  onShowToast,
  deepLinkRequest,
  onConsumeDeepLink,
}) => {
  const { t } = useTranslation('orders');
  const { orders, getOrdersByTab, counts, advanceOrder } = useOrderStore();
  const { preferences } = useNotificationsStore();
  const { autoAvailability } = useMenuSettingsStore();
  const { getEffectiveStatus } = useWorkingHoursStore();
  const { profile } = useRestaurantProfileStore();

  const effectiveStatus = getEffectiveStatus(profile.isOpen);
  const isClosedSyncActive = autoAvailability.syncWithWorkingHours && !effectiveStatus.isEffectiveOpen;

  const [activeTab, setActiveTab] = useState<OrderViewTab>('pending');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!deepLinkRequest) return;
    setActiveTab(deepLinkRequest.tab);
    setSelectedOrderId(deepLinkRequest.orderId);
    onConsumeDeepLink?.();
  }, [deepLinkRequest, onConsumeDeepLink]);

  const currentOrders = getOrdersByTab(activeTab);
  const selectedOrder = selectedOrderId
    ? orders.find((order) => order.id === selectedOrderId) || null
    : null;

  const handleAdvance = (order: Order) => {
    const prevPayment = order.paymentStatus;
    const prevOperational = order.operationalStatus;

    const result = advanceOrder(order.id);
    if (result.success) {
      if (prevPayment === 'pendingConfirmation') {
        if (preferences.paymentConfirmationsEnabled) {
          onShowToast(
            t('toasts.paymentConfirmed', { orderNumber: order.orderNumber }),
            'success'
          );
        }
      } else if (prevOperational === 'newOrder') {
        onShowToast(
          t('toasts.prepStarted', { orderNumber: order.orderNumber }),
          'success'
        );
      } else if (prevOperational === 'preparing') {
        onShowToast(
          t('toasts.orderReady', { orderNumber: order.orderNumber }),
          'success'
        );
      } else if (prevOperational === 'ready') {
        onShowToast(
          t('toasts.orderDelivered', { orderNumber: order.orderNumber }),
          'success'
        );
      }
    } else if (result.errorMessage) {
      onShowToast(result.errorMessage, 'warning');
    }
  };

  const handleCardClick = (order: Order) => {
    setSelectedOrderId(order.id);
  };

  return (
    <div className="orders-page">
      {/* Demo Notice Banner per WEB_DEMO_SPEC */}
      <aside className="demo-notice-bar" aria-label={t('demoNotice')}>
        <Info size={14} className="notice-icon" />
        <span className="notice-text">{t('demoNotice')}</span>
      </aside>

      {/* Operational Banner when working hours sync is active and restaurant is closed */}
      {isClosedSyncActive && (
        <div
          className="orders-operational-banner"
          role="status"
          aria-live="polite"
          id="orders-operational-banner"
        >
          <Clock size={15} className="operational-banner-icon" aria-hidden="true" />
          <span className="operational-banner-text">
            {t('operationalClosedBanner')}
          </span>
        </div>
      )}

      {/* Main Page Title */}
      <div className="orders-page-header">
        <h1 className="orders-title">{t('pageTitle')}</h1>
      </div>

      {/* Status Filter Tabs */}
      <OrderTabs
        activeTab={activeTab}
        counts={counts}
        onTabChange={setActiveTab}
      />

      {/* Orders Scrollable List */}
      <main className="orders-list-scroll">
        {currentOrders.length === 0 ? (
          <EmptyState tab={activeTab} />
        ) : (
          <div className="orders-cards-container">
            {currentOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onAdvance={handleAdvance}
                onCardClick={handleCardClick}
              />
            ))}
          </div>
        )}
      </main>

      {/* Order Review & Payment Inspection Modal */}
      <SummaryModal
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        onAction={handleAdvance}
      />
    </div>
  );
};
