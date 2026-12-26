import React from 'react';
import { useTranslation } from 'react-i18next';
import { Store, ChevronDown, Search, Bell } from 'lucide-react';
import { useRestaurantProfileStore } from '../../data/restaurantProfileStore';
import { useWorkingHoursStore, formatTime12h } from '../../data/workingHoursStore';
import './TopHeader.css';

interface TopHeaderProps {
  onSearchClick?: () => void;
  onNotificationsClick?: () => void;
  hasNotifications?: boolean;
  unreadCount?: number;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  onSearchClick,
  onNotificationsClick,
  hasNotifications = false,
  unreadCount = 0,
}) => {
  const { t, i18n } = useTranslation('common');
  const { profile } = useRestaurantProfileStore();
  const { getEffectiveStatus } = useWorkingHoursStore();

  const isArabic = (i18n.resolvedLanguage || i18n.language || 'ar').startsWith('ar');
  const effectiveStatus = getEffectiveStatus(profile.isOpen);

  let statusText = '';
  if (!profile.isOpen) {
    statusText = t('brandStatusClosed');
  } else if (!effectiveStatus.isEffectiveOpen) {
    statusText = t('brandStatusOutsideHours');
  } else {
    const closeTimeStr = effectiveStatus.activeShiftClosingTime || '23:00';
    const formattedClose = formatTime12h(closeTimeStr, isArabic);
    statusText = t('brandStatusOpenDynamic', { time: formattedClose });
  }

  const showNumericBadge = unreadCount > 0;
  const formattedBadgeCount = unreadCount > 9 ? '9+' : String(unreadCount);
  const notificationsAriaLabel = showNumericBadge
    ? `${t('header.notificationsAria')} — ${t('notificationsCenter.unreadAria', {
        count: unreadCount,
      })}`
    : t('header.notificationsAria');

  return (
    <header className="top-header">
      {/* Restaurant Info */}
      <div className="header-brand">
        <div className="brand-logo-container">
          <Store size={22} className="brand-icon" />
        </div>
        <div className="brand-details">
          <div className="brand-title-row">
            <span className="brand-name">{profile.name}</span>
            <ChevronDown size={15} className="brand-chevron" />
          </div>
          <div className="brand-status-row">
            <span className={`status-dot ${effectiveStatus.isEffectiveOpen ? 'open' : 'closed'}`}></span>
            <span className="status-text">{statusText}</span>
          </div>
        </div>
      </div>

      {/* Header Actions */}
      <div className="header-actions">
        <button
          id="header-search-btn"
          type="button"
          className="header-action-btn"
          aria-label={t('header.searchAria')}
          onClick={onSearchClick}
        >
          <Search size={21} className="action-icon" />
        </button>
        <button
          id="header-notifications-btn"
          type="button"
          className="header-action-btn bell-btn"
          aria-label={notificationsAriaLabel}
          onClick={onNotificationsClick}
        >
          <Bell size={21} className="action-icon" />
          {showNumericBadge ? (
            <span className="notification-count-badge" aria-hidden="true">
              {formattedBadgeCount}
            </span>
          ) : (
            hasNotifications && <span className="notification-badge-dot" aria-hidden="true"></span>
          )}
        </button>
      </div>
    </header>
  );
};
