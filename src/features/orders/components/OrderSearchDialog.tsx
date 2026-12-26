import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search,
  X,
  Clock,
  ChefHat,
  CheckCircle2,
  Package,
  Hash,
  Receipt,
  User,
  ShoppingBag,
  ChevronLeft,
  RotateCcw,
} from 'lucide-react';
import { Order, OrderViewTab } from '../../../types/order';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatRelativeTime } from '../../../utils/formatRelativeTime';
import {
  getLocalizedItemName,
  getLocalizedStudentName,
} from '../../../utils/localizeOrder';
import {
  OrderSearchResult,
  OrderSearchStatusFilter,
  getSearchTabCounts,
  searchOrders,
} from '../utils/orderSearch';
import './OrderSearchDialog.css';

export interface OrderSearchDialogProps {
  isOpen: boolean;
  orders: Order[];
  onClose: () => void;
  onSelectOrder: (order: Order, tab: OrderViewTab) => void;
}

const FILTER_OPTIONS: OrderSearchStatusFilter[] = [
  'all',
  'pending',
  'new',
  'preparing',
  'ready',
  'delivered',
];

export const OrderSearchDialog: React.FC<OrderSearchDialogProps> = ({
  isOpen,
  orders,
  onClose,
  onSelectOrder,
}) => {
  const { t, i18n } = useTranslation(['common', 'orders']);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const inputId = useId();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderSearchStatusFilter>('all');

  // Synchronize native modal <dialog> open/close state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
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

  const resolvers = useMemo(
    () => ({
      getStudentName: (order: Order) => getLocalizedStudentName(order.studentName, t),
      getItemName: (item: Order['items'][number]) => getLocalizedItemName(item, t),
    }),
    [t, i18n.language]
  );

  const tabCounts = useMemo(
    () => getSearchTabCounts(orders, query, resolvers),
    [orders, query, resolvers]
  );

  const results = useMemo(
    () => searchOrders(orders, query, statusFilter, resolvers),
    [orders, query, statusFilter, resolvers]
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

  const handleSelectResult = (result: OrderSearchResult) => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    onSelectOrder(result.order, result.tab);
  };

  // IME-safe Enter handler: submit opens top matching result only when not composing
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.nativeEvent.isComposing || e.keyCode === 229) {
        return;
      }
      if (results.length > 0 && query.trim().length > 0) {
        handleSelectResult(results[0]);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0 && query.trim().length > 0) {
      handleSelectResult(results[0]);
    }
  };

  const handleReset = () => {
    setQuery('');
    setStatusFilter('all');
    inputRef.current?.focus();
  };

  const renderStatusPill = (tab: OrderViewTab) => {
    switch (tab) {
      case 'pending':
        return (
          <span className="search-order-status pending">
            <Clock size={11} aria-hidden="true" />
            <span>{t('common:orderSearch.filters.pending')}</span>
          </span>
        );
      case 'new':
        return (
          <span className="search-order-status new">
            <CheckCircle2 size={11} aria-hidden="true" />
            <span>{t('common:orderSearch.filters.new')}</span>
          </span>
        );
      case 'preparing':
        return (
          <span className="search-order-status preparing">
            <ChefHat size={11} aria-hidden="true" />
            <span>{t('common:orderSearch.filters.preparing')}</span>
          </span>
        );
      case 'ready':
        return (
          <span className="search-order-status ready">
            <CheckCircle2 size={11} aria-hidden="true" />
            <span>{t('common:orderSearch.filters.ready')}</span>
          </span>
        );
      case 'delivered':
        return (
          <span className="search-order-status delivered">
            <Package size={11} aria-hidden="true" />
            <span>{t('common:orderSearch.filters.delivered')}</span>
          </span>
        );
    }
  };

  const hasActiveQueryOrFilter = query.trim().length > 0 || statusFilter !== 'all';

  return (
    <dialog
      ref={dialogRef}
      id="order-search-dialog"
      className="order-search-dialog"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {/* Header */}
      <div className="order-search-header">
        <div className="order-search-title-wrap">
          <div className="order-search-icon-badge" aria-hidden="true">
            <Search size={16} />
          </div>
          <h1 id={titleId} className="order-search-title">
            {t('common:orderSearch.title')}
          </h1>
        </div>
        <button
          type="button"
          className="order-search-close-btn"
          onClick={handleRequestClose}
          aria-label={t('common:orderSearch.closeAria')}
        >
          <X size={18} />
        </button>
      </div>

      {/* Search Form */}
      <form className="order-search-form" onSubmit={handleFormSubmit} role="search">
        <label htmlFor={inputId} className="sr-only">
          {t('common:orderSearch.inputLabel')}
        </label>
        <div className="order-search-input-wrap">
          <Search size={16} className="order-search-input-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            className="order-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={t('common:orderSearch.placeholder')}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {query.length > 0 && (
            <button
              type="button"
              className="order-search-clear-btn"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t('common:orderSearch.clearAria')}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </form>

      {/* Status Filter Pills */}
      <div
        className="order-search-filters"
        role="tablist"
        aria-label={t('orders:tabs.ariaLabel')}
      >
        {FILTER_OPTIONS.map((filterKey) => {
          const isActive = statusFilter === filterKey;
          const count = tabCounts[filterKey];
          return (
            <button
              key={filterKey}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`order-search-filter-pill ${isActive ? 'active' : ''}`}
              onClick={() => setStatusFilter(filterKey)}
            >
              <span>{t(`common:orderSearch.filters.${filterKey}`)}</span>
              <span className="order-search-filter-count">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Results Summary Bar */}
      <div className="order-search-meta-bar" aria-live="polite">
        <span className="order-search-count-label">
          {query.trim().length > 0
            ? results.length === 1
              ? t('common:orderSearch.resultsCount_one')
              : t('common:orderSearch.resultsCount_other', { count: results.length })
            : t('common:orderSearch.resultsCountAll', { count: results.length })}
        </span>
        {hasActiveQueryOrFilter && (
          <button
            type="button"
            className="order-search-reset-inline"
            onClick={handleReset}
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>{t('common:orderSearch.resetFilters')}</span>
          </button>
        )}
      </div>

      {/* Results List */}
      <div className="order-search-results">
        {results.length === 0 ? (
          <div className="order-search-empty">
            <div className="order-search-empty-icon" aria-hidden="true">
              <Search size={24} />
            </div>
            <h2 className="order-search-empty-title">
              {t('common:orderSearch.emptyTitle')}
            </h2>
            <p className="order-search-empty-desc">
              {t('common:orderSearch.emptyDesc')}
            </p>
            {hasActiveQueryOrFilter && (
              <button
                type="button"
                className="order-search-empty-btn"
                onClick={handleReset}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>{t('common:orderSearch.resetFilters')}</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="order-search-list">
            {results.map((result) => {
              const { order, tab, matchedFields, matchedItemName } = result;
              const studentDisplay = getLocalizedStudentName(order.studentName, t);
              const totalItems = order.items.reduce((sum, it) => sum + it.quantity, 0);
              const itemsText =
                totalItems === 1
                  ? t('common:units.itemCount_one')
                  : t('common:units.itemCount_other', { count: totalItems });
              const refTail = order.transactionRef.slice(-4);
              const matchedByRef = matchedFields.includes('transactionRef');
              const matchedByHandle = matchedFields.includes('senderHandle');
              const matchedByItem =
                matchedFields.includes('itemName') && Boolean(matchedItemName);

              return (
                <li key={order.id} className="order-search-list-item">
                  <button
                    type="button"
                    className="order-search-result-card"
                    onClick={() => handleSelectResult(result)}
                    aria-label={t('common:orderSearch.openOrderAria', {
                      orderNumber: order.orderNumber,
                    })}
                  >
                    {/* Top Row */}
                    <div className="search-card-top">
                      <div className="search-card-id-group">
                        <span className="search-card-number" dir="ltr">
                          {order.orderNumber}
                        </span>
                        {renderStatusPill(tab)}
                      </div>
                      <span className="search-card-time">
                        {formatRelativeTime(order.createdAt, i18n.language)}
                      </span>
                    </div>

                    {/* Middle Row */}
                    <div className="search-card-mid">
                      <div className="search-card-student">
                        <User size={13} className="search-card-icon" aria-hidden="true" />
                        <span className="search-card-student-name">{studentDisplay}</span>
                        <span className="search-card-dot" aria-hidden="true">•</span>
                        <span className="search-card-items-count">
                          <ShoppingBag size={11} aria-hidden="true" />
                          <span>{itemsText}</span>
                        </span>
                      </div>
                      <span className="search-card-total">
                        {formatCurrency(order.total)}
                      </span>
                    </div>

                    {/* Bottom Row: InstaPay Ref + Match Hints */}
                    <div className="search-card-footer">
                      <div className="search-card-tags">
                        <span
                          className={`search-ref-chip ${matchedByRef ? 'highlighted' : ''}`}
                        >
                          <Receipt size={11} aria-hidden="true" />
                          <span>{t('common:orderSearch.refPrefix')}</span>
                          <span className="search-ref-code" dir="ltr">
                            {matchedByRef ? order.transactionRef : `•••${refTail}`}
                          </span>
                        </span>

                        {matchedByHandle && (
                          <span className="search-match-chip" dir="ltr">
                            <Hash size={10} aria-hidden="true" />
                            <span>{order.senderHandle}</span>
                          </span>
                        )}

                        {matchedByItem && (
                          <span className="search-match-chip">
                            <span>
                              {t('common:orderSearch.matchBadges.itemName', {
                                name: matchedItemName,
                              })}
                            </span>
                          </span>
                        )}
                      </div>
                      <ChevronLeft
                        size={15}
                        className="search-card-chevron"
                        aria-hidden="true"
                      />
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
