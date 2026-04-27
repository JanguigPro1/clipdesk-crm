/**
 * Local preferences storage (theme, brand settings)
 * These remain in localStorage and are NOT synced with backend
 */

const THEME_KEY = 'clipdesk:theme';
const BRAND_NAME_KEY = 'clipdesk:brandName';
const BRAND_TAGLINE_KEY = 'clipdesk:brandTagline';

export function getTheme(): 'light' | 'dark' {
  return (localStorage.getItem(THEME_KEY) as 'light' | 'dark') || 'light';
}

export function setTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem(THEME_KEY, theme);
}

export function getBrandName(): string {
  return localStorage.getItem(BRAND_NAME_KEY) || 'ClipDesk';
}

export function setBrandName(name: string): void {
  localStorage.setItem(BRAND_NAME_KEY, name);
}

export function getBrandTagline(): string {
  return localStorage.getItem(BRAND_TAGLINE_KEY) || 'Agency CRM';
}

export function setBrandTagline(tagline: string): void {
  localStorage.setItem(BRAND_TAGLINE_KEY, tagline);
}
