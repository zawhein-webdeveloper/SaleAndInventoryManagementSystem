import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { FormInput, FormButton } from '@/components/common';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Product } from '@/lib/productService';
import warehouseService, { Warehouse } from '@/lib/warehouseService';
import api from '@/lib/axios';
import { toast } from '@/lib/toast';
import { formatCurrency } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface ProductDiscountDialogProps {
    open: boolean;
    product: Product | null;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
}

interface ProductWarehouseDiscount {
    warehouse_id: number;
    discount_amount: number;
    discount_percent: number;
}

export function ProductDiscountDialog({ open, product, onOpenChange, onSuccess }: ProductDiscountDialogProps) {
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [discounts, setDiscounts] = useState<Record<number, ProductWarehouseDiscount>>({});
    const [applyToAll, setApplyToAll] = useState(false);
    const [allWarehouseDiscount, setAllWarehouseDiscount] = useState<{ discount_amount: number; discount_percent: number }>({
        discount_amount: 0,
        discount_percent: 0,
    });

    useEffect(() => {
        if (open && product) {
            loadWarehouses();
            loadDiscounts();
        }
    }, [open, product]);

    const loadWarehouses = async () => {
        try {
            setLoading(true);
            const response = await warehouseService.all();
            if (response.success && response.data) {
                setWarehouses(Array.isArray(response.data) ? response.data : []);
            }
        } catch (error) {
            console.error('Failed to load warehouses:', error);
            toast.error('Failed to load warehouses');
        } finally {
            setLoading(false);
        }
    };

    const loadDiscounts = async () => {
        if (!product) return;

        try {
            const response = await api.get(`/products/${product.id}?with_warehouses=true`);
            if (response.data.success && response.data.data) {
                const productData = response.data.data;
                const discountMap: Record<number, ProductWarehouseDiscount> = {};
                if (productData.warehouses) {
                    productData.warehouses.forEach((wh: any) => {
                        discountMap[wh.id] = {
                            warehouse_id: wh.id,
                            discount_amount: wh.pivot?.discount_amount || 0,
                            discount_percent: wh.pivot?.discount_percent || 0,
                        };
                    });
                }
                setDiscounts(discountMap);
            }
        } catch (error) {
            console.error('Failed to load discounts:', error);
        }
    };

    const handleDiscountChange = (warehouseId: number, field: 'discount_amount' | 'discount_percent', value: string) => {
        const numValue = parseFloat(value) || 0;
        setDiscounts(prev => {
            const updated = { ...prev };
            if (!updated[warehouseId]) {
                updated[warehouseId] = {
                    warehouse_id: warehouseId,
                    discount_amount: 0,
                    discount_percent: 0,
                };
            }
            updated[warehouseId][field] = numValue;
            if (field === 'discount_amount' && numValue > 0) {
                updated[warehouseId].discount_percent = 0;
            } else if (field === 'discount_percent' && numValue > 0) {
                updated[warehouseId].discount_amount = 0;
            }
            return updated;
        });
    };

    const handleAllWarehouseDiscountChange = (field: 'discount_amount' | 'discount_percent', value: string) => {
        const numValue = parseFloat(value) || 0;
        setAllWarehouseDiscount(prev => {
            const updated = { ...prev };
            updated[field] = numValue;

            if (field === 'discount_amount' && numValue > 0) {
                updated.discount_percent = 0;
            } else if (field === 'discount_percent' && numValue > 0) {
                updated.discount_amount = 0;
            }

            return updated;
        });
    };

    const handleApplyToAllChange = (checked: boolean) => {
        setApplyToAll(checked);
        if (checked) {
            const warehouseIds = warehouses.map(w => w.id);
            if (warehouseIds.length > 0) {
                const firstDiscount = discounts[warehouseIds[0]] || { discount_amount: 0, discount_percent: 0 };
                const allSame = warehouseIds.every(id => {
                    const discount = discounts[id] || { discount_amount: 0, discount_percent: 0 };
                    return discount.discount_amount === firstDiscount.discount_amount &&
                        discount.discount_percent === firstDiscount.discount_percent;
                });

                if (allSame) {
                    setAllWarehouseDiscount({
                        discount_amount: firstDiscount.discount_amount,
                        discount_percent: firstDiscount.discount_percent,
                    });
                }
            }
        }
    };

    const handleSave = async () => {
        if (!product) return;

        setSaving(true);
        try {
            if (applyToAll) {
                for (const warehouse of warehouses) {
                    await api.put(`/products/${product.id}/warehouse-discount`, {
                        warehouse_id: warehouse.id,
                        discount_amount: allWarehouseDiscount.discount_amount,
                        discount_percent: allWarehouseDiscount.discount_percent,
                    });
                }
            } else {
                const updates = Object.values(discounts).filter(d => d.discount_amount > 0 || d.discount_percent > 0);
                for (const discount of updates) {
                    await api.put(`/products/${product.id}/warehouse-discount`, {
                        warehouse_id: discount.warehouse_id,
                        discount_amount: discount.discount_amount,
                        discount_percent: discount.discount_percent,
                    });
                }
                const allWarehouseIds = warehouses.map(w => w.id);
                for (const warehouseId of allWarehouseIds) {
                    const discount = discounts[warehouseId];
                    if (!discount || (discount.discount_amount === 0 && discount.discount_percent === 0)) {
                        const hadDiscount = Object.values(discounts).some(
                            d => d.warehouse_id === warehouseId && (d.discount_amount > 0 || d.discount_percent > 0)
                        );
                        if (hadDiscount) {
                            await api.put(`/products/${product.id}/warehouse-discount`, {
                                warehouse_id: warehouseId,
                                discount_amount: 0,
                                discount_percent: 0,
                            });
                        }
                    }
                }
            }

            toast.success('Discounts updated successfully');
            onSuccess?.();
            onOpenChange(false);
        } catch (error: any) {
            console.error('Failed to save discounts:', error);
            toast.error(error.response?.data?.message || 'Failed to save discounts');
        } finally {
            setSaving(false);
        }
    };

    if (!product) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Manage Discounts - {product.name}</DialogTitle>
                    <DialogDescription>
                        Set discount amount or percentage for this product in different warehouses.
                        Only one discount type (amount or percent) can be set per warehouse.
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Apply to All Warehouses Checkbox */}
                        <div className="flex items-center space-x-2 p-3 bg-muted/50 rounded-lg border">
                            <Checkbox
                                id="apply-to-all"
                                checked={applyToAll}
                                onCheckedChange={handleApplyToAllChange}
                            />
                            <Label
                                htmlFor="apply-to-all"
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                            >
                                Apply discount to all warehouses
                            </Label>
                        </div>

                        {applyToAll ? (
                            <div className="border rounded-lg p-4 space-y-3">
                                <h4 className="font-semibold">Discount for All Warehouses</h4>
                                {product.sale_price > 0 && (
                                    <p className="text-sm text-muted-foreground">
                                        Base Price: {formatCurrency(product.sale_price)}
                                    </p>
                                )}

                                <div className="grid grid-cols-2 gap-3">
                                    <FormInput
                                        label="Discount Amount"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={allWarehouseDiscount.discount_amount.toString()}
                                        onChange={(e) => handleAllWarehouseDiscountChange('discount_amount', e.target.value)}
                                        placeholder="0.00"
                                        disabled={allWarehouseDiscount.discount_percent > 0}
                                    />
                                    <FormInput
                                        label="Discount Percent (%)"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        value={allWarehouseDiscount.discount_percent.toString()}
                                        onChange={(e) => handleAllWarehouseDiscountChange('discount_percent', e.target.value)}
                                        placeholder="0.00"
                                        disabled={allWarehouseDiscount.discount_amount > 0}
                                    />
                                </div>

                                {(allWarehouseDiscount.discount_amount > 0 || allWarehouseDiscount.discount_percent > 0) && product.sale_price > 0 && (
                                    <div className="text-sm space-y-1 pt-2 border-t">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Original Price:</span>
                                            <span className="line-through">{formatCurrency(product.sale_price)}</span>
                                        </div>
                                        <div className="flex justify-between font-semibold">
                                            <span>Discounted Price:</span>
                                            <span className="text-green-600">
                                                {formatCurrency(
                                                    allWarehouseDiscount.discount_percent > 0
                                                        ? product.sale_price * (1 - allWarehouseDiscount.discount_percent / 100)
                                                        : Math.max(0, product.sale_price - allWarehouseDiscount.discount_amount)
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-xs text-muted-foreground">
                                            <span>Discount:</span>
                                            <span>
                                                {allWarehouseDiscount.discount_percent > 0
                                                    ? `${allWarehouseDiscount.discount_percent}%`
                                                    : formatCurrency(allWarehouseDiscount.discount_amount)}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div className="text-xs text-muted-foreground pt-2 border-t">
                                    This discount will be applied to all {warehouses.length} warehouse(s).
                                </div>
                            </div>
                        ) : (
                            <>
                                {warehouses.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4">
                                        No warehouses available
                                    </p>
                                ) : (
                                    warehouses.map((warehouse) => {
                                        const discount = discounts[warehouse.id] || {
                                            warehouse_id: warehouse.id,
                                            discount_amount: 0,
                                            discount_percent: 0,
                                        };
                                        const hasDiscount = discount.discount_amount > 0 || discount.discount_percent > 0;

                                        return (
                                            <div key={warehouse.id} className="border rounded-lg p-4 space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="font-semibold">{warehouse.name}</h4>
                                                    {product.sale_price > 0 && (
                                                        <span className="text-sm text-muted-foreground">
                                                            Base Price: {formatCurrency(product.sale_price)}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <FormInput
                                                        label="Discount Amount"
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={discount.discount_amount.toString()}
                                                        onChange={(e) => handleDiscountChange(warehouse.id, 'discount_amount', e.target.value)}
                                                        placeholder="0.00"
                                                        disabled={discount.discount_percent > 0}
                                                    />
                                                    <FormInput
                                                        label="Discount Percent (%)"
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        max="100"
                                                        value={discount.discount_percent.toString()}
                                                        onChange={(e) => handleDiscountChange(warehouse.id, 'discount_percent', e.target.value)}
                                                        placeholder="0.00"
                                                        disabled={discount.discount_amount > 0}
                                                    />
                                                </div>

                                                {hasDiscount && product.sale_price > 0 && (
                                                    <div className="text-sm space-y-1">
                                                        <div className="flex justify-between">
                                                            <span className="text-muted-foreground">Original Price:</span>
                                                            <span className="line-through">{formatCurrency(product.sale_price)}</span>
                                                        </div>
                                                        <div className="flex justify-between font-semibold">
                                                            <span>Discounted Price:</span>
                                                            <span className="text-green-600">
                                                                {formatCurrency(
                                                                    discount.discount_percent > 0
                                                                        ? product.sale_price * (1 - discount.discount_percent / 100)
                                                                        : Math.max(0, product.sale_price - discount.discount_amount)
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="flex justify-between text-xs text-muted-foreground">
                                                            <span>Discount:</span>
                                                            <span>
                                                                {discount.discount_percent > 0
                                                                    ? `${discount.discount_percent}%`
                                                                    : formatCurrency(discount.discount_amount)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </>
                        )}

                        <div className="flex justify-end gap-2 pt-4 border-t">
                            <FormButton
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={saving}
                            >
                                Cancel
                            </FormButton>
                            <FormButton
                                onClick={handleSave}
                                isLoading={saving}
                                disabled={saving}
                            >
                                Save Discounts
                            </FormButton>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
