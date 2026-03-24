/**
 * Offline Storage Service using IndexedDB
 * Provides offline support for POS operations
 */

interface PendingSale {
    id: string;
    data: any;
    timestamp: number;
    synced: boolean;
}

interface CachedProduct {
    id: number;
    data: any;
    timestamp: number;
}

interface CachedCustomer {
    id: number;
    data: any;
    timestamp: number;
}

interface PendingCustomer {
    id: string;
    data: any;
    timestamp: number;
    synced: boolean;
}

class OfflineStorageService {
    private dbName = 'pos_offline_db';
    private version = 3;
    private db: IDBDatabase | null = null;

    async init(): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;
                if (!db.objectStoreNames.contains('pendingSales')) {
                    const saleStore = db.createObjectStore('pendingSales', { keyPath: 'id' });
                    saleStore.createIndex('timestamp', 'timestamp', { unique: false });
                    saleStore.createIndex('synced', 'synced', { unique: false });
                }
                if (!db.objectStoreNames.contains('products')) {
                    const productStore = db.createObjectStore('products', { keyPath: 'id' });
                    productStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // Stock cache store
                if (!db.objectStoreNames.contains('stock')) {
                    const stockStore = db.createObjectStore('stock', { keyPath: 'id' });
                    stockStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // Customers cache store
                if (!db.objectStoreNames.contains('customers')) {
                    const customerStore = db.createObjectStore('customers', { keyPath: 'id' });
                    customerStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // Pending customers store
                if (!db.objectStoreNames.contains('pendingCustomers')) {
                    const customerStore = db.createObjectStore('pendingCustomers', { keyPath: 'id' });
                    customerStore.createIndex('timestamp', 'timestamp', { unique: false });
                    customerStore.createIndex('synced', 'synced', { unique: false });
                }
            };
        });
    }

    // Pending Sales Operations
    async savePendingSale(saleData: any): Promise<string> {
        if (!this.db) await this.init();

        const sale: PendingSale = {
            id: `pending_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            data: saleData,
            timestamp: Date.now(),
            synced: false,
        };

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingSales'], 'readwrite');
            const store = transaction.objectStore('pendingSales');
            const request = store.add(sale);

            request.onsuccess = () => resolve(sale.id);
            request.onerror = () => reject(request.error);
        });
    }

    async getPendingSales(): Promise<PendingSale[]> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingSales'], 'readonly');
            const store = transaction.objectStore('pendingSales');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async markSaleAsSynced(id: string): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingSales'], 'readwrite');
            const store = transaction.objectStore('pendingSales');
            const getRequest = store.get(id);

            getRequest.onsuccess = () => {
                const sale = getRequest.result;
                if (sale) {
                    sale.synced = true;
                    const updateRequest = store.put(sale);
                    updateRequest.onsuccess = () => resolve();
                    updateRequest.onerror = () => reject(updateRequest.error);
                } else {
                    resolve();
                }
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    }

    async deletePendingSale(id: string): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingSales'], 'readwrite');
            const store = transaction.objectStore('pendingSales');
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Product Cache Operations
    async cacheProducts(products: any[]): Promise<void> {
        if (!this.db) await this.init();
        if (!this.db) return;

        const transaction = this.db.transaction(['products'], 'readwrite');
        const store = transaction.objectStore('products');

        products.forEach((product) => {
            const cached: CachedProduct = {
                id: product.id,
                data: product,
                timestamp: Date.now(),
            };
            store.put(cached);
        });
    }

    async getCachedProducts(): Promise<any[]> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['products'], 'readonly');
            const store = transaction.objectStore('products');
            const request = store.getAll();

            request.onsuccess = () => {
                const products = (request.result || []).map((item: CachedProduct) => item.data);
                resolve(products);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // Stock Cache Operations
    async cacheStock(productId: number, warehouseId: number, stock: number): Promise<void> {
        if (!this.db) await this.init();
        const db = this.db;
        if (!db) return;

        const transaction = db.transaction(['stock'], 'readwrite');
        const store = transaction.objectStore('stock');
        const key = `${productId}_${warehouseId}`;

        store.put({
            id: key,
            productId,
            warehouseId,
            stock,
            timestamp: Date.now(),
        });
    }

    async getCachedStock(productId: number, warehouseId: number): Promise<number | null> {
        if (!this.db) await this.init();
        if (!this.db) return Promise.resolve(null);

        return new Promise((resolve, reject) => {
            if (!this.db) {
                resolve(null);
                return;
            }
            const transaction = this.db.transaction(['stock'], 'readonly');
            const store = transaction.objectStore('stock');
            const key = `${productId}_${warehouseId}`;
            const request = store.get(key);

            request.onsuccess = () => {
                const result = request.result;
                // Cache valid for 5 minutes
                if (result && result.timestamp && Date.now() - result.timestamp < 5 * 60 * 1000) {
                    resolve(result.stock);
                } else {
                    resolve(null);
                }
            };
            request.onerror = () => reject(request.error);
        });
    }

    // Invalidate stock cache for specific products
    async invalidateStockCache(productIds: number[], warehouseId: number): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['stock'], 'readwrite');
            const store = transaction.objectStore('stock');

            productIds.forEach((productId) => {
                const key = `${productId}_${warehouseId}`;
                store.delete(key);
            });

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }

    // Customer Cache Operations
    async cacheCustomers(customers: any[]): Promise<void> {
        if (!this.db) await this.init();
        if (!this.db) return;

        const transaction = this.db.transaction(['customers'], 'readwrite');
        const store = transaction.objectStore('customers');

        customers.forEach((customer) => {
            const cached: CachedCustomer = {
                id: customer.id,
                data: customer,
                timestamp: Date.now(),
            };
            store.put(cached);
        });
    }

    async getCachedCustomers(): Promise<any[]> {
        if (!this.db) await this.init();
        if (!this.db) return Promise.resolve([]);

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['customers'], 'readonly');
            const store = transaction.objectStore('customers');
            const request = store.getAll();

            request.onsuccess = () => {
                const customers = (request.result || []).map((item: CachedCustomer) => item.data);
                resolve(customers);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // Check online status
    isOnline(): boolean {
        return navigator.onLine;
    }

    // Pending Customers Operations
    async savePendingCustomer(customerData: any): Promise<string> {
        if (!this.db) await this.init();

        const customer: PendingCustomer = {
            id: `pending_customer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            data: customerData,
            timestamp: Date.now(),
            synced: false,
        };

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingCustomers'], 'readwrite');
            const store = transaction.objectStore('pendingCustomers');
            const request = store.add(customer);

            request.onsuccess = () => resolve(customer.id);
            request.onerror = () => reject(request.error);
        });
    }

    async getPendingCustomers(): Promise<PendingCustomer[]> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingCustomers'], 'readonly');
            const store = transaction.objectStore('pendingCustomers');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async markCustomerAsSynced(id: string): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingCustomers'], 'readwrite');
            const store = transaction.objectStore('pendingCustomers');
            const getRequest = store.get(id);

            getRequest.onsuccess = () => {
                const customer = getRequest.result;
                if (customer) {
                    customer.synced = true;
                    const updateRequest = store.put(customer);
                    updateRequest.onsuccess = () => resolve();
                    updateRequest.onerror = () => reject(updateRequest.error);
                } else {
                    resolve();
                }
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    }

    async deletePendingCustomer(id: string): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['pendingCustomers'], 'readwrite');
            const store = transaction.objectStore('pendingCustomers');
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Clear all cached data
    async clearCache(): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction(['products', 'stock', 'customers'], 'readwrite');
            const productStore = transaction.objectStore('products');
            const stockStore = transaction.objectStore('stock');
            const customerStore = transaction.objectStore('customers');

            Promise.all([
                new Promise<void>((res, rej) => {
                    const req = productStore.clear();
                    req.onsuccess = () => res();
                    req.onerror = () => rej(req.error);
                }),
                new Promise<void>((res, rej) => {
                    const req = stockStore.clear();
                    req.onsuccess = () => res();
                    req.onerror = () => rej(req.error);
                }),
                new Promise<void>((res, rej) => {
                    const req = customerStore.clear();
                    req.onsuccess = () => res();
                    req.onerror = () => rej(req.error);
                }),
            ])
                .then(() => resolve())
                .catch(reject);
        });
    }
}

export const offlineStorage = new OfflineStorageService();

