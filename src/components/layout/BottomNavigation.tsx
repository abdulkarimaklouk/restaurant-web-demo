import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList,
  UtensilsCrossed,
  BarChart2,
  FlaskConical,
  Settings,
} from 'lucide-react';
import { useOrderStore } from '../../data/mockStore';
import './BottomNavigation.css';

export type NavTab = 'orders' | 'menu' | 'analytics' | 'demo' | 'settings';

interface BottomNavigationProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onShowNotice?: (message: string) => void;
  unreadOrdersCount?: number;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onTabChange,
  unreadOrdersCount,
}) => {
  const { t } = useTranslation('common');
  const { counts } = useOrderStore();
  const unreadCount =
    unreadOrdersCount !== undefined ? unreadOrdersCount : counts.pending + counts.new;

  const handleNavClick = (dest: NavTab) => {
    onTabChange(dest);
  };

  return (
    <footer className="bottom-nav-footer" aria-label={t('nav.mainNavAria')}>
      {/* 1. Orders */}
      <button
        type="button"
        id="nav-tab-orders"
        className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
        onClick={() => handleNavClick('orders')}
        aria-label={t('nav.orders')}
        aria-current={activeTab === 'orders' ? 'page' : undefined}
      >
        <span className="nav-pill-content">
          <span className="nav-icon-wrap">
            <ClipboardList size={19} strokeWidth={2.2} className="nav-icon" />
            {unreadCount > 0 && (
              <span
                className="nav-orders-badge"
                aria-label={t('nav.newOrdersBadge', { count: unreadCount })}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </span>
          <span className="nav-label">{t('nav.orders')}</span>
        </span>
      </button>

      {/* 2. Menu */}
      <button
        type="button"
        id="nav-tab-menu"
        className={`nav-item ${activeTab === 'menu' ? 'active' : ''}`}
        onClick={() => handleNavClick('menu')}
        aria-label={t('nav.menu')}
        aria-current={activeTab === 'menu' ? 'page' : undefined}
      >
        <span className="nav-pill-content">
          <span className="nav-icon-wrap">
            <UtensilsCrossed size={19} strokeWidth={2.2} className="nav-icon" />
          </span>
          <span className="nav-label">{t('nav.menu')}</span>
        </span>
      </button>

      {/* 3. Analytics */}
      <button
        type="button"
        id="nav-tab-analytics"
        className={`nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
        onClick={() => handleNavClick('analytics')}
        aria-label={t('nav.analytics')}
        aria-current={activeTab === 'analytics' ? 'page' : undefined}
      >
        <span className="nav-pill-content">
          <span className="nav-icon-wrap">
            <BarChart2 size={19} strokeWidth={2.2} className="nav-icon" />
          </span>
          <span className="nav-label">{t('nav.analytics')}</span>
        </span>
      </button>

      {/* 4. Demo Tools */}
      <button
        type="button"
        id="nav-tab-demo"
        className={`nav-item ${activeTab === 'demo' ? 'active' : ''}`}
        onClick={() => handleNavClick('demo')}
        aria-label={t('nav.demoAria')}
        aria-current={activeTab === 'demo' ? 'page' : undefined}
      >
        <span className="nav-pill-content">
          <span className="nav-icon-wrap">
            <FlaskConical size={19} strokeWidth={2.2} className="nav-icon" />
          </span>
          <span className="nav-label">{t('nav.demo')}</span>
        </span>
      </button>

      {/* 5. Settings */}
      <button
        type="button"
        id="nav-tab-settings"
        className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
        onClick={() => handleNavClick('settings')}
        aria-label={t('nav.settings')}
        aria-current={activeTab === 'settings' ? 'page' : undefined}
      >
        <span className="nav-pill-content">
          <span className="nav-icon-wrap">
            <Settings size={19} strokeWidth={2.2} className="nav-icon" />
          </span>
          <span className="nav-label">{t('nav.settings')}</span>
        </span>
      </button>
    </footer>
  );
};
