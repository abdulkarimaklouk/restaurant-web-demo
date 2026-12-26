import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  BellOff,
  X,
  CheckCheck,
  Receipt,
  CheckCircle2,
  Package,
  ChevronLeft,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import { NotificationPreferences } from '../../../data/notificationsStore';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatRelativeTime } from '../../../utils/formatRelativeTime';
import { getLocalizedStudentName } from '../../../utils/localizeOrder';
import {
  NotificationFilter,
  OrderNotificationItem,
  areAllNotificationsMuted,
  filterNotifications,
  getUnreadNotificationCount,
} from '../utils/notificationsFeed';
import './NotificationsCenterDialog.css';

export interface NotificationsCenterDialogProps {
  isOpen: boolean;
  notifications: OrderNotificationItem[];
  preferences: NotificationPreferences;
  onClose: () => void;
  onSelectNotification: (item: OrderNotificationItem) => void;
  onMarkAllRead: () => void;
  onOpenSettings: () => void;
}

const FILTER_TABS: NotificationFilter[] = ['all', 'unread', 'payments'];

export const NotificationsCenterDialog: React.FC<NotificationsCenterDialogProps> = ({
  isOpen,
  notifications,
  preferences,
  onClose,
  onSelectNotification,
  onMarkAllRead,
  onOpenSettings,
}) => {
  const { t, i18n } = useTranslation(['common', 'orders']);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');

  // Synchronize native modal <dialog> open/close state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without native closedby="any" support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const allMuted = areAllNotificationsMuted(preferences);
  const partiallyMuted =
    !allMuted && (!preferences.newOrdersEnabled || !preferences.paymentConfirmationsEnabled);

  const unreadCount = useMemo(
    () => getUnreadNotificationCount(notifications),
    [notifications]
  );

  const paymentsCount = useMemo(
    () => filterNotifications(notifications, 'payments').length,
    [notifications]
  );

  const visibleItems = useMemo(
    () => filterNotifications(notifications, activeFilter),
    [notifications, activeFilter]
  );

  const handleDialogClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  const handleRequestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    } else {
      onClose();
    }
  };

  const handleItemClick = (item: OrderNotificationItem) => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    onSelectNotification(item);
  };

  const handleGoToSettings = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    onOpenSettings();
  };

  const getFilterCount = (filter: NotificationFilter): number => {
    if (filter === 'all') return notifications.length;
    if (filter === 'unread') return unreadCount;
    return paymentsCount;
  };

  const renderKindIcon = (kind: OrderNotificationItem['kind']) => {
    switch (kind) {
      case 'pending_payment':
        return <Receipt size={16} aria-hidden="true" />;
      case 'payment_confirmed':
        return <CheckCircle2 size={16} aria-hidden="true" />;
      case 'order_ready':
        return <Package size={16} aria-hidden="true" />;
    }
  };

  const getEmptyStateCopy = () => {
    if (activeFilter === 'unread') {
      return {
        title: t('common:notificationsCenter.emptyUnreadTitle'),
        desc: t('common:notificationsCenter.emptyUnreadDesc'),
      };
    }
    if (activeFilter === 'payments') {
      return {
        title: t('common:notificationsCenter.emptyPaymentsTitle'),
        desc: t('common:notificationsCenter.emptyPaymentsDesc'),
      };
    }
    return {
      title: t('common:notificationsCenter.emptyAllTitle'),
      desc: t('common:notificationsCenter.emptyAllDesc'),
    };
  };

  return (
    <dialog
      ref={dialogRef}
      id="notifications-center-dialog"
      className="notifications-dialog"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {/* Drag Handle Visual Accent */}
      <div className="notifications-sheet-handle" aria-hidden="true">
        <span className="sheet-handle-bar" />
      </div>

      {/* Header */}
      <div className="notifications-dialog-header">
        <div className="notifications-title-group">
          <div className="notifications-header-icon" aria-hidden="true">
            <Bell size={16} />
          </div>
          <h1 id={titleId} className="notifications-dialog-title">
            {t('common:notificationsCenter.title')}
          </h1>
          {!allMuted && unreadCount > 0 && (
            <span className="notifications-unread-pill">
              {t('common:notificationsCenter.unreadBadge', { count: unreadCount })}
            </span>
          )}
        </div>
        <button
          type="button"
          className="notifications-close-btn"
          onClick={handleRequestClose}
          aria-label={t('common:notificationsCenter.closeAria')}
        >
          <X size={18} />
        </button>
      </div>

      {/* Filter Tabs Row */}
      {!allMuted && (
        <div className="notifications-toolbar">
          <div
            className="notifications-filter-tabs"
            role="tablist"
            aria-label={t('common:notificationsCenter.title')}
          >
            {FILTER_TABS.map((filterKey) => {
              const isActive = activeFilter === filterKey;
              const count = getFilterCount(filterKey);
              return (
                <button
                  key={filterKey}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`notifications-filter-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveFilter(filterKey)}
                >
                  <span>{t(`common:notificationsCenter.filters.${filterKey}`)}</span>
                  <span className="notifications-filter-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Action Meta Bar (matches OrderSearchDialog rhythm) */}
      {!allMuted && unreadCount > 0 && (
        <div className="notifications-meta-bar">
          <span className="notifications-meta-count">
            {t('common:notificationsCenter.unreadBadge', { count: unreadCount })}
          </span>
          <button
            type="button"
            id="btn-mark-all-notifications-read"
            className="notifications-mark-all-btn"
            onClick={onMarkAllRead}
          >
            <CheckCheck size={13} aria-hidden="true" />
            <span>{t('common:notificationsCenter.markAllRead')}</span>
          </button>
        </div>
      )}

      {/* Partial Muted Notice */}
      {partiallyMuted && (
        <div className="notifications-partial-muted" role="status">
          <div className="partial-muted-text">
            <Info size={13} aria-hidden="true" />
            <span>{t('common:notificationsCenter.partialMutedHint')}</span>
          </div>
          <button
            type="button"
            className="partial-muted-link"
            onClick={handleGoToSettings}
          >
            {t('common:notificationsCenter.manageSettingsLink')}
          </button>
        </div>
      )}

      {/* Body Content */}
      <div className="notifications-dialog-body">
        {allMuted ? (
          <div className="notifications-empty-state">
            <div className="notifications-empty-icon muted" aria-hidden="true">
              <BellOff size={24} />
            </div>
            <h2 className="notifications-empty-title">
              {t('common:notificationsCenter.mutedTitle')}
            </h2>
            <p className="notifications-empty-desc">
              {t('common:notificationsCenter.mutedDesc')}
            </p>
            <button
              type="button"
              id="btn-open-notification-settings"
              className="notifications-settings-cta"
              onClick={handleGoToSettings}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>{t('common:notificationsCenter.openSettingsBtn')}</span>
            </button>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="notifications-empty-state">
            <div className="notifications-empty-icon" aria-hidden="true">
              <Bell size={24} />
            </div>
            <h2 className="notifications-empty-title">{getEmptyStateCopy().title}</h2>
            <p className="notifications-empty-desc">{getEmptyStateCopy().desc}</p>
          </div>
        ) : (
          <ul className="notifications-feed-list">
            {visibleItems.map((item) => {
              const studentDisplay = getLocalizedStudentName(item.studentName, t);
              const totalDisplay = formatCurrency(item.total);
              const refTail = item.transactionRef.slice(-4);
              const kindPrefix = `common:notificationsCenter.kinds.${item.kind}`;

              return (
                <li key={item.id} className="notifications-feed-item">
                  <button
                    type="button"
                    className={`notification-card ${item.kind} ${
                      item.isRead ? 'read' : 'unread'
                    }`}
                    onClick={() => handleItemClick(item)}
                    aria-label={t(`${kindPrefix}.title`, {
                      orderNumber: item.orderNumber,
                    })}
                  >
                    <div className={`notification-icon-wrap ${item.kind}`}>
                      {renderKindIcon(item.kind)}
                    </div>

                    <div className="notification-content">
                      <div className="notification-top-row">
                        <span className="notification-title">
                          {t(`${kindPrefix}.title`, {
                            orderNumber: item.orderNumber,
                          })}
                        </span>
                        {!item.isRead && (
                          <span
                            className={`notification-unread-dot ${item.kind}`}
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <p className="notification-subtitle">
                        {t(`${kindPrefix}.subtitle`, {
                          student: studentDisplay,
                          total: totalDisplay,
                        })}
                      </p>

                      <div className="notification-meta-row">
                        <div className="notification-badges-group">
                          <span className={`notification-kind-badge ${item.kind}`}>
                            {t(`${kindPrefix}.badge`)}
                          </span>
                          <span className="notification-ref-text" dir="ltr">
                            •••{refTail}
                          </span>
                          <span className="notification-time-text">
                            {formatRelativeTime(item.createdAt, i18n.language)}
                          </span>
                        </div>
                        <span className="notification-cta-hint">
                          <span>{t(`${kindPrefix}.actionHint`)}</span>
                          <ChevronLeft
                            size={13}
                            className="notification-chevron"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </dialog>
  );
};
