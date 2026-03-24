import React from 'react';
import { GlobalLoading } from '@/components/common/GlobalLoading';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as SonnerToaster } from 'sonner';
import '@/lib/i18n';
import { AuthProvider } from '@/providers/AuthProvider';
import { ThemeProvider, useTheme } from '@/providers/ThemeProvider';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import '../css/app.css';
import '@/lib/pwaService';
import { initCurrencyCache } from '@/lib/utils';

initCurrencyCache();

function SonnerToasterWrapper() {
    const { theme } = useTheme();
    const currentTheme = theme === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : theme;

    return (
        <SonnerToaster
            theme={currentTheme as 'light' | 'dark'}
            position="top-right"
            richColors
            closeButton
        />
    );
}

createInertiaApp({
    resolve: (name: string) => {
        const pages = import.meta.glob('./pages/**/*.tsx', {
            eager: true,
        }) as Record<string, { default: React.ComponentType }>;
        const page = pages[`./pages/${name}.tsx`];
        if (!page) {
            throw new Error(`Page not found: ${name}`);
        }
        return page.default;
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <ThemeProvider
                defaultTheme="system"
                storageKey="inventory-ui-theme"
            >
                <AuthProvider>
                    <>
                        <GlobalLoading />
                        <App {...props} />
                        <Toaster />
                        <SonnerToasterWrapper />
                    </>
                </AuthProvider>
            </ThemeProvider>,
        );
    },
});
