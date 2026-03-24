

class PWAService {

    private serviceWorkerRegistration: ServiceWorkerRegistration | null = null;

    constructor() {
        if (typeof window !== 'undefined') {
            this.init();
        }
    }

    private async init() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/sw.js', {
                    scope: '/',
                });
                this.serviceWorkerRegistration = registration;
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    if (newWorker) {
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            }
                        });
                    }
                });
            } catch (error) {
                console.error('[PWA] Service Worker registration failed:', error);
            }
        }
    }



    isInstalled(): boolean {
        return window.matchMedia('(display-mode: standalone)').matches ||
            (window.navigator as any).standalone === true ||
            document.referrer.includes('android-app://');
    }

    async updateServiceWorker(): Promise<void> {
        if (this.serviceWorkerRegistration) {
            await this.serviceWorkerRegistration.update();
        }
    }

    async unregisterServiceWorker(): Promise<boolean> {
        if (this.serviceWorkerRegistration) {
            return await this.serviceWorkerRegistration.unregister();
        }
        return false;
    }

    isOnline(): boolean {
        return navigator.onLine;
    }
    getRegistration(): ServiceWorkerRegistration | null {
        return this.serviceWorkerRegistration;
    }
}

export const pwaService = new PWAService();
