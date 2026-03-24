import { useState, useCallback, useMemo } from 'react';
import { SaleItem } from '@/lib/saleService';
import type { ProductForCart } from '@/types/pos';

export type { ProductForCart } from '@/types/pos';

interface UsePOSCartReturn {
    items: SaleItem[];
    selectedIndex: number | null;
    setSelectedIndex: (index: number | null) => void;
    addToCart: (product: ProductForCart, quantity?: number, unitPrice?: number) => void;
    updateQuantity: (index: number, quantity: number) => void;
    removeItem: (index: number) => void;
    clearCart: () => void;
    subtotal: number;
    itemCount: number;
    isEmpty: boolean;
}

/**
 * Hook to manage POS cart state and operations
 */
export function usePOSCart(): UsePOSCartReturn {
    const [items, setItems] = useState<SaleItem[]>([]);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    const addToCart = useCallback((product: ProductForCart, quantity: number = 1, unitPrice?: number) => {
        const price = unitPrice ?? product.sale_price;
        setItems(prev => {
            const existingIndex = prev.findIndex(item => item.product_id === product.id);

            if (existingIndex >= 0) {
                const newItems = [...prev];
                newItems[existingIndex] = {
                    ...newItems[existingIndex],
                    quantity: newItems[existingIndex].quantity + quantity,
                    unit_price: price,
                };
                return newItems;
            }

            return [
                ...prev,
                {
                    product_id: product.id,
                    quantity,
                    unit_price: price,
                    product: {
                        id: product.id,
                        name: product.name,
                        code: product.code,
                    },
                },
            ];
        });
    }, []);

    const updateQuantity = useCallback((index: number, quantity: number) => {
        if (quantity < 1) return;

        setItems(prev => {
            const newItems = [...prev];
            if (newItems[index]) {
                newItems[index] = { ...newItems[index], quantity };
            }
            return newItems;
        });
    }, []);

    const removeItem = useCallback((index: number) => {
        setItems(prev => prev.filter((_, i) => i !== index));

        setSelectedIndex(prev => {
            if (prev === null) return null;
            if (prev === index) return null;
            if (prev > index) return prev - 1;
            return prev;
        });
    }, []);

    const clearCart = useCallback(() => {
        setItems([]);
        setSelectedIndex(null);
    }, []);

    const subtotal = useMemo(() => {
        return items.reduce((sum, item) => sum + (item.unit_price || 0) * item.quantity, 0);
    }, [items]);

    const itemCount = useMemo(() => {
        return items.reduce((sum, item) => sum + item.quantity, 0);
    }, [items]);

    const isEmpty = items.length === 0;

    return {
        items,
        selectedIndex,
        setSelectedIndex,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        subtotal,
        itemCount,
        isEmpty,
    };
}
