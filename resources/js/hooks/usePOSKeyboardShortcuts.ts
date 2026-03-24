import { useEffect, RefObject } from 'react';
import { SaleItem } from '@/lib/saleService';
import { Sale } from '@/lib/saleService';

export interface UsePOSKeyboardShortcutsOptions {
    barcodeInputRef: RefObject<HTMLInputElement | null>;
    setBarcodeInput: (v: string) => void;
    onNewSale: () => void;
    onPrintReceipt: () => void;
    completedSale: Sale | null;
    selectedCartIndex: number | null;
    cartItems: SaleItem[];
    stockInfo: Record<number, number>;
    onRemoveItem: (index: number) => void;
    setSelectedCartIndex: (index: number | null) => void;
    onUpdateQuantity: (index: number, quantity: number) => void;
    canCreateSale: boolean;
    onSubmit: () => void;
    showReceipt: boolean;
    setShowReceipt: (v: boolean) => void;
    onEscapeReceipt: () => void;
}

export function usePOSKeyboardShortcuts(options: UsePOSKeyboardShortcutsOptions): void {
    const {
        barcodeInputRef,
        setBarcodeInput,
        onNewSale,
        onPrintReceipt,
        completedSale,
        selectedCartIndex,
        cartItems,
        stockInfo,
        onRemoveItem,
        setSelectedCartIndex,
        onUpdateQuantity,
        canCreateSale,
        onSubmit,
        showReceipt,
        setShowReceipt,
        onEscapeReceipt,
    } = options;

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const isInputFocused =
                e.target instanceof HTMLInputElement ||
                e.target instanceof HTMLTextAreaElement ||
                e.target instanceof HTMLSelectElement;

            if (isInputFocused) {
                if (e.key === 'Enter' && (e.target as HTMLElement).id === 'barcode-input') {
                    e.preventDefault();
                    return;
                }
                if (e.key === 'Escape' && (e.target as HTMLElement).id === 'barcode-input') {
                    (e.target as HTMLInputElement).value = '';
                    setBarcodeInput('');
                    return;
                }
                return;
            }

            switch (e.key) {
                case 'F1':
                    e.preventDefault();
                    barcodeInputRef.current?.focus();
                    break;
                case 'F2':
                    e.preventDefault();
                    onNewSale();
                    break;
                case 'F3':
                    if (completedSale) {
                        e.preventDefault();
                        onPrintReceipt();
                    }
                    break;
                case 'Delete':
                case 'Backspace':
                    if (selectedCartIndex !== null) {
                        e.preventDefault();
                        onRemoveItem(selectedCartIndex);
                        setSelectedCartIndex(null);
                    }
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    if (selectedCartIndex !== null && selectedCartIndex > 0) {
                        setSelectedCartIndex(selectedCartIndex - 1);
                    } else if (selectedCartIndex === null && cartItems.length > 0) {
                        setSelectedCartIndex(cartItems.length - 1);
                    }
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    if (selectedCartIndex !== null && selectedCartIndex < cartItems.length - 1) {
                        setSelectedCartIndex(selectedCartIndex + 1);
                    } else if (selectedCartIndex === null && cartItems.length > 0) {
                        setSelectedCartIndex(0);
                    }
                    break;
                case '+':
                case '=':
                    if (selectedCartIndex !== null) {
                        e.preventDefault();
                        const item = cartItems[selectedCartIndex];
                        if (item) {
                            const availableStock = stockInfo[item.product_id] ?? 0;
                            if (item.quantity < availableStock) {
                                onUpdateQuantity(selectedCartIndex, item.quantity + 1);
                            }
                        }
                    }
                    break;
                case '-':
                    if (selectedCartIndex !== null) {
                        e.preventDefault();
                        const item = cartItems[selectedCartIndex];
                        if (item && item.quantity > 1) {
                            onUpdateQuantity(selectedCartIndex, item.quantity - 1);
                        }
                    }
                    break;
                case 'Enter':
                    if (e.ctrlKey && canCreateSale) {
                        e.preventDefault();
                        onSubmit();
                    }
                    break;
                case 'Escape':
                    if (showReceipt) {
                        setShowReceipt(false);
                        onEscapeReceipt();
                    } else if (selectedCartIndex !== null) {
                        setSelectedCartIndex(null);
                    }
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        barcodeInputRef,
        setBarcodeInput,
        onNewSale,
        onPrintReceipt,
        completedSale,
        selectedCartIndex,
        cartItems,
        stockInfo,
        onRemoveItem,
        setSelectedCartIndex,
        onUpdateQuantity,
        canCreateSale,
        onSubmit,
        showReceipt,
        setShowReceipt,
        onEscapeReceipt,
    ]);
}
