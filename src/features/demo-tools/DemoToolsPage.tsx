import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Info,
  FlaskConical,
  PlusCircle,
  Volume2,
  VolumeX,
  RotateCcw,
  ShieldAlert,
  Clock,
  AlertTriangle,
  Receipt,
  ChevronLeft,
  Sparkles,
} from 'lucide-react';
import { Order } from '../../types/order';
import { useOrderStore } from '../../data/mockStore';
import { useMenuStore } from '../../data/menuStore';
import { useMenuSettingsStore } from '../../data/menuSettingsStore';
import { useWorkingHoursStore } from '../../data/workingHoursStore';
import { useRestaurantProfileStore } from '../../data/restaurantProfileStore';
import { useDemoToolsStore } from '../../data/demoToolsStore';
import { ToastProps } from '../../components/ui/Toast';
import { formatCurrency } from '../../utils/formatCurrency';
import { getLocalizedStudentName } from '../../utils/localizeOrder';
import { playNewOrderChime } from '../../utils/demoSound';
import { createSimulatedOrder } from './utils/simulateOrder';
import { ResetDemoDialog } from './components/ResetDemoDialog';
import './DemoToolsPage.css';

export interface DemoToolsPageProps {
  onShowToast: (message: string, type?: ToastProps['type']) => void;
  onOrderSimulated: (order: Order) => void;
  onInspectOrder: (order: Order) => void;
  onResetAllDemoData: () => void;
  lastSimulatedOrder: Order | null;
}

