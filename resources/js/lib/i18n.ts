import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import axios from './axios';

// Import translation files
import enTranslations from '../locales/en.json';
import myTranslations from '../locales/my.json';

// Translation resources
const resources = {
    en: {
        translation: enTranslations,
    },
    my: {
        translation: myTranslations,
    },
};

i18n.use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: 'en',
        defaultNS: 'translation',
        lng: localStorage.getItem('i18nextLng') || 'en',
        interpolation: {
            escapeValue: false,
        },
        react: {
            useSuspense: false,
        },
    });

// Function to load translations from API
export async function loadTranslations(locale: string) {
    try {
        const response = await axios.get(`/api/translations/${locale}`);
        if (response.data) {
            i18n.addResourceBundle(
                locale,
                'translation',
                response.data,
                true,
                true,
            );
        }
    } catch (error) {
        console.warn(`Failed to load translations for ${locale}:`, error);
    }
}

// Function to change language
export async function changeLanguage(locale: string) {
    await loadTranslations(locale);
    await i18n.changeLanguage(locale);
    // Save to localStorage
    localStorage.setItem('i18nextLng', locale);
    document.documentElement.lang = locale;
    // Save to API (if user is authenticated)
    try {
        await axios.post('/api/user/language', { language: locale });
    } catch (error) {
        // Silently fail if user is not authenticated or API is not available
        console.warn('Failed to save language preference:', error);
    }
}

export default i18n;
