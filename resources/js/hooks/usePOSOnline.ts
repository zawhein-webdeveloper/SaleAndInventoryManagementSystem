import { useState, useEffect } from 'react';
import { toast } from '@/lib/toast';

export function usePOSOnline(options?: { onOffline?: () => void }) {
    const [isOnline, setIsOnline] = useState(
        typeof navigator !== 'undefined' ? navigator.onLine : true
    );

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);

        const handleOffline = () => {
            setIsOnline(false);
            toast({
                title: 'No Internet Connection',
                description: 'You are offline. Please reconnect to continue processing sales.',
                variant: 'destructive',
            });
            options?.onOffline?.();
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [options?.onOffline]);

    return { isOnline };
}
