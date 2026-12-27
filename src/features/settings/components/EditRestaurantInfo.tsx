import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Building2,
  Info,
  Phone,
  MessageSquare,
  Mail,
  AlertCircle,
} from 'lucide-react';
import { ToastProps } from '../../../components/ui/Toast';
import {
  RESTAURANT_EMAIL_REGEX,
  useRestaurantInfoStore,
} from '../../../data/restaurantInfoStore';
import './EditRestaurantInfo.css';

export interface EditRestaurantInfoProps {
  onBack: () => void;
  onShowToast: (message: string, type?: ToastProps['type']) => void;
}

type InfoFieldKey = 'phone' | 'address' | 'whatsapp' | 'email';

type FieldErrors = Partial<Record<InfoFieldKey, string>>;

export const EditRestaurantInfo: React.FC<EditRestaurantInfoProps> = ({
  onBack,
  onShowToast,
}) => {
  const { t } = useTranslation('settings');
  const { info, updateInfo } = useRestaurantInfoStore();

  // Local form state initialized from persisted/default store values
  const [phoneNumber, setPhoneNumber] = useState(info.phone);
  const [address, setAddress] = useState(info.address);
  const [whatsappNumber, setWhatsappNumber] = useState(info.whatsapp);
  const [emailAddress, setEmailAddress] = useState(info.email);
  const [errors, setErrors] = useState<FieldErrors>({});

  const phoneInputRef = useRef<HTMLInputElement>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const whatsappInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const validateSingleField = (field: InfoFieldKey, value: string): string | undefined => {
    const trimmed = value.trim();

    if (field === 'phone') {
      return trimmed ? undefined : t('restaurantInfo.phoneRequired');
    }
    if (field === 'address') {
      return trimmed ? undefined : t('restaurantInfo.addressRequired');
    }
    if (field === 'whatsapp') {
      return trimmed ? undefined : t('restaurantInfo.whatsappRequired');
    }
    if (field === 'email') {
      if (!trimmed) return t('restaurantInfo.emailRequired');
      if (!RESTAURANT_EMAIL_REGEX.test(trimmed)) return t('restaurantInfo.emailInvalid');
      return undefined;
    }

    return undefined;
  };

  const handleFieldBlur = (field: InfoFieldKey, value: string) => {
    const fieldError = validateSingleField(field, value);
    setErrors((prev) => {
      if (prev[field] === fieldError) return prev;
      return { ...prev, [field]: fieldError };
    });
  };

  const clearFieldError = (field: InfoFieldKey) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      return { ...prev, [field]: undefined };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: FieldErrors = {
      phone: validateSingleField('phone', phoneNumber),
      address: validateSingleField('address', address),
      whatsapp: validateSingleField('whatsapp', whatsappNumber),
      email: validateSingleField('email', emailAddress),
    };

    setErrors(nextErrors);

    const orderedFields: Array<{
      key: InfoFieldKey;
      ref: React.RefObject<HTMLInputElement>;
    }> = [
      { key: 'phone', ref: phoneInputRef },
      { key: 'address', ref: addressInputRef },
      { key: 'whatsapp', ref: whatsappInputRef },
      { key: 'email', ref: emailInputRef },
    ];

    for (const item of orderedFields) {
      const errMsg = nextErrors[item.key];
      if (errMsg) {
        onShowToast(errMsg, 'warning');
        item.ref.current?.focus();
        return;
      }
    }

    const saved = updateInfo({
      phone: phoneNumber.trim(),
      address: address.trim(),
      whatsapp: whatsappNumber.trim(),
      email: emailAddress.trim(),
    });

    if (saved) {
      onShowToast(t('restaurantInfo.saveSuccess'), 'success');
      onBack();
    } else {
      onShowToast(t('restaurantInfo.emailInvalid'), 'warning');
    }
  };

  return (
    <div className="edit-info-view" aria-label={t('restaurantInfo.pageTitle')}>
      {/* Demo Notice Banner */}
      <div className="demo-notice-bar" role="status">
        <Info size={11} className="notice-icon" aria-hidden="true" />
        <span className="notice-text">{t('demoNotice')}</span>
      </div>

      {/* Header with Back button and Page Title */}
      <header className="edit-info-header">
        <button
          type="button"
          className="edit-back-btn"
          onClick={onBack}
          aria-label={t('restaurantInfo.backAria')}
        >
          <ArrowLeft size={19} className="edit-back-icon" />
        </button>
        <h1 className="edit-info-title">{t('restaurantInfo.pageTitle')}</h1>
      </header>

      {/* Scrollable Form Content */}
      <div className="edit-info-scroll">
        <form onSubmit={handleSubmit} className="edit-info-form" noValidate>
          {/* Info Banner Card */}
          <div className="info-banner-card">
            <div className="info-banner-icon-wrap" aria-hidden="true">
              <Building2 size={16} />
            </div>
            <div className="info-banner-content">
              <h2 className="info-banner-title">{t('restaurantInfo.infoCardTitle')}</h2>
              <p className="info-banner-desc">{t('restaurantInfo.infoCardDesc')}</p>
            </div>
          </div>

          {/* Form Fields Card */}
          <div className="edit-form-card">
            {/* Field 1: Phone Number */}
            <div className={`form-field-group ${errors.phone ? 'has-error' : ''}`}>
              <label htmlFor="restaurant-phone-field" className="form-field-label">
                <Phone size={13} className="field-icon" aria-hidden="true" />
                <span>{t('restaurantInfo.phoneLabel')}</span>
                <span className="field-required-mark" aria-hidden="true">*</span>
              </label>
              <input
                ref={phoneInputRef}
                id="restaurant-phone-field"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                className="form-text-input"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  clearFieldError('phone');
                }}
                onBlur={() => handleFieldBlur('phone', phoneNumber)}
                placeholder={t('restaurantInfo.phonePlaceholder')}
                aria-invalid={errors.phone ? 'true' : 'false'}
                aria-describedby={errors.phone ? 'restaurant-phone-error' : undefined}
                required
              />
              {errors.phone && (
                <div id="restaurant-phone-error" className="info-field-error">
                  <AlertCircle size={12} className="info-error-icon" aria-hidden="true" />
                  <span>{errors.phone}</span>
                </div>
              )}
            </div>

            {/* Field 2: Restaurant Address */}
            <div className={`form-field-group ${errors.address ? 'has-error' : ''}`}>
              <label htmlFor="restaurant-address-field" className="form-field-label">
                <Building2 size={13} className="field-icon" aria-hidden="true" />
                <span>{t('restaurantInfo.addressLabel')}</span>
                <span className="field-required-mark" aria-hidden="true">*</span>
              </label>
              <input
                ref={addressInputRef}
                id="restaurant-address-field"
                name="address"
                type="text"
                autoComplete="street-address"
                enterKeyHint="next"
                className="form-text-input"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  clearFieldError('address');
                }}
                onBlur={() => handleFieldBlur('address', address)}
                placeholder={t('restaurantInfo.addressPlaceholder')}
                aria-invalid={errors.address ? 'true' : 'false'}
                aria-describedby={errors.address ? 'restaurant-address-error' : undefined}
                required
              />
              {errors.address && (
                <div id="restaurant-address-error" className="info-field-error">
                  <AlertCircle size={12} className="info-error-icon" aria-hidden="true" />
                  <span>{errors.address}</span>
                </div>
              )}
            </div>

            {/* Field 3: WhatsApp Number */}
            <div className={`form-field-group ${errors.whatsapp ? 'has-error' : ''}`}>
              <label htmlFor="restaurant-whatsapp-field" className="form-field-label">
                <MessageSquare size={13} className="field-icon" aria-hidden="true" />
                <span>{t('restaurantInfo.whatsappLabel')}</span>
                <span className="field-required-mark" aria-hidden="true">*</span>
              </label>
              <input
                ref={whatsappInputRef}
                id="restaurant-whatsapp-field"
                name="whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                className="form-text-input"
                value={whatsappNumber}
                onChange={(e) => {
                  setWhatsappNumber(e.target.value);
                  clearFieldError('whatsapp');
                }}
                onBlur={() => handleFieldBlur('whatsapp', whatsappNumber)}
                placeholder={t('restaurantInfo.whatsappPlaceholder')}
                aria-invalid={errors.whatsapp ? 'true' : 'false'}
                aria-describedby={errors.whatsapp ? 'restaurant-whatsapp-error' : undefined}
                required
              />
              {errors.whatsapp && (
                <div id="restaurant-whatsapp-error" className="info-field-error">
                  <AlertCircle size={12} className="info-error-icon" aria-hidden="true" />
                  <span>{errors.whatsapp}</span>
                </div>
              )}
            </div>

            {/* Field 4: Email Address */}
            <div className={`form-field-group ${errors.email ? 'has-error' : ''}`}>
              <label htmlFor="restaurant-email-field" className="form-field-label">
                <Mail size={13} className="field-icon" aria-hidden="true" />
                <span>{t('restaurantInfo.emailLabel')}</span>
                <span className="field-required-mark" aria-hidden="true">*</span>
              </label>
              <input
                ref={emailInputRef}
                id="restaurant-email-field"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
                dir="ltr"
                className="form-text-input"
                value={emailAddress}
                onChange={(e) => {
                  setEmailAddress(e.target.value);
                  clearFieldError('email');
                }}
                onBlur={() => handleFieldBlur('email', emailAddress)}
                placeholder={t('restaurantInfo.emailPlaceholder')}
                aria-invalid={errors.email ? 'true' : 'false'}
                aria-describedby={errors.email ? 'restaurant-email-error' : undefined}
                required
              />
              {errors.email && (
                <div id="restaurant-email-error" className="info-field-error">
                  <AlertCircle size={12} className="info-error-icon" aria-hidden="true" />
                  <span>{errors.email}</span>
                </div>
              )}
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="edit-actions-container">
            <button type="submit" id="btn-save-restaurant-info" className="btn-save-changes">
              {t('restaurantInfo.saveBtn')}
            </button>
            <button
              type="button"
              id="btn-cancel-restaurant-info"
              className="btn-cancel-edit"
              onClick={onBack}
            >
              {t('restaurantInfo.cancelBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
