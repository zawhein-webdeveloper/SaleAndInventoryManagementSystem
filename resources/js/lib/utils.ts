import { InertiaLinkProps } from '@inertiajs/react';
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import settingsService from './settingsService';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// Cache for currency settings to avoid async calls in synchronous contexts
let currencyCache: string = 'MMK';
let currencyCacheTimestamp: number = 0;
const CURRENCY_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Cache for time format settings
let timeFormatCache: '12' | '24' = '24';
let timeFormatCacheTimestamp: number = 0;

/**
 * Initialize currency cache (call this on app startup)
 * This is safe to call even when user is not authenticated
 */
export async function initCurrencyCache(): Promise<void> {
    try {
        const settings = await settingsService.getSettings();
        currencyCache = settings.currency;
        currencyCacheTimestamp = Date.now();
        timeFormatCache = settings.time_format;
        timeFormatCacheTimestamp = Date.now();
    } catch (error) {
        // Silently fail - will use default MMK currency and 24-hour format
        // This prevents errors on login page where user is not authenticated
    }
}

/**
 * Format a number as currency using app settings
 * @param amount - The amount to format
 * @param currency - Optional currency code override (uses settings if not provided)
 * @param minimumFractionDigits - Minimum fraction digits (default: 0)
 * @returns Formatted currency string
 */
export function formatCurrency(
    amount: number,
    currency?: string,
    minimumFractionDigits: number = 0
): string {
    // Use provided currency or fallback to cached currency from settings
    const currencyCode = currency || currencyCache || 'MMK';

    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currencyCode,
        minimumFractionDigits,
    }).format(amount);
}

/**
 * Format currency asynchronously (refreshes cache if needed)
 * Use this when you want to ensure the latest currency setting is used
 */
export async function formatCurrencyAsync(
    amount: number,
    currency?: string,
    minimumFractionDigits: number = 0
): Promise<string> {
    let currencyCode = currency;

    if (!currencyCode) {
        // Check if cache is stale
        const now = Date.now();
        if (!currencyCache || (now - currencyCacheTimestamp) > CURRENCY_CACHE_DURATION) {
            try {
                const settings = await settingsService.getSettings();
                currencyCache = settings.currency;
                currencyCacheTimestamp = now;
            } catch (error) {
                console.warn('Failed to fetch currency settings:', error);
            }
        }
        currencyCode = currencyCache || 'MMK';
    }

    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currencyCode,
        minimumFractionDigits,
    }).format(amount);
}

export function isSameUrl(
    url1: NonNullable<InertiaLinkProps['href']>,
    url2: NonNullable<InertiaLinkProps['href']>,
) {
    return resolveUrl(url1) === resolveUrl(url2);
}

export function resolveUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

/**
 * Format a date/time as time string using app settings and locale
 * @param date - Date object or timestamp to format
 * @param locale - Locale code (default: 'en-US' or from i18n)
 * @param timeFormat - Optional time format override ('12' or '24')
 * @returns Formatted time string
 */
export function formatTime(
    date: Date | number | string,
    locale?: string,
    timeFormat?: '12' | '24'
): string {
    const dateObj = typeof date === 'string' || typeof date === 'number' 
        ? new Date(date) 
        : date;
    
    // Use provided format or cached format from settings
    const format = timeFormat || timeFormatCache || '24';
    
    // Get locale from i18n if available, otherwise use provided or default
    const localeCode = locale || (typeof window !== 'undefined' && (window as any).i18n?.language) || 'en-US';
    
    // Determine hour12 based on format
    const hour12 = format === '12';
    
    return new Intl.DateTimeFormat(localeCode, {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: hour12,
    }).format(dateObj);
}

/**
 * Format time asynchronously (refreshes cache if needed)
 * Use this when you want to ensure the latest time format setting is used
 */
export async function formatTimeAsync(
    date: Date | number | string,
    locale?: string,
    timeFormat?: '12' | '24'
): Promise<string> {
    let format = timeFormat;
    
    if (!format) {
        // Check if cache is stale
        const now = Date.now();
        if (!timeFormatCache || (now - timeFormatCacheTimestamp) > CURRENCY_CACHE_DURATION) {
            try {
                const settings = await settingsService.getSettings();
                timeFormatCache = settings.time_format;
                timeFormatCacheTimestamp = now;
            } catch (error) {
                console.warn('Failed to fetch time format settings:', error);
            }
        }
        format = timeFormatCache || '24';
    }
    
    const dateObj = typeof date === 'string' || typeof date === 'number' 
        ? new Date(date) 
        : date;
    
    const localeCode = locale || (typeof window !== 'undefined' && (window as any).i18n?.language) || 'en-US';
    const hour12 = format === '12';
    
    return new Intl.DateTimeFormat(localeCode, {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: hour12,
    }).format(dateObj);
}

/**
 * Format a number with thousand separators
 * @param value - The number or string to format
 * @returns Formatted string (e.g., "1,000")
 */
export function formatNumberWithCommas(value: number | string): string {
    if (value === undefined || value === null || value === '') return '';
    const num = typeof value === 'string' ? parseFloat(value.replace(/,/g, '')) : value;
    if (isNaN(num)) return value.toString();
    return new Intl.NumberFormat('en-US').format(num);
}

/**
 * Parse a number from a string with thousand separators
 * @param value - The string to parse
 * @returns Numeric value
 */
export function parseNumberFromCommas(value: string): number {
    return parseFloat(value.replace(/,/g, '')) || 0;
}
