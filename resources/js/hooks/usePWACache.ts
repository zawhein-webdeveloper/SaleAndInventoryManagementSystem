import { useEffect, useRef } from 'react';
import { pwaService } from '@/lib/pwaService';
export function usePWACache() {
    const lastUrlRef = useRef<string>('');

    useEffect(() => {
        const cacheCurrentPage = () => {
            const currentUrl = window.location.pathname;
            if (currentUrl && currentUrl !== '/offline' && currentUrl !== lastUrlRef.current) {
                lastUrlRef.current = currentUrl;
                pwaService.precachePage(currentUrl).catch(console.error);
            }
        };
        cacheCurrentPage();
        const handleLocationChange = () => {
            cacheCurrentPage();
        };
        window.addEventListener('popstate', handleLocationChange);
        const observer = new MutationObserver(() => {
            cacheCurrentPage();
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
        });
        const checkInterval = setInterval(cacheCurrentPage, 2000);
        const clearCacheInterval = setInterval(() => {
            pwaService.clearOldApiCache(24 * 60 * 60 * 1000).catch(console.error);
        }, 6 * 60 * 60 * 1000);
        pwaService.clearOldApiCache(24 * 60 * 60 * 1000).catch(console.error);
        return () => {
            window.removeEventListener('popstate', handleLocationChange);
            observer.disconnect();
            clearInterval(checkInterval);
            clearInterval(clearCacheInterval);
        };
    }, []);
}
