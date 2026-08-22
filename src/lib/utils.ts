/**
 * Converts English digits (0-9) to Bangla digits (০-৯)
 */
export function toBanglaDigits(num: string | number | undefined | null): string {
  if (num === undefined || num === null) return '';
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num.toString().replace(/\d/g, (digit) => banglaDigits[parseInt(digit)]);
}

/**
 * Converts Bangla digits (০-৯) to English digits (0-9)
 */
export function toEnglishDigits(str: string | undefined | null): string {
  if (!str) return '';
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return str.replace(/[০-৯]/g, (digit) => banglaDigits.indexOf(digit).toString());
}

export interface SiteSettings {
  facebookUrl: string;
  whatsappUrl: string;
  emailAddress: string;
  deliveryInside: number;
  deliveryOutside: number;
  maintenanceMode: boolean;
  adminEmail: string;
  adminPassword: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  facebookUrl: 'https://www.facebook.com/ProteiNLoversBd',
  whatsappUrl: 'https://wa.me/+8801881305361',
  emailAddress: 'hhasnayen@gmail.com',
  deliveryInside: 80,
  deliveryOutside: 130,
  maintenanceMode: false,
  adminEmail: process.env.NEXT_PUBLIC_ADMIN_EMAIL || '',
  adminPassword: process.env.NEXT_PUBLIC_ADMIN_PASSWORD || ''
};

export function getSiteSettings(): SiteSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_SETTINGS;
  }
  try {
    const stored = localStorage.getItem('protin_lovers_site_settings');
    if (stored) {
      return {
        ...DEFAULT_SETTINGS,
        ...JSON.parse(stored)
      };
    }
  } catch (e) {
    console.error('Failed to parse site settings:', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSiteSettings(settings: Partial<SiteSettings>): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getSiteSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem('protin_lovers_site_settings', JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save site settings:', e);
  }
}
