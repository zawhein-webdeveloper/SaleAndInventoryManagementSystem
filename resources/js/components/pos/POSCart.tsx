import { memo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormButton } from '@/components/common';
import { Trash2, Plus, Minus, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SaleItem } from '@/lib/saleService';
import { formatCurrency } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';

interface POSCartProps {
    items: SaleItem[];
    stockInfo: Record<number, number>;
    onUpdateQuantity: (index: number, quantity: number) => void;
    onRemoveItem: (index: number) => void;
    selectedIndex: number | null;
    onSelectItem: (index: number | null) => void;
}

export const POSCart = memo(function POSCart({
    items,
    stockInfo,
    onUpdateQuantity,
    onRemoveItem,
    selectedIndex,
    onSelectItem,
}: POSCartProps) {
    const { t } = useTranslation();
    const handleQuantityChange = useCallback(
        (index: number, delta: number) => {
            const item = items[index];
            if (!item) return;

            const currentQty = item.quantity;
            const newQty = Math.max(1, currentQty + delta);
            const availableStock = stockInfo[item.product_id] || 0;

            if (newQty <= availableStock) {
                onUpdateQuantity(index, newQty);
            }
        },
        [items, stockInfo, onUpdateQuantity]
    );

    const getStockWarning = useCallback((item: SaleItem) => {
        const availableStock = stockInfo[item.product_id] || 0;
        if (item.quantity > availableStock) {
            return t('pos.insufficientStockAvailable', { available: availableStock, defaultValue: `Insufficient stock. Available: ${availableStock}` });
        }
        if (availableStock <= 10 && availableStock > 0) {
            return t('pos.lowStockAvailable', { available: availableStock, defaultValue: `Low stock. Only ${availableStock} available` });
        }
        return null;
    }, [stockInfo, t]);

    if (items.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>{t('pos.cart', 'Cart')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8 text-muted-foreground">{t('pos.emptyCart', 'Cart is empty')}</div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('pos.cartCount', { count: items.length, defaultValue: `Cart (${items.length})` })}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[500px] overflow-y-auto">
                {items.map((item, index) => {
                    const warning = getStockWarning(item);
                    const isSelected = selectedIndex === index;

                    return (
                        <div
                            key={index}
                            className={`p-3 border rounded-md transition-all ${isSelected ? 'border-primary bg-primary/5' : 'border-border'
                                }`}
                            onClick={() => onSelectItem(index)}
                        >
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-sm truncate">
                                        {item.product?.name || t('pos.unknownProduct', 'Unknown Product')}
                                    </h4>
                                    <p className="text-xs text-muted-foreground">
                                        {item.product?.code || t('pos.na', 'N/A')} • {formatCurrency(item.unit_price)}
                                    </p>
                                </div>
                                <FormButton
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRemoveItem(index);
                                    }}
                                    className="ml-2"
                                >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </FormButton>
                            </div>  

                            {warning && (
                                <Alert variant="destructive" className="mb-2 py-2">
                                    <AlertTriangle className="h-3 w-3" />
                                    <AlertDescription className="text-xs">{warning}</AlertDescription>
                                </Alert>
                            )}

                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <FormButton
                                        variant="outline"
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleQuantityChange(index, -1);
                                        }}
                                        disabled={item.quantity <= 1}
                                    >
                                        <Minus className="h-3 w-3" />
                                    </FormButton>
                                    <span className="font-semibold w-12 text-center">{item.quantity}</span>
                                    <FormButton
                                        variant="outline"
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleQuantityChange(index, 1);
                                        }}
                                        disabled={(stockInfo[item.product_id] || 0) <= item.quantity}
                                    >
                                        <Plus className="h-3 w-3" />
                                    </FormButton>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold">
                                        {formatCurrency((item.unit_price || 0) * item.quantity)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
});

