import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'dark' | 'light' | 'system';
export type BrandColor = 'blue' | 'green' | 'yellow' | 'orange' | 'violet';

interface ThemeProviderProps {
    children: React.ReactNode;
    defaultTheme?: Theme;
    storageKey?: string;
}

interface ThemeProviderState {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    brand: BrandColor;
    setBrand: (brand: BrandColor) => void;
}

const initialState: ThemeProviderState = {
    theme: 'system',
    setTheme: () => null,
    brand: 'blue',
    setBrand: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
    children,
    defaultTheme = 'system',
    storageKey = 'vite-ui-theme',
    ...props
}: ThemeProviderProps) {
    const brandStorageKey = `${storageKey}-brand-color`;
    const [theme, setTheme] = useState<Theme>(
        () => (localStorage.getItem(storageKey) as Theme) || defaultTheme,
    );
    const [brand, setBrand] = useState<BrandColor>(
        () => (localStorage.getItem(brandStorageKey) as BrandColor) || 'blue',
    );

    useEffect(() => {
        const root = window.document.documentElement;
        document.documentElement.lang =
            localStorage.getItem('i18nextLng') || 'en'
        root.classList.remove('light', 'dark');

        if (theme === 'system') {
            const systemTheme = window.matchMedia(
                '(prefers-color-scheme: dark)',
            ).matches
                ? 'dark'
                : 'light';

            root.classList.add(systemTheme);
            return;
        }

        root.classList.add(theme);
    }, [theme]);

    useEffect(() => {
        const root = window.document.documentElement;
        root.dataset.brand = brand;
    }, [brand]);

    const value = {
        theme,
        setTheme: (theme: Theme) => {
            localStorage.setItem(storageKey, theme);
            setTheme(theme);
        },
        brand,
        setBrand: (color: BrandColor) => {
            localStorage.setItem(brandStorageKey, color);
            setBrand(color);
        },
    };

    return (
        <ThemeProviderContext.Provider {...props} value={value}>
            {children}
        </ThemeProviderContext.Provider>
    );
}

export const useTheme = () => {
    const context = useContext(ThemeProviderContext);

    if (context === undefined)
        throw new Error('useTheme must be used within a ThemeProvider');

    return context;
};