export const DemoToolsPage: React.FC<DemoToolsPageProps> = ({
  onShowToast,
  onOrderSimulated,
  onInspectOrder,
  onResetAllDemoData,
  lastSimulatedOrder,
}) => {
  const { t } = useTranslation(['demo', 'orders', 'common']);
  const { orders, counts, addOrder } = useOrderStore();
  const { items: menuItems } = useMenuStore();
  const { autoAvailability } = useMenuSettingsStore();
  const { getEffectiveStatus } = useWorkingHoursStore();
  const { profile } = useRestaurantProfileStore();
  const { soundEnabled, setSoundEnabled } = useDemoToolsStore();

  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const effectiveStatus = getEffectiveStatus(profile.isOpen);
  const isClosedSyncBlocking =
    autoAvailability.syncWithWorkingHours && !effectiveStatus.isEffectiveOpen;

  const availableItemsCount = useMemo(
    () => menuItems.filter((item) => item.isAvailable).length,
    [menuItems]
  );

  const isSimulateDisabled = isClosedSyncBlocking || availableItemsCount === 0;

  const handleSimulateOrder = () => {
    if (isClosedSyncBlocking) {
      onShowToast(t('demo:toasts.closedBlocked'), 'warning');
      return;
    }

    const result = createSimulatedOrder(orders, menuItems);
    if (!result.success || !result.order) {
      onShowToast(t('demo:toasts.noAvailableItems'), 'warning');
      return;
    }

    addOrder(result.order);

    if (soundEnabled) {
      playNewOrderChime();
    }

    onOrderSimulated(result.order);
    onShowToast(
      t('demo:toasts.simulatedSuccess', { orderNumber: result.order.orderNumber }),
      'success'
    );
  };

  const handleToggleSound = () => {
    const nextValue = !soundEnabled;
    setSoundEnabled(nextValue);
    onShowToast(
      nextValue ? t('demo:toasts.soundEnabled') : t('demo:toasts.soundDisabled'),
      'info'
    );
  };

  const handleTestSound = () => {
    const played = playNewOrderChime();
    onShowToast(
      played ? t('demo:toasts.soundTestPlayed') : t('demo:toasts.soundUnavailable'),
      played ? 'success' : 'warning'
    );
  };

  const handleConfirmReset = () => {
    onResetAllDemoData();
    onShowToast(t('demo:toasts.resetSuccess'), 'success');
  };

  const latestSimulatedExists = useMemo(() => {
    if (!lastSimulatedOrder) return null;
    return orders.find((o) => o.id === lastSimulatedOrder.id) || null;
  }, [lastSimulatedOrder, orders]);

  return (
    <main className="demo-tools-page" aria-label={t('demo:pageTitle')}>
      {/* Persistent Demo Notice Bar */}
      <aside className="demo-notice-bar" role="status">
        <Info size={13} className="notice-icon" aria-hidden="true" />
        <span className="notice-text">{t('demo:demoNotice')}</span>
      </aside>

      {/* Page Title Header */}
      <header className="demo-page-header">
        <div className="demo-title-group">
          <h1 className="demo-page-title">{t('demo:pageTitle')}</h1>
          <span className="demo-page-badge">
            <FlaskConical size={11} aria-hidden="true" />
            <span>{t('demo:pageBadge')}</span>
          </span>
        </div>
      </header>

      {/* Scrollable Content */}
      <div className="demo-tools-scroll">
        {/* Live Snapshot Metrics Strip */}
        <section
          className="demo-stats-grid"
          aria-label={t('demo:stats.ariaLabel')}
        >
          <div className="demo-stat-card">
            <span className="demo-stat-value" id="demo-stat-total-orders">
              {orders.length}
            </span>
            <span className="demo-stat-label">{t('demo:stats.totalOrders')}</span>
          </div>
          <div className="demo-stat-card pending-highlight">
            <span className="demo-stat-value" id="demo-stat-pending-orders">
              {counts.pending}
            </span>
            <span className="demo-stat-label">{t('demo:stats.pendingOrders')}</span>
          </div>
          <div className="demo-stat-card">
            <span className="demo-stat-value" id="demo-stat-available-items" dir="ltr">
              {availableItemsCount}/{menuItems.length}
            </span>
            <span className="demo-stat-label">{t('demo:stats.availableItems')}</span>
          </div>
        </section>

        {/* Scope Disclaimer Card */}
        <section className="demo-disclaimer-card" role="note">
          <div className="demo-disclaimer-icon" aria-hidden="true">
            <ShieldAlert size={16} />
          </div>
          <div className="demo-disclaimer-text">
            <h2 className="demo-disclaimer-title">{t('demo:disclaimer.title')}</h2>
            <p className="demo-disclaimer-desc">{t('demo:disclaimer.desc')}</p>
          </div>
        </section>

        {/* Card 1: Simulate New Order */}
        <section
          className="demo-tool-card"
          aria-labelledby="demo-simulate-title"
        >
          <div className="demo-card-header">
            <div className="demo-card-title-row">
              <div className="demo-card-icon-wrap primary" aria-hidden="true">
                <Sparkles size={16} />
              </div>
              <h2 id="demo-simulate-title" className="demo-card-title">
                {t('demo:simulate.sectionTitle')}
              </h2>
            </div>
            <span className="demo-card-pill primary">{t('demo:simulate.badge')}</span>
          </div>

          <p className="demo-card-desc">{t('demo:simulate.desc')}</p>

          {isClosedSyncBlocking && (
            <div className="demo-inline-warning" role="status" id="demo-closed-warning">
              <Clock size={15} className="demo-warning-icon" aria-hidden="true" />
              <div className="demo-warning-copy">
                <strong>{t('demo:simulate.closedBlockedTitle')}</strong>
                <span>{t('demo:simulate.closedBlockedDesc')}</span>
              </div>
            </div>
          )}

          {!isClosedSyncBlocking && availableItemsCount === 0 && (
            <div className="demo-inline-warning" role="status" id="demo-no-items-warning">
              <AlertTriangle size={15} className="demo-warning-icon" aria-hidden="true" />
              <div className="demo-warning-copy">
                <strong>{t('demo:simulate.noItemsBlockedTitle')}</strong>
                <span>{t('demo:simulate.noItemsBlockedDesc')}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            id="btn-simulate-order"
            className="btn-demo-primary"
            onClick={handleSimulateOrder}
            disabled={isSimulateDisabled}
          >
            <PlusCircle size={17} strokeWidth={2.2} aria-hidden="true" />
            <span>{t('demo:simulate.btn')}</span>
          </button>

          {/* Last Simulated Order Quick Preview */}
          {latestSimulatedExists && (
            <div className="demo-last-order-box" id="demo-last-simulated-card">
              <div className="last-order-header">
                <span className="last-order-label">{t('demo:simulate.lastCreatedTitle')}</span>
                <span className="last-order-num" dir="ltr">
                  {latestSimulatedExists.orderNumber}
                </span>
              </div>
              <div className="last-order-meta">
                <span>
                  {getLocalizedStudentName(latestSimulatedExists.studentName, t)}
                </span>
                <span className="last-order-dot" aria-hidden="true">•</span>
                <span className="last-order-total">
                  {formatCurrency(latestSimulatedExists.total)}
                </span>
              </div>
              <div className="last-order-footer">
                <span className="last-order-ref">
                  <Receipt size={12} aria-hidden="true" />
                  <span>{t('demo:simulate.refLabel')}:</span>
                  <code dir="ltr">{latestSimulatedExists.transactionRef}</code>
                </span>
                <button
                  type="button"
                  id="btn-inspect-simulated-order"
                  className="btn-inspect-last-order"
                  onClick={() => onInspectOrder(latestSimulatedExists)}
                >
                  <span>{t('demo:simulate.viewOrderBtn')}</span>
                  <ChevronLeft size={13} className="inspect-chevron" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Card 2: Audio & Visual Alerts */}
        <section
          className="demo-tool-card"
          aria-labelledby="demo-sound-title"
        >
          <div className="demo-card-header">
            <div className="demo-card-title-row">
              <div className="demo-card-icon-wrap" aria-hidden="true">
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </div>
              <h2 id="demo-sound-title" className="demo-card-title">
                {t('demo:sound.sectionTitle')}
              </h2>
            </div>
          </div>

          <div className="demo-sound-row">
            <div className="demo-sound-info">
              <div className="demo-sound-title-line">
                <span className="demo-sound-label">{t('demo:sound.title')}</span>
                <span
                  className={`demo-status-badge ${soundEnabled ? 'enabled' : 'disabled'}`}
                >
                  {soundEnabled
                    ? t('demo:sound.statusEnabled')
                    : t('demo:sound.statusDisabled')}
                </span>
              </div>
              <p className="demo-sound-desc">{t('demo:sound.desc')}</p>
            </div>

            <button
              type="button"
              role="switch"
              id="toggle-demo-sound"
              aria-checked={soundEnabled}
              aria-label={t('demo:sound.toggleAria')}
              className={`demo-toggle-switch ${soundEnabled ? 'active' : ''}`}
              onClick={handleToggleSound}
            >
              <span className="demo-toggle-knob" />
            </button>
          </div>

          <div className="demo-sound-actions">
            <button
              type="button"
              id="btn-test-demo-sound"
              className="btn-demo-secondary"
              onClick={handleTestSound}
              disabled={!soundEnabled}
            >
              <Volume2 size={14} aria-hidden="true" />
              <span>{t('demo:sound.testBtn')}</span>
            </button>
          </div>

          <p className="demo-visual-haptics-note">
            <Info size={12} className="haptics-note-icon" aria-hidden="true" />
            <span>{t('demo:sound.visualBannerNote')}</span>
          </p>
        </section>

        {/* Card 3: Reset Demo Data */}
        <section
          className="demo-tool-card reset-card"
          aria-labelledby="demo-reset-title"
        >
          <div className="demo-card-header">
            <div className="demo-card-title-row">
              <div className="demo-card-icon-wrap danger" aria-hidden="true">
                <RotateCcw size={16} />
              </div>
              <h2 id="demo-reset-title" className="demo-card-title">
                {t('demo:reset.sectionTitle')}
              </h2>
            </div>
          </div>

          <p className="demo-card-desc">{t('demo:reset.desc')}</p>

          <button
            type="button"
            id="btn-reset-demo-data"
            className="btn-demo-danger"
            onClick={() => setIsResetDialogOpen(true)}
          >
            <RotateCcw size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{t('demo:reset.btn')}</span>
          </button>
        </section>
      </div>

      {/* Native <dialog> Reset Confirmation */}
      <ResetDemoDialog
        isOpen={isResetDialogOpen}
        onClose={() => setIsResetDialogOpen(false)}
        onConfirmReset={handleConfirmReset}
      />
    </main>
  );
};
