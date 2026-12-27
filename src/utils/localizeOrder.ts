import { TFunction } from 'i18next';
import i18n from '../i18n';
import { OrderItem } from '../types/order';

export function getLocalizedItemName(item: OrderItem, t: TFunction): string {
  const translated = t(`orders:mockData.items.${item.id}`);
  if (translated && !translated.startsWith('orders:mockData.items.') && translated !== `mockData.items.${item.id}`) {
    return translated;
  }

  const currentLang = i18n?.resolvedLanguage || i18n?.language || 'ar';
  if (currentLang.startsWith('en') && item.nameEn) {
    return item.nameEn;
  }

  return item.name;
}

export function getLocalizedStudentName(name: string, t: TFunction): string {
  const translated = t(`orders:mockData.students.${name}`);
  return translated && !translated.startsWith('orders:mockData.students.') && translated !== `mockData.students.${name}`
    ? translated
    : name;
}

export function getLocalizedStudentNote(note: string | undefined, t: TFunction): string {
  if (!note) return '';
  const translated = t(`orders:mockData.notes.${note}`);
  return translated && !translated.startsWith('orders:mockData.notes.') && translated !== `mockData.notes.${note}`
    ? translated
    : note;
}
