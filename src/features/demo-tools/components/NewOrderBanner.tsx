import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BellRing, X, ChevronLeft } from 'lucide-react';
import { Order } from '../../../types/order';
import { formatCurrency } from '../../../utils/formatCurrency';
import { getLocalizedStudentName } from '../../../utils/localizeOrder';
import './NewOrderBanner.css';

export interface NewOrderBannerProps {
  order: Order | null;
  onViewOrder: (order: Order) => void;
  onDismiss: () => void;
  autoDismissMs?: number;
}

export const NewOrderBanner: React.FC<NewOrderBannerProps> = ({
  order,
  onViewOrder,
  onDismiss,
  autoDismissMs = 8000,
}) => {
  const { t } = useTranslation(['demo', 'orders', 'common']);

  useEffect(() => {
    if (!order || autoDismissMs <= 0) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, autoDismissMs);
    return () => clearTimeout(timer);
  }, [order, autoDismissMs, onDismiss]);

  if (!order) return null;

  const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const itemsText =
    totalItems === 1
      ? t('common:units.itemCount_one')
      : t('common:units.itemCount_other', { count: totalItems });
  const studentDisplay = getLocalizedStudentName(order.studentName, t);
  const totalDisplay = formatCurrency(order.total);

  return (
    <div
      id="new-order-alert-banner"
      className="new-order-banner"
      role="status"
      aria-live="polite"
    >
      <div className="new-order-banner-main">
        <div className="new-order-banner-icon" aria-hidden="true">
          <BellRing size={16} strokeWidth={2.3} />
        </div>
        <div className="new-order-banner-text">
          <div className="new-order-banner-headline">
            <span className="new-order-banner-badge">{t('demo:banner.badge')}</span>
            <span className="new-order-banner-order-num" dir="ltr">
              {order.orderNumber}
            </span>
          </div>
          <p className="new-order-banner-sub">
            {t('demo:banner.subtitle', {
              student: studentDisplay,
              itemsText,
              total: totalDisplay,
            })}
          </p>
        </div>
      </div>

      <div className="new-order-banner-actions">
        <button
          type="button"
          id="btn-banner-view-order"
          className="new-order-banner-view-btn"
          onClick={() => onViewOrder(order)}
        >
          <span>{t('demo:banner.viewBtn')}</span>
          <ChevronLeft size={13} className="banner-view-chevron" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="new-order-banner-dismiss-btn"
          onClick={onDismiss}
          aria-label={t('demo:banner.dismissAria')}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
