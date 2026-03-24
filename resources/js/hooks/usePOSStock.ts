import { useState, useCallback, useRef, useEffect } from 'react';
import saleService from '@/lib/saleService';

interface UsePOSStockOptions {
    warehouseId: number;
    debounceMs?: number;
}

interface UsePOSStockReturn {
    stockInfo: Record<number, number>;
    isLoading: boolean;
    getStock: (productId: number) => number;
    loadStockForProducts: (productIds: number[]) => Promise<void>;
    updateStockAfterSale: (soldItems: Array<{ product_id: number; quantity: number }>) => void;
    clearStock: () => void;
    refreshStock: (productIds: number[]) => Promise<void>;
}

export function usePOSStock(options: UsePOSStockOptions): UsePOSStockReturn {
    const { warehouseId, debounceMs = 300 } = options;

    const [stockInfo, setStockInfo] = useState<Record<number, number>>({});
    const [isLoading, setIsLoading] = useState(false);

    const loadingProductsRef = useRef<Set<number>>(new Set());
    const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const pendingProductsRef = useRef<Set<number>>(new Set());
    useEffect(() => {
        setStockInfo({});
        loadingProductsRef.current.clear();
        pendingProductsRef.current.clear();
    }, [warehouseId]);

    const executeBatchLoad = useCallback(async () => {
        if (!warehouseId || pendingProductsRef.current.size === 0) return;

        const productIds = Array.from(pendingProductsRef.current);
        pendingProductsRef.current.clear();
        const productsToLoad = productIds.filter(id =>
            !loadingProductsRef.current.has(id)
        );

        if (productsToLoad.length === 0) return;

        productsToLoad.forEach(id => loadingProductsRef.current.add(id));
        setIsLoading(true);

        try {
            const response = await saleService.getBatchStock(productsToLoad, warehouseId);

            if (response.success && response.data) {
                setStockInfo(prev => {
                    const updated = { ...prev };
                    for (const stockData of response.data!) {
                        updated[stockData.product_id] = stockData.available_stock;
                    }
                    return updated;
                });
            }
        } catch (error) {
            console.error('Failed to load batch stock:', error);
            setStockInfo(prev => {
                const updated = { ...prev };
                productsToLoad.forEach(id => {
                    if (updated[id] === undefined) {
                        updated[id] = 0;
                    }
                });
                return updated;
            });
        } finally {
            productsToLoad.forEach(id => loadingProductsRef.current.delete(id));
            setIsLoading(loadingProductsRef.current.size > 0);
        }
    }, [warehouseId]);

    const loadStockForProducts = useCallback(async (productIds: number[]) => {
        if (!warehouseId || productIds.length === 0) return;
        productIds.forEach(id => pendingProductsRef.current.add(id));
        if (debounceTimeoutRef.current) {
            clearTimeout(debounceTimeoutRef.current);
        }

        debounceTimeoutRef.current = setTimeout(() => {
            executeBatchLoad();
        }, debounceMs);
    }, [warehouseId, debounceMs, executeBatchLoad]);

    const getStock = useCallback((productId: number): number => {
        return stockInfo[productId] ?? 0;
    }, [stockInfo]);

    const updateStockAfterSale = useCallback((soldItems: Array<{ product_id: number; quantity: number }>) => {
        setStockInfo(prev => {
            const updated = { ...prev };
            soldItems.forEach(item => {
                const currentStock = updated[item.product_id] ?? 0;
                updated[item.product_id] = Math.max(0, currentStock - item.quantity);
            });
            return updated;
        });
    }, []);

    const clearStock = useCallback(() => {
        setStockInfo({});
        loadingProductsRef.current.clear();
        pendingProductsRef.current.clear();
        if (debounceTimeoutRef.current) {
            clearTimeout(debounceTimeoutRef.current);
        }
    }, []);

    const refreshStock = useCallback(async (productIds: number[]) => {
        if (!warehouseId || productIds.length === 0) return;
        setStockInfo(prev => {
            const updated = { ...prev };
            productIds.forEach(id => delete updated[id]);
            return updated;
        });
        const productsToLoad = productIds.filter(id => !loadingProductsRef.current.has(id));
        if (productsToLoad.length === 0) return;

        productsToLoad.forEach(id => loadingProductsRef.current.add(id));
        setIsLoading(true);

        try {
            const response = await saleService.getBatchStock(productsToLoad, warehouseId);

            if (response.success && response.data) {
                setStockInfo(prev => {
                    const updated = { ...prev };
                    for (const stockData of response.data!) {
                        updated[stockData.product_id] = stockData.available_stock;
                    }
                    return updated;
                });
            }
        } catch (error) {
            console.error('Failed to refresh stock:', error);
        } finally {
            productsToLoad.forEach(id => loadingProductsRef.current.delete(id));
            setIsLoading(loadingProductsRef.current.size > 0);
        }
    }, [warehouseId]);
    useEffect(() => {
        return () => {
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current);
            }
        };
    }, []);

    return {
        stockInfo,
        isLoading,
        getStock,
        loadStockForProducts,
        updateStockAfterSale,
        clearStock,
        refreshStock,
    };
}
